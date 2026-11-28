export const keys=['kcal','protein','carbs','fat','sugar','addedSugar','fiber','satFat','sodium'];
export const defaultGoals={kcal:null,protein:null,carbs:null,fat:null,sugar:null,addedSugar:null,fiber:null,satFat:null,sodium:null,preference:'',focus:'balanced nutrition'};
export const round=n=>Math.round(n*10)/10;
export const validDay=s=>typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s;
export const clean=(s,max=200)=>typeof s==='string'?s.trim().slice(0,max):'';
export function normalizeItem(o){
 if(!o||!clean(o.name))throw Error('Food name is required');
 const out={name:clean(o.name,100),portion:clean(o.portion,100)||'Unknown portion',source:['label','estimate'].includes(o.source)?o.source:'estimate',note:clean(o.note,200)};
 for(const k of keys){const v=o[k]; if(v!==null&&(typeof v!=='number'||!Number.isFinite(v)||v<0||v>(k==='sodium'?30000:10000)))throw Error('Invalid '+k);out[k]=v===null?null:round(v)}
 if(out.addedSugar!==null&&out.sugar!==null&&out.addedSugar>out.sugar)out.addedSugar=null;
 return out;
}
export function normalizeItems(items){if(!Array.isArray(items)||!items.length||items.length>20)throw Error('Expected 1–20 food items');return items.map(normalizeItem)}
export function totals(items){const result={};for(const k of keys){const vals=items.map(i=>i[k]);result[k]={value:vals.some(v=>v!==null)?round(vals.reduce((a,v)=>a+(v??0),0)):null,missing:vals.filter(v=>v===null).length}}return result}
export function scale(items,factor){if(!Number.isFinite(factor)||factor<=0||factor>10)throw Error('Invalid portion factor');return items.map(i=>({...i,portion:`${factor} x (${i.portion})`.slice(0,100),...Object.fromEntries(keys.map(k=>[k,i[k]===null?null:round(i[k]*factor)]))}))}
export function normalizeGoals(x){const out={...defaultGoals};for(const k of keys){const v=x[k];if(v!==null&&v!==undefined){if(typeof v!=='number'||!Number.isFinite(v)||v<=0||v>(k==='sodium'?30000:10000))throw Error('Invalid goal '+k);out[k]=round(v)}}out.preference=clean(x.preference,250);out.focus=clean(x.focus,150)||defaultGoals.focus;return out}
export function normalizeMeal(x){if(!/^[a-zA-Z0-9-]{16,80}$/.test(x.id||''))throw Error('Invalid meal id');if(!validDay(x.localDay)||typeof x.consumedAt!=='string'||!Number.isFinite(Date.parse(x.consumedAt)))throw Error('Invalid meal date');return {id:x.id,localDay:x.localDay,consumedAt:new Date(x.consumedAt).toISOString(),items:normalizeItems(x.items)}}
const itemSchema={type:'object',additionalProperties:false,properties:{name:{type:'string'},portion:{type:'string'},source:{type:'string',enum:['label','estimate']},note:{type:'string'},...Object.fromEntries(keys.map(k=>[k,{type:['number','null']}]))},required:['name','portion','source','note',...keys]};
export const answerSchema={type:'object',additionalProperties:false,properties:{kind:{type:'string',enum:['meal','advice','clarify','compare']},items:{type:'array',items:itemSchema},message:{type:'string'},options:{type:'array',items:{type:'object',additionalProperties:false,properties:{name:{type:'string'},reason:{type:'string'},items:{type:'array',items:itemSchema}},required:['name','reason','items']}}},required:['kind','items','message','options']};
export function normalizeAnswer(x){
 if(!['meal','advice','clarify','compare'].includes(x.kind))throw Error('Invalid AI result');
 const options=Array.isArray(x.options)?x.options.slice(0,x.kind==='compare'?2:3).map(o=>({name:clean(o.name,100),reason:clean(o.reason,200),...(x.kind==='compare'?{items:normalizeItems(o.items)}:{})})):[];
 if(x.kind==='compare'&&(options.length!==2||options.some(o=>!o.name)))throw Error('Invalid comparison');
 return {kind:x.kind,items:x.kind==='meal'?normalizeItems(x.items):[],message:clean(x.message,650),options};
}
