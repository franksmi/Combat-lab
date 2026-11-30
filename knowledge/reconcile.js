'use strict';
// Pure staging/reconciliation; never modifies a catalog or player profile.
(function(root){
const evidence=new Set(['verified in-game','battle tested','client-derived','calculated','community documented','hypothesis']);
const units=new Set(['count','percent','percentage points','seconds','minutes','hours','days','level','stars','raw ATK','raw DEF','raw HP','millions']);
const required=['key','unit','source','observedDate','evidence','scope'];
function validate(r){
 if(!r||typeof r!=='object'||required.some(k=>typeof r[k]!=='string'||!r[k].trim()))throw Error('Missing provenance or scope');
 if(!Number.isFinite(r.value)||!units.has(r.unit)||!evidence.has(r.evidence))throw Error('Invalid value, unit or evidence');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(r.observedDate)||!Number.isFinite(Date.parse(r.observedDate))||new Date(r.observedDate).toISOString().slice(0,10)!==r.observedDate)throw Error('Invalid observation date');
 return {key:r.key,unit:r.unit,value:r.value,source:r.source,observedDate:r.observedDate,evidence:r.evidence,scope:r.scope,gameVersion:typeof r.gameVersion==='string'?r.gameVersion:null,sourceFamily:typeof r.sourceFamily==='string'?r.sourceFamily:null};
}
function reconcile(existing,incoming){
 let candidate;try{candidate=validate(incoming)}catch(e){return {status:'rejected',reason:e.message}}
 const peers=existing.filter(r=>r.key===candidate.key&&r.scope===candidate.scope);
 const sameVersion=peers.filter(r=>r.gameVersion===candidate.gameVersion);
 if(!sameVersion.length)return {status:peers.length?'version-review':'new',candidate};
 if(sameVersion.some(r=>r.unit!==candidate.unit||r.value!==candidate.value))return {status:'conflict',candidate,existing:sameVersion.map(r=>({...r}))};
 const independent=Boolean(candidate.sourceFamily&&sameVersion.every(r=>r.sourceFamily&&r.sourceFamily!==candidate.sourceFamily));
 return {status:independent?'corroboration':'duplicate-or-related-source',candidate};
}
const api={validate,reconcile};if(typeof module!=='undefined')module.exports=api;else root.CombatKnowledgeReview=api;
})(typeof window!=='undefined'?window:globalThis);
