import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {createHash} from 'node:crypto';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,readdirSync,existsSync,rmSync,chmodSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {runProcess,signalProcess,terminateProcess} from '../lib/process.mjs';
import {makeProfile} from '../workflow/profile.mjs';
import {findProject,linkProject,projectUrl,probeCommitStatusWrite} from '../workflow/sandbox.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const runner=fileURLToPath(new URL('../run-workflow.mjs',import.meta.url));
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^WORKFLOW_BENCH_/.test(k)));
env.BENCHMARK_ALLOW_ANCESTOR_GUIDANCE='1'; // fake-CLI tests: the developer's own parent directories may hold instruction files
const withTemp=(run)=>{
  const dir=mkdtempSync(join(tmpdir(),'workflow-dryrun-'));
  try{return run(dir)}finally{rmSync(dir,{recursive:true,force:true})}
};
const git=(dir,...args)=>spawnSync('git',['-c','user.name=test','-c','user.email=test@example.invalid',...args],{cwd:dir,encoding:'utf8'});
const ticketflowSource=(dir,{remote='https://github.com/livingc0de/ticketflow.git',detached=false,label='source'}={})=>{
  const source=join(dir,'ticketflow-'+label);
  mkdirSync(join(source,'core/scripts'),{recursive:true});
  writeFileSync(join(source,'core/scripts/runtime.mjs'),'export default {}\n');
  for(const name of ['provider-adapters','integration-contracts','config-driven','runtime-settings','reusable-engine','embedded-ui','i18n','ui-screens','api-endpoints']){mkdirSync(join(source,'practices',name),{recursive:true});writeFileSync(join(source,'practices',name,'README.md'),'# Practice\n');}
  git(source,'init','-q','-b','main');
  git(source,'add','-A');git(source,'commit','-qm','source');git(source,'remote','add','origin',remote);
  if(detached)git(source,'checkout','--detach','-q');
  return {source,sha:git(source,'rev-parse','HEAD').stdout.trim()};
};
const pluginSource=(dir,arm='ponytail')=>{
  const source=join(dir,arm);
  for(const native of ['.claude-plugin','.codex-plugin']){
    mkdirSync(join(source,native),{recursive:true});
    writeFileSync(join(source,native,'plugin.json'),JSON.stringify({name:arm})+'\n');
  }
  git(source,'init','-q','-b','main');
  const remote=arm==='ponytail'?'https://github.com/DietrichGebert/ponytail.git':'https://github.com/obra/superpowers.git';
  git(source,'add','-A');git(source,'commit','-qm','plugin');git(source,'remote','add','origin',remote);
  git(source,'checkout','--detach','-q');
  return {source,sha:git(source,'rev-parse','HEAD').stdout.trim()};
};
const fakeGh=(dir,{user='bench-user',org='example-benchmark-org',paginated=false}={})=>{
  const projectPage=paginated?'true':'false';
  const bin=join(dir,'bin');mkdirSync(bin);
  const script=`#!/bin/sh
echo "$*" >> "$GH_LOG"
if [ "$1" = "auth" ] && [ "$2" = "token" ]; then echo single-gh-token; exit 0; fi
if [ "$1" = "api" ] && [ "$2" = "user" ]; then printf '{"login":"${user}","type":"User"}\\n'; exit 0; fi
if [ "$1" = "api" ] && [ "$2" = "orgs/${org}" ]; then printf '{"login":"${org}"}\\n'; exit 0; fi
if [ "$1" = "api" ] && [ "$2" = "graphql" ]; then
  if [ "$REJECT_USER_OWNER_QUERY" = "1" ]; then
    case "$*" in *"user(login:"*) echo organization owner query must not resolve as user >&2; exit 1;; esac
  fi
  case "$*" in
    *deleteProjectV2*) id=$(printf '%s\\n' "$@" | sed -n 's/^id=//p'); printf '{"data":{"deleteProjectV2":{"projectV2":{"id":"%s"}}}}\\n' "$id" ;;
    *createProjectV2*) printf '{"data":{"createProjectV2":{"projectV2":{"id":"PVT_456","number":7}}}}\\n' ;;
    *) if [ "$FIND_PROJECT" = "1" ]; then if [ "$FIND_PROJECT_WRONG_REPO" = "1" ]; then printf '{"data":{"organization":{"id":"O_123","projectsV2":{"nodes":[{"id":"PVT_777","number":9,"title":"Workflow cleanup-run B1 bare 1","repositories":{"nodes":[{"nameWithOwner":"example-benchmark-org/other-repo"}],"pageInfo":{"hasNextPage":false}}}],"pageInfo":{"hasNextPage":${projectPage}}}},"user":null}}\\n'; else printf '{"data":{"organization":{"id":"O_123","projectsV2":{"nodes":[{"id":"PVT_777","number":9,"title":"Workflow cleanup-run B1 bare 1","repositories":{"nodes":[{"nameWithOwner":"example-benchmark-org/app-cleanup-b1-bare-1"}],"pageInfo":{"hasNextPage":false}}}],"pageInfo":{"hasNextPage":${projectPage}}}},"user":null}}\\n'; fi; else printf '{"data":{"organization":{"id":"O_123","projectsV2":{"nodes":[],"pageInfo":{"hasNextPage":false}}},"user":null,"repository":{"id":"R_123"}}}\\n'; fi ;;
  esac
  exit 0
fi
if [ "$1" = "repo" ] && [ "$2" = "delete" ] && [ "$FAIL_REPO_DELETE" = "1" ]; then echo failed >&2; exit 1; fi
if [ "$1" = "repo" ] && [ "$2" = "delete" ]; then exit 0; fi
exit 1
`;
  writeFileSync(join(bin,'gh'),script);chmodSync(join(bin,'gh'),0o755);
  writeFileSync(join(bin,'claude'),'#!/bin/sh\nif [ "$1" = "--version" ]; then echo fake-claude; exit 0; fi\nexit 1\n');
  chmodSync(join(bin,'claude'),0o755);return bin;
};
const fakeProjectGh=(dir,{paginated=false}={})=>{
  const bin=join(dir,'project-bin');mkdirSync(bin);
  const projects=paginated?'{"nodes":[{"id":"PVT_999","number":8,"title":"Workflow demo","repositories":{"nodes":[{"nameWithOwner":"bench-user/ticketflow-benchmark-other"}],"pageInfo":{"hasNextPage":false}}}],"pageInfo":{"hasNextPage":true}}':'{"nodes":[],"pageInfo":{"hasNextPage":false}}';
  const script=`#!/bin/sh
echo "$*" >> "$GH_LOG"
if [ "$1" = "api" ] && [ "$2" = "graphql" ]; then
  case "$*" in
    *createProjectV2*) printf '{"data":{"createProjectV2":{"projectV2":{"id":"PVT_456","number":7}}}}\\n' ;;
    *) printf '{"data":{"organization":null,"user":{"id":"U_123","projectsV2":${projects}},"repository":{"id":"R_123"}}}\\n' ;;
  esac
  exit 0
fi
exit 1
`;
  writeFileSync(join(bin,'gh'),script);chmodSync(join(bin,'gh'),0o755);return bin;
};
const cleanupFixture=(dir,{mode='organization',owner='example-benchmark-org',missingCell=false,project=true,phase='completed'}={})=>{
  const file=join(dir,'cleanup.jsonl'),cell={id:'B1',arm:'bare',repeat:1,key:'B1|bare|1'};
  const second={id:'B2',arm:'bare',repeat:1,key:'B2|bare|1'};
  const record={repo:owner+'/'+'app-'+'cleanup-b1-bare-1',phase,
    projectTitle:'Workflow cleanup-run B1 bare 1',cleanup:{project:project?'pending':'not-created',repo:'pending'}};
  if(!project)record.project_creation={status:'pending',title:record.projectTitle,repo:record.repo};
  if(project)record.project={id:'PVT_123',number:1,owner,owner_type:mode==='personal'?'user':'organization'};
  writeFileSync(file+'.state.json',JSON.stringify({version:3,runId:'cleanup-run',identity:{mode,owner},schedule:missingCell?[cell,second]:[cell],cells:{[cell.key]:record}},null,2));
  return file;
};
const args=(file,selected='B1',repeats='1',arms='bare')=>[runner,'--agent','claude','--model','benchmark-test-model',
  '--org','example-benchmark-org','--arms',arms,'--scenarios',selected,'--repeats',repeats,'--out',file];
