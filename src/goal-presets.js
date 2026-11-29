// General wellness planning for adults, not clinical advice. No profile data leaves the browser.
// 2023 DRI energy equations, published by Health Canada:
// https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/equations-estimate-energy-requirement.html
const equations={
 male:{inactive:[753.07,-10.83,6.50,14.10],low:[581.47,-10.83,8.30,14.94],active:[1004.82,-10.83,6.52,15.91],very:[-517.88,-10.83,15.61,19.11]},
 female:{inactive:[584.90,-7.01,5.72,11.71],low:[575.77,-7.01,6.60,12.14],active:[710.25,-7.01,6.54,12.34],very:[511.83,-7.01,9.07,12.56]}
};
export const goalPresets=[['custom','Custom / nutritionist plan'],['reference','General adult reference (2,000 kcal)'],['balanced','Personalized maintenance · balanced'],['protein','Personalized maintenance · protein emphasis']];
export function maintenanceEnergy({age,height,weight,sex,activity}){
 if(!Number.isInteger(age)||age<19||age>100||!Number.isFinite(height)||height<100||height>250||!Number.isFinite(weight)||weight<30||weight>250)throw Error('Enter valid adult age (19–100), height (100–250 cm) and weight (30–250 kg). For other needs, use custom goals.');
 if(!Object.hasOwn(equations,sex)||!Object.hasOwn(equations[sex],activity))throw Error('Select the equation and activity level.');
 const [c,a,h,w]=equations[sex][activity], kcal=Math.round((c+a*age+h*height+w*weight)/50)*50;
 if(kcal<1200||kcal>5000)throw Error('This estimate is outside the supported planning range. Use a nutritionist’s goals instead.');
 return kcal;
}
export function presetGoals(preset,profile={},eligible=false){
 if(preset==='custom')return null;
 if(!eligible)throw Error('Confirm these general adult wellness estimates are appropriate for you, or use custom goals.');
 // FDA label reference: https://www.fda.gov/food/nutrition-facts-label/how-understand-and-use-nutrition-facts-label
 // There is no established total-sugar DV: leave it unset, never substitute a free/added sugar limit.
 if(preset==='reference')return {kcal:2000,protein:50,carbs:275,fat:78,fiber:28,sugar:null};
 if(!['balanced','protein'].includes(preset))throw Error('Unknown nutrition preset.');
 const kcal=maintenanceEnergy(profile), p=preset==='protein'?.25:.20;
 const protein=Math.round(kcal*p/4), carbs=Math.round(kcal*(.70-p)/4), fat=Math.round(kcal*.30/9);
 if(protein<.8*profile.weight)throw Error('This template may not meet your protein needs. Use a nutritionist’s goals instead.');
 return {kcal,protein,carbs,fat,fiber:Math.max(25,Math.round(kcal*14/1000)),sugar:null};
}
