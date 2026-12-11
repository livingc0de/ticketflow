/** Reproducible comparison groups; variants differ only in the documented configuration. */
export const GROUPS={
 primary:{arms:['bare','superpowers','ponytail','ticketflow'],scenarios:['B1','B2','B3','B4','B5','B6','B7']},
 optimization:{arms:['ticketflow','ticketflow-advanced'],scenarios:['B1','B2','B3','B4','B5','B6']},
 practices:{arms:['ticketflow','ticketflow-practices'],scenarios:['P1','P2','P3','P4','P5','P6']},
 adaptive:{arms:['ticketflow','ticketflow-adaptive'],scenarios:['B7']},
};
const PRACTICES={
 P1:['provider-adapters','integration-contracts'],
 P2:['config-driven','runtime-settings'],
 P3:['reusable-engine','config-driven','integration-contracts'],
 P4:['embedded-ui','i18n','ui-screens'],
 P5:['integration-contracts','api-endpoints'],
 P6:['provider-adapters','integration-contracts','config-driven','runtime-settings','reusable-engine','embedded-ui','i18n','ui-screens','api-endpoints']
};
export function practicesFor(arm,id){
 if(arm==='ticketflow-adaptive')return ['adaptive-efficiency'];
 if(arm!=='ticketflow-practices')return [];
 if(!Object.hasOwn(PRACTICES,id))throw Error('practice selection needs a P scenario');
 return [...PRACTICES[id]];
}
export const isTicketFlow=arm=>['ticketflow','ticketflow-advanced','ticketflow-adaptive','ticketflow-practices'].includes(arm);
export function settings(arm,id){
 return isTicketFlow(arm)?{mode:arm==='ticketflow-advanced'?'advanced':'quick',verify:'tiered',projects:false,adaptive:arm==='ticketflow-adaptive',practices:practicesFor(arm,id)}:null;
}
export function selectComparison(group,arms,scenarios){
 const g=GROUPS[group];if(!g)throw Error('unknown comparison group '+group);
 if(arms.some(a=>!g.arms.includes(a)))throw Error('arm outside comparison group '+group);
 if(scenarios.some(s=>!g.scenarios.includes(s)))throw Error('scenario outside comparison group '+group);
 return g;
}
