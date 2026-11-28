import {primaryKeys,secondaryKeys,budget,shortLabels} from './budget.js';
import {totals,metric} from './core.js';
import {impactRows,amount,compactNote,impactGeometry,impactEquation} from './impact.js';
// Keep native event capture separate from images; some firmware rejects wide tiles.
export const LEGACY_TILES=Array.from({length:4},(_,i)=>({containerID:10+i,containerName:'tile'+i,xPosition:(i%2)*288,yPosition:Math.floor(i/2)*120,width:288,height:120,zOrderIndex:2+i}));
export const LEGACY_COMPACT_TILES=Array.from({length:4},(_,i)=>({containerID:10+i,containerName:'tile'+i,xPosition:i*144,yPosition:0,width:144,height:144,zOrderIndex:2+i}));
// Preserve the proven tile dimensions; shift the images down, keeping a native
// event-capture strip above them, never overlapping any image container.
export const TILE_LAYOUT=LEGACY_TILES.map(t=>({...t,yPosition:t.yPosition+48}));
export const COMPACT_TILES=LEGACY_COMPACT_TILES.map(t=>({...t,yPosition:144}));
export const EVENT_LAYER={containerID:1,containerName:'main',xPosition:0,yPosition:240,width:576,height:48,zOrderIndex:1,content:'Swipe: options | Tap: select',isEventCapture:1,borderWidth:0,borderColor:0,paddingLength:2};
export function legacyActionLayer(data,compact=false){const {options,selection}=data;const selected=options[selection];const action=selected?`> ${selected.label} (${selection+1}/${options.length})`:' ';let content=action+'\nSwipe: options | Tap: select';if(compact){if(data.kind==='review'){content='This item: '+itemSummary(data)+'\nProjected: today + item → day / goal\nSolid: today · Lines: item · |: goal\n'+action+'\nSwipe: options | Tap: select';}else{content='Daily totals / your configured goals\n'+action+'\nSwipe: options | Tap: select'}}return {...EVENT_LAYER,yPosition:compact?144:240,height:compact?144:48,content:content.trim()||'Before You Eat'}}
export function actionLayer(data,compact=false){
 const {options,selection}=data, selected=options[selection];
 const heading=data.kind==='review'?'Before You Eat · Not logged':`Before You Eat · ${data.secondary?'More nutrition':'Today'}`;
 const hint='Swipe: options | Tap: select';
 const detail=data.kind==='review'?`\nThis item: ${itemSummary(data)}\nProjected: today + item → day / goal\nSolid: today · Lines: item · |: goal`:'';
 return {...EVENT_LAYER,yPosition:0,height:compact?144:48,content:heading+(compact?detail+'\n'+(selected?.label||''):'')+'\n'+hint};
}
export const palette={preview:{bg:'#08120b',bright:'#b7ffc0',text:'#a9f7ad',muted:'#80ba87',line:'#365b3e',track:'#29462e',meal:'#5b8d61'},device:{bg:'#000000',bright:'#ffffff',text:'#eeeeee',muted:'#bbbbbb',line:'#666666',track:'#444444',meal:'#999999'}};
function txt(c,s,x,y,size,color,weight=400,align='left',max=Infinity){c.font=`${weight} ${size}px Arial, sans-serif`;c.fillStyle=color;c.textAlign=align;c.textBaseline='alphabetic';s=String(s??'');if(c.measureText(s).width>max){while(s.length&&c.measureText(s+'…').width>max)s=s.slice(0,-1);s+='…'}c.fillText(s,x,y)}
function rect(c,x,y,w,h,fill,r=0){if(w<=0||h<=0)return;c.fillStyle=fill;c.beginPath();if(r&&c.roundRect)c.roundRect(x,y,w,h,Math.min(r,w/2,h/2));else c.rect(x,y,w,h);c.fill()}
function rule(c,y,p){rect(c,12,y,552,1,p.line)}
function header(c,p,left,right){txt(c,left,12,23,19,p.text,700,'left',350);txt(c,right,564,23,14,p.muted,500,'right',200);rule(c,34,p)}
function footer(c,p,options,sel){rule(c,239,p);if(!options.length){txt(c,'Before You Eat',288,270,15,p.muted,500,'center');return}const w=552/options.length;options.forEach((o,i)=>{const x=12+i*w;if(i===sel)rect(c,x+2,250,w-4,28,p.text,4);txt(c,o.short||o.label,x+w/2,269,14,i===sel?p.bg:p.text,i===sel?700:500,'center',w-10)})}
function bar(c,p,x,y,w,b,used,proposed=0){rect(c,x,y,w,10,p.track,2);rect(c,x,y,w*used,10,p.text,2);if(proposed>0){const left=x+w*used,span=w*proposed;rect(c,left,y,span,10,p.meal,1);c.save();c.beginPath();c.rect(left,y,span,10);c.clip();c.strokeStyle=p.bright;c.lineWidth=1;for(let d=-10;d<span+10;d+=6){c.beginPath();c.moveTo(left+d,y+10);c.lineTo(left+d+10,y);c.stroke()}c.restore()}if(b.type==='limit'&&b.ratio>1){rect(c,x+w-3,y-2,3,14,p.bright)}}
function dashboard(c,p,data){const {meals,goals,secondary,options,selection,time}=data;const t=totals(meals.flatMap(m=>m.items)),ks=secondary?secondaryKeys:primaryKeys;header(c,p,'Before You Eat',`${secondary?'MORE':'TODAY'} · ${time}`);ks.forEach((k,i)=>{const x=12+(i%2)*282,y=47+Math.floor(i/2)*63,b=budget(t,k,goals,meals.length);txt(c,shortLabels[k],x,y+13,16,p.text,400,'left',112);txt(c,`${amount(b)}${b.goal===null?'':'/'+b.goal} ${b.unit}`,x+263,y+13,16,p.bright,700,'right',150);if(b.ratio!==null)bar(c,p,x,y+23,263,b,Math.min(1,b.ratio));txt(c,compactNote(b),x,y+49,13,p.muted,400,'left',263)});footer(c,p,options,selection)}
function itemSummary(data){return `${data.items.map(i=>i.name).join(', ').slice(0,38)} · ${metric(totals(data.items),'kcal')}`}
// High-contrast wide strokes survive 4-bit grayscale quantization. Draw the goal
// marker even at 100%, and preserve visible added intake beyond the daily limit.
function impactBar(c,p,x,y,w,h,row){
 const g=impactGeometry(row);if(!g)return;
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
function review(c,p,data){
 const {meals,goals,items,secondary,options,selection}=data;
 header(c,p,'Before You Eat','NOT LOGGED');
 txt(c,'This item: '+itemSummary(data),12,63,16,p.bright,700,'left',552);
 txt(c,'Projected day if eaten · after / daily goal',12,83,14,p.text,700,'left',552);
 const ks=secondary?secondaryKeys:primaryKeys;
 impactRows(meals,items,goals,ks).forEach((r,i)=>{
  const b=r.projected,x=12+i%2*282,y=89+Math.floor(i/2)*44;
  txt(c,shortLabels[r.k],x,y+11,14,p.text,600,'left',110);
  txt(c,`${amount(b)}${b.goal===null?'':'/'+b.goal} ${b.unit}`,x+263,y+11,14,p.bright,700,'right',150);
  txt(c,`Today ${amount(r.current)} + item ${amount(r.meal)} · ${compactNote(b)}`,x,y+25,12,p.text,400,'left',263);
  impactBar(c,p,x,y+29,263,10,r);
 });
 txt(c,'Solid = today   / / / = this item   | = goal/max   ≥ = partial',12,237,12,p.text,500,'left',552);
 footer(c,p,options,selection);
}
function compactReviewRow(c,p,r,x,y){
 txt(c,shortLabels[r.k],x,y+11,13,p.text,600,'left',95);
 txt(c,impactEquation(r),x+263,y+11,13,p.bright,700,'right',167);
 impactBar(c,p,x,y+16,263,10,r);
}
function wrapped(c,text,max,size){c.font=`400 ${size}px Arial, sans-serif`;return String(text).split('\n').flatMap(line=>{if(!line)return [''];const result=[];let s='';for(const word of line.split(/\s+/)){const next=s?s+' '+word:word;if(s&&c.measureText(next).width>max){result.push(s);s=word}else s=next}if(s)result.push(s);return result})}
function generic(c,p,data){const [title,...rest]=data.body.split('\n');header(c,p,title,'Before You Eat');const lines=wrapped(c,rest.join('\n'),550,17);const shown=lines.slice(0,9);if(lines.length>9)shown[8]+=' …';shown.forEach((s,i)=>txt(c,s,12,56+i*20,17,p.text,400,'left',552));footer(c,p,data.options,data.selection)}
export function drawCanvas(canvas,data,mode='preview'){
 canvas.width=576;canvas.height=288;const c=canvas.getContext('2d');if(!c)throw Error('Canvas unavailable');const p=palette[mode];rect(c,0,0,576,288,p.bg);if(data.kind==='dashboard')dashboard(c,p,data);else if(data.kind==='review')review(c,p,data);else generic(c,p,data);return canvas;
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
export function drawLegacyCompact(canvas,data){canvas.width=576;canvas.height=288;const c=canvas.getContext('2d'),p=palette.device;rect(c,0,0,576,288,p.bg);const isReview=data.kind==='review';header(c,p,isReview?'Before You Eat':'Before You Eat',isReview?'NOT LOGGED':(data.secondary?'MORE':'TODAY'));
 const ks=data.secondary?secondaryKeys:primaryKeys;const t=totals(data.meals.flatMap(m=>m.items));const rows=isReview?impactRows(data.meals,data.items,data.goals,ks):null;
 ks.forEach((k,i)=>{const x=12+i%2*282,y=39+Math.floor(i/2)*34,r=rows?.[i];if(r){compactReviewRow(c,p,r,x,y);return}const b=budget(t,k,data.goals,data.meals.length);txt(c,shortLabels[k],x,y+12,14,p.text,500,'left',108);txt(c,`${amount(b)}${b.goal===null?'':'/'+b.goal} ${b.unit}`,x+263,y+12,14,p.bright,700,'right',150);if(b.ratio!==null)bar(c,p,x,y+17,263,b,r?r.used:Math.min(1,b.ratio),r?r.proposed:0);});return canvas;
}

// Compact graphical area remains four 144x144 tiles; move it below the native
// header and fit three rows plus the graphical selection bar in those tiles.
export function drawCompact(canvas,data){
 canvas.width=576;canvas.height=288;const c=canvas.getContext('2d'),p=palette.device;rect(c,0,0,576,288,p.bg);
 const ks=data.secondary?secondaryKeys:primaryKeys,t=totals(data.meals.flatMap(m=>m.items));
 const rows=data.kind==='review'?impactRows(data.meals,data.items,data.goals,ks):null;
 ks.forEach((k,i)=>{const x=12+i%2*282,y=148+Math.floor(i/2)*29,r=rows?.[i];if(r){compactReviewRow(c,p,r,x,y);return}const b=budget(t,k,data.goals,data.meals.length);txt(c,shortLabels[k],x,y+12,14,p.text,500,'left',108);txt(c,`${amount(b)}${b.goal===null?'':'/'+b.goal} ${b.unit}`,x+263,y+12,14,p.bright,700,'right',150);if(b.ratio!==null)bar(c,p,x,y+16,263,b,r?r.used:Math.min(1,b.ratio),r?r.proposed:0);});footer(c,p,data.options,data.selection);return canvas;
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
