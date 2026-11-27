// Matching engine: independent of recipe and ingredient data.
import {catalog} from './catalog/index.mjs?v=1.0.3';
import {classify} from './catalog/validate.mjs?v=1.0.3';
export function parseIngredients(value){return [...new Set(value.split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean))].slice(0,40);}
function amount(n){return String(Math.round(n*100)/100);}
export function matchRecipes(input, source=catalog){const {recipes,pantry,ingredients:definitions}=source;const available=new Map();for(const item of input.items){const match=classify(item,source);if(match&&(!available.has(match.key)||available.get(match.key).assumed&&!match.assumed))available.set(match.key,match);}
 const results=[];
 for(const x of recipes){
  if(x.time>input.time||(input.cuisine!=='any'&&x.cuisine!==input.cuisine)||(input.diet!=='any'&&x.diet!==input.diet&&!(input.diet==='vegetarian'&&x.diet==='vegan')))continue;
  const matched=x.ingredients.filter(i=>available.has(i.key)&&!pantry.has(i.key)).length;
  if(!matched)continue;
  const ingredients=x.ingredients.map(i=>{const have=available.get(i.key);const assumedPantry=!have&&input.extras&&pantry.has(i.key);return {name:have?.name||definitions[i.key].name,quantity:`${amount(i.amount*input.servings)} ${i.unit}`,extra:!have&&!assumedPantry,pantry:!!assumedPantry,assumed:!!have?.assumed};});
  const missing=ingredients.filter(i=>i.extra).length;
  if(input.onlyAvailable&&missing)continue;
  results.push({title:x.title,time:x.time,cuisine:x.cuisine,servings:input.servings,source:'match',ingredients,steps:x.steps,tip:x.tip,matched,missing,assumptions:ingredients.filter(i=>i.assumed).length});
 }
 return results.sort((a,b)=>b.matched-a.matched||a.missing-b.missing||a.assumptions-b.assumptions||a.time-b.time||a.title.localeCompare(b.title));}
export const PANTRY=[...catalog.pantry].map(key=>catalog.ingredients[key].name);
