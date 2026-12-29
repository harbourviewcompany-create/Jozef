// Presentation only: a durable command receipt is the sole trigger.
// No forced layout reads and no queued animation accumulation.
export function constructionMessage(input:unknown):string|undefined{
 if(!input||typeof input!=='object')return;
 const c=input as Record<string,unknown>;
 switch(c['type']){
  case 'build':return c['material']==='dirt'?'Earth placed':c['material']==='stone'?'Stone placed':undefined;
  case 'found':return 'Kiln built';
  case 'light':return 'Beacon lit';
  case 'settle':return c['plan']==='cottage'?'Cottage built':c['plan']==='field'?'Barley planted':c['plan']==='feast'?'Bread baked':undefined;
  case 'mill':return 'Windmill built';
  case 'pitch':return 'Football pitch opened';
  default:return undefined;
 }
}
export function createConstructionFeedback(root:HTMLElement){
 const label=root.querySelector<HTMLElement>('span:last-child');if(!label)throw Error('Missing construction feedback label');
 let timer:ReturnType<typeof setTimeout>|undefined,variant=false;
 function clear(){if(timer!==undefined){clearTimeout(timer);timer=undefined;}root.hidden=true;delete root.dataset['pulse'];}
 return {clear,committed(input:unknown){
  const message=constructionMessage(input);if(!message)return;
  if(timer!==undefined)clearTimeout(timer);
  label.textContent=message;root.hidden=false;variant=!variant;root.dataset['pulse']=variant?'a':'b';
  timer=setTimeout(clear,2000);
 }};
}
