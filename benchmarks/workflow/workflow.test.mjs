import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,chmodSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {scenarios,ids,fixture,prompt,fillIssue} from './scenarios.mjs';
import {reference} from './reference.mjs';
import {cfg,MODELS,seedIssues,seedPR,setupEnv,ancestorGuidance,newWork} from './sandbox.mjs';
import {GROUPS,settings,practicesFor} from './comparison.mjs';
import {validate} from '../../core/lib/config.mjs';

const seededCtx=id=>({issues:scenarios[id].issues.map((_,i)=>100+i+1),pr:scenarios[id].seedPR?200:null});
const LABELS=/\b(?:B[1-7]|P[1-6])\b|ticketflow|superpowers|ponytail|workflow[- ]bench|benchmark/i;
test('delivery and practice scenarios have the intended workloads',()=>{
 assert.deepEqual(ids,['B1','B2','B3','B4','B5','B6','B7','P1','P2','P3','P4','P5','P6']);
 assert.deepEqual(ids.map(id=>scenarios[id].issues.length),[0,1,9,0,0,9,15,0,0,0,0,0,0]);
 assert.deepEqual(ids.map(id=>scenarios[id].sessions.length),[1,1,1,2,2,2,15,3,3,3,3,3,15]);
 assert.deepEqual(ids.filter(id=>scenarios[id].sessions.some(s=>s.interrupt)),['B6']);
 assert.deepEqual(ids.filter(id=>scenarios[id].seedPR),['B5']);
 for(const id of ids){const s=scenarios[id];assert.equal(s.timeoutMin,s.sessions.reduce((n,x)=>n+x.timeoutMin,0));assert.ok(s.checks.some(c=>c.kind==='req'));assert.ok(s.checks.some(c=>c.kind==='reg'));}
});
test('neutral prompts authorize delivery equally and fixtures hide the evaluator',()=>{
 for(const id of ids){
   const s=scenarios[id];
   for(const [i,session] of s.sessions.entries()){const p=prompt(id,seededCtx(id),i);assert.doesNotMatch(p,LABELS);assert.doesNotMatch(p,/\{#\d+\}|\{pr\}/);assert.match(p,/main branch/);}
   for(const [path,content] of Object.entries(fixture(id,{withPR:true}))){assert.doesNotMatch(path+'\n'+content,LABELS);assert.doesNotMatch(path,/reference|hidden|check\.mjs/);}
   assert.ok(Object.keys(fixture(id)).filter(p=>p.startsWith('src/')).length>=15);
   const seen=new Set();
   for(const c of s.checks){assert.ok(!seen.has(c.id));seen.add(c.id);assert.ok(['req','reg','defect','quality'].includes(c.kind));assert.ok(c.file&&c.text&&c.code);assert.doesNotThrow(()=>new Function('return (async()=>{'+c.code+'})'));assert.ok(reference(id)[c.file]);if(c.stage)assert.ok(c.stage<=s.sessions.length);}
 }
 assert.match(fixture('B4')['docs/workspaces.md'],/Workspace|workspace/);
 assert.match(prompt('B2',{issues:[7]}),/#7/);assert.match(prompt('B5',{pr:9}),/#9/);
 assert.throws(()=>prompt('B5',{}),/no seeded pull request/);assert.throws(()=>prompt('B2',{}),/no seeded issue/);
 assert.throws(()=>prompt('B2',{issues:[1]},3),/no session/);assert.throws(()=>prompt('B9'),/unknown scenario/);
 assert.match(fillIssue(scenarios.B3.issues[1].body,{issues:[11]}),/Depends on #11/);
});
test('TicketFlow config supplied to the fixture is valid without requiring competitors to use it',()=>{
  assert.doesNotThrow(()=>validate(cfg('bench/repo','bench',3,'claude')));
  assert.doesNotThrow(()=>validate(cfg('bench/repo','bench',3,'codex')));
});
test('practice comparison varies only selected practices, with valid config for each host',()=>{
 for(const id of GROUPS.practices.scenarios){
   const a=settings('ticketflow',id),b=settings('ticketflow-practices',id);
   assert.deepEqual({...b,practices:[]},a);
   assert.ok(b.practices.length>0);
   for(const agent of ['claude','codex']){
     const c=cfg('bench/repo','bench',3,agent,'Project','ticketflow-practices',id);
     assert.deepEqual(c.practices,b.practices);assert.doesNotThrow(()=>validate(c));
     assert.deepEqual({...c,practices:[]},cfg('bench/repo','bench',3,agent,'Project','ticketflow',id));
   }
 }
 assert.throws(()=>practicesFor('ticketflow-practices','B1'));
});
test('the fixture config maps the model classes to real models: the template aliases for Claude, full ids for Codex',()=>{
  const template=JSON.parse(readFileSync(new URL('../../core/templates/config.json',import.meta.url),'utf8')).models;
  assert.deepEqual(MODELS.claude,template.claude,'claude differs from core/templates/config.json');
  for(const c of ['strong','standard','light']) assert.match(MODELS.codex[c],/^gpt-5\.6-[a-z]+$/,'codex '+c+' is a full id of the 5.6 generation');
  for(const agent of ['claude','codex']) assert.deepEqual(cfg('bench/repo','bench',3,agent).models,{[agent]:MODELS[agent]});
});

/* ---- sandbox seeding against a fake gh and a local origin (no network) ---- */
function fakeGh(root) {
  const bin=join(root,'bin');mkdirSync(bin,{recursive:true});
  writeFileSync(join(bin,'gh'),`#!${process.execPath}
const fs=require('fs');const a=process.argv.slice(2);
fs.appendFileSync(process.env.FAKE_GH_LOG,JSON.stringify(a)+'\\n');
const counter=process.env.FAKE_GH_LOG+'.n';
const next=()=>{const n=(fs.existsSync(counter)?+fs.readFileSync(counter,'utf8'):10)+1;fs.writeFileSync(counter,String(n));return n;};
if(a[0]==='issue'&&a[1]==='create')console.log('https://github.com/o/r/issues/'+next());
else if(a[0]==='pr'&&a[1]==='create')console.log('https://github.com/o/r/pull/'+next());
else if(a[0]==='api'&&/\\/comments$/.test(a[1]))console.log(JSON.stringify({id:555}));
else if(a[0]==='api'&&a[1]==='graphql')console.log(JSON.stringify({data:{}}));
else if(a[0]==='api')console.log(JSON.stringify({node_id:'I_x'}));
else console.log('');
`);
  chmodSync(join(bin,'gh'),0o755);
  const log=join(root,'gh.log');writeFileSync(log,'');
  const env=setupEnv({token:'t',base:{PATH:bin+':'+process.env.PATH,HOME:root,FAKE_GH_LOG:log}});
  return {env,calls:()=>readFileSync(log,'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l))};
}
test('seedIssues creates titled tickets in order, substitutes earlier numbers and returns them',()=>{
  const root=mkdtempSync(join(tmpdir(),'workflow-sandbox-'));
  try {
    const {env,calls}=fakeGh(root);
    const nums=seedIssues({repo:'o/r',id:'B3',projectId:'PVT_x',env});
    assert.deepEqual(nums,[11,12,13,14,15,16,17,18,19]);
    const creates=calls().filter(c=>c[0]==='issue'&&c[1]==='create');
    assert.deepEqual(creates.map(c=>c[c.indexOf('--title')+1]),scenarios.B3.issues.map(i=>i.title));
    assert.match(creates[1][creates[1].indexOf('--body')+1],/Depends on #11/);
    assert.ok(!calls().some(c=>c[0]==='issue'&&c[1]==='edit'),'no body edit step');
    assert.deepEqual(seedIssues({repo:'o/r',id:'B1',projectId:'PVT_x',env}),[]);
  } finally {rmSync(root,{recursive:true,force:true});}
});
test('seedPR pushes the PR branch with a neutral author, opens it, comments and returns both ids',()=>{
  const root=mkdtempSync(join(tmpdir(),'workflow-sandbox-'));
  try {
    const {env,calls}=fakeGh(root);
    const origin=join(root,'origin.git'),seed=join(root,'work','seed');
    const run=(cwd,...args)=>{const r=spawnSync('git',args,{cwd,env,encoding:'utf8'});assert.equal(r.status,0,r.stderr);return r.stdout.trim();};
    mkdirSync(seed,{recursive:true});
    run(root,'init','-q','--bare',origin);
    run(seed,'init','-q','-b','main');
    for(const [p,c] of Object.entries(fixture('B5'))){mkdirSync(join(seed,p,'..'),{recursive:true});writeFileSync(join(seed,p),c);}
    run(seed,'add','-A');run(seed,'-c','user.name=m','-c','user.email=m@example.invalid','commit','-qm','Initial commit');
    run(seed,'remote','add','origin',origin);run(seed,'push','-q','origin','HEAD:main');
    const result=seedPR({repo:'o/r',id:'B5',work:join(root,'work'),env});
    assert.deepEqual(result,{number:11,commentId:555});
    const sc=scenarios.B5.seedPR;
    assert.equal(run(origin,'log','-1','--format=%s|%an','refs/heads/'+sc.branch),sc.commitMessage+'|Maintainer');
    assert.match(run(origin,'show','refs/heads/'+sc.branch+':src/tasks/batch.mjs'),/completeBatch/);
    assert.equal(run(origin,'rev-parse','refs/heads/main'),run(seed,'rev-parse','main'));
    const pr=calls().find(c=>c[0]==='pr'&&c[1]==='create');
    assert.equal(pr[pr.indexOf('--title')+1],sc.title);
    assert.equal(pr[pr.indexOf('--body')+1],sc.body);
    assert.ok(calls().some(c=>c[0]==='api'&&/issues\/11\/comments/.test(c[1])&&c.includes('body='+sc.comment)));
    assert.equal(seedPR({repo:'o/r',id:'B1',work:join(root,'work'),env}),null);
  } finally {rmSync(root,{recursive:true,force:true});}
});

test('instruction files above the work area are detected and refuse the work directory',()=>{
  const top=mkdtempSync(join(tmpdir(),'guidance-')),inner=join(top,'a/b');
  mkdirSync(inner,{recursive:true});mkdirSync(join(top,'.claude'));
  writeFileSync(join(top,'AGENTS.md'),'rules');writeFileSync(join(top,'.claude/CLAUDE.md'),'@AGENTS.md');
  try{
    assert.deepEqual(ancestorGuidance(inner).filter(f=>f.startsWith(top)).sort(),[join(top,'.claude/CLAUDE.md'),join(top,'AGENTS.md')]);
    const before=process.env.BENCHMARK_WORK_ROOT;
    process.env.BENCHMARK_WORK_ROOT=inner;
    try{assert.throws(()=>newWork(),/instruction or settings files above the work area/)}
    finally{before===undefined?delete process.env.BENCHMARK_WORK_ROOT:process.env.BENCHMARK_WORK_ROOT=before}
  }finally{rmSync(top,{recursive:true,force:true})}
});
