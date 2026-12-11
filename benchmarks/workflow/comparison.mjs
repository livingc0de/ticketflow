/** Reproducible comparison groups; variants differ only in the documented configuration. */
export const GROUPS={
 primary:{arms:['bare','superpowers','ponytail','ticketflow'],scenarios:['B1','B2','B3','B4','B5','B6','B7']},
 optimization:{arms:['ticketflow','ticketflow-advanced'],scenarios:['B1','B2','B3','B4','B5','B6']},
 adaptive:{arms:['ticketflow','ticketflow-adaptive'],scenarios:['B7']},
};
export const isTicketFlow=arm=>['ticketflow','ticketflow-advanced','ticketflow-adaptive'].includes(arm);
export function settings(arm){
 return isTicketFlow(arm)?{mode:arm==='ticketflow-advanced'?'advanced':'quick',verify:'tiered',projects:false,adaptive:arm==='ticketflow-adaptive'}:null;
}
export function selectComparison(group,arms,scenarios){
 const g=GROUPS[group];if(!g)throw Error('unknown comparison group '+group);
 if(arms.some(a=>!g.arms.includes(a)))throw Error('arm outside comparison group '+group);
 if(scenarios.some(s=>!g.scenarios.includes(s)))throw Error('scenario outside comparison group '+group);
 return g;
}
