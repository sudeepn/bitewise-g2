import {test} from 'node:test';
import assert from 'node:assert/strict';
import {keys} from '../src/core.js';
import {quickDecision,decisionText} from '../src/decision.js';
import {drawCanvas,drawCompact,drawLegacyCompact,graphicsModes,graphicsLayout} from '../src/glass-graphics.js';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
const item=(name,kcal,sugar,protein)=>({...Object.fromEntries(keys.map(k=>[k,0])),name,portion:'1 serving',source:'estimate',note:'Estimated',kcal,sugar,protein});
const meals=[{items:[item('Earlier meal',1100,20,38)]}], original=[item('Chicken, naan and cola',1050,42,38)], suggested=[item('Chicken, roti and water',550,8,35)],goals={kcal:2000,sugar:50,protein:80};
test('quick decision uses computed projections, not AI conclusions; goals are not prescriptions',()=>{
 const d=quickDecision(meals,original,goals);assert.equal(d.title,'Above set limit');assert.equal(d.highlights[0].k,'sugar');assert.equal(d.highlights[0].projected.value,62);assert.match(d.detail,/12 g over/);
 const s=quickDecision(meals,suggested,goals,original);assert.equal(s.title,'Near set limit');assert.equal(s.highlights[0].k,'kcal');assert.equal(s.changes.find(c=>c.k==='sugar').delta,-34);assert.equal(s.changes.find(c=>c.k==='protein').delta,-3);assert.match(decisionText(s,'SUGGESTION'),/Not logged/);
 assert.equal(quickDecision([],suggested,{}).title,'Meal estimate');assert.equal(quickDecision([],suggested,{protein:10}).title,'Goal progress');assert.equal(quickDecision([],suggested,{protein:10,kcal:2000}).title,'Within set limits');
});
test('unknown or partial intake cannot claim within limits, nor yield a precise delta',()=>{
 const unknown=[{...suggested[0],sugar:null}];const d=quickDecision(meals,unknown,goals,original);assert.equal(d.title,'Intake incomplete');assert.ok(!d.changes.some(c=>c.k==='sugar'));
 const over=quickDecision([{items:[{...original[0],sugar:70},{...original[0],sugar:null}]}],unknown,goals);assert.equal(over.title,'Above set limit');assert.match(over.detail,/≥/);
});
test('both decision and suggestion render in all image modes without clipping rectangles, with striped bars and graphical buttons',()=>{
 const texts=[],rects=[],strokes=[];const ctx={font:'',fillStyle:'',beginPath(){},rect(x,y,w,h){rects.push([x,y,w,h])},roundRect(x,y,w,h){this.rect(x,y,w,h)},fill(){},measureText(s){return {width:s.length*6}},fillText(s,x,y){texts.push([s,x,y])},save(){},restore(){},clip(){},moveTo(){},lineTo(){},stroke(){strokes.push(this.lineWidth)}};
 for(const suggestion of [false,true]){const data={kind:'decision',decision:quickDecision(meals,suggestion?suggested:original,goals,suggestion?original:null),suggestion,note:suggestion?'Keep the chicken. Change sides.':'',options:[{label:'Details'},{label:suggestion?'Original':'Make It Fit'},{label:'Log meal'},{label:'Discard'}],selection:0};
 for(const draw of [drawCanvas,drawCompact,drawLegacyCompact]){texts.length=rects.length=strokes.length=0;draw({getContext:()=>ctx},data,'device');assert.ok(texts.some(([s])=>s===data.decision.title));assert.ok(strokes.includes(2.5));assert.ok(texts.every(([,x,y])=>x>=0&&x<=576&&y>=0&&y<=288));assert.ok(rects.every(([x,y,w,h])=>x>=0&&y>=0&&x+w<=576&&y+h<=288));if(draw!==drawLegacyCompact)assert.ok(texts.some(([s])=>s==='Log meal'));}
 for(const mode of graphicsModes){const {action}=graphicsLayout(data,mode);assert.equal(action.isEventCapture,1);assert.match(action.content,mode==='legacy-wide'?/Details/:/Not logged/);}
 }
});
test('advice and menu suggestions share the graphical style and retain follow-up controls',()=>{
 const texts=[];const ctx={font:'',fillStyle:'',beginPath(){},rect(){},roundRect(){},fill(){},measureText(s){return {width:s.length*6}},fillText(s){texts.push(s)}};
 const data={kind:'advice',answer:{kind:'advice',message:'Consider dal.',options:[{name:'Dal',reason:'Protein and fibre'}]},options:[{label:'Follow-up by voice'},{label:'Home'}],selection:0};
 for(const draw of [drawCanvas,drawCompact,drawLegacyCompact]){texts.length=0;draw({getContext:()=>ctx},data,'device');assert.ok(texts.some(s=>s.includes('Consider dal.')));assert.ok(texts.some(s=>s.includes('Protein and fibre')));}
});
test('Make It Fit does not mutate original, switching and details never writes; only explicit confirmation writes selected meal',async()=>{
 const source=await readFile(new URL('../src/main.js',import.meta.url),'utf8');const start=source.indexOf('async function makeFit()'),end=source.indexOf('function discard()');const originalMeal={id:'original',items:original},alternative={id:'alternative',items:suggested},state={pending:originalMeal,screen:'quick',today:meals,goals};const calls=[];
 const ctx={state,run:async fn=>fn(),render(){},refresh:async()=>{},dayOf:()=> '2026-11-29',api:async(path,method,body)=>{calls.push([path,body]);return {kind:'meal',mode:'fit',items:suggested,message:'Swap sides.'}},pendingMeal:()=>alternative,quickDecision,go:screen=>state.screen=screen,clearFit(){},discard(){}};
 const f=runInNewContext(source.slice(start,end)+'\n({makeFit,toggleFit,quickOptions,save})',ctx);await f.makeFit();assert.equal(state.pending,alternative);assert.equal(state.fitOriginal,originalMeal);assert.equal(calls[0][1].mode,'fit');assert.equal(calls[0][1].pending,original);assert.equal(f.quickOptions()[1].short,'Original');f.toggleFit();assert.equal(state.pending,originalMeal);assert.equal(f.quickOptions()[1].short,'Suggestion');f.toggleFit();assert.equal(state.pending,alternative);assert.equal(calls.length,1);await f.save();assert.equal(calls[1][0],'/api/meals');assert.equal(calls[1][1],alternative);
});
