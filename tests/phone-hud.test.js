import test from 'node:test';
import assert from 'node:assert/strict';
import {phoneHud} from '../.typed-build/game/phone-hud.js';

// Focused DOM-contract fixture; real viewport and keyboard coverage lives in
// browser-tests/phone-layout.spec.cjs. No renderer or simulation mock.
test('objective is plain text outside compact Adventure and a named disclosure inside',()=>{
 class Element extends EventTarget{
  attributes=new Map();textContent='Rowan has arrived. Plant barley.';
  setAttribute(k,v){this.attributes.set(k,String(v));}
  getAttribute(k){return this.attributes.get(k)??null;}
  hasAttribute(k){return this.attributes.has(k);}
  removeAttribute(k){this.attributes.delete(k);}
  toggleAttribute(k){const next=!this.hasAttribute(k);if(next)this.setAttribute(k,'');else this.removeAttribute(k);return next;}
  set tabIndex(v){this.setAttribute('tabindex',v);}
  click(){this.dispatchEvent(new Event('click'));}
 }
 const section=new Element(),quest=new Element(),body=new Element();
 quest.parentElement=section;
 let adventure=false;body.classList={contains:()=>adventure};
 const viewport=new EventTarget();viewport.matches=true;
 const observers=new Map();
 const old={document:globalThis.document,matchMedia:globalThis.matchMedia,MutationObserver:globalThis.MutationObserver};
 try{
  globalThis.document={body,querySelector:selector=>selector==='#quest'?quest:null};
  globalThis.matchMedia=()=>viewport;
  globalThis.MutationObserver=class{constructor(callback){this.callback=callback;}observe(target){observers.set(target,this.callback);}};
  phoneHud();
  assert.equal(quest.getAttribute('role'),null);
  quest.click();assert.equal(section.hasAttribute('data-open'),false);
  adventure=true;observers.get(body)();
  assert.equal(quest.getAttribute('role'),'button');
  assert.equal(quest.getAttribute('aria-label'),'Objective details');
  assert.equal(quest.getAttribute('aria-description'),'Rowan has arrived. Plant barley.');
  quest.click();assert.equal(quest.getAttribute('aria-expanded'),'true');
  quest.textContent='Bake bread';observers.get(quest)();
  assert.equal(quest.getAttribute('aria-description'),'Bake bread');
  viewport.matches=false;viewport.dispatchEvent(new Event('change'));
  assert.equal(quest.getAttribute('role'),null);
  assert.equal(section.hasAttribute('data-open'),false);
  viewport.matches=true;viewport.dispatchEvent(new Event('change'));
  assert.equal(quest.getAttribute('aria-expanded'),'false');
  adventure=false;observers.get(body)();
  assert.equal(quest.getAttribute('tabindex'),null);
  assert.equal(quest.getAttribute('aria-description'),null);
 }finally{
  for(const [key,value] of Object.entries(old))if(value===undefined)delete globalThis[key];else globalThis[key]=value;
 }
});
