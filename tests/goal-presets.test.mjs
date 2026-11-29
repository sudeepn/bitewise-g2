import {test} from 'node:test';
import assert from 'node:assert/strict';
import {maintenanceEnergy,presetGoals} from '../src/goal-presets.js';
import {normalizeGoals} from '../worker/nutrition.mjs';
import {readFile} from 'node:fs/promises';
const profile={age:40,height:175,weight:75,sex:'male',activity:'inactive'};
test('FDA reference matches daily values and never assigns a total sugar maximum',()=>{
 assert.deepEqual(presetGoals('reference',{},true),{kcal:2000,protein:50,carbs:275,fat:78,fiber:28,sugar:null});
 assert.equal(presetGoals('custom'),null);assert.throws(()=>presetGoals('reference'),/Confirm/);
});
test('2023 DRI adult energy coefficients and activity selection',()=>{
 assert.equal(maintenanceEnergy(profile),2500);
 assert.equal(maintenanceEnergy({...profile,sex:'female'}),2200);
 assert.ok(maintenanceEnergy({...profile,activity:'active'})>maintenanceEnergy(profile));
 for(const sex of ['male','female'])for(const activity of ['inactive','low','active','very'])assert.ok(maintenanceEnergy({...profile,sex,activity})>0);
});
test('personalized templates are maintenance, with consistent energy allocations and no sugar cap',()=>{
 const a=presetGoals('balanced',profile,true),b=presetGoals('protein',profile,true);
 assert.equal(a.kcal,b.kcal);assert.ok(b.protein>a.protein);assert.ok(b.carbs<a.carbs);assert.equal(a.fiber,35);
 for(const g of [a,b]){assert.ok(Math.abs(g.kcal-4*g.protein-4*g.carbs-9*g.fat)<10);assert.equal(normalizeGoals(g).sugar,null);}
});
test('incomplete or inappropriate adult profile cannot generate a preset',()=>{
 for(const bad of [{age:18},{age:0},{height:NaN},{weight:0},{sex:''},{activity:'x'}])assert.throws(()=>presetGoals('balanced',{...profile,...bad},true));
 assert.throws(()=>presetGoals('protein',profile,false));assert.throws(()=>presetGoals('unknown',profile,true));
});
test('UI applies draft only and keeps explicit save flow',async()=>{
 const s=await readFile(new URL('../src/main.js',import.meta.url),'utf8');const bind=s.slice(s.indexOf('function bindGoalPresets'),s.indexOf('function settingsView'));
 assert.match(bind,/el\.value=v\?\?''/);assert.doesNotMatch(bind,/await api|state\.goals=/);assert.match(s,/bindConnect\(\);bindGoalPresets\(\)/);assert.match(s,/\$\{goalPresetView\(\)\}/);assert.match(s,/api\('\/api\/settings','PUT',g\)/);
});
