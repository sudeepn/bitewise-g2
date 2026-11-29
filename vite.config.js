import {defineConfig} from 'vite';
export default defineConfig({base:'./',build:{target:'es2022'},server:{host:'0.0.0.0',proxy:{'/api':{target:'http://localhost:8787',ws:true}}}});
