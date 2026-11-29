import {labels, unit, round, keys} from './core.js';
// Keep the storage schema backward compatible; only these six metrics are visible.
export const allNutritionKeys=['kcal','sugar','protein','fiber','carbs','fat'];
export const primaryKeys=allNutritionKeys;
export const secondaryKeys=keys.filter(k=>!allNutritionKeys.includes(k));
export const goalType=k=>['protein','fiber'].includes(k)?'target':'limit';
export const shortLabels={kcal:'Calories',protein:'Protein',carbs:'Carbs',fat:'Total fat',sugar:'Total sugar',addedSugar:'Added sugar',fiber:'Fibre',satFat:'Sat. fat',sodium:'Sodium'};
export function budget(t,k,goals,mealCount){
  const entry=t[k];
  // An empty diary has zero LOGGED intake; missing values in existing food are unknown.
  const value=mealCount===0?0:entry?.value??null;
  const missing=mealCount===0?0:entry?.missing??0;
  const raw=goals?.[k], goal=Number.isFinite(raw)&&raw>0?raw:null;
  const type=goalType(k), partial=missing>0&&value!==null;
  const ratio=goal!==null&&value!==null?value/goal:null;
  const percent=ratio===null?null:Math.round(ratio*100);
  const remaining=goal!==null&&value!==null&&!missing?round(goal-value):null;
  return {key:k,label:labels[k],unit:unit(k),type,value,missing,partial,goal,ratio,percent,remaining};
}
// A single glanceable header, shared by graphical and native layouts.
export function homeHeading(t,mealCount){
  const b=budget(t,'kcal',{},mealCount);
  const calories=b.value===null?'?':`${b.partial?'≥':''}${b.value}`;
  return `Before You Eat · Today · ${mealCount} ${mealCount===1?'meal':'meals'} · ${calories} kcal`;
}
export function budgetNote(b){
  if(b.value===null)return 'Intake unknown';
  if(b.goal===null)return 'No '+b.type+' set';
  if(b.type==='limit'&&b.value>b.goal)return `${b.partial?'At least ':''}${round(b.value-b.goal)} ${b.unit} over limit`;
  if(b.type==='target'&&b.value>=b.goal)return 'Target reached';
  if(b.partial)return 'Incomplete intake';
  if(b.type==='limit'&&b.remaining===0)return 'Limit reached';
  return `${b.remaining} ${b.unit} ${b.type==='target'?'to target':'remaining'}`;
}
export function budgetLine(b){
  const v=b.value===null?'?':`${b.partial?'>=':''}${b.value}`;
  return `${shortLabels[b.key]} ${v}${b.goal===null?'':'/'+b.goal} ${b.unit}`;
}
export function textBar(b,width=10){
  if(b.ratio===null)return b.goal===null?'Set '+b.type+' on phone':'Intake unknown';
  const filled=Math.max(0,Math.min(width,Math.floor(b.ratio*width)));
  return `[${'#'.repeat(filled)}${'.'.repeat(width-filled)}] ${b.partial?'>=':''}${b.percent}%${b.type==='limit'&&b.ratio>1?' !':b.type==='target'&&b.ratio>=1?' OK':''}`;
}
export function nutritionPanel(t,goals,mealCount,ks){return ks.map(k=>{const b=budget(t,k,goals,mealCount);return budgetLine(b)+'\n'+textBar(b)}).join('\n')}
// Four non-overlapping native text containers; only the action footer captures events.
export function dashboardLayout({totals,goals,mealCount,action,index,count,reviewLines=null,heading=null}){
  const ks=allNutritionKeys;
  const left=ks.filter((_,i)=>i%2===0),right=ks.filter((_,i)=>i%2===1);
  const panel=ks=>ks.map(k=>reviewLines?reviewLines[k]:budgetLine(budget(totals,k,goals,mealCount))).join('\n\n');
  return [
    {containerID:2,containerName:'heading',xPosition:0,yPosition:0,width:576,height:32,content:heading||homeHeading(totals,mealCount),isEventCapture:0,paddingLength:3,borderWidth:0},
    {containerID:3,containerName:'left',xPosition:0,yPosition:32,width:288,height:204,content:panel(left),isEventCapture:0,paddingLength:3,borderWidth:0},
    {containerID:4,containerName:'right',xPosition:288,yPosition:32,width:288,height:204,content:panel(right),isEventCapture:0,paddingLength:3,borderWidth:0},
    {containerID:1,containerName:'main',xPosition:0,yPosition:236,width:576,height:52,content:`> ${action} (${index+1}/${count})`,isEventCapture:1,paddingLength:3,borderWidth:1,borderColor:5}
  ];
}
