import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeUsage,aggregateUsage,deliveryMetrics} from './metrics.mjs';
import {GROUPS,settings,selectComparison} from './comparison.mjs';
test('usage is normalized without counting Codex cache hits twice',()=>{
 assert.deepEqual(normalizeUsage('codex',{input_tokens:100,cached_input_tokens:80,output_tokens:20}),{input:20,cache_read:80,cache_write:null,output:20,total:120});
 assert.equal(normalizeUsage('claude',{input_tokens:10,output_tokens:2,cache_read_input_tokens:80,cache_creation_input_tokens:8}).total,100);
 const p=aggregateUsage('codex',[{input_tokens:100,cached_input_tokens:80,output_tokens:20},null]);
 assert.equal(p.total,120);assert.equal(p.complete,false);assert.equal(p.known_invocations,1);
 assert.equal(aggregateUsage('codex',[null]).total,null);
});
test('complete requirements do not hide regressions or missing quality evidence',()=>{
 const f={checks:[{kind:'req',status:'landed'},{kind:'reg',status:'regressed-landed'}],defects:[],quality:{final_tests:true,baseline_tests:true,verified_before_landing:false}};
 assert.equal(deliveryMetrics(f).complete,false);assert.equal(deliveryMetrics(f).verified_before_landing,false);
 f.checks[1].status='ok';assert.equal(deliveryMetrics(f).complete,true);
 f.defects=[{class:'missed-with-review',in_scope:true,severity:'high'}];assert.equal(deliveryMetrics(f).complete,false);assert.equal(deliveryMetrics(f).high_missed,1);
 f.defects=[];f.checks.push({kind:'quality',status:'failed'});assert.equal(deliveryMetrics(f).complete,false);f.checks.pop();f.quality.baseline_tests=false;assert.equal(deliveryMetrics(f).complete,false);f.quality.final_tests=null;assert.equal(deliveryMetrics(f).complete,null);
});
test('audit gains compare adjacent checkpoints; unknown checkpoints are not zero',()=>{
 const f={checks:[],quality:{checkpoints:[{stage:1,kind:'delivery',passing_req:3,passing_quality:2},{stage:2,kind:'audit',passing_req:4,passing_quality:3}]}};
 const m=deliveryMetrics(f,[{kind:'audit',cost_usd:1,continuations:0}]);assert.equal(m.audit_added_requirements,1);assert.equal(m.audit_quality_delta,1);assert.equal(m.audit_cost,1);
 f.quality.checkpoints[0].passing_quality=null;assert.equal(deliveryMetrics(f).audit_quality_delta,null);
});
test('groups compare one variable at a time',()=>{
 assert.equal(GROUPS.primary.arms.length,4);
 assert.deepEqual(settings('ticketflow'),{mode:'quick',verify:'tiered',projects:false,adaptive:false,practices:[]});
 assert.equal(settings('ticketflow-advanced').mode,'advanced');assert.equal(settings('ticketflow-adaptive').adaptive,true);
 assert.throws(()=>selectComparison('adaptive',['bare'],['B7']),/arm outside/);
 assert.throws(()=>selectComparison('adaptive',['ticketflow'],['B1']),/scenario outside/);
});
