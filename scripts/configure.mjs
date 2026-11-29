import fs from 'node:fs';
const value=process.env.VITE_API_URL;
if(!value)throw Error('Set VITE_API_URL to your deployed HTTPS Worker origin before packaging.');
const url=new URL(value);
if(url.protocol!=='https:'||url.pathname!=='/'||url.search||url.hash||url.username||url.password)throw Error('VITE_API_URL must be a bare HTTPS origin');
const app=JSON.parse(fs.readFileSync('app.json','utf8'));
app.permissions.find(p=>p.name==='network').whitelist=[url.origin,url.origin.replace(/^https:/,'wss:')];
fs.writeFileSync('app.json',JSON.stringify(app,null,2)+'\n');
console.log('Even Hub whitelist configured for '+url.origin);
