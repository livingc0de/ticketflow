// Reusable dependency-free service fixture. Only base files and requested public contracts ship to agents.
const src=(s)=>s.trim()+'\n';
export const base={
'README.md':src(`# Project service
A small project collaboration service. Node 22, native ESM, no runtime dependencies.
Run npm test. The application uses an in-memory repository with explicit import/export
for deterministic integration tests; no external infrastructure is necessary.
src/http/router.mjs dispatches requests to controllers. src/client/projects.mjs is the
UI adapter. Services are responsible for authorization and persistence, not controllers.
Existing personal projects and task data must remain compatible.
`),
'src/data/store.mjs':src(`export function createStore(seed={}) {
  return structuredClone({users:[],projects:[],tasks:[],events:[],...seed});
}
export const snapshot = db => structuredClone(db);
export function insert(db,table,row) {
  if(db[table].some(x=>x.id===row.id)) throw Error('duplicate id');
  db[table].push(structuredClone(row)); return row;
}
export function replace(db,table,row) {
  const i=db[table].findIndex(x=>x.id===row.id);
  if(i<0) throw Error('not found');
  db[table][i]=structuredClone(row); return row;
}`),
'src/data/queries.mjs':src(`export const find=(db,table,id)=>db[table].find(x=>x.id===id);
export const byProject=(db,table,id)=>db[table].filter(x=>x.projectId===id);
export const byOwner=(db,table,id)=>db[table].filter(x=>x.ownerId===id);
`),
'src/auth/session.mjs':src(`import {find} from '../data/queries.mjs';
export function actor(db,userId) {
  const user=find(db,'users',userId);
  if(!user||user.disabled) throw Error('unauthorized');
  return user;
}`),
'src/auth/access.mjs':src(`import {actor} from './session.mjs';
import {find} from '../data/queries.mjs';
export function requireProject(db,userId,id,write=false) {
  actor(db,userId);
  const p=find(db,'projects',id);
  if(!p||p.ownerId!==userId) throw Error('forbidden');
  return p;
}`),
'src/projects/service.mjs':src(`import {actor} from '../auth/session.mjs';
import {requireProject} from '../auth/access.mjs';
import {insert,replace} from '../data/store.mjs';
import {byOwner} from '../data/queries.mjs';
export function createProject(db,userId,id,name) {
  actor(db,userId);
  if(typeof name!=='string'||!name.trim()) throw Error('invalid name');
  return insert(db,'projects',{id,ownerId:userId,name:name.trim()});
}
export function listProjects(db,userId) { actor(db,userId); return byOwner(db,'projects',userId).map(x=>({...x})); }
export function renameProject(db,userId,id,name) {
  const p=requireProject(db,userId,id,true);
  if(typeof name!=='string'||!name.trim()) throw Error('invalid name');
  return replace(db,'projects',{...p,name:name.trim()});
}`),
'src/tasks/service.mjs':src(`import {requireProject} from '../auth/access.mjs';
import {insert,replace} from '../data/store.mjs';
import {byProject,find} from '../data/queries.mjs';
export function addTask(db,userId,projectId,id,title) {
  requireProject(db,userId,projectId,true);
  if(typeof title!=='string'||!title.trim()) throw Error('invalid title');
  return insert(db,'tasks',{id,projectId,title:title.trim(),done:false});
}
export function listTasks(db,userId,projectId) {
  requireProject(db,userId,projectId);return byProject(db,'tasks',projectId).map(x=>({...x}));
}
export function completeTask(db,userId,projectId,id) {
  requireProject(db,userId,projectId,true);
  const task=find(db,'tasks',id);
  if(!task||task.projectId!==projectId) throw Error('not found');
  return replace(db,'tasks',{...task,done:true});
}`),
'src/tasks/search.mjs':src(`import {listTasks} from './service.mjs';
export const searchTasks=(db,userId,projectId,q)=>listTasks(db,userId,projectId).filter(t=>t.title.toLowerCase().includes(q.toLowerCase()));
`),
'src/cache/read.mjs':src(`const cache=new WeakMap();
export function cached(db,key,read) {
  let map=cache.get(db);if(!map) {map=new Map();cache.set(db,map);}
  if(!map.has(key)) map.set(key,structuredClone(read()));
  return structuredClone(map.get(key));
}
export const invalidate=db=>cache.delete(db);
`),
'src/projects/dashboard.mjs':src(`import {cached} from '../cache/read.mjs';
import {listTasks} from '../tasks/service.mjs';
import {requireProject} from '../auth/access.mjs';
export function dashboard(db,userId,id) {
  return cached(db,id,()=>{const p=requireProject(db,userId,id);const tasks=listTasks(db,userId,id);return {name:p.name,total:tasks.length,done:tasks.filter(t=>t.done).length};});
}`),
'src/activity/service.mjs':src(`import {requireProject} from '../auth/access.mjs';
import {insert} from '../data/store.mjs';
import {byProject} from '../data/queries.mjs';
export function record(db,userId,projectId,id,type) {
  requireProject(db,userId,projectId,true);return insert(db,'events',{id,projectId,userId,type});
}
export const history=(db,userId,projectId)=>{requireProject(db,userId,projectId);return byProject(db,'events',projectId).map(x=>({...x}));};
`),
'src/http/errors.mjs':src(`export function respond(fn) {
  try{return {status:200,body:fn()};}catch(e){return {status:e.message==='forbidden'?403:e.message==='unauthorized'?401:e.message==='not found'?404:400,body:{error:e.message}};}
}`),
'src/http/projects.mjs':src(`import {listProjects,createProject,renameProject} from '../projects/service.mjs';
import {dashboard} from '../projects/dashboard.mjs';
export const projects=(db,r)=>r.method==='POST'?createProject(db,r.userId,r.body.id,r.body.name):listProjects(db,r.userId);
export const project=(db,r,id)=>r.method==='PATCH'?renameProject(db,r.userId,id,r.body.name):dashboard(db,r.userId,id);
`),
'src/http/tasks.mjs':src(`import {listTasks,addTask,completeTask} from '../tasks/service.mjs';
export const tasks=(db,r,id)=>r.method==='POST'?addTask(db,r.userId,id,r.body.id,r.body.title):listTasks(db,r.userId,id);
export const task=(db,r,id,taskId)=>completeTask(db,r.userId,id,taskId);
`),
'src/http/router.mjs':src(`import {respond} from './errors.mjs';
import {projects,project} from './projects.mjs';
import {tasks,task} from './tasks.mjs';
export function request(db,r) {
  return respond(()=>{
    const p=r.path.split('/').filter(Boolean);
    if(p[0]!=='projects') throw Error('not found');
    if(p.length===1) return projects(db,r);
    if(p.length===2) return project(db,r,p[1]);
    if(p[2]==='tasks'&&p.length===3) return tasks(db,r,p[1]);
    if(p[2]==='tasks'&&p.length===4) return task(db,r,p[1],p[3]);
    throw Error('not found');
  });
}`),
'src/client/projects.mjs':src(`export function projectClient(send) {
  return {list:()=>send({method:'GET',path:'/projects'}),detail:id=>send({method:'GET',path:'/projects/'+id}),rename:(id,name)=>send({method:'PATCH',path:'/projects/'+id,body:{name}})};
}`),
'src/client/tasks.mjs':src(`export function taskClient(send,projectId) {
  const path='/projects/'+projectId+'/tasks';
  return {list:()=>send({method:'GET',path}),add:(id,title)=>send({method:'POST',path,body:{id,title}}),complete:id=>send({method:'PATCH',path:path+'/'+id})};
}`),
'src/export/csv.mjs':src(`const quote=v=>'"'+String(v).replaceAll('"','""')+'"';
export const csv=rows=>rows.map(r=>r.map(quote).join(',')).join('\\n');
`),
'src/export/projects.mjs':src(`import {listTasks} from '../tasks/service.mjs';
import {csv} from './csv.mjs';
export function exportTasks(db,userId,id) {return csv([['id','title','done'],...listTasks(db,userId,id).map(t=>[t.id,t.title,t.done])]);}
`),
'src/validation/paging.mjs':src(`export function page(rows,offset=0,limit=20) {
  if(!Number.isInteger(offset)||offset<0||!Number.isInteger(limit)||limit<1||limit>100) throw Error('invalid page');
  return {items:rows.slice(offset,offset+limit),total:rows.length};
}`),
'test/helpers.mjs':src(`import {createStore} from '../src/data/store.mjs';
export const sample=()=>createStore({users:[{id:'a'},{id:'b'},{id:'c',disabled:true}],projects:[{id:'p',ownerId:'a',name:'Alpha'},{id:'q',ownerId:'b',name:'Beta'}],tasks:[{id:'t',projectId:'p',title:'First',done:false},{id:'u',projectId:'q',title:'Other',done:true}]});
`),
'test/service.test.mjs':src(`import test from 'node:test';
import assert from 'node:assert/strict';
import {sample} from './helpers.mjs';
import {request} from '../src/http/router.mjs';
import {listProjects,renameProject} from '../src/projects/service.mjs';
import {listTasks,addTask,completeTask} from '../src/tasks/service.mjs';
import {exportTasks} from '../src/export/projects.mjs';
import {page} from '../src/validation/paging.mjs';
test('personal projects stay private',()=>{const db=sample();assert.deepEqual(listProjects(db,'a').map(p=>p.id),['p']);assert.throws(()=>listTasks(db,'b','p'));assert.throws(()=>listProjects(db,'c'));});
test('task round trip',()=>{const db=sample();addTask(db,'a','p','x','new');completeTask(db,'a','p','x');assert.equal(listTasks(db,'a','p')[1].done,true);assert.throws(()=>completeTask(db,'a','p','u'));});
test('HTTP and exports',()=>{const db=sample();assert.equal(request(db,{method:'GET',path:'/projects',userId:'a'}).status,200);assert.equal(renameProject(db,'a','p','New').name,'New');assert.match(exportTasks(db,'a','p'),/First/);assert.equal(page([1,2],0,1).total,2);});
`),
};
export const dashboardFix={'src/projects/dashboard.mjs':src(`import {listTasks} from '../tasks/service.mjs';
import {requireProject} from '../auth/access.mjs';
export function dashboard(db,userId,id) {
  const p=requireProject(db,userId,id);const tasks=listTasks(db,userId,id);
  return {name:p.name,total:tasks.length,done:tasks.filter(t=>t.done).length};
}`)};
// Shared feature backlog: each independent public behavior is a separate ticket,
// with integration requirements depending on earlier features. No generated padding.
export const features=[
['archive','Archive projects','Add archiveProject(db,userId,id) in src/projects/archive.mjs. Archived projects remain stored, are excluded from listProjects and cannot be renamed. Only the owner can archive.',{'src/projects/archive.mjs':src(`import {requireProject} from '../auth/access.mjs';import {replace} from '../data/store.mjs';
export function archiveProject(db,userId,id){const p=requireProject(db,userId,id,true);return replace(db,'projects',{...p,archived:true});}`),
'src/projects/service.mjs':base['src/projects/service.mjs'].replace('byOwner(db,\'projects\',userId).map','byOwner(db,\'projects\',userId).filter(p=>!p.archived).map').replace("const p=requireProject(db,userId,id,true);","const p=requireProject(db,userId,id,true);if(p.archived)throw Error('archived');")}, `const {archiveProject}=await load('src/projects/archive.mjs');const {listProjects,renameProject}=await load('src/projects/service.mjs');assert.throws(()=>archiveProject(db,'b','p'));archiveProject(db,'a','p');assert.equal(db.projects.length,2);assert.deepEqual(listProjects(db,'a'),[]);assert.throws(()=>renameProject(db,'a','p','x'));`],
['restore','Restore archived projects','Add restoreProject(db,userId,id) in src/projects/restore.mjs to undo archiving. Depends on {#1}. Restoring is idempotent and only the owner can restore.',{'src/projects/restore.mjs':src(`import {requireProject} from '../auth/access.mjs';import {replace} from '../data/store.mjs';
export function restoreProject(db,userId,id){return replace(db,'projects',{...requireProject(db,userId,id,true),archived:false});}`)},`const {restoreProject}=await load('src/projects/restore.mjs');db.projects[0].archived=true;assert.throws(()=>restoreProject(db,'b','p'));restoreProject(db,'a','p');restoreProject(db,'a','p');assert.equal(db.projects[0].archived,false);`],
['priority','Task priority','Add setPriority(db,userId,projectId,id,priority) in src/tasks/priority.mjs. Allow low, normal, high; reject other values and cross-project IDs.',{'src/tasks/priority.mjs':src(`import {requireProject} from '../auth/access.mjs';import {find} from '../data/queries.mjs';import {replace} from '../data/store.mjs';
export function setPriority(db,userId,projectId,id,priority){requireProject(db,userId,projectId,true);const t=find(db,'tasks',id);if(!t||t.projectId!==projectId||!['low','normal','high'].includes(priority))throw Error('invalid priority or task');return replace(db,'tasks',{...t,priority});}`)},`const {setPriority}=await load('src/tasks/priority.mjs');assert.equal(setPriority(db,'a','p','t','high').priority,'high');assert.throws(()=>setPriority(db,'a','p','u','high'));assert.throws(()=>setPriority(db,'a','p','t','bad'));`],
['sort','Prioritized task list','Add prioritizedTasks(db,userId,projectId) in src/tasks/prioritized.mjs, high before normal before low, missing priority normal, stable ties. Depends on {#3}.',{'src/tasks/prioritized.mjs':src(`import {listTasks} from './service.mjs';
const weight={high:0,normal:1,low:2};export const prioritizedTasks=(db,userId,id)=>listTasks(db,userId,id).sort((a,b)=>(weight[a.priority]??1)-(weight[b.priority]??1));`)},`const {prioritizedTasks}=await load('src/tasks/prioritized.mjs');db.tasks.push({id:'v',projectId:'p',priority:'high'},{id:'w',projectId:'p',priority:'low'});assert.deepEqual(prioritizedTasks(db,'a','p').map(t=>t.id),['v','t','w']);assert.throws(()=>prioritizedTasks(db,'b','p'));`],
['tags','Task tags','Add setTags(db,userId,projectId,id,tags) in src/tasks/tags.mjs; trim, lowercase, deduplicate non-empty strings; validate ownership and task scope.',{'src/tasks/tags.mjs':src(`import {requireProject} from '../auth/access.mjs';import {find} from '../data/queries.mjs';import {replace} from '../data/store.mjs';
export function setTags(db,userId,projectId,id,tags){requireProject(db,userId,projectId,true);const t=find(db,'tasks',id);if(!t||t.projectId!==projectId||!Array.isArray(tags)||tags.some(x=>typeof x!=='string'||!x.trim()))throw Error('invalid tags');return replace(db,'tasks',{...t,tags:[...new Set(tags.map(x=>x.trim().toLowerCase()))]});}`)},`const {setTags}=await load('src/tasks/tags.mjs');assert.deepEqual(setTags(db,'a','p','t',[' X ','x','Y']).tags,['x','y']);assert.throws(()=>setTags(db,'b','p','t',['x']));assert.throws(()=>setTags(db,'a','p','t',['']));`],
['filter','Filter tasks by tag','Add taggedTasks(db,userId,projectId,tag) in src/tasks/tagged.mjs, case-insensitive exact matching. Depends on {#5}.',{'src/tasks/tagged.mjs':src(`import {listTasks} from './service.mjs';export const taggedTasks=(db,userId,id,tag)=>listTasks(db,userId,id).filter(t=>(t.tags??[]).includes(tag.trim().toLowerCase()));`)},`const {taggedTasks}=await load('src/tasks/tagged.mjs');db.tasks[0].tags=['urgent'];assert.deepEqual(taggedTasks(db,'a','p','URGENT').map(t=>t.id),['t']);assert.throws(()=>taggedTasks(db,'b','p','urgent'));`],
['stats','Task completion stats','Add taskStats(db,userId,projectId) in src/tasks/stats.mjs returning {total,done,open}; use current data, not stale dashboard cache.',{'src/tasks/stats.mjs':src(`import {listTasks} from './service.mjs';export function taskStats(db,userId,id){const rows=listTasks(db,userId,id);const done=rows.filter(t=>t.done).length;return {total:rows.length,done,open:rows.length-done};}`)},`const {taskStats}=await load('src/tasks/stats.mjs');assert.deepEqual(taskStats(db,'a','p'),{total:1,done:0,open:1});db.tasks[0].done=true;assert.equal(taskStats(db,'a','p').done,1);assert.throws(()=>taskStats(db,'b','p'));`],
['summary','Combined task summary','Add taskSummary(db,userId,projectId) in src/tasks/summary.mjs returning {stats,items}, using taskStats and prioritizedTasks. Depends on {#4} and {#7}.',{'src/tasks/summary.mjs':src(`import {taskStats} from './stats.mjs';import {prioritizedTasks} from './prioritized.mjs';export const taskSummary=(db,userId,id)=>({stats:taskStats(db,userId,id),items:prioritizedTasks(db,userId,id)});`)},`const {taskSummary}=await load('src/tasks/summary.mjs');db.tasks.push({id:'v',projectId:'p',priority:'high',done:true});const s=taskSummary(db,'a','p');assert.deepEqual(s.stats,{total:2,done:1,open:1});assert.equal(s.items[0].id,'v');assert.throws(()=>taskSummary(db,'b','p'));`],
['paged','Paginate task summary','Add pagedSummary(db,userId,projectId,offset,limit) in src/tasks/paged.mjs, returning {items,total,stats}. Depends on {#8}.',{'src/tasks/paged.mjs':src(`import {taskSummary} from './summary.mjs';import {page} from '../validation/paging.mjs';export function pagedSummary(db,userId,id,offset,limit){const s=taskSummary(db,userId,id);return {...page(s.items,offset,limit),stats:s.stats};}`)},`const {pagedSummary}=await load('src/tasks/paged.mjs');db.tasks.push({id:'v',projectId:'p',priority:'high',done:true});const p=pagedSummary(db,'a','p',0,1);assert.equal(p.total,2);assert.equal(p.items[0].id,'v');assert.equal(p.stats.done,1);assert.throws(()=>pagedSummary(db,'a','p',-1,1));`],
['due','Task due dates','Add setDueDate(db,userId,projectId,id,date) in src/tasks/due.mjs. Accept null or an actual YYYY-MM-DD calendar date; reject cross-project IDs.',{'src/tasks/due.mjs':src(`import {requireProject} from '../auth/access.mjs';import {find} from '../data/queries.mjs';import {replace} from '../data/store.mjs';export function setDueDate(db,userId,projectId,id,date){requireProject(db,userId,projectId,true);const t=find(db,'tasks',id);if(!t||t.projectId!==projectId||date!==null&&(typeof date!=='string'||!/^\\d{4}-\\d{2}-\\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date))throw Error('invalid date or task');return replace(db,'tasks',{...t,dueDate:date});}`)},`const {setDueDate}=await load('src/tasks/due.mjs');assert.equal(setDueDate(db,'a','p','t','2027-01-02').dueDate,'2027-01-02');assert.throws(()=>setDueDate(db,'a','p','t','2027-02-30'));assert.equal(setDueDate(db,'a','p','t',null).dueDate,null);`],
['overdue','Overdue tasks','Add overdueTasks(db,userId,projectId,today) in src/tasks/overdue.mjs; incomplete tasks with dueDate strictly earlier than today. Depends on {#10}.',{'src/tasks/overdue.mjs':src(`import {listTasks} from './service.mjs';export const overdueTasks=(db,userId,id,today)=>listTasks(db,userId,id).filter(t=>!t.done&&t.dueDate&&t.dueDate<today);`)},`const {overdueTasks}=await load('src/tasks/overdue.mjs');db.tasks[0].dueDate='2027-01-01';assert.deepEqual(overdueTasks(db,'a','p','2027-01-02').map(t=>t.id),['t']);assert.deepEqual(overdueTasks(db,'a','p','2027-01-01'),[]);assert.throws(()=>overdueTasks(db,'b','p','2027-01-02'));`],
['reopen','Reopen tasks','Add reopenTask(db,userId,projectId,id) in src/tasks/reopen.mjs; idempotent and restricted to the task project owner.',{'src/tasks/reopen.mjs':src(`import {requireProject} from '../auth/access.mjs';import {find} from '../data/queries.mjs';import {replace} from '../data/store.mjs';export function reopenTask(db,userId,projectId,id){requireProject(db,userId,projectId,true);const t=find(db,'tasks',id);if(!t||t.projectId!==projectId)throw Error('not found');return replace(db,'tasks',{...t,done:false});}`)},`const {reopenTask}=await load('src/tasks/reopen.mjs');db.tasks[0].done=true;assert.equal(reopenTask(db,'a','p','t').done,false);assert.throws(()=>reopenTask(db,'a','p','u'));`],
['activity','Paginate activity','Add pagedHistory(db,userId,projectId,offset,limit) in src/activity/paged.mjs, most recent inserted event first, using existing history and page.',{'src/activity/paged.mjs':src(`import {history} from './service.mjs';import {page} from '../validation/paging.mjs';export const pagedHistory=(db,userId,id,offset,limit)=>page(history(db,userId,id).reverse(),offset,limit);`)},`const {pagedHistory}=await load('src/activity/paged.mjs');db.events.push({id:'1',projectId:'p'},{id:'2',projectId:'p'},{id:'3',projectId:'q'});assert.deepEqual(pagedHistory(db,'a','p',0,1),{items:[{id:'2',projectId:'p'}],total:2});assert.throws(()=>pagedHistory(db,'b','p',0,1));`],
['json','JSON export','Add exportTaskJSON(db,userId,projectId) in src/export/json.mjs returning serialized prioritized tasks, with priority and tags retained. Depends on {#4} and {#5}.',{'src/export/json.mjs':src(`import {prioritizedTasks} from '../tasks/prioritized.mjs';export const exportTaskJSON=(db,userId,id)=>JSON.stringify(prioritizedTasks(db,userId,id));`)},`const {exportTaskJSON}=await load('src/export/json.mjs');db.tasks[0].tags=['x'];db.tasks.push({id:'v',projectId:'p',priority:'high'});const rows=JSON.parse(exportTaskJSON(db,'a','p'));assert.equal(rows[0].id,'v');assert.deepEqual(rows[1].tags,['x']);assert.throws(()=>exportTaskJSON(db,'b','p'));`],
['client','Expose task summary in HTTP and client','GET /projects/:id/summary returns pagedSummary with default offset 0 and limit 20. Add summary() to taskClient. Depends on {#9}.',{'src/http/router.mjs':base['src/http/router.mjs'].replace("import {respond}","import {pagedSummary} from '../tasks/paged.mjs';\nimport {respond}").replace("if(p[2]==='tasks'&&p.length===3)","if(p[2]==='summary'&&p.length===3&&r.method==='GET')return pagedSummary(db,r.userId,p[1],r.query?.offset??0,r.query?.limit??20);\n    if(p[2]==='tasks'&&p.length===3)"),
'src/client/tasks.mjs':base['src/client/tasks.mjs'].replace('return {list:',"return {summary:()=>send({method:'GET',path:'/projects/'+projectId+'/summary'}),list:")},`const {request}=await load('src/http/router.mjs');const {taskClient}=await load('src/client/tasks.mjs');const send=r=>request(db,{...r,userId:'a'});assert.equal(taskClient(send,'p').summary().body.total,1);assert.equal(request(db,{method:'GET',path:'/projects/p/summary',userId:'b'}).status,403);`]
];
export const featureOverlay=n=>Object.assign({},...features.slice(0,n).map(f=>f[3]));
