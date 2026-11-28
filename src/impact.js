import {totals,round} from './core.js';
import {budget,budgetNote} from './budget.js';
export function impactRows(meals,items,goals,ks){
  const logged=meals.flatMap(m=>m.items), a=totals(logged), b=totals(items), c=totals([...logged,...items]);
  return ks.map(k=>{
    const current=budget(a,k,goals,meals.length), meal=budget(b,k,goals,items.length), projected=budget(c,k,goals,logged.length+items.length);
    const goal=projected.goal, clamp=x=>Math.max(0,Math.min(1,x));
    const used=goal&&current.value!==null?clamp(current.value/goal):0;
    const proposed=goal&&meal.value!==null?Math.min(1-used,clamp(meal.value/goal)):0;
    return {k,current,meal,projected,used,proposed};
  });
}
export function amount(b){return b.value===null?'?':`${b.partial?'≥':''}${b.value}`}
export function impactNote(row){return budgetNote(row.projected)}
export function compactNote(b){
  if(b.value===null)return 'Intake unknown';
  if(b.goal===null)return 'No '+b.type+' set';
  if(b.type==='limit'&&b.value>b.goal)return `${b.partial?'≥':''}${round(b.value-b.goal)} ${b.unit} over limit`;
  if(b.type==='target'&&b.value>=b.goal)return 'Target reached';
  if(b.missing)return 'Incomplete intake';
  if(b.type==='limit'&&b.value===b.goal)return 'Limit reached';
  return `${b.remaining} ${b.unit} ${b.type==='target'?'to target':'remaining'}`;
}

// Use a common axis for the two segments and goal marker. Expand past the goal
// instead of clipping the proposed meal when it would exceed the daily budget.
export function impactGeometry(row){
  const {current,meal,projected}=row;
  if(projected.goal===null||projected.value===null)return null;
  const a=current.value??0,b=meal.value??0;
  const axis=Math.max(projected.goal,a+b);
  return {used:a/axis,proposed:b/axis,marker:projected.goal/axis};
}
export function impactEquation(row){
  const b=row.projected;
  return `${amount(row.current)} + ${amount(row.meal)} → ${amount(b)}${b.goal===null?'':'/'+b.goal} ${b.unit}`;
}
export function itemAmount(row){return `${amount(row.meal)} ${row.meal.unit}`;}
