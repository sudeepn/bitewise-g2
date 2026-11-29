import {allNutritionKeys,shortLabels} from './budget.js';
import {impactRows,amount,compactNote,impactEquation} from './impact.js';
import {round,totals,metric,unit} from './core.js';

// A decision is about the user's configured budget, never permission to eat.
// Missing values cannot establish that a limit is satisfied.
export function quickDecision(meals,items,goals,original=null){
 const rows=impactRows(meals,items,goals,allNutritionKeys);
 const limits=rows.filter(r=>r.projected.type==='limit'&&r.projected.goal!==null);
 const over=limits.filter(r=>r.projected.value!==null&&r.projected.ratio>1).sort((a,b)=>b.projected.ratio-a.projected.ratio);
 const incomplete=limits.filter(r=>r.projected.value===null||r.projected.missing);
 const near=limits.filter(r=>r.projected.value!==null&&!r.projected.missing&&r.projected.ratio>=.8).sort((a,b)=>b.projected.ratio-a.projected.ratio);
 const targets=rows.filter(r=>r.projected.type==='target'&&r.projected.goal!==null);
 let tone='info',title='Meal estimate',detail='No daily limits configured.';
 if(over.length){tone='alert';title='Above set limit';detail=`${shortLabels[over[0].k]}: ${compactNote(over[0].projected)}`;}
 else if(incomplete.length){title='Intake incomplete';detail=`${shortLabels[incomplete[0].k]}: some values unknown`;}
 else if(near.length){tone='alert';title='Near set limit';detail=`${shortLabels[near[0].k]}: ${compactNote(near[0].projected)}`;}
 else if(limits.length){tone='check';title='Within set limits';detail='Based on logged intake and estimated serving.';}
 else if(targets.length){title='Goal progress';detail='Compare with your configured targets.';}
 const primary=over[0]||incomplete[0]||near[0]||targets.find(r=>r.projected.value!==null&&r.projected.ratio<1)||rows.find(r=>r.k==='sugar');
 const highlights=[primary,rows.find(r=>r.k==='kcal'),...rows].filter(Boolean).filter((r,i,a)=>a.findIndex(x=>x.k===r.k)===i).slice(0,2);
 const t=totals(items),old=original?totals(original):null;
 // Only report differences when both estimates are complete.
 const changes=old?['kcal','sugar','protein','fiber','carbs','fat'].flatMap(k=>{const a=old[k],b=t[k];if(a.value===null||b.value===null||a.missing||b.missing)return [];const delta=round(b.value-a.value);return delta===0?[]:[{k,delta,text:`${delta>0?'+':''}${delta} ${unit(k)} ${shortLabels[k]}`}]}):[];
 return {title,tone,detail,highlights,rows,changes,meal:items.map(i=>i.name).join(' · '),summary:`${metric(t,'kcal')} · ${metric(t,'sugar')} sugar`,estimated:items.some(i=>i.source!=='label')};
}
export function decisionText(d,mode='QUICK GLANCE',note=''){
 return [`Before You Eat · ${mode} · Not logged`,d.meal,d.title,d.summary,d.detail,...d.highlights.map(r=>`${shortLabels[r.k]}: ${impactEquation(r)}`),note||d.changes.slice(0,2).map(x=>x.text).join(' · ')].filter(Boolean).join('\n');
}