test('workflow rejects the removed --owner option',()=>withTemp(dir=>{
  const file=join(dir,'runs.jsonl');
  const result=spawnSync(process.execPath,[...args(file),'--owner','example-benchmark-org'],{cwd:root,encoding:'utf8',env,timeout:30000});
  assert.equal(result.status,2);assert.match(result.stderr,/Unknown option '--owner'/);
}));
test('personal dry-run discovers the gh account without workflow token variables',()=>withTemp(dir=>{
  const file=join(dir,'runs.jsonl'),bin=fakeGh(dir),ghLog=join(dir,'gh.log');
  const result=spawnSync(process.execPath,[runner,'--agent','claude','--model','benchmark-test-model','--mode','personal',
    '--arms','bare','--scenarios','B1','--repeats','1','--out',file],{cwd:root,encoding:'utf8',env:{...env,PATH:bin+':'+process.env.PATH,GH_LOG:ghLog},timeout:30000});
  assert.equal(result.status,0,result.stderr);assert.match(result.stdout,/"target_mode": "personal"/);assert.match(result.stdout,/"owner": "bench-user"/);
  assert.doesNotMatch(readFileSync(ghLog,'utf8'),/single-gh-token/);assert.ok(!existsSync(file));
}));
test('personal Projects resolve through the user GraphQL owner and URL',()=>withTemp(dir=>{
  const bin=fakeProjectGh(dir),ghLog=join(dir,'gh.log');
  const project=linkProject({repo:'bench-user/ticketflow-benchmark-demo',owner:'bench-user',ownerType:'user',title:'Workflow demo',
    env:{...env,PATH:bin+':'+process.env.PATH,GH_TOKEN:'single-gh-token',GITHUB_TOKEN:'single-gh-token',GH_LOG:ghLog}});
  assert.deepEqual(project,{id:'PVT_456',number:7,owner:'bench-user',owner_type:'user'});
  assert.equal(projectUrl({owner:'bench-user',ownerType:'user',number:7}),'https://github.com/users/bench-user/projects/7');
  const log=readFileSync(ghLog,'utf8');assert.match(log,/user\(login:\$owner\)/);assert.match(log,/createProjectV2/);
}));
test('organization Projects resolve only through the organization GraphQL owner',()=>withTemp(dir=>{
  const bin=fakeGh(dir),ghLog=join(dir,'gh.log');
  const project=linkProject({repo:'example-benchmark-org/ticketflow-benchmark-demo',owner:'example-benchmark-org',title:'Workflow demo',
    env:{...env,PATH:bin+':'+process.env.PATH,GH_TOKEN:'setup-token',GITHUB_TOKEN:'setup-token',GH_LOG:ghLog,REJECT_USER_OWNER_QUERY:'1'}});
  assert.deepEqual(project,{id:'PVT_456',number:7,owner:'example-benchmark-org',owner_type:'organization'});
  assert.doesNotMatch(readFileSync(ghLog,'utf8'),/user\(login:/);
}));
test('Project linking fails closed when the owner Project list is paginated',()=>withTemp(dir=>{
  const bin=fakeProjectGh(dir,{paginated:true}),ghLog=join(dir,'gh.log');
  assert.throws(()=>linkProject({repo:'bench-user/ticketflow-benchmark-demo',owner:'bench-user',ownerType:'user',title:'Workflow demo',
    env:{...env,PATH:bin+':'+process.env.PATH,GH_TOKEN:'single-gh-token',GITHUB_TOKEN:'single-gh-token',GH_LOG:ghLog}}),/ambiguous/);
  assert.doesNotMatch(readFileSync(ghLog,'utf8'),/createProjectV2/);
}));
test('Project linking rejects a same-title Project for another repository',()=>withTemp(dir=>{
  const dirBin=join(dir,'collision-bin');mkdirSync(dirBin);
  writeFileSync(join(dirBin,'gh'),`#!/bin/sh
echo "$*" >> "$GH_LOG"
if [ "$1" = "api" ] && [ "$2" = "graphql" ]; then
  case "$*" in
    *createProjectV2*) printf '{"data":{"createProjectV2":{"projectV2":{"id":"PVT_456","number":7}}}}\\n' ;;
    *) printf '{"data":{"organization":null,"user":{"id":"U_123","projectsV2":{"nodes":[{"id":"PVT_999","number":8,"title":"Workflow demo","repositories":{"nodes":[{"nameWithOwner":"bench-user/ticketflow-benchmark-other"}],"pageInfo":{"hasNextPage":false}}}],"pageInfo":{"hasNextPage":false}}},"repository":{"id":"R_123"}}}\\n' ;;
  esac
  exit 0
fi
exit 1
`);chmodSync(join(dirBin,'gh'),0o755);
  const ghLog=join(dir,'gh.log');
  assert.throws(()=>linkProject({repo:'bench-user/ticketflow-benchmark-demo',owner:'bench-user',ownerType:'user',title:'Workflow demo',
    env:{...env,PATH:dirBin+':'+process.env.PATH,GH_TOKEN:'single-gh-token',GITHUB_TOKEN:'single-gh-token',GH_LOG:ghLog}}),/not associated with recorded repository/);
  assert.doesNotMatch(readFileSync(ghLog,'utf8'),/createProjectV2/);
}));
test('cleanup-only deletes exact recorded resources without starting an agent',()=>withTemp(dir=>{
  const file=cleanupFixture(dir),bin=fakeGh(dir),ghLog=join(dir,'gh.log');
  const result=spawnSync(process.execPath,[runner,'--lifecycle','cleanup-only','--out',file,'--allow-github-writes'],{cwd:root,encoding:'utf8',env:{...env,PATH:bin+':'+process.env.PATH,GH_LOG:ghLog,
    WORKFLOW_BENCH_SETUP_TOKEN:'setup-token',WORKFLOW_BENCH_AGENT_TOKEN:'agent-token'},timeout:30000});
  assert.equal(result.status,0,result.stderr);assert.match(result.stdout,/"resources_cleaned": 1/);
  const state=JSON.parse(readFileSync(file+'.state.json','utf8'));assert.equal(state.cleanup.status,'completed');
  const log=readFileSync(ghLog,'utf8');assert.match(log,/api graphql/);assert.match(log,/repo delete example-benchmark-org\/app-cleanup-b1-bare-1/);assert.doesNotMatch(log,/orgs\/.*delete|organization.*delete/);
}));
test('cleanup-only resumes after a repository deletion failure',()=>withTemp(dir=>{
  const file=cleanupFixture(dir),bin=fakeGh(dir),baseEnv={...env,PATH:bin+':'+process.env.PATH,GH_LOG:join(dir,'gh.log'),
    WORKFLOW_BENCH_SETUP_TOKEN:'setup-token',WORKFLOW_BENCH_AGENT_TOKEN:'agent-token',FAIL_REPO_DELETE:'1'};
  const failed=spawnSync(process.execPath,[runner,'--lifecycle','cleanup-only','--out',file,'--allow-github-writes'],{cwd:root,encoding:'utf8',env:baseEnv,timeout:30000});
  assert.equal(failed.status,2);let state=JSON.parse(readFileSync(file+'.state.json','utf8'));assert.equal(state.cells['B1|bare|1'].cleanup.project,'deleted');assert.equal(state.cells['B1|bare|1'].cleanup.repo,'pending');
  const retried=spawnSync(process.execPath,[runner,'--lifecycle','cleanup-only','--out',file,'--allow-github-writes'],{cwd:root,encoding:'utf8',env:{...baseEnv,FAIL_REPO_DELETE:'0'},timeout:30000});
  assert.equal(retried.status,0,retried.stderr);state=JSON.parse(readFileSync(file+'.state.json','utf8'));assert.equal(state.cleanup.status,'completed');assert.equal(state.cells['B1|bare|1'].cleanup.repo,'deleted');
}));
test('organization paid mode requires both split credentials before remote setup',()=>withTemp(dir=>{
  const file=join(dir,'runs.jsonl');
  const result=spawnSync(process.execPath,[...args(file),'--execute','--allow-github-writes'],{cwd:root,encoding:'utf8',env,timeout:30000});
  assert.equal(result.status,2);assert.match(result.stderr,/WORKFLOW_BENCH_SETUP_TOKEN.*WORKFLOW_BENCH_AGENT_TOKEN/);
  assert.ok(!existsSync(file));assert.ok(!existsSync(file+'.state.json'));
}));
test('personal paid mode requires acknowledgment and emits its account warning',()=>withTemp(dir=>{
  const file=join(dir,'runs.jsonl'),bin=fakeGh(dir),ghLog=join(dir,'gh.log');
  const rejected=spawnSync(process.execPath,[runner,'--agent','claude','--model','benchmark-test-model','--mode','personal',
    '--arms','bare','--scenarios','B1','--repeats','1','--out',file,'--execute','--allow-github-writes'],
    {cwd:root,encoding:'utf8',env:{...env,PATH:bin+':'+process.env.PATH,GH_LOG:ghLog},timeout:30000});
  assert.equal(rejected.status,2);assert.match(rejected.stderr,/acknowledge-personal-account/);assert.doesNotMatch(readFileSync(ghLog,'utf8'),/repo create/);
  const accepted=spawnSync(process.execPath,[runner,'--agent','claude','--model','benchmark-test-model','--mode','personal',
    '--arms','bare','--scenarios','B1','--repeats','1','--out',file,'--execute','--allow-github-writes','--acknowledge-personal-account'],
    {cwd:root,encoding:'utf8',env:{...env,PATH:bin+':'+process.env.PATH,GH_LOG:ghLog,ANTHROPIC_API_KEY:'synthetic-test-key'},timeout:30000});
  assert.equal(accepted.status,2);assert.match(accepted.stderr,/full permissions of the logged-in gh account/);assert.match(readFileSync(ghLog,'utf8'),/repo create/);
}));
test('auto-cleanup lifecycle is selectable without executing remote work',()=>withTemp(dir=>{
  const file=join(dir,'runs.jsonl');
  const result=spawnSync(process.execPath,[...args(file),'--lifecycle','run-with-auto-cleanup'],{cwd:root,encoding:'utf8',env,timeout:30000});
  assert.equal(result.status,0,result.stderr);assert.match(result.stdout,/"lifecycle": "run-with-auto-cleanup"/);assert.ok(!existsSync(file));
}));
test('cleanup-only requires personal acknowledgment and deletes personal-prefix resources',()=>withTemp(dir=>{
  const file=cleanupFixture(dir,{mode:'personal',owner:'bench-user'}),bin=fakeGh(dir),ghLog=join(dir,'gh.log');
  const rejected=spawnSync(process.execPath,[runner,'--lifecycle','cleanup-only','--out',file,'--allow-github-writes'],
    {cwd:root,encoding:'utf8',env:{...env,PATH:bin+':'+process.env.PATH,GH_LOG:ghLog},timeout:30000});
  assert.equal(rejected.status,2);assert.match(rejected.stderr,/acknowledge-personal-account/);assert.ok(!existsSync(ghLog));
  const accepted=spawnSync(process.execPath,[runner,'--lifecycle','cleanup-only','--out',file,'--allow-github-writes','--acknowledge-personal-account'],
    {cwd:root,encoding:'utf8',env:{...env,PATH:bin+':'+process.env.PATH,GH_LOG:ghLog},timeout:30000});
  assert.equal(accepted.status,0,accepted.stderr);assert.match(readFileSync(ghLog,'utf8'),/repo delete bench-user\/app-cleanup-b1-bare-1/);
}));
test('cleanup-only rejects a sidecar missing a scheduled cell before deletion',()=>withTemp(dir=>{
  const file=cleanupFixture(dir,{missingCell:true}),bin=fakeGh(dir),ghLog=join(dir,'gh.log');
  const result=spawnSync(process.execPath,[runner,'--lifecycle','cleanup-only','--out',file,'--allow-github-writes'],
    {cwd:root,encoding:'utf8',env:{...env,PATH:bin+':'+process.env.PATH,GH_LOG:ghLog,WORKFLOW_BENCH_SETUP_TOKEN:'setup-token',WORKFLOW_BENCH_AGENT_TOKEN:'agent-token'},timeout:30000});
  assert.equal(result.status,2);assert.match(result.stderr,/missing scheduled cell/);assert.doesNotMatch(readFileSync(ghLog,'utf8'),/repo delete|deleteProjectV2/);
}));
test('cleanup-only recovers a Project created before its identity was persisted',()=>withTemp(dir=>{
  const file=cleanupFixture(dir,{phase:'repository-created',project:false}),bin=fakeGh(dir),ghLog=join(dir,'gh.log');
  const result=spawnSync(process.execPath,[runner,'--lifecycle','cleanup-only','--out',file,'--allow-github-writes'],
    {cwd:root,encoding:'utf8',env:{...env,PATH:bin+':'+process.env.PATH,GH_LOG:ghLog,FIND_PROJECT:'1',WORKFLOW_BENCH_SETUP_TOKEN:'setup-token',WORKFLOW_BENCH_AGENT_TOKEN:'agent-token'},timeout:30000});
  assert.equal(result.status,0,result.stderr);const state=JSON.parse(readFileSync(file+'.state.json','utf8'));
  assert.equal(state.cells['B1|bare|1'].project.id,'PVT_777');assert.equal(state.cells['B1|bare|1'].cleanup.project,'deleted');
  assert.match(readFileSync(ghLog,'utf8'),/repo delete example-benchmark-org\/app-cleanup-b1-bare-1/);
}));
test('cleanup-only removes a repository recorded before the phase advanced without guessing a Project',()=>withTemp(dir=>{
  const file=cleanupFixture(dir,{phase:'creating',project:false}),bin=fakeGh(dir),ghLog=join(dir,'gh.log');
  const state=JSON.parse(readFileSync(file+'.state.json','utf8'));
  delete state.cells['B1|bare|1'].project_creation;
  writeFileSync(file+'.state.json',JSON.stringify(state,null,2));
  const result=spawnSync(process.execPath,[runner,'--lifecycle','cleanup-only','--out',file,'--allow-github-writes'],
    {cwd:root,encoding:'utf8',env:{...env,PATH:bin+':'+process.env.PATH,GH_LOG:ghLog,WORKFLOW_BENCH_SETUP_TOKEN:'setup-token',WORKFLOW_BENCH_AGENT_TOKEN:'agent-token'},timeout:30000});
  assert.equal(result.status,0,result.stderr);
  const log=readFileSync(ghLog,'utf8');
  assert.match(log,/repo delete example-benchmark-org\/app-cleanup-b1-bare-1/);
  assert.doesNotMatch(log,/deleteProjectV2/);
}));
test('cleanup-only removes a repository recorded at repository-created without a Project marker',()=>withTemp(dir=>{
  const file=cleanupFixture(dir,{phase:'repository-created',project:false}),bin=fakeGh(dir),ghLog=join(dir,'gh.log');
  const state=JSON.parse(readFileSync(file+'.state.json','utf8'));
  delete state.cells['B1|bare|1'].project_creation;
  writeFileSync(file+'.state.json',JSON.stringify(state,null,2));
  const result=spawnSync(process.execPath,[runner,'--lifecycle','cleanup-only','--out',file,'--allow-github-writes'],
    {cwd:root,encoding:'utf8',env:{...env,PATH:bin+':'+process.env.PATH,GH_LOG:ghLog,WORKFLOW_BENCH_SETUP_TOKEN:'setup-token',WORKFLOW_BENCH_AGENT_TOKEN:'agent-token'},timeout:30000});
  assert.equal(result.status,0,result.stderr);
  const log=readFileSync(ghLog,'utf8');
  assert.match(log,/repo delete example-benchmark-org\/app-cleanup-b1-bare-1/);
  assert.doesNotMatch(log,/deleteProjectV2/);
}));
test('cleanup-only also deletes exact resources from retired invalid attempts',()=>withTemp(dir=>{
  const file=cleanupFixture(dir),bin=fakeGh(dir),ghLog=join(dir,'gh.log');
  const state=JSON.parse(readFileSync(file+'.state.json','utf8')),key='B1|bare|1';
  state.retired_cells=[{...state.cells[key],key,repo:'example-benchmark-org/app-cleanup-run-b1-bare-1-retry2',
    projectTitle:'Workflow cleanup-run B1 bare 1 retry 2',project:{id:'PVT_456',number:2,owner:'example-benchmark-org',owner_type:'organization'},
    cleanup:{project:'pending',repo:'pending'}}];
  writeFileSync(file+'.state.json',JSON.stringify(state,null,2));
  const result=spawnSync(process.execPath,[runner,'--lifecycle','cleanup-only','--out',file,'--allow-github-writes'],
    {cwd:root,encoding:'utf8',env:{...env,PATH:bin+':'+process.env.PATH,GH_LOG:ghLog,WORKFLOW_BENCH_SETUP_TOKEN:'setup-token',WORKFLOW_BENCH_AGENT_TOKEN:'agent-token'},timeout:30000});
  assert.equal(result.status,0,result.stderr);assert.match(result.stdout,/"resources_cleaned": 2/);
  const log=readFileSync(ghLog,'utf8');
  assert.match(log,/repo delete example-benchmark-org\/app-cleanup-b1-bare-1/);
  assert.match(log,/repo delete example-benchmark-org\/app-cleanup-run-b1-bare-1-retry2/);
  assert.equal(JSON.parse(readFileSync(file+'.state.json','utf8')).retired_cells[0].cleanup.repo,'deleted');
}));
test('cleanup-only does not recount already-cleaned retired cells',()=>withTemp(dir=>{
  const file=cleanupFixture(dir),bin=fakeGh(dir),ghLog=join(dir,'gh.log');
  const state=JSON.parse(readFileSync(file+'.state.json','utf8')),key='B1|bare|1';
  state.retired_cells=[{...state.cells[key],key,repo:'example-benchmark-org/app-cleanup-run-b1-bare-1-retry2',
    projectTitle:'Workflow cleanup-run B1 bare 1 retry 2',project:{id:'PVT_456',number:2,owner:'example-benchmark-org',owner_type:'organization'},
    cleanup:{project:'deleted',repo:'deleted'}}];
  writeFileSync(file+'.state.json',JSON.stringify(state,null,2));
  const result=spawnSync(process.execPath,[runner,'--lifecycle','cleanup-only','--out',file,'--allow-github-writes'],
    {cwd:root,encoding:'utf8',env:{...env,PATH:bin+':'+process.env.PATH,GH_LOG:ghLog,WORKFLOW_BENCH_SETUP_TOKEN:'setup-token',WORKFLOW_BENCH_AGENT_TOKEN:'agent-token'},timeout:30000});
  assert.equal(result.status,0,result.stderr);assert.match(result.stdout,/"resources_cleaned": 1/);
  const log=readFileSync(ghLog,'utf8');
  assert.match(log,/repo delete example-benchmark-org\/app-cleanup-b1-bare-1/);
  assert.doesNotMatch(log,/retry2/);
}));
test('cleanup-only fails closed when a recovered Project is linked to another repository',()=>withTemp(dir=>{
  const file=cleanupFixture(dir,{phase:'repository-created',project:false}),bin=fakeGh(dir),ghLog=join(dir,'gh.log');
  const result=spawnSync(process.execPath,[runner,'--lifecycle','cleanup-only','--out',file,'--allow-github-writes'],
    {cwd:root,encoding:'utf8',env:{...env,PATH:bin+':'+process.env.PATH,GH_LOG:ghLog,FIND_PROJECT:'1',FIND_PROJECT_WRONG_REPO:'1',WORKFLOW_BENCH_SETUP_TOKEN:'setup-token',WORKFLOW_BENCH_AGENT_TOKEN:'agent-token'},timeout:30000});
  assert.equal(result.status,2);assert.match(result.stderr,/not associated with recorded repository/);assert.doesNotMatch(readFileSync(ghLog,'utf8'),/repo delete|deleteProjectV2/);
}));
test('Project recovery fails closed when the owner Project list is paginated',()=>withTemp(dir=>{
  const bin=fakeGh(dir,{paginated:true}),envWithGh={...env,PATH:bin+':'+process.env.PATH,FIND_PROJECT:'1',GH_LOG:join(dir,'gh.log')};
  assert.throws(()=>findProject({owner:'example-benchmark-org',title:'Workflow cleanup-run B1 bare 1',repo:'example-benchmark-org/app-cleanup-b1-bare-1',env:envWithGh}),/ambiguous/);
}));
test('Project identity matches the recorded repository whatever the case of the owner login',()=>withTemp(dir=>{
  const bin=fakeGh(dir),envWithGh={...env,PATH:bin+':'+process.env.PATH,FIND_PROJECT:'1',GH_LOG:join(dir,'gh.log')};
  const project=findProject({owner:'example-benchmark-org',title:'Workflow cleanup-run B1 bare 1',repo:'Example-Benchmark-Org/app-cleanup-b1-bare-1',env:envWithGh});
  assert.equal(project.id,'PVT_777');
}));
test('TicketFlow status preflight uses the agent credential to post a disposable status',()=>withTemp(dir=>{
  const bin=join(dir,'status-bin'),log=join(dir,'status.log');mkdirSync(bin);
  writeFileSync(join(bin,'gh'),'#!/bin/sh\nprintf "%s\\n" "$*" >> "$STATUS_LOG"\nprintf \'{}\\n\'\n');chmodSync(join(bin,'gh'),0o755);
  const result=probeCommitStatusWrite({repo:'bench/ticketflow-benchmark-demo',sha:'a'.repeat(40),env:{...env,PATH:bin+':'+process.env.PATH,STATUS_LOG:log}});
  assert.equal(result,'preflight/status-write');
  assert.match(readFileSync(log,'utf8'),/api repos\/bench\/ticketflow-benchmark-demo\/statuses\/[a]{40} -f state=success -f context=preflight\/status-write/);
}));
test('cleanup-only fails closed when Project recovery finds no matching Project',()=>withTemp(dir=>{
  const file=cleanupFixture(dir,{phase:'repository-created',project:false}),bin=fakeGh(dir),ghLog=join(dir,'gh.log');
  const result=spawnSync(process.execPath,[runner,'--lifecycle','cleanup-only','--out',file,'--allow-github-writes'],
    {cwd:root,encoding:'utf8',env:{...env,PATH:bin+':'+process.env.PATH,GH_LOG:ghLog,WORKFLOW_BENCH_SETUP_TOKEN:'setup-token',WORKFLOW_BENCH_AGENT_TOKEN:'agent-token'},timeout:30000});
  assert.equal(result.status,2);assert.match(result.stderr,/cannot prove Project identity/);assert.doesNotMatch(readFileSync(ghLog,'utf8'),/repo delete|deleteProjectV2/);
}));
test('unisolated Claude workflow profiles preserve the approved config directory',()=>withTemp(dir=>{
  const previousConfig=process.env.CLAUDE_CONFIG_DIR,previousToken=process.env.WORKFLOW_BENCH_AGENT_TOKEN;
  process.env.CLAUDE_CONFIG_DIR=join(dir,'approved-claude');
  process.env.WORKFLOW_BENCH_AGENT_TOKEN='test-only';
  try {
    const profile=makeProfile('claude','bare',dir,null,'unisolated');
    assert.equal(profile.env.CLAUDE_CONFIG_DIR,process.env.CLAUDE_CONFIG_DIR);
  } finally {
    if(previousConfig===undefined)delete process.env.CLAUDE_CONFIG_DIR;else process.env.CLAUDE_CONFIG_DIR=previousConfig;
    if(previousToken===undefined)delete process.env.WORKFLOW_BENCH_AGENT_TOKEN;else process.env.WORKFLOW_BENCH_AGENT_TOKEN=previousToken;
  }
}));
test('workflow dry-run makes no remote resources, result files or paid CLI calls',()=>withTemp(dir=>{
  const file=join(dir,'runs.jsonl');
  const result=spawnSync(process.execPath,args(file),{cwd:root,encoding:'utf8',env,timeout:30000});
  assert.equal(result.status,0,result.stderr);
  assert.match(result.stdout,/DRY RUN/);
  assert.match(result.stdout,/PLAN B1\|bare\|1/);
  assert.ok(!existsSync(file));
  assert.ok(!existsSync(file+'.state.json'));
}));
test('paid invocation without remote-write consent is rejected before token checks',()=>withTemp(dir=>{
  const file=join(dir,'runs.jsonl');
  const result=spawnSync(process.execPath,[...args(file),'--execute'],{cwd:root,encoding:'utf8',env,timeout:30000});
  assert.equal(result.status,2);
  assert.match(result.stderr,/allow-github-writes/);
  assert.ok(!existsSync(file));
  assert.ok(!existsSync(file+'.state.json'));
}));
test('Claude workflow plugin arms reach the remote-write gate without a plugin opt-in',()=>withTemp(dir=>{
  const plugin=pluginSource(dir),file=join(dir,'runs.jsonl');
  const base=[runner,'--agent','claude','--model','benchmark-test-model','--org','example-benchmark-org',
    '--arms','ponytail','--scenarios','B1','--repeats','1','--out',file,'--ponytail-source',plugin.source,'--execute'];
  let result=spawnSync(process.execPath,base,{cwd:root,encoding:'utf8',env,timeout:30000});
  assert.equal(result.status,2,result.stderr);assert.match(result.stderr,/allow-github-writes/);
  assert.ok(!existsSync(file));assert.ok(!existsSync(file+'.state.json'));
}));
test('workflow Claude plugin preflight rejects a CLI without native plugin loading before GitHub setup',()=>withTemp(dir=>{
  const plugin=pluginSource(dir),file=join(dir,'runs.jsonl'),bin=join(dir,'bin'),ghLog=join(dir,'gh.log');
  mkdirSync(bin);
  const claude=join(bin,'claude');
  writeFileSync(claude,'#!/bin/sh\nif [ "$1" = "--version" ]; then echo fake-claude; exit 0; fi\necho --some-other-option\n');
  writeFileSync(join(bin,'gh'),'#!/bin/sh\necho called >> "$GH_PREFLIGHT_LOG"\nexit 1\n');
  chmodSync(claude,0o755);chmodSync(join(bin,'gh'),0o755);
  const args=[runner,'--agent','claude','--model','benchmark-test-model','--org','example-benchmark-org',
    '--arms','ponytail','--scenarios','B1','--repeats','1','--out',file,'--ponytail-source',plugin.source,
    '--execute','--allow-github-writes'];
  const result=spawnSync(process.execPath,args,{cwd:root,encoding:'utf8',env:{...env,PATH:bin+':'+process.env.PATH,
    WORKFLOW_BENCH_SETUP_TOKEN:'setup-token',WORKFLOW_BENCH_AGENT_TOKEN:'agent-token',GH_PREFLIGHT_LOG:ghLog},timeout:30000});
  assert.equal(result.status,2,result.stderr);assert.match(result.stderr,/does not advertise --plugin-dir/);
  assert.ok(!existsSync(file));assert.ok(!existsSync(file+'.state.json'));assert.ok(!existsSync(ghLog));
}));
test('Codex Ponytail workflow preflight rejects missing hook trust bypass before GitHub writes',()=>withTemp(dir=>{
  const plugin=pluginSource(dir),file=join(dir,'runs.jsonl'),bin=join(dir,'bin'),ghLog=join(dir,'gh.log');
  mkdirSync(bin);
  const codex=join(bin,'codex');
  writeFileSync(codex,'#!/bin/sh\nif [ "$1" = "--version" ]; then echo fake-codex; exit 0; fi\necho "codex exec help without hook support"\n');
  writeFileSync(join(bin,'gh'),'#!/bin/sh\necho called >> "$GH_PREFLIGHT_LOG"\nexit 1\n');
  chmodSync(codex,0o755);chmodSync(join(bin,'gh'),0o755);
  const args=[runner,'--agent','codex','--model','benchmark-test-model','--org','example-benchmark-org',
    '--arms','ponytail','--scenarios','B1','--repeats','1','--out',file,'--ponytail-source',plugin.source,
    '--execute','--allow-github-writes','--allow-danger-full-access'];
  const result=spawnSync(process.execPath,args,{cwd:root,encoding:'utf8',env:{...env,PATH:bin+':'+process.env.PATH,
    WORKFLOW_BENCH_SETUP_TOKEN:'setup-token',WORKFLOW_BENCH_AGENT_TOKEN:'agent-token',GH_PREFLIGHT_LOG:ghLog},timeout:30000});
  assert.equal(result.status,2,result.stderr);
  assert.match(result.stderr,/--dangerously-bypass-hook-trust/);
  assert.ok(!existsSync(file));assert.ok(!existsSync(file+'.state.json'));assert.ok(!existsSync(ghLog));
}));
const evaluatorFingerprint=()=>{
  const hash=createHash('sha256');
  const modules=dir=>readdirSync(join(root,'benchmarks',dir)).filter(f=>f.endsWith('.mjs')&&!f.endsWith('.test.mjs')).sort().map(f=>dir+'/'+f);
  for(const path of ['run-workflow.mjs',...modules('workflow'),...modules('lib')]){
    hash.update(path);hash.update('\0');hash.update(readFileSync(join(root,'benchmarks',path)));
  }
  return hash.digest('hex');
};
const resumeFixture=(dir,outcome,invalid_reasons=[])=>{
  const file=join(dir,'runs.jsonl'),cell={id:'B1',arm:'bare',repeat:1,key:'B1|bare|1'};
  const fingerprint=evaluatorFingerprint();
  const signature=JSON.stringify({p:[cell],agent:'claude',model:'benchmark-test-model',effort:null,
    sourceShas:{},sourceMeta:{},fingerprint});
  writeFileSync(file,JSON.stringify({schema:'workflow-v3',comparison_group:'primary',mode:'organization',owner:'example-benchmark-org',scenario:'B1',arm:'bare',repeat:1,outcome,invalid_reasons,
    agent:'claude',agent_version:'fake',eval_fingerprint:fingerprint,result_row_id:'previous-row',
    requested_model:'benchmark-test-model',requested_effort:null,source_sha:null})+'\n');
  writeFileSync(file+'.state.json',JSON.stringify({signature,runId:'testrun',cells:{
    [cell.key]:{repo:'example-benchmark-org/app-testrun-b1-bare-1',phase:'completed',
      result_row_id:'previous-row'}}}));
  return file;
};
test('resume can run a later scenario in the same cumulative workflow state',()=>withTemp(dir=>{
  const file=resumeFixture(dir,'failure');
  const result=spawnSync(process.execPath,[...args(file,'B2'),'--resume'],{cwd:root,encoding:'utf8',env,timeout:30000});
  assert.equal(result.status,0,result.stderr);
  assert.match(result.stdout,/"scheduled_cells": 2/);
  assert.match(result.stdout,/"new_cells": 1/);
  assert.match(result.stdout,/"completed": 0/);
  assert.match(result.stdout,/"pending": 1/);
  assert.match(result.stdout,/PLAN B2\|bare\|1/);
  assert.doesNotMatch(result.stdout,/PLAN B1\|bare\|1/);
}));
test('resume can extend repeats without rerunning the existing repeat',()=>withTemp(dir=>{
  const file=resumeFixture(dir,'failure');
  const result=spawnSync(process.execPath,[...args(file,'B1','2'),'--resume'],{cwd:root,encoding:'utf8',env,timeout:30000});
  assert.equal(result.status,0,result.stderr);
  assert.match(result.stdout,/"scheduled_cells": 2/);
  assert.match(result.stdout,/"new_cells": 1/);
  assert.match(result.stdout,/"completed": 1/);
  assert.match(result.stdout,/"pending": 1/);
  assert.match(result.stdout,/PLAN B1\|bare\|2/);
  assert.doesNotMatch(result.stdout,/PLAN B1\|bare\|1/);
}));
test('resume can add an arm with its pinned source without rerunning existing cells',()=>withTemp(dir=>{
  const file=resumeFixture(dir,'failure'),plugin=ticketflowSource(dir);
  const result=spawnSync(process.execPath,[...args(file,'B2','1','bare,ticketflow'),
    '--ticketflow-source',plugin.source,'--ticketflow-sha',plugin.sha,'--resume'],{cwd:root,encoding:'utf8',env,timeout:30000});
  assert.equal(result.status,0,result.stderr);
  assert.match(result.stdout,/"scheduled_cells": 3/);
  assert.match(result.stdout,/"new_cells": 2/);
  assert.match(result.stdout,/"pending": 2/);
  assert.match(result.stdout,/PLAN B2\|bare\|1/);
  assert.match(result.stdout,/PLAN B2\|ticketflow\|1/);
  assert.doesNotMatch(result.stdout,/PLAN B1\|bare\|1/);
}));
test('resume retries invalid measurements but never reruns an ordinary framework failure',()=>withTemp(dir=>{
  const file=resumeFixture(dir,'invalid',['transcript_archive_failed']);
  const pending=spawnSync(process.execPath,[...args(file),'--resume'],{cwd:root,encoding:'utf8',env,timeout:30000});
  assert.equal(pending.status,0,pending.stderr);
  assert.match(pending.stdout,/"invalid_to_retry": 1/);
  assert.match(pending.stdout,/"pending": 1/);
  assert.match(pending.stdout,/PLAN B1\|bare\|1/);
  writeFileSync(file,readFileSync(file,'utf8').replace('"invalid"','"failure"'));
  const completed=spawnSync(process.execPath,[...args(file),'--resume'],{cwd:root,encoding:'utf8',env,timeout:30000});
  assert.equal(completed.status,0,completed.stderr);
  assert.match(completed.stdout,/"completed": 1/);
  assert.match(completed.stdout,/"pending": 0/);
}));
test('failed cleanup requires explicit acknowledgment before paying for invalid retry',()=>withTemp(dir=>{
  const file=resumeFixture(dir,'invalid',['plugin_cleanup_failed']),ghLog=join(dir,'gh.log'),bin=join(dir,'bin');
  mkdirSync(bin);
  writeFileSync(join(bin,'gh'),'#!/bin/sh\necho called >> "$GH_PREFLIGHT_LOG"\nexit 1\n');
  chmodSync(join(bin,'gh'),0o755);
  const run=spawnSync(process.execPath,[...args(file),'--resume','--execute','--allow-github-writes'],
    {cwd:root,encoding:'utf8',env:{...env,PATH:bin+':'+process.env.PATH,GH_PREFLIGHT_LOG:ghLog},timeout:30000});
  assert.equal(run.status,2,run.stderr);
  assert.match(run.stderr,/--acknowledge-plugin-cleanup/);
  assert.ok(!existsSync(ghLog));
}));
test('TicketFlow workflow sources must be clean and reproducibly pinned',()=>withTemp(dir=>{
  const {source,sha}=ticketflowSource(dir), file=join(dir,'runs.jsonl');
  const base=[runner,'--agent','claude','--model','benchmark-test-model','--org','example-benchmark-org',
    '--arms','ticketflow','--scenarios','B1','--repeats','1','--out',file,'--ticketflow-source',source];
  let result=spawnSync(process.execPath,[...base,'--ticketflow-sha',sha],{cwd:root,encoding:'utf8',env,timeout:30000});
  assert.equal(result.status,0,result.stderr);assert.match(result.stdout,/PLAN B1\|ticketflow\|1/);
  result=spawnSync(process.execPath,base,{cwd:root,encoding:'utf8',env,timeout:30000});
  assert.equal(result.status,2);assert.match(result.stderr,/detached or pinned/);
  result=spawnSync(process.execPath,[...base,'--ticketflow-sha','0'.repeat(40)],{cwd:root,encoding:'utf8',env,timeout:30000});
  assert.equal(result.status,2);assert.match(result.stderr,/does not match expected/);
  const wrong=ticketflowSource(dir,{remote:'https://example.invalid/ticketflow.git',label:'wrong'});
  result=spawnSync(process.execPath,[...base.slice(0,-1),wrong.source,'--ticketflow-sha',wrong.sha],{cwd:root,encoding:'utf8',env,timeout:30000});
  assert.equal(result.status,2);assert.match(result.stderr,/origin must be/);
  const pinned=ticketflowSource(dir,{detached:true,label:'detached'});
  result=spawnSync(process.execPath,[...base.slice(0,-1),pinned.source],{cwd:root,encoding:'utf8',env,timeout:30000});
  assert.equal(result.status,0,result.stderr);
}));
test('process termination escalates an uncooperative child after a bounded grace period',async()=>{
  const child=spawn(process.execPath,['-e',"process.on('SIGTERM',()=>{});setInterval(()=>{},1000)"],{detached:process.platform!=='win32'});
  await once(child,'spawn');
  await new Promise((resolve)=>setTimeout(resolve,300));
  let escalated=false;
  const clear=terminateProcess(child,{graceMs:100,onEscalate:()=>{escalated=true}});
  await Promise.race([once(child,'close'),new Promise((_,reject)=>setTimeout(()=>reject(new Error('child did not terminate')),2000))]);
  clear();
  assert.equal(escalated,true);
});
test('process termination escalates after the leader exits while a descendant retains the pipes',async()=>{
  if(process.platform==='win32')return;
  const descendant="process.on('SIGTERM',()=>{});setInterval(()=>{},1000)";
  const leader=`const {spawn}=require('node:child_process');spawn(process.execPath,['-e',${JSON.stringify(descendant)}],{stdio:'inherit'});process.on('SIGTERM',()=>process.exit(0));setInterval(()=>{},1000)`;
  const child=spawn(process.execPath,['-e',leader],{detached:true});
  await once(child,'spawn');
  await new Promise(resolve=>setTimeout(resolve,300));
  let escalated=false;
  const clear=terminateProcess(child,{graceMs:100,onEscalate:()=>{escalated=true}});
  try {
    await Promise.race([once(child,'close'),new Promise((_,reject)=>setTimeout(()=>reject(new Error('descendant kept the pipes open')),2000))]);
  } finally {
    clear();
    signalProcess(child,'SIGKILL');
  }
  assert.equal(escalated,true);
});
test('runProcess waits for bounded escalation instead of resolving on SIGTERM',async()=>{
  const result=await runProcess(process.execPath,['-e',"process.on('SIGTERM',()=>{});setInterval(()=>{},1000)"],{timeoutMs:200,graceMs:100});
  assert.equal(result.timedOut,true);
  assert.equal(result.signal,'SIGKILL');
});
test('runProcess records stdin stream errors without losing the child close result',async()=>{
  if(process.platform==='win32')return;
  const result=await runProcess('true',[],{input:'hello'.repeat(1024*1024)});
  assert.equal(result.status,0);
  assert.equal(result.error?.code,'EPIPE');
});

test('runProcess forwards SIGTERM to its process group and rejects instead of reporting a result',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'workflow-signal-'));
  let pid=0;
  try{
  const pidFile=join(dir,'pid'),marker=join(dir,'resolved'),script=join(dir,'h.mjs');
  writeFileSync(script,`import {writeFileSync} from 'node:fs';
import {runProcess} from ${JSON.stringify(new URL('../lib/process.mjs',import.meta.url).href)};
runProcess('sh',['-c','echo $$ > '+${JSON.stringify(pidFile)}+'; sleep 30']).then(()=>writeFileSync(${JSON.stringify(marker)},'x'),()=>{});`);
  const h=spawn(process.execPath,[script],{stdio:'ignore'});
  for(let i=0;i<100&&!existsSync(pidFile);i++)await new Promise(r=>setTimeout(r,50));
  pid=Number(readFileSync(pidFile,'utf8'));
  const exited=new Promise(r=>h.once('exit',(code)=>r(code)));
  h.kill('SIGTERM');
  assert.equal(await exited,143);
  assert.throws(()=>process.kill(pid,0),/ESRCH/);
  assert.ok(!existsSync(marker),'an interrupted session must not resolve as a result');
  }finally{try{if(pid)process.kill(pid,'SIGKILL')}catch{};rmSync(dir,{recursive:true,force:true})}
});

