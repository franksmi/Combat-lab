'use strict';
(function(root){
const n=x=>typeof x==='number'&&Number.isFinite(x), round=x=>Math.round(x*1e6)/1e6;
const skill={
 'Arnold.skill2':{star:5,levels:[22,23,30],values:[27.6,27.9,30],metric:'physical mitigation pp',evidence:['verified','verified','client-derived'],source:'SKILL_DATA_v1.3 / IMG_1424'},
 'Monroe.skill2':{star:5,levels:[28,29,30],values:[281.16,286.22,291.28],metric:'radiation ATK coefficient %',evidence:['verified','verified','client-derived'],source:'SKILL_DATA_v1.3 / IMG_1425'},
 'Lucian.skill1':{star:4,levels:[14,15],values:[254.22,259.92],metric:'radiation ATK coefficient %',evidence:['verified','verified'],source:'SKILL_CALCULATOR v1.2 / SKILL_DATA_v1.3'}
};
const stars={
 'Carter.stars':{levels:[3,5],series:{'Hawkeye star ATK bonus pp':[3,6]},source:'HERO_STAR_ROADMAP v1.0; bonus at star 3 persists at 4',},
 'Dirk.stars':{levels:[1,2,3,4,5],series:{'Modified Grenade star bonus %':[35,75,130,190,265],'Heavy Armor star bonus pp':[3,6,9,12,15],'Iron Will star 4 bonus pp':[null,null,null,20,null]},source:'SKILL_DATA_v1.3 / HERO_STAR_ROADMAP'}
};
const gearMilestones={rifle:[['ATK',300],['crit pp',3],['ATK',300],['crit pp',3]],helmet:[['HP',26000],['physical resistance pp',12],['HP',26000],['physical resistance pp',12]],scope:[['ATK',260],['physical and radiation resistance pp each',2.5],['ATK',260],['physical and radiation resistance pp each',2.5]],vest:[['DEF',120],['radiation resistance pp',12],['DEF',120],['radiation resistance pp',12]]};
const gearItems={R20:[0,2220,256,5.23,0,13,0,0],R40:[0,3480,384,7.8,0,21,0,0],R40P:[0,5305,558,9.56,0,24.52,0,0],H10:[74000,0,96,0,4.08,0,0,0],H30:[132000,0,160,0,6.47,0,12,0],S11:[19840,1252,0,4.19,0,0,3.1,3.1],S20:[25600,1540,0,5.23,0,0,6.5,6.5],S21:[26240,1572,0,5.37,0,0,6.6,6.6],S40:[38400,2440,0,7.8,0,0,11,11],V20:[38400,0,376,0,5.23,0,0,12],V30:[48000,0,560,0,6.47,0,0,12]};
const gearMetrics=['HP','ATK','DEF','ATK pp','HP and DEF pp each','crit pp','physical resistance pp','radiation resistance pp'];
function gearSwap(a,b){if(!gearItems[a]||!gearItems[b]||a[0]!==b[0])return null;return gearMetrics.map((metric,i)=>({metric,from:gearItems[a][i],to:gearItems[b][i],delta:round(gearItems[b][i]-gearItems[a][i]),evidence:'derived from observed item vectors',source:'EQUIPMENT_SWAP_DATA v1.0'}))}
function milestones(slot,l){if(!gearMilestones[slot]||!Number.isInteger(l)||l<0||l>40)return null;let out={};gearMilestones[slot].forEach(([k,v],i)=>{out[k]=(out[k]||0)+(l>=10*(i+1)?v:0)});return out}
function rows(series,levels,a,b,evidence,source){let i=levels.indexOf(a),j=levels.indexOf(b);return Object.entries(series).map(([metric,v])=>({metric,from:n(v[i])?v[i]:null,to:n(v[j])?v[j]:null,delta:n(v[i])&&n(v[j])?round(v[j]-v[i]):null,evidence:typeof evidence==='function'?evidence(i,j):evidence,source}))}
function validLevel(key,v){if(!n(v)||v<0||!Number.isInteger(v))return false;if(key.endsWith('.stars'))return v<=5;if(key.startsWith('wingman.active.'))return ({entry:[1],attack:[2,5],support:[3,6],defense:[4]}[key.split('.')[2]]||[]).includes(v);if(key.startsWith('wingman.'))return v<=10;if(key.endsWith('Conversion'))return v<=100;if(key==='Monroe.rifleSegment')return v<=4;if(/\.(rifle|helmet|scope|vest)$/.test(key))return v<=40;return true}
function effects(c,key,a,b,context={}){
 if(!validLevel(key,a)||!validLevel(key,b))return [];
 if(!n(a)||!n(b))return [];
 let s=skill[key];if(s){if(context[key.split('.')[0]+'.stars']!==s.star)return [];return rows({[s.metric]:s.values},s.levels,a,b,(i,j)=>i<0||j<0?'unknown':s.evidence[i]===s.evidence[j]?s.evidence[i]:'mixed: '+s.evidence[i]+' / '+s.evidence[j],s.source)}
 if(key==='Carter.stars')return rows({'Hawkeye star ATK bonus pp':[3,3,6]},[3,4,5],a,b,'observed star description','HERO_STAR_ROADMAP v1.0');
 if(stars[key])return rows(stars[key].series,stars[key].levels,a,b,'observed star description','SKILL_DATA_v1.3');
 if(key==='fighter.stage'&&context['fighter.level']===95){let r=rows({fighter_atk:[28150,28620],fighter_def:[4610,4704],fighter_hp:[1181752,1200550]},[0,1],a,b,'verified snapshot','FIGHTER_WINGMAN_DATA v1.1');return r}
 if(key==='Monroe.rifleSegment'&&context['Monroe.rifle']!==40)return [];if(key==='Monroe.rifleSegment'&&context['Monroe.rifle']===40&&!c.curves[key])return rows({'base ATK':[4185,4415],'base DEF':[558,588],'ATK pp':[9.56,9.8],'crit pp':[18.52,19]},[1,2],a,b,'verified','GEAR_CALCULATOR v1.0 v1.5 additions');
 if(key==='fighter.stage'&&context['fighter.level']===100){let x=(c.fighterStageEffects||[]).find(x=>x.level===100&&((x.from===a&&x.to===b)||(x.from===b&&x.to===a)));if(x){let r=Object.entries(x.delta).map(([metric,d])=>({metric,from:null,to:null,delta:a<b?d:-d,evidence:'verified preview delta',source:x.source}));for(const [metric,d] of Object.entries(x.delta)){let rate=context['fighter.'+metric.slice(8)+'Conversion'];if(n(rate)&&rate>=0&&rate<=100)r.push({metric:'converted hero '+metric.slice(8),from:null,to:null,delta:round((a<b?d:-d)*rate/100),evidence:'derived using recorded conversion',source:x.source})}return r}}let curve=c.curves[key];if(curve)return rows(curve.series,curve.levels,a,b, key==='wingman.Bulwark'&&(a>6||b>6)?'mixed / client-derived':key.startsWith('wingman.')?'catalog observation; see source':'catalog observation',curve.source);
 let slot=key.split('.')[1],x=milestones(slot,a),y=milestones(slot,b);if(x&&y)return Object.keys(x).map(metric=>({metric:'Unstarred milestone: '+metric,from:x[metric],to:y[metric],delta:round(y[metric]-x[metric]),evidence:'conditional / derived',source:'GEAR_CALCULATOR v1.0; assumes unstarred equipment, excludes base stats'}));
 return [];
}
function quote(c,key,a,b,context={}){
 if(key.startsWith('wingman.active.')||key.startsWith('fighter.observed')||key.includes('promotionXP')||key.endsWith('Conversion')||key.startsWith('squad.')||key.includes('.observed'))return {status:'not an upgrade',cost:{},steps:[],missing:['snapshot or configuration change; no upgrade cost modeled']};
 if((a!=null&&!validLevel(key,a))||(b!=null&&!validLevel(key,b)))return {status:'invalid value',cost:{},steps:[],missing:[key.endsWith('.stars')?'Hero stars must be a whole number from 0 to 5. Correct the saved build value.':'Value outside supported range. Correct the saved build value.']};
 if(!n(a)||!n(b)||!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||b-a>1000)return {status:'unknown',cost:{},steps:[],missing:['invalid or unknown level']};
 if(a===b)return {status:'complete',cost:{},steps:[],missing:[]};
 if(b<a)return {status:'not an upgrade',cost:{},steps:[],missing:['downgrade costs not modeled']};
 let cost={},steps=[],missing=[];let at=a;
 while(at<b){let options=c.actions.filter(x=>x.field===key&&x.fromValue===at&&x.toValue>at&&x.toValue<=b&&Object.entries(x.requires||{}).every(([k,v])=>context[k]===v));
 // Exact prerequisites from catalog are preserved; no inference from unknown state.
 let end=options.some(x=>x.toValue===b)?b:at+1;let candidates=options.filter(x=>x.toValue===end);
 if(candidates.length!==1){if(candidates.length>1){missing.push(at+'→'+end+' (ambiguous quotes)');at=end;continue}let next=at+1;while(next<b&&!c.actions.some(x=>x.field===key&&x.fromValue===next))next++;missing.push(at+'→'+next+' (missing quote or prerequisites)');at=next;continue}
 let q=candidates[0];steps.push(q);if(!Object.keys(q.cost||{}).length||Object.values(q.cost||{}).some(v=>!n(v)||v<0))missing.push(at+'→'+end+' (incomplete cost)');
 for(let [k,v] of Object.entries(q.cost||{}))if(n(v)&&v>=0)cost[k]=round((cost[k]||0)+v);at=end;
 }
 return {status:missing.length?(steps.length?'partial':'unknown'):'complete',cost,steps,missing}
}
function compare(c,ref,active){return Object.entries(c.fields).filter(([k])=>(ref.values[k]??null)!==(active.values[k]??null)).map(([key,f])=>({key,label:f.label,category:f.category,from:ref.values[key]??null,to:active.values[key]??null,effects:((key.includes('.skill')&&ref.values[key.split('.')[0]+'.stars']!==active.values[key.split('.')[0]+'.stars'])||(key==='fighter.stage'&&ref.values['fighter.level']!==active.values['fighter.level'])||(key==='Monroe.rifleSegment'&&ref.values['Monroe.rifle']!==active.values['Monroe.rifle']))?[]:effects(c,key,ref.values[key],active.values[key],ref.values),quote:quote(c,key,ref.values[key],active.values[key],ref.values)}))}
const amp={Vanguard:{shield_k:80,reduction_pct:1},Bulwark:{all_def_pct:2,extra_front_def_pct:5},'Recon Aircraft III':{backline_dmg_pct:.6},Skyhunter:{atk_pct:2.55}};
function wingmanAmp(name,a,b){if(!amp[name]||![a,b].every(v=>Number.isInteger(v)&&v>=0&&v<=5))return [];return Object.entries(amp[name]).map(([metric,v])=>({metric:'Amplification increment: '+metric,from:round(a*v),to:round(b*v),delta:round((b-a)*v),evidence:name==='Bulwark'?'client-derived':'catalog observation / derived',source:'FIGHTER_WINGMAN_DATA v1.1; incremental only, not total buff'}))}
function totalQuotes(changes){let cost={},missing=[];for(const r of changes){if(r.quote.status==='not an upgrade')continue;for(const [k,v] of Object.entries(r.quote.cost))cost[k]=round((cost[k]||0)+v);if(r.quote.status!=='complete')missing.push(r.label+': '+r.quote.missing.join('; '))}return {cost,missing,status:missing.length?'partial / unknown':'complete for upward changes',steps:[]}}
function conversion(raw,rate){return n(raw)&&n(rate)&&rate>=0&&rate<=1?round(raw*rate):null}
function researchProgress(values){let levels=Array.from({length:23},(_,i)=>values['research.SS'+String(i+1).padStart(2,'0')]);if(levels.some((v,i)=>!Number.isInteger(v)||v<0||v>(i===22?1:10)))return null;let done=levels.reduce((a,b)=>a+b,0);return {done,max:221,percent:round(done/221*100),to40:Math.max(0,89-done),evidence:'estimated equal-weight level model; not verified game weighting'}}
const api={effects,quote,compare,conversion,researchProgress,gearSwap,gearItems,wingmanAmp,totalQuotes,validLevel};if(typeof module!=='undefined')module.exports=api;else root.CombatCalc=api;
})(typeof window!=='undefined'?window:globalThis);
