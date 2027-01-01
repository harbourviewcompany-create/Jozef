// Phone layout helpers. Menu entries press the original controls, so each
// action keeps a single implementation.
export function phoneHud(){
 const quest=document.querySelector<HTMLElement>('#quest'),close=document.querySelector<HTMLButtonElement>('#hud-close');
 const section=quest?.parentElement;
 if(quest&&section){
  // Match the CSS disclosure exactly. Classic and landscape objectives are
  // ordinary text, not duplicate action buttons in the accessibility tree.
  const portrait=matchMedia('(orientation: portrait) and (max-width: 600px)');
  const compact=()=>portrait.matches&&document.body.classList.contains('valley-adventure');
  const describe=()=>{if(compact())quest.setAttribute('aria-description',quest.textContent??'');};
  const sync=()=>{
   if(compact()){
    quest.tabIndex=0;quest.setAttribute('role','button');
    quest.setAttribute('aria-label','Objective details');
    quest.setAttribute('aria-expanded',String(section.hasAttribute('data-open')));
    describe();
   }else{
    section.removeAttribute('data-open');
    for(const name of ['tabindex','role','aria-label','aria-expanded','aria-description'])quest.removeAttribute(name);
   }
  };
  quest.addEventListener('click',()=>{
   if(compact())quest.setAttribute('aria-expanded',String(section.toggleAttribute('data-open')));
  });
  quest.addEventListener('keydown',event=>{
   if(compact()&&(event.key==='Enter'||event.key===' ')){event.preventDefault();quest.click();}
  });
  portrait.addEventListener('change',sync);
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
  new MutationObserver(describe).observe(quest,{childList:true,characterData:true,subtree:true});
  sync();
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
