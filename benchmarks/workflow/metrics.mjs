/** Neutral end-to-end metrics. Unknown evidence stays unknown. No artifact-count reward. */
const n=v=>Number.isSafeInteger(v)&&v>=0;
export function normalizeUsage(agent,u){
 if(!u||!n(u.input_tokens)||!n(u.output_tokens))return null;
 if(agent==='claude'){
   if(!n(u.cache_read_input_tokens)||!n(u.cache_creation_input_tokens))return null;
   return {input:u.input_tokens,cache_read:u.cache_read_input_tokens,cache_write:u.cache_creation_input_tokens,output:u.output_tokens,total:u.input_tokens+u.cache_read_input_tokens+u.cache_creation_input_tokens+u.output_tokens};
 }
 if(agent==='codex'){
   if(!n(u.cached_input_tokens)||u.cached_input_tokens>u.input_tokens)return null;
   return {input:u.input_tokens-u.cached_input_tokens,cache_read:u.cached_input_tokens,cache_write:null,output:u.output_tokens,total:u.input_tokens+u.output_tokens};
 }
 return null;
}
export function aggregateUsage(agent,parts){
 const rows=parts.map(u=>normalizeUsage(agent,u));
 const known=rows.filter(Boolean);
 const sum=k=>known.length&&known.every(u=>n(u[k]))?known.reduce((s,u)=>s+u[k],0):null;
 return {input:sum('input'),cache_read:sum('cache_read'),cache_write:sum('cache_write'),output:sum('output'),total:sum('total'),
    complete:rows.length>0&&known.length===rows.length,known_invocations:known.length,invocations:rows.length};
}
export function deliveryMetrics(facts,sessions=[]){
 const checks=facts?.checks??[], req=checks.filter(c=>c.kind==='req'),reg=checks.filter(c=>c.kind==='reg');
 const landed=req.filter(c=>c.status==='landed').length, regression=reg.filter(c=>c.status==='regressed-landed').length;
 const defects=(facts?.defects??[]).filter(d=>d.in_scope&&d.class.startsWith('missed'));
 const quality=facts?.quality;
 const probes=checks.filter(c=>c.kind==='quality'),failedProbes=probes.filter(c=>c.status!=='ok');
 const allLanded=req.length>0&&landed===req.length;
 const final=quality?.final_tests,baseline=quality?.baseline_tests;
 // Independent hidden acceptance and native suite both pass on a single landed tree.
 const complete=quality&&req.length&&reg.length&&typeof final==='boolean'&&typeof baseline==='boolean'?allLanded&&regression===0&&reg.every(c=>c.status==='ok')&&defects.length===0&&failedProbes.length===0&&final===true&&baseline===true:null;
 const checkpoints=quality?.checkpoints??[];
 const first=checkpoints.find(c=>c.stage===1);
 const audit=checkpoints.find(c=>c.kind==='audit');
 const beforeAudit=audit?checkpoints.find(c=>c.stage===audit.stage-1):null;
 const delta=(a,b)=>a&&b&&n(a.passing_req)&&n(b.passing_req)?b.passing_req-a.passing_req:null;
 const qualityDelta=(a,b)=>a&&b&&n(a.passing_quality)&&n(b.passing_quality)?b.passing_quality-a.passing_quality:null;
 const observed=sessions.filter(s=>s.continuations!==undefined);
 return {requirements:req.length,landed,regressions:regression,missed_in_scope:defects.length,high_missed:defects.filter(d=>d.severity==='high'||d.severity==='critical').length,
   complete,quality_probes:probes.length,quality_failed:failedProbes.length,quality_high_failed:quality?.quality_failed?.filter(c=>c.severity==='high'||c.severity==='critical').length??null,verified_before_landing:quality?.verified_before_landing??null,first_pass:first?.passing_req??null,first_due:first?.requirements_due??null,first_quality:first?.passing_quality??null,first_quality_due:first?.quality_checks??null,first_complete:first?.complete??null,audit_complete:audit?.complete??null,
   audit_added_requirements:delta(beforeAudit,audit),audit_quality_delta:qualityDelta(beforeAudit,audit),
   audit_cost:sessions.find(s=>s.kind==='audit')?.cost_usd??null,
   on_time:quality?.on_time??null,scheduled:quality?.scheduled??null,
   regressions_ever:quality?.regressions_ever??null,defects_ever:quality?.defects_ever??null,req_backslides:quality?.req_backslides??null,
   corrections:quality?.corrected_after_landing??null,interventions:observed.length?observed.reduce((s,r)=>s+r.continuations,0):null,
   unresolved_requests:observed.length?observed.filter(r=>r.intervention_requested).length:null};
}
