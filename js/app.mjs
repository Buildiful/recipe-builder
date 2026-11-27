import {parseIngredients,matchRecipes} from './recipes.mjs?v=1.0.3';
import {FEATURES} from './config.mjs?v=1.0.3';
import {catalog} from './catalog/index.mjs?v=1.0.3';
const $=id=>document.getElementById(id), form=$('recipeForm');
let engine, recipeTask;
const cuisineSelect=$('cuisine');
for(const cuisine of catalog.cuisines){const option=document.createElement('option');option.value=cuisine;option.textContent=cuisine;cuisineSelect.append(option);}
$('aiPanel').hidden=!FEATURES.localAI;
$('pantryLabel').textContent='Assume pantry basics ('+[...catalog.pantry].map(key=>catalog.ingredients[key].name).join(', ')+')';
$('onlyAvailableLabel').textContent=FEATURES.localAI?'Only use ingredients I have (instant recipes)':'Only use ingredients I have';
const track=name=>window.BuildifulAnalytics?.track(name);
let matches=[],offset=0,run=0,busy=false;
function input(){return {items:parseIngredients($('ingredients').value),servings:Number($('servings').value),time:Number($('time').value),cuisine:$('cuisine').value,diet:$('diet').value,extras:$('extras').checked,onlyAvailable:$('onlyAvailable').checked,notes:FEATURES.localAI?$('notes').value.trim():''};}
function validate(){if(!form.reportValidity())return null;const v=input();if(!v.items.length){$('ingredients').setCustomValidity('Enter at least one ingredient.');$('ingredients').reportValidity();return null;}return v;}
$('ingredients').addEventListener('input',()=> $('ingredients').setCustomValidity(''));
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
function ingredientLabel(i){return i.extra?'Extra':i.pantry?'Pantry (assumed)':i.assumed?'Based on your input':'';}
function ingredientText(i){const label=ingredientLabel(i);return `${i.quantity} ${i.name}${label?' ('+label+')':''}`;}
function recipeText(r){return [r.title,`${r.servings} serving(s) • about ${r.time} min${r.source==='ai'?' • AI-generated, review before use':''}`,'','Ingredients',...r.ingredients.map(i=>`- ${ingredientText(i)}`),'','Steps',...r.steps.map((s,i)=>`${i+1}. ${s}`),...(r.tip?['',r.tip]:[]),...(r.assumptions?['','Based on your input: Check that the suggested ingredients match what you have.']:[]),'','Use only safely stored ingredients; reheat leftovers to 165°F / 74°C. Check ingredient labels and doneness.','Built by Buildiful® — https://buildiful.github.io/recipe-builder/'].join('\n');}
function action(label,fn){const b=el('button',label,'secondary');b.type='button';b.addEventListener('click',fn);return b;}
function card(r){const c=el('article',undefined,'recipe-card');c.append(el('h3',r.title),el('p',`${r.servings} serving${r.servings===1?'':'s'} · ~${r.time} min${r.cuisine?' · '+r.cuisine:''} · ${r.source==='ai'?'Local AI':'Recipe match'}`,'meta'));
 if(r.source==='ai')c.append(el('p','AI suggestion — verify ingredients, dietary suitability, quantities and safe cooking before use.','small notice'));
 if(r.source==='match'){c.append(el('p',`${r.matched} matching ingredient${r.matched===1?'':'s'} · ${r.missing?r.missing+' extra needed':'No extra ingredients needed'}`,'match-summary'));if(r.assumptions)c.append(el('p','Based on your input: Check that the suggested ingredients match what you have.','small'));}
 c.append(el('h4','Ingredients'));const ul=el('ul');for(const i of r.ingredients){const li=el('li',`${i.quantity} ${i.name}`);const label=ingredientLabel(i);if(label)li.append(el('span',label,'ingredient-tag '+(i.extra?'needed':'assumed')));ul.append(li);}c.append(ul,el('h4','Steps'));const ol=el('ol');r.steps.forEach(s=>ol.append(el('li',s)));c.append(ol);if(r.tip)c.append(el('p',r.tip));c.append(el('p','Use safely stored ingredients. Reheat leftovers to 165°F / 74°C. Check labels and doneness.','small'));
 const status=el('p','','small');status.setAttribute('role','status');status.hidden=true;const say=s=>{status.textContent=s;status.hidden=false;};const actions=el('div',undefined,'actions');actions.append(action('Copy',async()=>{try{await navigator.clipboard.writeText(recipeText(r));say('Copied.');track('copy_recipe');}catch{say('Copy unavailable. Use Save instead.');}}),action('Save',()=>{const url=URL.createObjectURL(new Blob([recipeText(r)],{type:'text/plain;charset=utf-8'}));const a=el('a');a.href=url;a.download=(r.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'recipe')+'.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);say('Recipe download started.');track('save_recipe');}),action('Print',()=>{document.body.classList.add('printing');c.classList.add('print-target');track('print_recipe');try{window.print();}finally{document.body.classList.remove('printing');c.classList.remove('print-target');}}));c.append(actions,status);return c;}
function show(list,message,focus=true){$('results').hidden=false;$('cards').replaceChildren(...list.map(card));$('resultStatus').textContent=message;if(focus)$('resultHeading').focus();}
function next(){offset+=3;const batch=matches.slice(offset,offset+3);if(!batch.length)return;show(batch,`Matches ${offset+1}–${offset+batch.length} of ${matches.length}.`);$('more').hidden=offset+3>=matches.length;}
$('more').addEventListener('click',next);
form.addEventListener('submit',e=>{e.preventDefault();const v=validate();if(!v)return;if(busy)cancel();matches=matchRecipes(v);offset=-3;track('build_recipes');if(matches.length)next();else{show([], 'No matches. Try changing filters or adding another ingredient.');$('more').hidden=true;}});
function setBusy(value){busy=value;$('ai').disabled=value;$('cancel').hidden=!value;$('progress').hidden=!value;}
function aiStatus(s){$('aiStatus').textContent=s;$('aiStatus').hidden=false;}
let aiTimer;
function cancel(){run++;clearInterval(aiTimer);engine?.cancel();setBusy(false);aiStatus('Cancelled. Instant recipes are still available.');}
if(FEATURES.localAI){
$('cancel').addEventListener('click',cancel);
$('ai').addEventListener('click',async()=>{
 const v=validate();if(!v||busy||!FEATURES.localAI)return;const id=++run;
 // Give users useful instant matches immediately, even if local AI later fails.
 matches=matchRecipes(v);offset=0;
 show(matches.slice(0,3),matches.length?`Instant matches 1–${Math.min(3,matches.length)} of ${matches.length}.`:'No instant matches. Try changing filters or adding another ingredient.',false);
 $('more').hidden=matches.length<=3;
 setBusy(true);$('progress').removeAttribute('value');
 let stage='Checking device compatibility…',started=Date.now();
 const update=()=>{if(id===run){const sec=Math.floor((Date.now()-started)/1000);aiStatus(`${stage} (${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')})`);}};
 const timer=setInterval(update,1000);aiTimer=timer;update();
 try{
  if(!engine){
   const [engineModule,taskModule]=await Promise.all([import('./ai-engine.mjs?v=1.0.2'),import('./recipe-task.mjs?v=1.0.3')]);
   if(id!==run)return;
   engine=new engineModule.BrowserLLM();recipeTask=taskModule.recipeTask;
  }
  const provider=await engine.selectProvider($('aiProvider').value);if(id!==run)return;
  track('enable_local_ai');stage='Preparing '+provider.label+'…';update();
  const result=await engine.generate(recipeTask(v,{compact:provider.id==='cpu'}),p=>{
   if(id!==run)return;
   if(Number.isFinite(p.progress))$('progress').value=Math.max(0,Math.min(1,p.progress));else $('progress').removeAttribute('value');
   stage=p.phase==='generate'?(provider.id==='cpu'?(p.tokens?`Generating recipe (CPU AI) · ${p.tokens} tokens`:'Starting CPU inference…'):'Generating recipes (GPU AI)…'):'Preparing '+provider.label+'… '+(Number.isFinite(p.progress)?Math.round(p.progress*100)+'%':'');update();
  },provider.id);
  if(id!==run)return;
  if(result.length){$('more').hidden=true;show(result,'Local AI suggestions. Review before cooking.');track('generate_ai');aiStatus('Finished ('+provider.label+').');}else aiStatus('No valid AI recipes returned. Instant recipes are still available.');
 }catch(err){if(id!==run)return;engine?.cancel();aiStatus((err?.message||'Local AI could not finish.')+' Instant recipes are still available.');console.warn('Local AI:',err);}
 finally{clearInterval(timer);if(id===run)setBusy(false);}
});
}
