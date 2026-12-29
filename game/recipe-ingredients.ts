import type {Blueprint} from '../packages/world-kernel/content.js';
type Quantities=Blueprint['cost'];
const keys=['dirt','stone','grain'] as const;
type Ingredient=typeof keys[number];
const labels={dirt:'Earth',stone:'Stone',grain:'Barley'} as const;
export function recipeIngredients(cost:Quantities,stock:Quantities){
 return keys.filter(id=>cost[id]>0).map(id=>({id,label:labels[id],scope:id==='grain'?'Shared':'Personal',
  available:stock[id],required:cost[id],missing:Math.max(0,cost[id]-stock[id])}));
}
type Row=ReturnType<typeof recipeIngredients>[number];
// Three permanent rows: no per-tick allocation of DOM nodes, listeners or images.
export function createRecipeIngredients(list:HTMLElement){
 const slots=new Map<Ingredient,{root:HTMLElement;count:HTMLElement;status:HTMLElement}>();
 for(const id of keys){
  const root=list.querySelector<HTMLElement>('[data-ingredient="'+id+'"]');
  const count=root?.querySelector<HTMLElement>('[data-count]'),status=root?.querySelector<HTMLElement>('[data-shortage]');
  if(!root||!count||!status)throw Error('Missing ingredient slot '+id);
  slots.set(id,{root,count,status});
 }
 const set=(e:HTMLElement,v:string)=>{if(e.textContent!==v)e.textContent=v;};
 return (rows:readonly Row[])=>{
  if(list.hidden!==(rows.length===0))list.hidden=rows.length===0;
  for(const [id,{root,count,status}] of slots){
   const row=rows.find(x=>x.id===id);
   if(root.hidden!==!row)root.hidden=!row;
   if(!row)continue;
   set(count,row.available+'/'+row.required);
   set(status,row.missing?'Need '+row.missing:'Ready');
   const state=row.missing?'missing':'ready';
   if(root.dataset['state']!==state)root.dataset['state']=state;
  }
 };
}
