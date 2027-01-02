import {survivalAddress,kidId} from './survival.js';
import {rockAddress} from './quarry.js';
import {treeAddress} from './woodland.js';
import {validIntent} from './locomotion.js';
import {commandId,revision as worldRevision,blockCoordinate,resourceQuantity} from './domain.js';
import {validWalkVector} from './subcell.js';
import type {Command,Position} from './contracts.js';
const record=(v:unknown):v is Record<string,unknown>=>v!==null&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype;
function position(v:unknown):Position{if(!record(v))throw Error('Invalid position');const {x,y,z}=v;if(typeof x!=='number'||typeof y!=='number'||typeof z!=='number'||![x,y,z].every(n=>Number.isSafeInteger(n)&&Math.abs(n)<=100000))throw Error('Invalid position');return {x:blockCoordinate(x),y:blockCoordinate(y),z:blockCoordinate(z)};}
export function decodeCommand(v:unknown):Command{if(!record(v))throw Error('Invalid command');const {id,actor,revision,type}=v;if(typeof id!=='string'||! /^[a-zA-Z0-9_-]{1,80}$/.test(id)||(actor!=='p1'&&actor!=='p2')||typeof revision!=='number'||!Number.isSafeInteger(revision)||revision<0)throw Error('Invalid command');const base={id:commandId(id),actor,revision:worldRevision(revision)} as const;
 switch(type){
 case 'plant-roots':case 'harvest-roots':
 case 'harvest-barley':{const crop=v['crop'];if(typeof crop!=='number'||!Number.isSafeInteger(crop)||crop<0)throw Error(type==='harvest-barley'?'Invalid barley crop':'Invalid root crop');return {...base,type,crop:resourceQuantity(crop)};}
 case 'set-herd-care':{if(typeof v['enabled']!=='boolean')throw Error('Invalid herd care setting');return {...base,type,enabled:v['enabled']};}
 case 'breed-goats':return {...base,type};
 case 'forage':case 'tame-goat':case 'feed-goat':case 'tame-chicken':case 'feed-chicken':{const node=v['node'];if(typeof node!=='string'||node.length>24||(!survivalAddress(node)&&!(type==='feed-goat'&&node===kidId)))throw Error('Invalid survival node');return {...base,type,node};}
 case 'eat-food':{const food=v['food'];if(food!=='berries'&&food!=='ration')throw Error('Invalid portable food');return {...base,type,food};}
 case 'cook-food':{const recipe=v['recipe'];if(recipe!=='trail'&&recipe!=='milk'&&recipe!=='stew'&&recipe!=='egg')throw Error('Invalid food recipe');return {...base,type,recipe};}
 case 'collect-stone':{const rock=v['rock'];if(typeof rock!=='string'||rock.length>24||!rockAddress(rock))throw Error('Invalid rock');return {...base,type,rock};}
 case 'craft-hatchet':case 'renew-woodland':return {...base,type};
 case 'harvest':case 'harvest-renewable':case 'chop-hatchet':{const tree=v['tree'];if(typeof tree!=='string'||tree.length>24||!treeAddress(tree))throw Error('Invalid tree');return {...base,type,tree};}
 case 'drive':{const {x,z,jump,step}=v;if((step!==undefined&&step!==true)||typeof x!=='number'||typeof z!=='number'||typeof jump!=='boolean'||!validIntent(x,z))throw Error('Invalid locomotion intent');return {...base,type,x,z,jump,...(step===true?{step:true as const}:{})};}
 case 'trade':{
  const offer=v['offer'];
  if(offer!=='invite'&&offer!=='buy'&&offer!=='sell')throw Error('Invalid trade');
  return {...base,type,offer};
 }
 case 'settle':{
  const plan=v['plan'];
  if(plan!=='cottage'&&plan!=='field'&&plan!=='feast')throw Error('Invalid settlement plan');
  return {...base,type,plan};
 }
 case 'mill':case 'pitch':case 'kick':case 'climb':case 'found':case 'light':case 'home':return {...base,type};case 'mine':return {...base,type,position:position(v['position'])};case 'build':{const material=v['material'];if(material!=='dirt'&&material!=='stone')throw Error('Invalid material');return {...base,type,position:position(v['position']),material};}case 'walk':{const {dx,dz}=v;if(!validWalkVector(dx,dz))throw Error('Invalid walk displacement');return {...base,type,dx:dx as number,dz:dz as number};}case 'move':{const {dx,dz}=v;if(typeof dx!=='number'||typeof dz!=='number'||!Number.isInteger(dx)||!Number.isInteger(dz)||Math.abs(dx)+Math.abs(dz)!==1)throw Error('Invalid movement');return {...base,type,dx,dz};}default:throw Error('Invalid command type');}}

