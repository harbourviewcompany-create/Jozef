// Phone layout helpers. Menu entries press the original controls, so each
// action keeps a single implementation.
export function phoneHud(){
 const quest=document.querySelector<HTMLElement>('#quest'),close=document.querySelector('#hud-close');
 quest?.addEventListener('click',()=>quest.parentElement?.toggleAttribute('data-open'));
 if(!close)return;
 const box=document.createElement('div');box.id='menu-utilities';
 for(const [id,label] of [['save','Save now'],['view','Switch view'],['explore','Enter or exit 3D']] as const){
  const button=document.createElement('button');button.type='button';button.textContent=label;
  button.onclick=()=>document.querySelector<HTMLButtonElement>('#'+id)?.click();
  box.append(button);
 }
 close.before(box);
}
