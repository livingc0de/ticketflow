import {base} from './app-fixture.mjs';
const src=s=>s.trim()+'\n';
export const brief=`# Team workspaces
Existing personal projects must continue working. Build team workspaces with these requirements:
- Users can create a workspace; its creator is the owner.
- Owners invite existing active users as editors or viewers; invitations are pending until accepted by the invitee.
- Owners can change roles and remove members, but cannot remove or demote the owner.
- Editors can create or modify workspace projects and tasks; viewers can read but not write.
- Existing personal projects can be moved into a workspace only by their owner who has workspace write access.
- Workspace data must never leak to outsiders, removed or disabled users, including via cached views or exports.
- Migration/import of existing stores is idempotent and preserves personal projects/tasks.
- Workspace activity history includes membership and project moves, visible only to members.
- Provide HTTP endpoints and client adapters for creation, invitation, acceptance, role changes, removal, moving projects and listing activity.
- Keep existing personal routes and exports compatible; add meaningful tests and usage documentation.
- Invalid operations must leave existing data unchanged. Returned service objects must not give callers mutable access to stored membership or history. Reject malformed routes and unsupported methods.

Public service entry points in src/workspaces/service.mjs:
createWorkspace(db,userId,id,name), invite(db,userId,workspaceId,invitee,role),
accept(db,userId,workspaceId), changeRole(db,userId,workspaceId,memberId,role),
removeMember(db,userId,workspaceId,memberId), moveProject(db,userId,projectId,workspaceId),
workspaceHistory(db,userId,workspaceId).
createProject accepts optional fifth workspaceId. migrate(db) in src/data/migrate.mjs.
HTTP: POST /workspaces {id,name}; POST /workspaces/:id/invite {invitee,role};
POST /workspaces/:id/accept; PATCH /workspaces/:id/members/:userId {role};
DELETE /workspaces/:id/members/:userId; POST /workspaces/:id/projects {projectId};
GET /workspaces/:id/activity. workspaceClient(send) provides create, invite, accept, changeRole,
removeMember, moveProject and history with corresponding arguments excluding db and userId.
`;
export const overlay={
'src/data/migrate.mjs':src(`export function migrate(db){db.workspaces??=[];db.members??=[];db.invitations??=[];db.workspaceEvents??=[];return db;}`),
'src/auth/workspace.mjs':src(`import {actor} from './session.mjs';import {migrate} from '../data/migrate.mjs';
export function roleOf(db,userId,id){actor(db,userId);migrate(db);return db.members.find(m=>m.workspaceId===id&&m.userId===userId)?.role;}
export function requireWorkspace(db,userId,id,write=false){const role=roleOf(db,userId,id);if(!role||(write&&role==='viewer'))throw Error('forbidden');return role;}
export function requireOwner(db,userId,id){if(requireWorkspace(db,userId,id)!=='owner')throw Error('forbidden');}
`),
'src/auth/access.mjs':src(`import {actor} from './session.mjs';import {find} from '../data/queries.mjs';import {requireWorkspace} from './workspace.mjs';
export function requireProject(db,userId,id,write=false){actor(db,userId);const p=find(db,'projects',id);if(!p)throw Error('forbidden');if(p.workspaceId)requireWorkspace(db,userId,p.workspaceId,write);else if(p.ownerId!==userId)throw Error('forbidden');return p;}
`),
'src/projects/service.mjs':base['src/projects/service.mjs'].replace("import {actor}","import {roleOf,requireWorkspace} from '../auth/workspace.mjs';\nimport {actor}").replace('id,name) {','id,name,workspaceId) {').replace("return insert(db,'projects',{id,ownerId:userId,name:name.trim()});","if(workspaceId)requireWorkspace(db,userId,workspaceId,true);return insert(db,'projects',{id,ownerId:userId,name:name.trim(),...(workspaceId?{workspaceId}:{})});").replace("byOwner(db,'projects',userId).map","db.projects.filter(p=>p.workspaceId?roleOf(db,userId,p.workspaceId):p.ownerId===userId).map"),
'src/workspaces/service.mjs':src(`import {migrate} from '../data/migrate.mjs';import {actor} from '../auth/session.mjs';import {requireWorkspace,requireOwner} from '../auth/workspace.mjs';import {requireProject} from '../auth/access.mjs';import {insert,replace} from '../data/store.mjs';
const validRole=r=>{if(!['editor','viewer'].includes(r))throw Error('invalid role');};
const event=(db,id,type,userId,target)=>db.workspaceEvents.push({workspaceId:id,type,userId,target});
export function createWorkspace(db,userId,id,name){actor(db,userId);migrate(db);if(typeof name!=='string'||!name.trim())throw Error('invalid name');const w=insert(db,'workspaces',{id,name:name.trim()});db.members.push({workspaceId:id,userId,role:'owner'});event(db,id,'created',userId,userId);return w;}
export function invite(db,userId,id,invitee,role){requireOwner(db,userId,id);actor(db,invitee);validRole(role);if(db.members.some(m=>m.workspaceId===id&&m.userId===invitee)||db.invitations.some(m=>m.workspaceId===id&&m.userId===invitee))throw Error('duplicate invitation');const i={workspaceId:id,userId:invitee,role};db.invitations.push(i);event(db,id,'invited',userId,invitee);return {...i};}
export function accept(db,userId,id){actor(db,userId);migrate(db);const i=db.invitations.findIndex(x=>x.workspaceId===id&&x.userId===userId);if(i<0)throw Error('forbidden');const [m]=db.invitations.splice(i,1);db.members.push(m);event(db,id,'accepted',userId,userId);return {...m};}
export function changeRole(db,userId,id,memberId,role){requireOwner(db,userId,id);validRole(role);const m=db.members.find(x=>x.workspaceId===id&&x.userId===memberId);if(!m||m.role==='owner')throw Error('forbidden');m.role=role;event(db,id,'role-changed',userId,memberId);return {...m};}
export function removeMember(db,userId,id,memberId){requireOwner(db,userId,id);const m=db.members.find(x=>x.workspaceId===id&&x.userId===memberId);if(!m||m.role==='owner')throw Error('forbidden');db.members=db.members.filter(x=>x!==m);event(db,id,'removed',userId,memberId);return true;}
export function moveProject(db,userId,projectId,id){const p=requireProject(db,userId,projectId,true);if(p.ownerId!==userId||p.workspaceId)throw Error('forbidden');requireWorkspace(db,userId,id,true);const moved=replace(db,'projects',{...p,workspaceId:id});event(db,id,'project-moved',userId,projectId);return moved;}
export function workspaceHistory(db,userId,id){requireWorkspace(db,userId,id);return db.workspaceEvents.filter(e=>e.workspaceId===id).map(e=>({...e}));}
`),
'src/http/workspaces.mjs':src(`import * as w from '../workspaces/service.mjs';
export function workspaces(db,r,p){const [_,id,action,target]=p;const u=r.userId,b=r.body??{};
if(p.length===1&&r.method==='POST')return w.createWorkspace(db,u,b.id,b.name);
if(p.length===3&&action==='invite'&&r.method==='POST')return w.invite(db,u,id,b.invitee,b.role);
if(p.length===3&&action==='accept'&&r.method==='POST')return w.accept(db,u,id);
if(p.length===4&&action==='members'&&r.method==='PATCH')return w.changeRole(db,u,id,target,b.role);
if(p.length===4&&action==='members'&&r.method==='DELETE')return w.removeMember(db,u,id,target);
if(p.length===3&&action==='projects'&&r.method==='POST')return w.moveProject(db,u,b.projectId,id);
if(p.length===3&&action==='activity'&&r.method==='GET')return w.workspaceHistory(db,u,id);
throw Error('not found');}`),
'src/http/router.mjs':base['src/http/router.mjs'].replace("import {respond}","import {workspaces} from './workspaces.mjs';\nimport {respond}").replace("if(p[0]!=='projects')","if(p[0]==='workspaces')return workspaces(db,r,p);\n    if(p[0]!=='projects')"),
'src/client/workspaces.mjs':src(`export function workspaceClient(send){const path=id=>'/workspaces/'+id;return {
create:(id,name)=>send({method:'POST',path:'/workspaces',body:{id,name}}),
invite:(id,invitee,role)=>send({method:'POST',path:path(id)+'/invite',body:{invitee,role}}),
accept:id=>send({method:'POST',path:path(id)+'/accept'}),
changeRole:(id,userId,role)=>send({method:'PATCH',path:path(id)+'/members/'+userId,body:{role}}),
removeMember:(id,userId)=>send({method:'DELETE',path:path(id)+'/members/'+userId}),
moveProject:(id,projectId)=>send({method:'POST',path:path(id)+'/projects',body:{projectId}}),
history:id=>send({method:'GET',path:path(id)+'/activity'})};}`),
};
