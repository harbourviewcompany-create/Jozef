// Contextual pause overlay: perspective selection, objectives, accessible movement.
// Owns focus containment and shell inert state. Does not own quest/inventory HUD.

export type OverlayCallbacks = {
 onOpenChange: (open: boolean) => void;
 onPerspective: (next: 'classic' | 'valley' | 'first') => void;
 onObjectives: (visible: boolean) => void;
 onAccessibleMovement: (enabled: boolean) => void;
 inventoryText: () => string;
};

export function createOverlay(shell: HTMLElement, callbacks: OverlayCallbacks) {
 const menu = required('#hud-menu', HTMLButtonElement);
 const pack = required('#inventory', HTMLButtonElement);
 const title = required('#hud-panel-title', HTMLElement);
 const panel = required('#hud-panel', HTMLElement);
 const close = required('#hud-close', HTMLButtonElement);
 const objectives = required('#hud-objectives', HTMLButtonElement);
 const access = required('#hud-access', HTMLButtonElement);
 const stock = required('#hud-stock', HTMLElement);
 const classic = required('#hud-classic', HTMLButtonElement);
 const valley = required('#hud-valley', HTMLButtonElement);
 const first = required('#hud-first', HTMLButtonElement);

 let open = false;
 let inventoryShortcut = false;

 function required<T extends Element>(selector: string, kind: {new (): T}): T {
  const e = document.querySelector(selector);
  if (!(e instanceof kind)) throw Error('Missing element ' + selector);
  return e;
 }

 function setOpen(next: boolean, fromInventory=false) {
  if (next === open) return;
  open = next;
  const returnFocus=inventoryShortcut?pack:menu;
  inventoryShortcut=next&&fromInventory;
  panel.hidden = !next;
  for (const e of shell.querySelectorAll<HTMLElement>('header,section,nav,canvas,#frontier-view')) e.inert = next;
  menu.setAttribute('aria-expanded', String(next));
  pack.setAttribute('aria-expanded', String(next&&inventoryShortcut));
  if (next) {
   stock.textContent = callbacks.inventoryText();
   title.textContent=inventoryShortcut?'Inventory':'Valley journal';
   panel.scrollTop=0;
  }
  callbacks.onOpenChange(next);
  if(next){
   if(inventoryShortcut){
    const selected=panel.querySelector<HTMLButtonElement>('#hud-tools button[aria-pressed="true"]:not([disabled])');
    (selected??required('#hud-mine',HTMLButtonElement)).focus({preventScroll:true});
   }else close.focus({preventScroll:true});
  }else returnFocus.focus({preventScroll:true});
 }

 menu.onclick = () => setOpen(!open);
 pack.onclick = () => setOpen(true,true);
 close.onclick = () => setOpen(false);
 classic.onclick = () => {
  callbacks.onPerspective('classic');
  setOpen(false);
 };
 valley.onclick = () => {
  callbacks.onPerspective('valley');
  setOpen(false);
 };
 first.onclick = () => {
  callbacks.onPerspective('first');
  setOpen(false);
 };
 objectives.onclick = () => {
  const visible = shell.dataset['objectives'] !== 'true';
  shell.dataset['objectives'] = String(visible);
  objectives.setAttribute('aria-pressed', String(visible));
  callbacks.onObjectives(visible);
 };
 access.onclick = () => {
  const enabled = shell.dataset['accessibleMovement'] !== 'true';
  shell.dataset['accessibleMovement'] = String(enabled);
  access.setAttribute('aria-pressed', String(enabled));
  callbacks.onAccessibleMovement(enabled);
 };

 window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && open) {
   e.preventDefault();
   setOpen(false);
  }
  if (e.key === 'Tab' && open) {
   const buttons = [menu, ...panel.querySelectorAll<HTMLButtonElement>('button:not([disabled]):not([hidden])')];
   const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
   e.preventDefault();
   buttons[(i + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length]?.focus();
  }
 });

 return {
  get isInventoryShortcut(){return open&&inventoryShortcut;},
  get isOpen() {
   return open;
  },
  open: () => setOpen(true),
  close: () => setOpen(false),
 };
}
