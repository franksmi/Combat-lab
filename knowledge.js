'use strict';
(function(root){
const cp=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b), own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function merge(local,incoming,previous){
 const out=cp(local),conflicts=[];
 for(const section of ['fields','curves','weights','wingmanCodes']){
 out[section]=out[section]||{};
 for(const [k,v] of Object.entries(incoming[section]||{})){
 if(!own(out[section],k)||eq(out[section][k],v)||previous&&eq(out[section][k],previous[section]?.[k]))out[section][k]=cp(v);
 else conflicts.push(section+': '+k);
 }}
 out.resourceKeys=[...new Set([...local.resourceKeys,...incoming.resourceKeys])];
 for(const a of incoming.actions){let i=out.actions.findIndex(x=>x.id===a.id);if(i<0){if(out.actions.some(x=>x.field===a.field&&x.fromValue===a.fromValue&&x.toValue===a.toValue&&eq(x.requires||{},a.requires||{}))){conflicts.push('transition: '+a.id);continue}out.actions.push(cp(a))}else if(eq(out.actions[i],a)||previous&&eq(out.actions[i],previous.actions.find(x=>x.id===a.id)))out.actions[i]=cp(a);else conflicts.push('action: '+a.id)}
 if(incoming.fighterStageEffects){out.fighterStageEffects=out.fighterStageEffects||[];for(const v of incoming.fighterStageEffects){let i=out.fighterStageEffects.findIndex(x=>x.level===v.level&&x.from===v.from&&x.to===v.to);if(i<0)out.fighterStageEffects.push(cp(v));else if(!eq(out.fighterStageEffects[i],v))conflicts.push('fighter stage '+v.level+'/'+v.from)}}
 out.version=incoming.version;return {catalog:out,conflicts};
}
const api={merge};if(typeof module!=='undefined')module.exports=api;else root.CombatKnowledge=api;
})(typeof window!=='undefined'?window:globalThis);
