// Phone layout helpers. Menu entries press the original controls, so each
// action keeps a single implementation.
export function phoneHud(){
 const quest=document.querySelector<HTMLElement>('#quest'),close=document.querySelector<HTMLButtonElement>('#hud-close');
 if(quest){
  quest.tabIndex=0;quest.setAttribute('role','button');quest.setAttribute('aria-expanded','false');
  quest.addEventListener('click',()=>quest.setAttribute('aria-expanded',String(quest.parentElement?.toggleAttribute('data-open'))));
  quest.addEventListener('keydown',event=>{
   if(event.key==='Enter'||event.key===' '){event.preventDefault();quest.click();}
  });
 }
 if(!close)return;
 const box=document.createElement('div');box.id='menu-utilities';
 for(const [id,label] of [['save','Save now'],['view','Switch view'],['explore','Enter or exit 3D']] as const){
  const button=document.createElement('button');button.type='button';button.textContent=label;
  const original=document.querySelector<HTMLButtonElement>('#'+id);
  if(!original||original.hidden)continue;
  button.dataset['utility']=id;
  button.onclick=()=>{close.click();original.click();};
  box.append(button);
 }
 close.before(box);
}
