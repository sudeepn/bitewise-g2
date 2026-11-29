import {allNutritionKeys,shortLabels,homeHeading} from './budget.js';
import {totals,metric} from './core.js';
import {impactRows,amount,compactNote,impactGeometry,impactEquation} from './impact.js';
// Keep native event capture separate from images; some firmware rejects wide tiles.
export const LEGACY_TILES=Array.from({length:4},(_,i)=>({containerID:10+i,containerName:'tile'+i,xPosition:(i%2)*288,yPosition:Math.floor(i/2)*120,width:288,height:120,zOrderIndex:2+i}));
export const LEGACY_COMPACT_TILES=Array.from({length:4},(_,i)=>({containerID:10+i,containerName:'tile'+i,xPosition:i*144,yPosition:0,width:144,height:144,zOrderIndex:2+i}));
// Preserve the proven tile dimensions; shift the images down, keeping a native
// event-capture strip above them, never overlapping any image container.
export const TILE_LAYOUT=LEGACY_TILES.map(t=>({...t,yPosition:t.yPosition+48}));
export const COMPACT_TILES=LEGACY_COMPACT_TILES.map(t=>({...t,yPosition:144}));
export const EVENT_LAYER={containerID:1,containerName:'main',xPosition:0,yPosition:240,width:576,height:48,zOrderIndex:1,content:'Before You Eat',isEventCapture:1,borderWidth:0,borderColor:0,paddingLength:2};
export function legacyActionLayer(data,compact=false){
 const {options,selection}=data;const selected=options[selection];const action=data.kind==='voice'?(data.finishing?'Finishing…':'Tap: finish · Double tap: cancel'):selected?`> ${selected.label} (${selection+1}/${options.length})`:' ';
 const detail=data.kind==='voice'?(data.status+'\n'+(data.transcript||'Start speaking…').slice(-180)+'\nTap: finish · Double tap: cancel'):data.kind==='decision'?`${data.suggestion?'Suggestion':'Quick Glance'} · Not logged\n${data.decision.meal.slice(0,70)}\n${data.note||data.decision.detail}`.slice(0,210):data.kind==='advice'?(data.answer?.kind==='coach'?'Connect':'Advice · Not logged'):data.kind==='compare'?'Compare · Not logged':data.kind==='review'?'This item: '+itemSummary(data)+'\nProjected: today + item → day / goal\nSolid: today · Lines: item':'';
 return {...EVENT_LAYER,yPosition:compact?144:240,height:compact?144:48,content:compact?[detail,action].filter(Boolean).join('\n'):action};
}
export function actionLayer(data,compact=false){
 const heading=data.kind==='voice'?'Before You Eat · Ask / Log':data.kind==='decision'?`Before You Eat · ${data.suggestion?'Suggestion':'Quick Glance'} · Not logged`:data.kind==='advice'?(data.answer?.kind==='coach'?'Before You Eat · Connect':'Before You Eat · Advice'):data.kind==='compare'?'Before You Eat · Compare':data.kind==='review'?(data.suggestion?'Before You Eat · Suggestion · Not logged':'Before You Eat · Not logged'):homeHeading(totals((data.meals||[]).flatMap(m=>m.items)),(data.meals||[]).length);
 const detail=data.kind==='voice'?`\n${data.status}\n${(data.transcript||'Start speaking…').slice(-175)}`:data.kind==='decision'?`\n${data.decision.meal.slice(0,70)}\n${data.decision.title} · ${data.decision.summary}\n${data.note||data.decision.detail}`.slice(0,245):data.kind==='advice'?`\n${data.answer?.message?.slice(0,180)||''}`:data.kind==='compare'?`\nEstimated servings · Not logged\n${data.message.slice(0,120)}`:data.kind==='review'?`\nThis item: ${itemSummary(data)}\nProjected: today + item → day / goal\nSolid: today · Lines: item`:'';
 return {...EVENT_LAYER,yPosition:0,height:compact?144:48,content:heading+(compact?detail:'')};
}
export const palette={preview:{bg:'#08120b',bright:'#b7ffc0',text:'#a9f7ad',muted:'#80ba87',line:'#365b3e',track:'#29462e',meal:'#5b8d61'},device:{bg:'#000000',bright:'#ffffff',text:'#eeeeee',muted:'#bbbbbb',line:'#666666',track:'#444444',meal:'#999999'}};
function txt(c,s,x,y,size,color,weight=400,align='left',max=Infinity){c.font=`${weight} ${size}px Arial, sans-serif`;c.fillStyle=color;c.textAlign=align;c.textBaseline='alphabetic';s=String(s??'');if(c.measureText(s).width>max){while(s.length&&c.measureText(s+'…').width>max)s=s.slice(0,-1);s+='…'}c.fillText(s,x,y)}
function fitText(c,s,x,y,size,color,weight,align,max,min=10){
 s=String(s??'');while(size>min){c.font=`${weight} ${size}px Arial, sans-serif`;if(c.measureText(s).width<=max)break;size--;}txt(c,s,x,y,size,color,weight,align,max);
}
function rect(c,x,y,w,h,fill,r=0){if(w<=0||h<=0)return;c.fillStyle=fill;c.beginPath();if(r&&c.roundRect)c.roundRect(x,y,w,h,Math.min(r,w/2,h/2));else c.rect(x,y,w,h);c.fill()}
function rule(c,y,p){rect(c,12,y,552,1,p.line)}
function header(c,p,left,right){txt(c,left,12,23,19,p.text,700,'left',350);txt(c,right,564,23,14,p.muted,500,'right',200);rule(c,34,p)}
function footer(c,p,options,sel){rule(c,239,p);if(!options.length){txt(c,'Before You Eat',288,270,15,p.muted,500,'center');return}const w=552/options.length;options.forEach((o,i)=>{const x=12+i*w;if(i===sel)rect(c,x+2,250,w-4,28,p.text,4);txt(c,o.short||o.label,x+w/2,269,16,i===sel?p.bg:p.text,i===sel?700:500,'center',w-10)})}
// Shared 2 × 3 grid, with wider cells and independent clipping.
export function nutrientCells(top,step){return allNutritionKeys.map((k,i)=>({k,x:12+i%2*282,y:top+Math.floor(i/2)*step,w:270,step}));}
function dashboardHeader(c,p,data){
 const meals=data.meals||[];
 fitText(c,homeHeading(totals(meals.flatMap(m=>m.items)),meals.length),12,23,19,p.bright,700,'left',552,14);
 rule(c,34,p);
}
function dashboard(c,p,data){
 const {options,selection}=data;
 dashboardHeader(c,p,data);
 nutritionGrid(c,p,data);
 txt(c,'≥ = partial',12,237,13,p.text,500,'left',552);
 footer(c,p,options,selection);
}
function itemSummary(data){return `${data.items.map(i=>i.name).join(', ').slice(0,38)} · ${metric(totals(data.items),'kcal')}`}
// High-contrast wide strokes survive 4-bit grayscale quantization.
// Preserve visible added intake beyond the daily limit.
function impactBar(c,p,x,y,w,h,row){
 const g=impactGeometry(row);if(!g)return;impactBarGeometry(c,p,x,y,w,h,g);
}
function impactBarGeometry(c,p,x,y,w,h,g){
 rect(c,x,y,w,h,p.track,1);
 rect(c,x,y,w*g.used,h,p.bright);
 if(g.proposed>0){const left=x+w*g.used,span=w*g.proposed;
  rect(c,left,y,span,h,p.bg);c.save();c.beginPath();c.rect(left,y,span,h);c.clip();
  c.strokeStyle=p.bright;c.lineWidth=2.5;
  for(let d=-h;d<span+h;d+=8){c.beginPath();c.moveTo(left+d,y+h);c.lineTo(left+d+h,y);c.stroke()}
  c.restore();rect(c,left,y,span,1,p.bright);rect(c,left,y+h-1,span,1,p.bright);
 }
}
// Both screens share the same nutrient positions, typography and progress bars.
function dailyStatus(b){
 if(b.value===null)return 'Unknown';
 if(b.goal===null)return 'No goal';
 if(b.type==='limit'&&b.value>b.goal)return compactNote(b).replace(' over limit',' over');
 if(b.type==='target'&&b.value>=b.goal)return 'Goal met';
 if(b.missing)return 'Partial';
 if(b.type==='limit'&&b.value===b.goal)return 'Max reached';
 return `${b.remaining} ${b.unit} ${b.type==='target'?'to goal':'left'}`;
}
function nutritionGrid(c,p,data){
 const preview=data.kind==='review';
 const rows=impactRows(data.meals,preview?data.items:[],data.goals,allNutritionKeys);
 for(const {k,x,y,w} of nutrientCells(preview?84:54,preview?48:60)){
  const r=rows.find(r=>r.k===k),b=preview?r.projected:r.current;
  fitText(c,shortLabels[k],x,y+13,17,p.text,600,'left',125);
  fitText(c,preview?`+${amount(r.meal)} ${b.unit} item`:dailyStatus(b),x+w,y+13,15,p.bright,600,'right',w-129);
  fitText(c,preview?impactEquation(r):`${amount(b)}${b.goal===null?'':'/'+b.goal} ${b.unit}`,x,y+29,16,p.bright,700,'left',w);
  impactBar(c,p,x,y+33,w,11,r);
 }
}
function review(c,p,data){
 const {options,selection}=data;
 header(c,p,'Before You Eat',data.suggestion?'SUGGESTION · NOT LOGGED':'NOT LOGGED');
 fitText(c,'This item: '+data.items.map(i=>i.name).join(', '),12,64,18,p.bright,700,'left',390);
 fitText(c,metric(totals(data.items),'kcal'),564,64,18,p.bright,700,'right',150);
 txt(c,'Projected day if eaten · after / daily goal',12,82,14,p.text,600,'left',552);
 nutritionGrid(c,p,data);
 txt(c,'Solid = today   /// = this item   ≥ = partial',12,237,13,p.text,500,'left',552);
 footer(c,p,options,selection);
}
function compactGrid(c,p,data,top,step){
 const review=data.kind==='review';
 const rows=impactRows(data.meals,review?data.items:[],data.goals,allNutritionKeys);
 for(const {k,x,y,w} of nutrientCells(top,step)){
  const r=rows.find(r=>r.k===k),b=review?r.projected:r.current;
  fitText(c,shortLabels[k],x,y+10,13,p.text,600,'left',125);
  fitText(c,review?`+${amount(r.meal)} ${b.unit} item`:dailyStatus(b),x+w,y+10,12,p.bright,600,'right',w-129);
  const value=review?impactEquation(r):`${amount(b)}${b.goal===null?'':'/'+b.goal} ${b.unit}`;
  fitText(c,value,x,y+22,13,p.bright,700,'left',w);
  impactBar(c,p,x,y+24,w,4,r);
 }
}
// Both choices are evaluated independently against the same diary. Use a common
// scale for each nutrient so the bars are visually comparable across cards.
function compareGrid(c,p,data,top,compact=false){
 const choices=data.choices;
 const step=compact?23:43, start=top+(compact?13:24);
 for(let i=0;i<choices.length;i++){
  const o=choices[i],x=12+i*282,w=270;
  fitText(c,`${i+1}. ${o.name}`,x,top+(compact?10:17),compact?14:18,p.bright,700,'left',w);
  o.rows.forEach((r,j)=>{
   const y=start+j*step,b=r.projected,goal=b.goal;
   const v=`${amount(r.meal)} ${b.unit} item → ${amount(b)}${goal===null?'':'/'+goal} ${b.unit}`;
   fitText(c,`${shortLabels[r.k]}: ${v}`,x,y+12,compact?12:15,p.bright,600,'left',w);
   if(!compact){
    const g=impactGeometry(r);if(g){const axis=Math.max(goal,...choices.map(ch=>ch.rows[j].projected.value??0));
     const scale=axis/Math.max(goal,(r.current.value??0)+(r.meal.value??0));
     // Draw a shared-axis version of the same solid/striped chart.
     impactBarGeometry(c,p,x,y+17,w,9,{used:g.used/scale,proposed:g.proposed/scale});
    }
    fitText(c,compactNote(b),x,y+38,12,p.text,400,'left',w);
   }
  });
 }
}
function compare(c,p,data){
 header(c,p,'Before You Eat','COMPARE · NOT LOGGED');
 txt(c,'Estimated portions · item → projected / goal',12,61,14,p.text,600,'left',552);
 compareGrid(c,p,data,67);
 fitText(c,data.message,12,233,14,p.bright,600,'left',552);
 footer(c,p,data.options,data.selection);
}
function wrapped(c,text,max,size){c.font=`400 ${size}px Arial, sans-serif`;return String(text).split('\n').flatMap(line=>{if(!line)return [''];const result=[];let s='';for(const word of line.split(/\s+/)){const next=s?s+' '+word:word;if(s&&c.measureText(next).width>max){result.push(s);s=word}else s=next}if(s)result.push(s);return result})}
// Monochrome status glyphs shared by Quick Glance, suggestions and advice.
function decisionIcon(c,p,x,y,tone,size=34){
 const r=size/2;rect(c,x-r,y-r,size,size,p.line,5);rect(c,x-r+2,y-r+2,size-4,size-4,p.bg,4);
 if(tone==='check'){c.strokeStyle=p.bright;c.lineWidth=3;c.beginPath();c.moveTo(x-9,y);c.lineTo(x-3,y+6);c.lineTo(x+10,y-7);c.stroke();}
 else {txt(c,tone==='alert'?'!':'i',x,y+size*.29,size*.8,p.bright,700,'center',size);}
}
function decisionBars(c,p,d,y,compact=false){
 d.highlights.forEach((r,i)=>{const x=12+i*282,w=270,b=r.projected;
 fitText(c,shortLabels[r.k],x,y,compact?13:16,p.text,600,'left',115);
 fitText(c,`+${amount(r.meal)} ${b.unit}`,x+w,y,compact?13:16,p.bright,700,'right',150);
 fitText(c,impactEquation(r),x,y+(compact?15:19),compact?13:16,p.bright,700,'left',w);
 impactBar(c,p,x,y+(compact?19:24),w,compact?6:11,r);
 fitText(c,compactNote(b),x,y+(compact?38:52),compact?12:14,p.text,500,'left',w);
 });
}
function decision(c,p,data){
 const d=data.decision;header(c,p,'Before You Eat',data.suggestion?'SUGGESTION · NOT LOGGED':'QUICK GLANCE · NOT LOGGED');
 fitText(c,d.meal,12,65,19,p.bright,700,'left',552,13);
 decisionIcon(c,p,34,94,d.tone,34);fitText(c,d.title,62,101,25,p.bright,700,'left',500);
 fitText(c,d.summary+(d.estimated?' · Est.':''),62,123,16,p.text,600,'left',500);
 decisionBars(c,p,d,151);
 const note=data.note||d.detail;const delta=data.suggestion?d.changes.slice(0,2).map(x=>x.text).join(' · '):'';
 fitText(c,delta?'vs original: '+delta:note,12,221,14,p.bright,600,'left',552);
 fitText(c,delta?note:'Solid: today · Lines: item · ≥: partial',12,236,12,p.text,500,'left',552);
 footer(c,p,data.options,data.selection);
}
function decisionCompact(c,p,data,top,legacy=false){
 const d=data.decision;
 decisionIcon(c,p,27,top+17,d.tone,24);fitText(c,d.title,46,top+22,18,p.bright,700,'left',510);
 fitText(c,d.summary+(d.estimated?' · Est.':''),12,top+38,13,p.text,600,'left',552);
 decisionBars(c,p,d,top+52,true);
 if(legacy)fitText(c,data.note||d.detail,12,top+103,12,p.text,500,'left',552);
}
function advice(c,p,data){
 const a=data.answer||{},title=a.title||(a.kind==='clarify'?'One question':'Your nutrition answer');header(c,p,'Before You Eat',a.kind==='coach'?'CONNECT':'NOT LOGGED');
 decisionIcon(c,p,34,70,'info',34);fitText(c,title,62,77,23,p.bright,700,'left',500);
 const lines=wrapped(c,[a.message,...(a.options||[]).map(o=>o.name+': '+o.reason)].filter(Boolean).join('\n'),552,17);
 lines.slice(0,7).forEach((line,i)=>txt(c,line+(i===6&&lines.length>7?' …':''),12,100+i*21,17,p.text,500,'left',552));footer(c,p,data.options,data.selection);
}
function adviceCompact(c,p,data,top){const a=data.answer||{};decisionIcon(c,p,27,top+16,'info',24);fitText(c,a.title||(a.kind==='clarify'?'One question':'Nutrition advice'),46,top+22,18,p.bright,700,'left',510);const lines=wrapped(c,[a.message,...(a.options||[]).map(o=>o.name+': '+o.reason)].filter(Boolean).join('\n'),552,13);lines.slice(0,4).forEach((line,i)=>txt(c,line+(i===3&&lines.length>4?' …':''),12,top+38+i*14,13,p.text,500,'left',552));}
function voiceLines(c,text,w,size,count){const lines=wrapped(c,text||'Start speaking…',w,size);const shown=lines.slice(-count);if(lines.length>count)shown[0]='… '+shown[0];return shown}
function voiceMeter(c,p,data,y){const pattern=[.25,.6,.4,.8,.55,1,.7,.45,.9,.55,.35,.75,.5,.3,.2];pattern.forEach((v,i)=>{const h=3+Math.round(28*v*Math.max(0,Math.min(1,data.level||0)));rect(c,432+i*8,y-h/2,4,h,p.bright,1)})}
function voice(c,p,data){header(c,p,'Before You Eat','ASK / LOG');rect(c,12,54,9,9,p.bright,4);fitText(c,data.status,29,65,17,p.bright,700,'left',388);voiceMeter(c,p,data,60);rect(c,12,82,552,144,p.track,6);rect(c,14,84,548,140,p.bg,5);voiceLines(c,data.transcript,522,21,5).forEach((line,i)=>txt(c,line,26,109+i*25,21,p.bright,400,'left',522));txt(c,'Nothing logged · '+(data.finishing?'Finalizing speech':'Tap to finish · Double tap to cancel'),12,236,12,p.muted,500,'left',552);voiceFooter(c,p,data)}
function voiceFooter(c,p,data){rule(c,239,p);rect(c,14,250,268,28,p.text,4);txt(c,data.finishing?'Finishing…':'Finish & Analyze',148,269,16,p.bg,700,'center',260);txt(c,'Cancel (double tap)',426,269,15,p.text,500,'center',260)}
function voiceCompact(c,p,data,top,legacy=false){fitText(c,data.status,12,top+18,17,p.bright,700,'left',410);voiceMeter(c,p,data,top+12);voiceLines(c,data.transcript,550,17,legacy?4:3).forEach((line,i)=>txt(c,line,12,top+41+i*19,17,p.text,400,'left',552));if(!legacy)voiceFooter(c,p,data)}
function generic(c,p,data){const [title,...rest]=data.body.split('\n');header(c,p,title,'Before You Eat');const lines=wrapped(c,rest.join('\n'),550,17);const shown=lines.slice(0,9);if(lines.length>9)shown[8]+=' …';shown.forEach((s,i)=>txt(c,s,12,56+i*20,17,p.text,400,'left',552));footer(c,p,data.options,data.selection)}
export function drawCanvas(canvas,data,mode='preview'){
 canvas.width=576;canvas.height=288;const c=canvas.getContext('2d');if(!c)throw Error('Canvas unavailable');const p=palette[mode];rect(c,0,0,576,288,p.bg);if(data.kind==='dashboard')dashboard(c,p,data);else if(data.kind==='review')review(c,p,data);else if(data.kind==='compare')compare(c,p,data);else if(data.kind==='decision')decision(c,p,data);else if(data.kind==='advice')advice(c,p,data);else if(data.kind==='voice')voice(c,p,data);else generic(c,p,data);return canvas;
}
// SDK >=0.0.12 transport: 2 gray pixels per byte, high nibble is left pixel.
export function packGray4(rgba,width,height){
 if(!Number.isInteger(width)||width%2||rgba.length!==width*height*4)throw Error('Invalid gray4 dimensions');
 const bytes=new Uint8Array(width*height/2);
 const lum=i=>Math.round((.299*rgba[i]+.587*rgba[i+1]+.114*rgba[i+2])*(rgba[i+3]/255)/17);
 for(let i=0,j=0;i<rgba.length;i+=8,j++)bytes[j]=(lum(i)<<4)|lum(i+4);
 return bytes;
}
export function tileImages(canvas,layout=TILE_LAYOUT){const c=canvas.getContext('2d');return layout.map(t=>{const rgba=c.getImageData(t.xPosition,t.yPosition,t.width,t.height).data;return {...t,bytes:packGray4(rgba,t.width,t.height)}})}
export function sameBytes(a,b){return !!a&&a.length===b.length&&b.every((v,i)=>v===a[i])}
export async function sendTiles(bridge,tiles,previous={}){const next={...previous};for(const t of tiles){if(sameBytes(previous[t.containerID],t.bytes))continue;const status=await bridge.updateImageRawData({containerID:t.containerID,containerName:t.containerName,imageData:Array.from(t.bytes)});if(status!=='success')throw Error(`${t.width}x${t.height} tile ${t.containerID}: ${status}`);next[t.containerID]=t.bytes}return next}
// Compact hardware-safe layout: 4 narrow tiles across the top, native controls below.
export function drawLegacyCompact(canvas,data){
 canvas.width=576;canvas.height=288;const c=canvas.getContext('2d'),p=palette.device;rect(c,0,0,576,288,p.bg);
 if(data.kind==='voice'){header(c,p,'Before You Eat','ASK / LOG');voiceCompact(c,p,data,36,true);return canvas}if(data.kind==='dashboard')dashboardHeader(c,p,data);else header(c,p,'Before You Eat',data.kind==='compare'?'COMPARE · NOT LOGGED':data.suggestion?'SUGGESTION · NOT LOGGED':'NOT LOGGED');
 if(data.kind==='decision')decisionCompact(c,p,data,36,true);else if(data.kind==='advice')adviceCompact(c,p,data,36);else if(data.kind==='compare')compareGrid(c,p,data,38,true);else compactGrid(c,p,data,38,34);return canvas;
}
// Keep the previously working image dimensions and event-capture geometry.
export function drawCompact(canvas,data){
 canvas.width=576;canvas.height=288;const c=canvas.getContext('2d'),p=palette.device;rect(c,0,0,576,288,p.bg);
 if(data.kind==='voice'){voiceCompact(c,p,data,146);return canvas}if(data.kind==='decision')decisionCompact(c,p,data,146);else if(data.kind==='advice')adviceCompact(c,p,data,146);else if(data.kind==='compare')compareGrid(c,p,data,146,true);else compactGrid(c,p,data,146,30);footer(c,p,data.options,data.selection);return canvas;
}
export const graphicsModes=['wide','compact','legacy-wide','legacy-compact'];
export function graphicsLayout(data,mode){
 switch(mode){
 case 'wide':return {layout:TILE_LAYOUT,action:actionLayer(data)};
 case 'compact':return {layout:COMPACT_TILES,action:actionLayer(data,true)};
 case 'legacy-wide':return {layout:LEGACY_TILES,action:legacyActionLayer(data)};
 case 'legacy-compact':return {layout:LEGACY_COMPACT_TILES,action:legacyActionLayer(data,true)};
 default:throw Error('Unknown graphics mode');
 }
}
