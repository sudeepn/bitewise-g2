import {allNutritionKeys,shortLabels} from './budget.js';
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
 const {options,selection}=data;const selected=options[selection];const action=selected?`> ${selected.label} (${selection+1}/${options.length})`:' ';
 const detail=data.kind==='compare'?'Compare · Not logged':data.kind==='review'?'This item: '+itemSummary(data)+'\nProjected: today + item → day / goal\nSolid: today | Lines: item | |: goal':'Daily totals / your configured goals';
 return {...EVENT_LAYER,yPosition:compact?144:240,height:compact?144:48,content:compact?detail+'\n'+action:action};
}
export function actionLayer(data,compact=false){
 const heading=data.kind==='compare'?'Before You Eat · Compare':data.kind==='review'?'Before You Eat · Not logged':'Before You Eat · Today';
 const detail=data.kind==='compare'?`\nEstimated servings · Not logged\n${data.message.slice(0,120)}`:data.kind==='review'?`\nThis item: ${itemSummary(data)}\nProjected: today + item → day / goal\nSolid: today | Lines: item | |: goal`:'';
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
function dashboard(c,p,data){
 const {meals,goals,options,selection,time}=data,t=totals(meals.flatMap(m=>m.items));
 header(c,p,'Before You Eat',`TODAY · ${time}`);
 txt(c,`Today: ${meals.length} ${meals.length===1?'meal':'meals'} logged · ${meals.length?metric(t,'kcal'):'0 kcal'}`,12,64,18,p.bright,700,'left',552);
 txt(c,'Consumed today · intake / daily goal',12,82,14,p.text,600,'left',552);
 nutritionGrid(c,p,data);
 txt(c,'Solid = today   | = goal/max   ≥ = partial',12,237,13,p.text,500,'left',552);
 footer(c,p,options,selection);
}
function itemSummary(data){return `${data.items.map(i=>i.name).join(', ').slice(0,38)} · ${metric(totals(data.items),'kcal')}`}
// High-contrast wide strokes survive 4-bit grayscale quantization. Draw the goal
// marker even at 100%, and preserve visible added intake beyond the daily limit.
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
 const marker=Math.min(x+w-2,Math.max(x+1,x+w*g.marker));
 rect(c,marker-2,y-2,5,h+4,p.bg);rect(c,marker,y-3,2,h+6,p.bright);
}
// Both screens share the same nutrient positions, typography and goal-marker bars.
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
 for(const {k,x,y,w} of nutrientCells(84,48)){
  const r=rows.find(r=>r.k===k),b=preview?r.projected:r.current;
  fitText(c,shortLabels[k],x,y+13,17,p.text,600,'left',125);
  fitText(c,preview?`+${amount(r.meal)} ${b.unit} item`:dailyStatus(b),x+w,y+13,15,p.bright,600,'right',w-129);
  fitText(c,preview?impactEquation(r):`${amount(b)}${b.goal===null?'':'/'+b.goal} ${b.unit}`,x,y+29,16,p.bright,700,'left',w);
  impactBar(c,p,x,y+33,w,11,r);
 }
}
function review(c,p,data){
 const {options,selection}=data;
 header(c,p,'Before You Eat','NOT LOGGED');
 fitText(c,'This item: '+data.items.map(i=>i.name).join(', '),12,64,18,p.bright,700,'left',390);
 fitText(c,metric(totals(data.items),'kcal'),564,64,18,p.bright,700,'right',150);
 txt(c,'Projected day if eaten · after / daily goal',12,82,14,p.text,600,'left',552);
 nutritionGrid(c,p,data);
 txt(c,'Solid = today   /// = this item   | = goal/max   ≥ = partial',12,237,13,p.text,500,'left',552);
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
     impactBarGeometry(c,p,x,y+17,w,9,{used:g.used/scale,proposed:g.proposed/scale,marker:g.marker/scale});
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
function generic(c,p,data){const [title,...rest]=data.body.split('\n');header(c,p,title,'Before You Eat');const lines=wrapped(c,rest.join('\n'),550,17);const shown=lines.slice(0,9);if(lines.length>9)shown[8]+=' …';shown.forEach((s,i)=>txt(c,s,12,56+i*20,17,p.text,400,'left',552));footer(c,p,data.options,data.selection)}
export function drawCanvas(canvas,data,mode='preview'){
 canvas.width=576;canvas.height=288;const c=canvas.getContext('2d');if(!c)throw Error('Canvas unavailable');const p=palette[mode];rect(c,0,0,576,288,p.bg);if(data.kind==='dashboard')dashboard(c,p,data);else if(data.kind==='review')review(c,p,data);else if(data.kind==='compare')compare(c,p,data);else generic(c,p,data);return canvas;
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
 header(c,p,'Before You Eat',data.kind==='compare'?'COMPARE · NOT LOGGED':data.kind==='review'?'NOT LOGGED':'TODAY');
 if(data.kind==='compare')compareGrid(c,p,data,38,true);else compactGrid(c,p,data,38,34);return canvas;
}
// Keep the previously working image dimensions and event-capture geometry.
export function drawCompact(canvas,data){
 canvas.width=576;canvas.height=288;const c=canvas.getContext('2d'),p=palette.device;rect(c,0,0,576,288,p.bg);
 if(data.kind==='compare')compareGrid(c,p,data,146,true);else compactGrid(c,p,data,146,30);footer(c,p,data.options,data.selection);return canvas;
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
