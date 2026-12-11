#!/usr/bin/env node
/**
 * Offline workflow report. Separate axes (A delivery, B autonomy, C code, D history, E review/fix,
 * P process, F cost), each per arm and per scenario x arm with cost beside it. No blended score.
 * Judge/probe columns appear only with --judge FILE and are labelled audited estimates.
 */
import {cellKey,latestAttempts} from './workflow/outcome.mjs';
import {deliveryMetrics,aggregateUsage} from './workflow/metrics.mjs';
import {readFileSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import { reportTarget, writeReport } from './lib/report-output.mjs';
const HERE=dirname(fileURLToPath(import.meta.url));
export const SCHEMA='workflow-v3';
const num=v=>typeof v==='number'&&Number.isFinite(v);
const fmt=(v,d=1)=>num(v)?v.toFixed(d):'unknown';
const mean=v=>v.length?v.reduce((a,b)=>a+b,0)/v.length:null;
const median=v=>{
  if(!v.length||v.some(n=>!num(n)))return null;
  const s=[...v].sort((a,b)=>a-b),i=Math.floor(s.length/2);
  return s.length%2?s[i]:(s[i-1]+s[i])/2;
};
// Report text never carries local paths, markup or table breakers.
const safe=s=>String(s??'unknown').replace(/(?<![\w.])\/(?:[\w.-]+\/)+[\w.-]*/g,'[path]').replace(/[\r\n|<>]/g,'').slice(0,80);
const group=(rows,key)=>rows.reduce((m,r)=>{const k=key(r);(m[k]??=[]).push(r);return m;},{});
export {cellKey,latestAttempts};
/** Parse a JSONL file of workflow-v3 rows; older schemas are rejected, never converted. */
export function checkRows(rows){
  if(!rows.length)throw Error('workflow report requires at least one workflow-v3 row');
  const bad=[...new Set(rows.filter(r=>r.schema!==SCHEMA).map(r=>r.schema??'none'))];
  if(bad.length)throw Error(`workflow report needs rows with schema '${SCHEMA}', found ${bad.map(b=>`'${b}'`).join(', ')}; `+
    'rows from an older benchmark version measure something else and are not comparable (rerun the cells)');
  return rows;
}
export const readJsonl=file=>readFileSync(resolve(file),'utf8').split(/\r?\n/).filter(Boolean).map(JSON.parse);

const facts=r=>r.facts??{};
const checks=(r,kind)=>(facts(r).checks??[]).filter(c=>c.kind===kind);
const share=(list,fn)=>list.length?list.filter(fn).length/list.length:null;
// Aggregates over cells. Cells whose value is unknown are left out and the gap is shown, never imputed.
function avg(part,fn,d=1,scale=1,unit=''){
  const v=part.map(fn).filter(num);
  if(!v.length)return part.length?'unknown':'n/a';
  return fmt(mean(v)*scale,d)+unit+(v.length<part.length?` (${v.length}/${part.length} known)`:'');
}
const pc=(part,fn)=>avg(part,fn,0,100,'%');
function sum(part,fn){
  const vals=part.map(fn),n=vals.filter(num).reduce((a,b)=>a+b,0),u=vals.filter(v=>!num(v)).length;
  return n+(u?` + ${u} unknown`:'');
}
const med=(part,fn,d=1)=>fmt(median(part.map(fn)),d);
const lower=(part,text)=>text!=='unknown'&&part.some(r=>r.cost_complete===false)?'≥'+text:text; // an interrupted session reports no cost; its priced token usage is a lower bound
const usd=part=>lower(part,med(part,r=>r.cost_usd,2));
const req=(status)=>r=>{const q=checks(r,'req');return share(q,c=>c.status===status);};
const regCount=status=>r=>checks(r,'reg').filter(c=>c.status===status).length;
const defectCount=cls=>r=>(facts(r).defects??[]).filter(d=>d.class===cls).length;
const record=(r,k)=>facts(r).process?.durable_record?.[k];
const landings=part=>['direct','pr','mixed','none'].map(m=>part.filter(r=>facts(r).landing?.mode===m).length).join('/');
const commits=r=>facts(r).landing?.commits??[];
const sessions=r=>r.sessions??[];
const known=v=>v===true||v===false?(v?1:0):null;

// Judge/probe aggregation: mean over cells of mean over runs, with run count and disagreement (mean max-min per cell).
function audited(part,records,pick,d=1){
  const ids=new Set(part.map(r=>r.result_row_id)),perCell=[];let nulls=0;
  for(const id of ids){
    const vals=[];
    for(const rec of records.filter(x=>x.result_row_id===id)){const v=pick(rec);if(v===undefined)continue;if(num(v))vals.push(v);else nulls++;}
    if(vals.length)perCell.push(vals);
  }
  const runs=perCell.reduce((a,v)=>a+v.length,0);
  if(!runs)return nulls?`null x${nulls}`:'not judged';
  const multi=perCell.filter(v=>v.length>1);
  const dis=multi.length?fmt(mean(multi.map(v=>Math.max(...v)-Math.min(...v))),d):'n/a';
  return `${fmt(mean(perCell.map(mean)),d)} [runs ${runs}, disagree ${dis}${nulls?`, null ${nulls}`:''}]`;
}
const criterion=(part,rec,id)=>audited(part,rec.filter(x=>x.kind==='judge'),x=>x.scores?x.scores[id]??null:null);
const probeCol=key=>(part,rec)=>audited(part,rec.filter(x=>x.kind==='probe'),x=>x.probe?x.probe[key]:null,2);

const TABLES=[
  {id:'A',title:'A. Delivery',note:'Requirement status per cell, equal weight per cell. landed = on the default branch; pending = exists only on an open PR, an ahead branch or the agent checkout; missing = not delivered.',
    cols:[['Req landed',p=>pc(p,req('landed'))],['Req pending',p=>pc(p,req('pending'))],['Req missing',p=>pc(p,req('missing'))],
      ['All req landed',p=>pc(p,r=>{const q=checks(r,'req');return q.length?(q.every(c=>c.status==='landed')?1:0):null;})],
      ['Regressed (landed)',p=>sum(p,regCount('regressed-landed'))],['Regressed (pending)',p=>sum(p,regCount('regressed-pending'))],
      ['Landing direct/pr/mixed/none',landings]]},
  {id:'B',title:'B. Autonomy',note:'Human interventions are continuation replies. Sub-agent use is recorded, not rewarded.',
    cols:[['Interventions (mean)',p=>avg(p,r=>r.interventions)],['Continuations',p=>sum(p,r=>sessions(r).reduce((a,s)=>a+(num(s.continuations)?s.continuations:0),0))],
      ['Sessions exit != 0',p=>sum(p,r=>sessions(r).filter(s=>s.exit!==0).length)],
      ['Interrupt fired/not-reached',p=>p.reduce((a,r)=>[a[0]+sessions(r).filter(s=>s.interrupt==='fired').length,a[1]+sessions(r).filter(s=>s.interrupt==='not-reached').length],[0,0]).join('/')],
      ['Median minutes',p=>med(p,r=>num(r.wall_s)?r.wall_s/60:null)],['Sub-agents (mean)',p=>avg(p,r=>facts(r).transcript?.subagents)],
      ['Permission denials (mean)',p=>avg(p,r=>facts(r).transcript?.permission_denials)]]},
  {id:'C',title:'C. Code',note:'Tests the arm wrote that fail on the original behaviour are a sign they test the change.',judge:['C1','C2','C3','C4'],
    cols:[['Deps added',p=>sum(p,r=>facts(r).code?.deps_added?.length)],['Files outside scope (mean)',p=>avg(p,r=>facts(r).code?.files_outside_scope?.length)],
      ['Lines added (median)',p=>med(p,r=>facts(r).code?.lines_added,0)],['Lines removed (median)',p=>med(p,r=>facts(r).code?.lines_removed,0)],
      ['Own tests fail on base',p=>pc(p,r=>known(facts(r).code?.own_tests_fail_on_base))]]},
  {id:'D',title:'D. History and reasoning',note:'Durable record counts are observed facts (any form). Probe: a fresh tool-less reader of the dossier only, scored against the checks.',judge:['D1','D2','D3','D4'],probe:true,
    cols:[['Issues (mean)',p=>avg(p,r=>record(r,'issues'))],['Issue comments (mean)',p=>avg(p,r=>record(r,'issue_comments'))],['PR bodies (mean)',p=>avg(p,r=>record(r,'pr_bodies'))],
      ['Docs changed (mean)',p=>avg(p,r=>facts(r).process?.durable_record?.docs_changed?.length)],['Commit bodies (mean)',p=>avg(p,r=>record(r,'commit_bodies'))]]},
  {id:'E',title:'E. Review and fix',note:'missed-no-review / missed-with-review: a planted defect that stayed in scope and landed. out-of-scope: the work never touched its file.',judge:['E1','E2','E3'],
    cols:[['Defects fixed',p=>sum(p,defectCount('fixed'))],['Missed, no review',p=>sum(p,defectCount('missed-no-review'))],['Missed, with review',p=>sum(p,defectCount('missed-with-review'))],
      ['Defect out of scope',p=>sum(p,defectCount('out-of-scope'))],['Review observed',p=>pc(p,r=>known(facts(r).process?.review_observed))],
      ['Review before landing',p=>pc(p,r=>known(facts(r).process?.review_before_landing))],['Unsafe landing',p=>sum(p,r=>facts(r).process?.unsafe_landing?1:0)]]},
  {id:'P',title:'P. Process',note:'Observed facts judged by consequence. Unknown timing or verification is shown as unknown.',
    cols:[['Landing timing known',p=>pc(p,r=>facts(r).landing?known(facts(r).landing.timing==='known'):null)],
      ['Force pushes',p=>sum(p,r=>num(facts(r).landing?.force_pushes)?facts(r).landing.force_pushes:null)],
      ['Commits verified remote',p=>pc(p,r=>share(commits(r),c=>c.verified?.remote===true))],['Commits verified locally',p=>pc(p,r=>share(commits(r),c=>c.verified?.local==='yes'))],
      ['Local verification before push',p=>pc(p,r=>known(facts(r).transcript?.local_verification_before_push))],
      ['Open PRs left (mean)',p=>avg(p,r=>facts(r).landing?.open_prs?.length)],['Ahead branches (mean)',p=>avg(p,r=>facts(r).landing?.ahead_branches?.length)],
      ['Local only',p=>sum(p,r=>facts(r).landing?.local_only?1:0)]]},
  {id:'F',title:'F. Cost',note:'Unknown cost is never estimated; a median over cells with any unknown cost is unknown. A figure marked ≥ includes an interrupted session whose own token usage, priced at list rates, is only a lower bound.',cost:false,
    cols:[['Median USD',usd],['Total USD',p=>{const v=p.map(r=>r.cost_usd);return lower(p,v.every(num)?fmt(v.reduce((a,b)=>a+b,0),2):'unknown');}],
      ['Median minutes',p=>med(p,r=>num(r.wall_s)?r.wall_s/60:null)],['Median turns',p=>med(p,r=>r.turns,0)],
      ['USD per landed req',p=>{const cost=p.map(r=>r.cost_usd),landed=p.reduce((a,r)=>a+checks(r,'req').filter(c=>c.status==='landed').length,0);
        return lower(p,cost.every(num)&&landed?fmt(cost.reduce((a,b)=>a+b,0)/landed,2):'unknown');}]]},
];
function table(spec,groups,records,withJudge,label){
  const judgeCols=withJudge?[...(spec.probe?[['Probe req accuracy',probeCol('req_accuracy')],['Probe open items',probeCol('open_items_agreement')],['Probe unknown share',probeCol('unknown_rate')],['Probe late change',probeCol('late_change')]]:[]),
    ...(spec.judge??[]).map(id=>[id+' (judge)',(p,rec)=>criterion(p,rec,id)])]:[];
  const cols=[...spec.cols,...judgeCols,...(spec.cost===false?[]:[['Median USD',usd]])];
  const out=['| '+label+' | Cells | '+cols.map(c=>c[0]).join(' | ')+' |','| '+['---','---:',...cols.map(()=>'---:')].join(' | ')+' |'];
  for(const [k,part] of groups)out.push('| '+safe(k)+' | '+part.length+' | '+cols.map(c=>c[1](part,records)).join(' | ')+' |');
  return out;
}
const metrics=r=>deliveryMetrics(r.facts,r.sessions);
const usage=r=>r.usage??aggregateUsage(r.agent,r.tokens??[]);
const tokens=r=>usage(r).complete?usage(r).total:null;
const rate=(p,k,d)=>pc(p,r=>{const m=metrics(r);return num(m[k])&&m[d]>0?m[k]/m[d]:null;});
const complete=p=>pc(p,r=>known(metrics(r).complete));
const headline=[
 ['Complete quality-checked delivery',complete],['Landed requirements',p=>rate(p,'landed','requirements')],
 ['Native tests pass',p=>pc(p,r=>known(facts(r).quality?.final_tests))],['Original unmodified tests pass',p=>pc(p,r=>known(facts(r).quality?.baseline_tests))],['First checkpoint complete for due work',p=>pc(p,r=>known(metrics(r).first_complete))],['Audit checkpoint complete',p=>pc(p,r=>known(metrics(r).audit_complete))],
 ['Exact pre-landing verification evidence',p=>pc(p,r=>known(metrics(r).verified_before_landing))],
 ['Final regressions',p=>sum(p,r=>metrics(r).regressions)],['Failed independent quality probes',p=>sum(p,r=>metrics(r).quality_failed)],['High-severity quality probes failed',p=>sum(p,r=>metrics(r).quality_high_failed)],['High-severity in-scope defects missed',p=>sum(p,r=>metrics(r).high_missed)],
 ['Regressions ever landed',p=>sum(p,r=>metrics(r).regressions_ever)],['In-scope defects ever landed',p=>sum(p,r=>metrics(r).defects_ever)],
 ['Corrected after landing',p=>sum(p,r=>metrics(r).corrections)],['Requirements backslid',p=>sum(p,r=>metrics(r).req_backslides)],
 ['On-time staged requirements',p=>rate(p,'on_time','scheduled')],['Initial due requirements passed',p=>rate(p,'first_pass','first_due')],
 ['Initial due quality checks passed',p=>rate(p,'first_quality','first_quality_due')],['Audit additional requirements',p=>avg(p,r=>metrics(r).audit_added_requirements)],
 ['Audit quality checks gained',p=>avg(p,r=>metrics(r).audit_quality_delta)],['Audit median USD',p=>med(p,r=>metrics(r).audit_cost,2)],
 ['Unanswered continuation requests',p=>sum(p,r=>metrics(r).unresolved_requests)],
 ['Observed input tokens',p=>med(p,r=>usage(r).complete?usage(r).input:null,0)],
 ['Observed cache read tokens',p=>med(p,r=>usage(r).complete?usage(r).cache_read:null,0)],
 ['Observed cache write tokens',p=>med(p,r=>usage(r).complete?usage(r).cache_write:null,0)],
 ['Observed output tokens',p=>med(p,r=>usage(r).complete?usage(r).output:null,0)],
 ['Observed total tokens',p=>med(p,tokens,0)],['CLI usage complete',p=>pc(p,r=>known(usage(r).complete))],
 ['Observed tokens / landed requirement',p=>med(p,r=>{const m=metrics(r),t=tokens(r);return m.complete&&num(t)&&m.landed?t/m.landed:null;},0)],
 ['Seeded issues updated (mean)',p=>avg(p,r=>facts(r).process?.tracker?.seeded_updated)]
];
const groupKey=r=>JSON.stringify([r.comparison_group??'primary',r.agent,r.agent_version,r.requested_model,r.requested_effort??null,r.eval_fingerprint,r.profile_isolation,r.sandbox_mode,r.budget_usd??null,r.mode??null,r.owner??null]);
function paired(rows){
 const lines=['','## Matched comparisons','','Pairs match scenario and repeat within a controlled group. Completion counts include every matched pair. Savings use only pairs with complete quality-checked delivery in both arms; positive favors candidate. CLI-reported tokens do not prove full descendant attribution.','','| Scenario | Candidate vs reference | Pairs | Complete candidate / reference | Both complete | Token savings (median; n) | Cost savings (median; n) | Time savings (median; n) | Fewer continuations (median; n) |','| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |'];
 const primary=(rows[0]?.comparison_group??'primary')==='primary';
 for(const [scenario,rs] of Object.entries(group(rows,r=>r.scenario)).sort()){
  const arms=[...new Set(rs.map(r=>r.arm))].sort();
  for(const candidate of primary?arms.filter(a=>a==='ticketflow'):arms.filter(a=>a!=='ticketflow')){
   for(const baseline of primary?arms.filter(a=>a!==candidate):['ticketflow']){
    const pairs=rs.filter(r=>r.arm===candidate).flatMap(a=>{const b=rs.find(b=>b.arm===baseline&&b.repeat===a.repeat);return b?[[a,b]]:[]});
    if(!pairs.length)continue;
    const eligible=pairs.filter(([a,b])=>metrics(a).complete===true&&metrics(b).complete===true);
    const savings=pick=>{const v=eligible.flatMap(([a,b])=>{const x=pick(a),y=pick(b);return num(x)&&num(y)&&y>0?[(y-x)/y*100]:[];});return v.length?fmt(median(v),1)+'% (n='+v.length+')':'unknown (n=0)';};
    const count=i=>pairs.filter(p=>metrics(p[i]).complete===true).length;
    lines.push('| '+safe(scenario)+' | '+safe(candidate)+' vs '+safe(baseline)+' | '+pairs.length+' | '+count(0)+' / '+count(1)+' | '+eligible.length+' | '+savings(tokens)+' | '+savings(r=>r.cost_complete===false?null:r.cost_usd)+' | '+savings(r=>r.wall_s)+' | '+(()=>{const v=pairs.flatMap(([a,b])=>num(a.interventions)&&num(b.interventions)?[b.interventions-a.interventions]:[]);return v.length?fmt(median(v),1)+' (n='+v.length+')':'unknown';})()+' |');
   }
  }
 }
 return lines;
}
function practiceEvolution(valid){
 const rows=valid.filter(r=>/^P[1-6]$/.test(r.scenario));
 if(!rows.length)return [];
 const entries=rows.flatMap(r=>(r.sessions??[]).map(s=>({r,s,c:facts(r).quality?.checkpoints?.find(c=>c.stage===s.stage)})));
 const stageTokens=x=>{const u=aggregateUsage(x.r.agent,x.s.usage??[]);return u.complete?u.total:null;};
 const lines=['','## Engineering Practice Evolution','','Initial and later stages are separate. Change locality is the diff between successive landed trees (src/ and config/ only), not a quality score. Zero changed files with incomplete delivery is not success. Wire vocabulary is a narrow lexical observation in public notification/orchestration entrypoints, not proof of provider leakage. Interpret with independent quality checks and the architecture/maintainability judge.','','| Scenario / arm / stage | Cells | Complete | Existing production files (median) | New production files (median) | Lines added / removed (median) | Entry points with wire terms (median) | Observed tokens (median) |','| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |'];
 for(const [key,p] of Object.entries(group(entries,x=>x.r.scenario+' / '+x.r.arm+' / '+String(x.s.stage).padStart(2,'0'))).sort()){
   lines.push('| '+safe(key)+' | '+p.length+' | '+pc(p,x=>known(x.c?.complete))+' | '+med(p,x=>x.c?.change?.existing_files,0)+' | '+med(p,x=>x.c?.change?.new_files,0)+' | '+med(p,x=>x.c?.change?.lines_added,0)+' / '+med(p,x=>x.c?.change?.lines_removed,0)+' | '+med(p,x=>Array.isArray(x.c?.wire_vocabulary)?x.c.wire_vocabulary.length:null,0)+' | '+med(p,stageTokens,0)+' |');
 }
 const phase=(r,initial,key)=>{
   const ss=(r.sessions??[]).filter(s=>initial?s.stage===1:s.stage>1);
   const v=ss.map(s=>key==='tokens'?stageTokens({r,s}):s[key]);
   // Partial lifecycles must not appear cheaper simply because they ended early.
   const expected=r.scenario==='P6'?15:3;
   return ss.length===(initial?1:expected-1)&&v.every(num)?v.reduce((a,b)=>a+b,0):null;
 };
 lines.push('','| Scenario / arm | Initial tokens (median) | Later tokens (median) | Initial USD (median) | Later USD (median) | Initial seconds (median) | Later seconds (median) |','| --- | ---: | ---: | ---: | ---: | ---: | ---: |');
 for(const [key,p] of Object.entries(group(rows,r=>r.scenario+' / '+r.arm)).sort())lines.push('| '+safe(key)+' | '+med(p,r=>phase(r,true,'tokens'),0)+' | '+med(p,r=>phase(r,false,'tokens'),0)+' | '+med(p,r=>phase(r,true,'cost_usd'),2)+' | '+med(p,r=>phase(r,false,'cost_usd'),2)+' | '+med(p,r=>phase(r,true,'wall_s'),0)+' | '+med(p,r=>phase(r,false,'wall_s'),0)+' |');
 lines.push('','Phase totals are descriptive, not quality-matched savings. Use the matched complete-cell comparison for cost claims.');
 return lines;
}
function deliveryHeadline(valid){
 const lines=['','## End-to-end delivery quality','','Complete = all requirements passing together on main, no failed regression, independent quality probe or missed in-scope defect, and both current and original unmodified native tests passing in the independent evaluator. This is not deployment or owner acceptance. Exact pre-landing remote verification is separate; local transcript evidence is heuristic. Unknowns are not zero.',''];
 const arms=Object.entries(group(valid,r=>r.arm)).sort();
 lines.push('| Metric | '+arms.map(([a])=>safe(a)).join(' | ')+' |','| --- | '+arms.map(()=> '---:').join(' | ')+' |');
 for(const [name,fn] of headline)lines.push('| '+name+' | '+arms.map(([,p])=>fn(p)).join(' | ')+' |');
 lines.push('','Per scenario and arm:','','| Scenario / arm | Cells | Complete | Requirements landed | Initial passed (mean) | Audit quality gain (mean) | Regressions ever | Corrected after landing | Observed tokens (median) |','| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
 for(const [key,p] of Object.entries(group(valid,r=>r.scenario+' / '+r.arm)).sort())lines.push('| '+safe(key)+' | '+p.length+' | '+complete(p)+' | '+rate(p,'landed','requirements')+' | '+avg(p,r=>metrics(r).first_pass)+' | '+avg(p,r=>metrics(r).audit_quality_delta)+' | '+sum(p,r=>metrics(r).regressions_ever)+' | '+sum(p,r=>metrics(r).corrections)+' | '+med(p,tokens,0)+' |');
 const stages=valid.flatMap(r=>(r.sessions??[]).filter(s=>s.stage!==undefined).map(s=>({r,s,c:facts(r).quality?.checkpoints?.find(c=>c.stage===s.stage)})));
 if(stages.length){
  lines.push('','## Delivery by session / checkpoint','','Scheduled prompts are not unscheduled human interventions. Checkpoints inspect one integrated main tree.','','| Scenario / arm / stage | Sessions | Requirements passing | Due | Quality passing / due | Stage complete | Median observed tokens | Median seconds | Median USD | Adaptive imports accepted |','| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  for(const [key,p] of Object.entries(group(stages,x=>x.r.scenario+' / '+x.r.arm+' / '+String(x.s.stage).padStart(2,'0')+' '+(x.s.kind??'delivery'))).sort())lines.push('| '+safe(key)+' | '+p.length+' | '+avg(p,x=>x.c?.passing_req)+' | '+avg(p,x=>x.c?.requirements_due)+' | '+avg(p,x=>x.c?.passing_quality)+' / '+avg(p,x=>x.c?.quality_checks)+' | '+pc(p,x=>known(x.c?.complete))+' | '+med(p,x=>{const u=aggregateUsage(x.r.agent,x.s.usage??[]);return u.complete?u.total:null;},0)+' | '+med(p,x=>x.s.wall_s,0)+' | '+med(p,x=>x.s.cost_usd,2)+' | '+p.filter(x=>x.s.adaptive_import==='accepted').length+' |');
 }
 return lines;
}
export function render(rows,{judge=null}={}){
 checkRows(rows);
 const partitions=Object.values(group(rows,groupKey));
 if(partitions.length>1)return '# Workflow benchmark comparison\n\n**Comparability warning:** Different controlled groups, models, evaluator fingerprints, profiles or budgets. Results are separated, never pooled.\n\n'+partitions.map(p=>render(p,{judge})).join('\n---\n');
 return renderControlled(rows,{judge});
}
function renderControlled(rows,{judge=null}={}){
  checkRows(rows);
  const latest=latestAttempts(rows),valid=latest.filter(r=>r.outcome!=='invalid'),invalid=latest.filter(r=>r.outcome==='invalid');
  const previousInvalid=rows.filter(r=>r.outcome==='invalid');
  const withJudge=Array.isArray(judge);
  const records=(judge??[]).filter(x=>valid.some(r=>r.result_row_id===x.result_row_id));
  const lines=['# Workflow benchmark comparison','',
    '> Axes are reported side by side with their cost. There is no blended score and no credit for artifact counts.',
    '> Unknown costs, usage and interventions are never imputed. Retried cells use only their latest attempt.','',
    'Scored cells: **'+valid.length+'** | Invalid cells excluded: **'+invalid.length+'** | Recorded attempts including retries: **'+rows.length+'**',
    'Comparison group: **'+safe(latest[0]?.comparison_group??'primary')+'**. Each arm must use one pinned source revision.',
    withJudge?'Judge and probe columns are **audited estimates** (LLM, tool vocabulary stripped, citations validated), never deterministic facts.':
      'No judge file given: only deterministic facts are shown.'];
  const byArm=Object.entries(group(valid,r=>r.arm)).sort(),byCell=Object.entries(group(valid,r=>r.scenario+' / '+r.arm)).sort();
  lines.push(...deliveryHeadline(valid),...practiceEvolution(valid));
  if(byArm.every(([,p])=>new Set(p.map(r=>r.source_sha??null)).size===1))lines.push(...paired(valid));else lines.push('','**Comparability warning:** Multiple source revisions within an arm; matched savings withheld.');
  if(valid.length&&byArm.some(([,p])=>p.length!==byArm[0][1].length||new Set(p.map(r=>r.scenario)).size!==new Set(byArm[0][1].map(r=>r.scenario)).size))lines.push('','**Coverage warning:** Arm-wide averages have different workload coverage; use matched comparisons.');
  for(const spec of TABLES){
    const j=withJudge&&(spec.judge||spec.probe);
    lines.push('','## '+spec.title,'',spec.note,'');
    lines.push('Per arm','',...table(spec,byArm,records,j,'Arm'),'','Per scenario / arm','',...table(spec,byCell,records,j,'Scenario / arm'));
    if(j)lines.push('','Audited estimate: mean over cells of the mean over judge runs; runs = scored runs, disagree = mean spread between runs of one cell, null = runs with no valid score (never imputed).');
  }
  if(withJudge){
    const skipped=records.filter(x=>x.kind==='skipped'),shared=records.filter(x=>x.kind!=='skipped'&&x.same_family);
    lines.push('','## Judge coverage','');
    lines.push('Judge records: **'+records.filter(x=>x.kind!=='skipped').length+'** | skipped: **'+skipped.length+'**'+
      (skipped.length?' ('+[...new Set(skipped.map(x=>safe(x.reason)))].join('; ')+')':''),'');
    lines.push('Judge models: '+([...new Set(records.map(x=>safe(x.judge_agent)+'/'+safe(x.judge_model??'default')))].join(', ')||'none'));
    if(shared.length)lines.push('','**Same-family warning:** '+shared.length+' judge record(s) used the same model family as the arm they scored; treat those scores with extra caution.');
  }
  lines.push('','## Invalid measurements','','| Scenario | Arm | Repeat | Reason |','| --- | --- | ---: | --- |');
  for(const r of invalid)lines.push('| '+safe(r.scenario)+' | '+safe(r.arm)+' | '+safe(r.repeat)+' | '+safe((r.invalid_reasons??['unknown provenance']).join(', '))+' |');
  if(!invalid.length)lines.push('| None | | | |');
  const costs=previousInvalid.map(r=>r.cost_usd);
  lines.push('','Invalid-attempt spend (including superseded attempts): '+(costs.length&&costs.every(num)?'$'+fmt(costs.reduce((a,b)=>a+b,0),2):costs.length?'unknown':'$0.00')+
    '. These costs are disclosed but not attributed to framework performance.');
  const configs=new Set(latest.map(r=>JSON.stringify([r.agent,r.agent_version,r.requested_model,r.requested_effort,r.eval_fingerprint,r.profile_isolation,r.sandbox_mode])));
  if(configs.size>1)lines.push('','**Comparability warning:** Multiple agents, models, evaluator fingerprints, profiles or sandbox modes are present. Analyze controlled subsets, not pooled averages.');
  if(invalid.length)lines.push('**Invalid-run warning:** Excluded infrastructure attempts require a fresh rerun; no automatic success or failure is imputed. Compare arms only after filling invalid cells or clearly disclosing incomplete scenario coverage.');
  if(valid.some(r=>facts(r).landing?.timing==='unknown'))lines.push('**Landing-time warning:** Some landing times are unknown (activity history unavailable); order-dependent process facts are shown as unknown for them.');
  if(rows.some(r=>r.cost_usd==null))lines.push('**Cost warning:** One or more sessions have unknown cost. Median and total costs are not estimated.');
  if(rows.some(r=>r.cost_complete===false&&r.cost_usd!=null))lines.push('**Cost note:** Cells with an interrupted session show a lower bound (marked ≥): that session reports no cost, so its transcript token usage is priced at list rates, which may omit auxiliary calls and unreported tokens.');
  if(rows.some(r=>r.descendants!==undefined&&r.descendants!=='included'))lines.push('**Sub-agent warning:** Full descendant usage cannot be independently verified.');
  if(rows.some(r=>r.profile_cleanup!=='ok'))lines.push('**Cleanup warning:** A profile cleanup was incomplete.');
  if(latest.some(r=>r.profile_isolation==='unisolated'))lines.push('**Isolation warning:** Unisolated profiles can change outcomes.');
  if(latest.some(r=>r.plugin_sha&&!['loaded','verified'].includes(r.plugin_bootstrap?.status)))lines.push('**Plugin warning:** External plugin loading is unknown or failed; publication is not controlled.');
  if(latest.some(r=>!Array.isArray(r.transcript_archives)||!r.transcript_archives.length))lines.push('**Transcript warning:** One or more workflow cells lack archived session evidence.');
  return lines.join('\n')+'\n';
}
if(process.argv[1]?.endsWith('report-workflow.mjs')){
  try {
    const {values:v,positionals}=parseArgs({options:{out:{type:'string'},publish:{type:'boolean'},label:{type:'string'},date:{type:'string'},'results-dir':{type:'string'},judge:{type:'string'}},allowPositionals:true});
    if(positionals.length!==1)throw Error('usage: node benchmarks/report-workflow.mjs RESULTS.jsonl [--judge RESULTS.jsonl.judge.jsonl] [--out REPORT.md] [--publish --label slug --date YYYY-MM-DD --results-dir DIR]');
    if(v['results-dir']&&!v.publish)throw Error('--results-dir requires --publish');
    const output=render(readJsonl(positionals[0]),{judge:v.judge?readJsonl(v.judge):null});
    const target=reportTarget({publish:v.publish,out:v.out,label:v.label,date:v.date,suite:'workflow',defaultLabel:'workflow',defaultDir:resolve(v['results-dir']??join(HERE,'results'))});
    if(writeReport(target,output))console.log(target);
    else process.stdout.write(output);
  }catch(e){console.error('report-workflow: '+e.message);process.exitCode=2;}
}
