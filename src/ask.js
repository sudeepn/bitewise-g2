import {impactRows, impactEquation, itemAmount} from './impact.js';
import {shortLabels} from './budget.js';
// Compare candidates independently against the same confirmed diary; neither is logged.
export function comparisonRows(answer,meals,goals){return answer.options.slice(0,2).map(o=>({name:o.name,reason:o.reason,rows:impactRows(meals,o.items,goals,['kcal','sugar','protein'])}));}
export function comparisonText(answer,meals,goals){return ['Before You Eat · Compare (not logged)',...comparisonRows(answer,meals,goals).map((o,i)=>`${i+1}. ${o.name.slice(0,36)}\n${o.rows.map(r=>`${shortLabels[r.k]} ${itemAmount(r)} → ${impactEquation(r).split(' → ')[1]}`).join(' | ')}`),answer.message.slice(0,100)].join('\n');}
export function conversationTurn(request,answer){return {request:String(request).slice(0,500),response:[answer.message,...(answer.options||[]).map(o=>`${o.name}: ${o.reason}${o.items?.length?' '+o.items.map(i=>`${i.name} (${i.portion})`).join(', '):''}`)].join('\n').slice(0,650)};}
