'use strict';
(function(root){
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k), cp=x=>JSON.parse(JSON.stringify(x)), finite=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0;
function prepare(packet,profile,catalog,validLevel){
 if(!packet||packet.schema!==1||typeof packet.id!=='string'||!packet.id.trim()||typeof packet.source!=='string'||!packet.source.trim()||typeof packet.buildId!=='string'||!Array.isArray(packet.changes)||!packet.changes.length||packet.changes.length>100)throw Error('Invalid update packet');
 if((profile.agentHistory||[]).some(x=>x.id===packet.id))throw Error('Packet already applied');
 const build=profile.builds.find(x=>x.id===packet.buildId);if(!build)throw Error('Target build not found');
 const seen=new Set();
 const changes=packet.changes.map(ch=>{
 if(!ch||!['values','resources','tracker'].includes(ch.kind)||typeof ch.key!=='string'||!own(ch,'before')||!own(ch,'after')||ch.before===ch.after)throw Error('Invalid change');
 let id=ch.kind+':'+ch.key;if(seen.has(id))throw Error('Duplicate change '+id);seen.add(id);
 let current,label;
 if(ch.kind==='tracker'){let matches=build.tracker.filter(t=>String(t.id??t.label)===ch.key);if(matches.length!==1||typeof ch.before!=='boolean'||typeof ch.after!=='boolean')throw Error('Tracker change must match one milestone');current=matches[0].done;label=matches[0].label}
 else {if(ch.kind==='values'&&!own(catalog.fields,ch.key)||ch.kind==='resources'&&!catalog.resourceKeys.includes(ch.key))throw Error('Unknown field '+ch.key);if(ch.after!==null&&!finite(ch.after))throw Error('Invalid numeric update');if(ch.kind==='values'&&ch.after!==null&&!['Observed stats','Squad'].includes(catalog.fields[ch.key].category)&&!validLevel(ch.key,ch.after))throw Error('Invalid progression '+ch.key);current=own(build[ch.kind],ch.key)?build[ch.kind][ch.key]:null;label=ch.kind==='values'?catalog.fields[ch.key].label:ch.key}
 if(current!==ch.before)throw Error('Conflict: '+label+' has changed since packet was prepared');
 return {...ch,label};
 });
 return {id:packet.id,source:packet.source,buildId:build.id,buildName:build.name,changes};
}
function apply(packet,profile,catalog,validLevel){const p=prepare(packet,profile,catalog,validLevel),next=cp(profile),b=next.builds.find(x=>x.id===p.buildId);for(const ch of p.changes){if(ch.kind==='tracker')b.tracker.find(t=>String(t.id??t.label)===ch.key).done=ch.after;else b[ch.kind][ch.key]=ch.after}next.agentHistory=[...(next.agentHistory||[]),{...p,appliedAt:new Date().toISOString()}];return next}
function answer(question,b,c,helpers){
 const q=question.trim().toLowerCase(), fmt=helpers.fmt;
 if(!q)return {text:'Enter a question.',actions:[]};
 if(/tracker|milestone|completed/.test(q))return {text:b.tracker.filter(x=>x.done).length+' of '+b.tracker.length+' milestones complete in '+b.name+'.',actions:[]};
 if(/resource|inventory|balance|how many.*(book|shard)/.test(q))return {text:c.resourceKeys.map(k=>(helpers.labels[k]||k)+': '+fmt(b.resources[k])).join('\n'),actions:[]};
 if(/t10|super soldiers|research progress/.test(q)){let r=helpers.calc.researchProgress(b.values);return {text:r?r.done+'/'+r.max+' levels; modeled completion '+fmt(r.percent)+'%; '+r.to40+' levels to modeled 40% gate. '+r.evidence+'. T10 has additional prerequisites.':'Insufficient recorded node levels for a completion estimate.',actions:[]}}
 const hero=Object.keys(c.fields).filter(k=>k.endsWith('.stars')).map(k=>k.split('.')[0]).find(h=>q.includes(h.toLowerCase()));
 let eligible=c.actions.filter(a=>helpers.matches(a,b)), actions=hero?eligible.filter(a=>a.field.startsWith(hero+'.')):eligible;
 if(/afford|optimi|recommend|priority|priorities|what.*upgrade|best.*upgrade/.test(q)){let w=/surviv|defen/.test(q)?'Survival':/damage|attack/.test(q)?'Damage':/t10/.test(q)?'T10':'Balanced';let chosen=helpers.optimize(actions,b,c.weights[w]||c.weights.Balanced||[1,1,1]);return {text:chosen.length?'Documented affordable plan ('+w+'; heuristic priorities, not measured combat gains):\n'+chosen.map(a=>a.name+' — '+a.benefit+'; '+Object.entries(a.cost).map(([k,v])=>(helpers.labels[k]||k)+': '+fmt(v)).join(', ')+' ['+a.evidence+']').join('\n'):'No affordable exact quotes found for this question and saved build. Unknown balances/costs are not assumed.',actions:chosen.map(a=>a.id)}}
 if(hero){return {text:hero+' recorded values in '+b.name+':\n'+Object.entries(c.fields).filter(([k])=>k.startsWith(hero+'.')).map(([k,f])=>f.label+': '+fmt(b.values[k])).join('\n')+'\nMatching documented upgrades:\n'+(actions.map(a=>a.name+' — '+a.benefit+' ['+a.evidence+']; '+Object.entries(a.cost).map(([k,v])=>(helpers.labels[k]||k)+': '+fmt(v)).join(', ')).join('\n')||'None at current recorded levels.'),actions:[]}}
 return {text:'This local assistant cannot answer that question yet. Try “What should I upgrade?”, “What upgrades can I afford for Monroe?”, “Show Carter”, “Resource inventory”, “Tracker progress”, or “T10 progress”. For open-ended questions, use ChatGPT with a private exported profile.',actions:[]};
}
const api={prepare,apply,answer};if(typeof module!=='undefined')module.exports=api;else root.CombatAgent=api;
})(typeof window!=='undefined'?window:globalThis);