test('optimization and adaptive groups have controlled dry-run matrices',()=>withTemp(dir=>{
 const {source,sha}=ticketflowSource(dir);
 const base=[runner,'--agent','claude','--model','benchmark-test-model','--org','example-benchmark-org','--ticketflow-source',source,'--ticketflow-sha',sha,'--repeats','1'];
 const run=(group,extra=[])=>spawnSync(process.execPath,[...base,'--group',group,'--out',join(dir,group+'.jsonl'),...extra],{cwd:root,encoding:'utf8',env,timeout:30000});
 const opt=run('optimization',['--scenarios','B1']);assert.equal(opt.status,0,opt.stderr);assert.match(opt.stdout,/PLAN B1\|ticketflow\|1/);assert.match(opt.stdout,/PLAN B1\|ticketflow-advanced\|1/);
 const adapt=run('adaptive');assert.equal(adapt.status,0,adapt.stderr);assert.match(adapt.stdout,/PLAN B7\|ticketflow-adaptive\|1/);assert.doesNotMatch(adapt.stdout,/PLAN B1/);
 assert.equal(run('adaptive',['--scenarios','B1']).status,2);
 const p=run('practices',['--scenarios','P1,P6']);assert.equal(p.status,0,p.stderr);assert.match(p.stdout,/PLAN P1\|ticketflow\|1/);assert.match(p.stdout,/PLAN P6\|ticketflow\|1/);assert.match(p.stdout,/PLAN P1\|ticketflow-practices\|1/);assert.match(p.stdout,/PLAN P6\|ticketflow-practices\|1/);assert.equal(run('primary',['--scenarios','P1']).status,2);
}));
