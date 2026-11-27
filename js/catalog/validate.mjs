// A catalog is validated and indexed once at startup. No inference or network calls.
const normalize=s=>s.toLowerCase().trim().replace(/\s+/g,' ');
const nonempty=s=>typeof s==='string'&&s.trim().length>0;
const strings=a=>Array.isArray(a)&&a.every(nonempty);
const validId=s=>typeof s==='string'&&/^[a-z][a-z0-9-]*$/.test(s);
function requireValue(condition,message){if(!condition)throw new Error('Recipe catalog: '+message);}
export function createCatalog(ingredients,collections){
 const exact=new Map(), shorthand=new Map(), pantry=new Set(), recipes=[], ids=new Set(), titles=new Set();
 function add(map,other,alias,key){const n=normalize(alias);requireValue(!other.has(n),`alias ${alias} is both exact and shorthand`);requireValue(!map.has(n)||map.get(n)===key,`conflicting alias ${alias}`);map.set(n,key);}
 for(const [key,def] of Object.entries(ingredients)){
  requireValue(validId(key)&&def&&nonempty(def.name)&&strings(def.aliases)&&def.aliases.length>0&&strings(def.shorthand)&&typeof def.pantry==='boolean',`invalid ingredient ${key}`);
  if(def.pantry)pantry.add(key);
  for(const alias of [def.name,...def.aliases])add(exact,shorthand,alias,key);
  for(const alias of def.shorthand)add(shorthand,exact,alias,key);
 }
 requireValue(Array.isArray(collections),'collections must be an array');
 for(const collection of collections){requireValue(Array.isArray(collection),'collection must be an array');for(const r of collection){
  requireValue(r&&validId(r.id)&&nonempty(r.title), 'recipe needs a valid id and title');
  requireValue(!ids.has(r.id),`duplicate recipe ID ${r.id}`);requireValue(!titles.has(normalize(r.title)),`duplicate recipe title ${r.title}`);
  requireValue(nonempty(r.cuisine)&&['any','vegetarian','vegan'].includes(r.diet)&&Number.isInteger(r.time)&&r.time>0,`invalid cuisine, diet or time for ${r.id}`);
  requireValue(Array.isArray(r.ingredients)&&r.ingredients.length>0&&strings(r.steps)&&r.steps.length>0&&(r.tip===undefined||typeof r.tip==='string'),`missing ingredients or steps for ${r.id}`);
  const used=new Set();for(const i of r.ingredients){requireValue(i&&Object.hasOwn(ingredients,i.key),`unknown ingredient ${i?.key} in ${r.id}`);requireValue(!used.has(i.key),`duplicate ingredient ${i.key} in ${r.id}`);used.add(i.key);requireValue(Number.isFinite(i.amount)&&i.amount>0&&nonempty(i.unit),`invalid quantity in ${r.id}`);}
  requireValue([...used].some(k=>!pantry.has(k)),`no non-pantry ingredient in ${r.id}`);
  ids.add(r.id);titles.add(normalize(r.title));recipes.push(r);
 }}
 const cuisines=[...new Set(recipes.map(r=>r.cuisine))].sort((a,b)=>a.localeCompare(b));
 return {ingredients,recipes,pantry,exact,shorthand,cuisines};
}
export function classify(s,catalog){
 const raw=normalize(s), n=raw.replace(/^leftover\s+/, '');
 const key=catalog.exact.get(raw)||catalog.exact.get(n);
 if(key)return {key,name:s};
 const short=catalog.shorthand.get(n);return short?{key:short,name:catalog.ingredients[short].name,assumed:true}:null;
}
