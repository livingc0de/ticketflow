import {fixture,solutions,defectFixes} from './scenarios.mjs';
export function reference(id,{fixDefects=true}={}) {
 if(!solutions[id])throw Error('no reference for '+id);
 return {...fixture(id,{withPR:true}),...solutions[id],...(fixDefects?defectFixes[id]:{})};
}
export const referenceMinusDefects=id=>reference(id,{fixDefects:false});
