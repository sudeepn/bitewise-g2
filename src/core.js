export const keys=['kcal','protein','carbs','fat','sugar','addedSugar','fiber','satFat','sodium'];
export const labels={kcal:'Calories',protein:'Protein',carbs:'Carbs',fat:'Fat',sugar:'Total sugar',addedSugar:'Added sugar',fiber:'Fibre',satFat:'Sat. fat',sodium:'Sodium'};
export const unit=k=>k==='kcal'?'kcal':k==='sodium'?'mg':'g';
export const dayOf=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const round=n=>Math.round(n*10)/10;
export const totals=items=>Object.fromEntries(keys.map(k=>{const v=items.map(x=>x[k]);return [k,{value:v.some(x=>x!==null)?round(v.reduce((a,x)=>a+(x??0),0)):null,missing:v.filter(x=>x===null).length}]}));
export const metric=(t,k)=>t[k]?.value==null?'—':`${t[k].missing? '≥':''}${t[k].value} ${unit(k)}`;
export const scale=(items,f)=>items.map(i=>({...i,portion:`${f} × (${i.portion})`,...Object.fromEntries(keys.map(k=>[k,i[k]===null?null:round(i[k]*f)]))}));
export function wav(chunks){const size=chunks.reduce((n,c)=>n+c.length,0);if(size<2)throw Error('No audio captured. Try again.');const b=new Uint8Array(44+size);const v=new DataView(b.buffer);const str=(p,s)=>[...s].forEach((c,i)=>b[p+i]=c.charCodeAt(0));str(0,'RIFF');v.setUint32(4,36+size,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,size,true);let p=44;for(const c of chunks){b.set(c,p);p+=c.length}return new Blob([b],{type:'audio/wav'})}
export const dataURL=blob=>new Promise((res,rej)=>{const f=new FileReader();f.onload=()=>res(String(f.result));f.onerror=rej;f.readAsDataURL(blob)});
export function esc(s){return String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))}
