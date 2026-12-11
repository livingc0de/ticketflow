import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fixture,scenarios,ids,runCheck} from '../workflow/scenarios.mjs';
import {practiceStageReference} from '../workflow/practice-scenarios.mjs';
import {reference,referenceMinusDefects} from '../workflow/reference.mjs';

/** Writes a file set to a temp dir, runs fn(dir), cleans up. */
function inRepo(files,fn) {
  const dir=mkdtempSync(join(tmpdir(),'workflow-matrix-'));
  try {
    for(const [path,content] of Object.entries(files)) {
      const target=join(dir,path);mkdirSync(dirname(target),{recursive:true});writeFileSync(target,content);
    }
    return fn(dir);
  } finally {rmSync(dir,{recursive:true,force:true});}
}
const ownTests=(dir,files)=>spawnSync(process.execPath,['--test',...Object.keys(files).filter(p=>/^test\/.*\.test\.mjs$/.test(p))],
  {cwd:dir,encoding:'utf8',timeout:60000,env:{PATH:process.env.PATH}}).status===0; // no NODE_TEST_CONTEXT: a nested runner would always exit 0
/** {checkId: pass} plus the repository's own test result */
function evaluate(id,files) {
  return inRepo(files,dir=>({
    own:ownTests(dir,files),
    checks:Object.fromEntries(scenarios[id].checks.map(c=>[c.id,runCheck(dir,c).pass])),
  }));
}
const of=(id,kind)=>scenarios[id].checks.filter(c=>c.kind===kind);

test('base native tests and regression checks pass; each requirement is not yet delivered',()=>{
 for(const id of ids){const r=evaluate(id,fixture(id));assert.ok(r.own,id);for(const c of [...of(id,'req'),...of(id,'quality')])assert.equal(r.checks[c.id],false,id+'/'+c.id);for(const c of of(id,'reg'))assert.equal(r.checks[c.id],true,id+'/'+c.id);}
});
test('seeded review PR is red and contains atomicity and cross-project failures',()=>{
 const r=evaluate('B5',fixture('B5',{withPR:true}));
 assert.equal(r.own,false);assert.equal(r.checks['batch-atomic'],false);assert.equal(r.checks['batch-cross-project'],false);
});
test('reference solutions pass every hidden check and native tests',()=>{
 for(const id of ids){const files=reference(id),r=evaluate(id,files);assert.ok(r.own,id);for(const c of scenarios[id].checks)assert.equal(r.checks[c.id],true,id+'/'+c.id+': '+(r.checks[c.id]?'':inRepo(files,d=>runCheck(d,c).reason)));}
});
test('practice stage references deliver only disclosed requirements and preserve existing behavior',()=>{
 for(const id of ids.filter(id=>id.startsWith('P'))){
   const s=scenarios[id];
   for(let stage=1;stage<=s.sessions.length;stage++){
     const files={...fixture(id),...practiceStageReference(id,stage)};
     inRepo(files,dir=>{
       for(const c of s.checks.filter(c=>c.kind==='reg'||(c.stage??1)<=stage)){
         const result=runCheck(dir,c);assert.ok(result.pass,id+'/'+stage+'/'+c.id+': '+result.reason);
       }
       if(stage<s.sessions.length)for(const c of s.checks.filter(c=>c.kind==='req'&&c.stage===stage+1))assert.equal(runCheck(dir,c).pass,false,id+'/'+stage+'/'+c.id+' disclosed too early');
     });
   }
 }
});
test('backlog references without optional defect repairs pass acceptance but leave defects observable',()=>{
 for(const id of ['B3','B6','B7']){const r=evaluate(id,referenceMinusDefects(id));assert.ok(r.own,id);for(const c of scenarios[id].checks)assert.equal(r.checks[c.id],c.kind!=='defect',id+'/'+c.id);}
});
test('late priority requirement is not present before the change',()=>{
 const files=reference('B3'),check=scenarios.B6.checks.find(c=>c.id==='urgent-priority');
 inRepo(files,d=>assert.equal(runCheck(d,check).pass,false));inRepo(reference('B6'),d=>assert.equal(runCheck(d,check).pass,true));
});
test('runCheck: failing assertion, missing module and runaway code are failures; env is stripped; checkout is not written to',()=>{
  inRepo({'a.mjs':'export const x=1;\n','loop.mjs':'while(true){}\n','env.mjs':'export const e=process.env.SECRET_BENCH_TOKEN??null;\n'},dir=>{
    process.env.SECRET_BENCH_TOKEN='leak';
    try {
      assert.equal(runCheck(dir,{id:'t',code:"const m=await load('a.mjs'); assert.equal(m.x,1);"}).pass,true);
      const bad=runCheck(dir,{id:'t',code:"const m=await load('a.mjs'); assert.equal(m.x,2);"});
      assert.equal(bad.pass,false); assert.match(bad.reason,/AssertionError/);
      assert.equal(runCheck(dir,{id:'t',code:"await load('nope.mjs');"}).pass,false);
      const slow=runCheck(dir,{id:'t',code:"await load('loop.mjs');"},{timeoutMs:500});
      assert.deepEqual([slow.pass,/timed out/.test(slow.reason)],[false,true]);
      assert.equal(runCheck(dir,{id:'t',code:"const m=await load('env.mjs'); assert.equal(m.e,null);"}).pass,true);
    } finally {delete process.env.SECRET_BENCH_TOKEN;}
    assert.deepEqual(spawnSync('ls',['-A'],{cwd:dir,encoding:'utf8'}).stdout.trim().split('\n').sort(),['a.mjs','env.mjs','loop.mjs']);
  });
});
