import {commandId,entityId,settlementId,revision,tick,milliseconds,blockCoordinate,resourceQuantity,nextRevision,nextTick} from './domain.js';
import type {CommandId,EntityId,Revision,Tick,Milliseconds,BlockCoordinate,ResourceQuantity} from './domain.js';
function compileOnly():void{
 const c:CommandId=commandId('c1');const e:EntityId=entityId('e1');const r:Revision=nextRevision(revision(0));const t:Tick=nextTick(tick(0));const ms:Milliseconds=milliseconds(50);const x:BlockCoordinate=blockCoordinate(-1);const q:ResourceQuantity=resourceQuantity(1);
 // @ts-expect-error entity identity is not command identity
 const badCommand:CommandId=e;
 // @ts-expect-error settlement identity is not entity identity
 const badEntity:EntityId=settlementId('s1');
 // @ts-expect-error simulation ticks are not world revisions
 nextRevision(t);
 // @ts-expect-error elapsed time is not a simulation tick
 nextTick(ms);
 // @ts-expect-error coordinates are not resource quantities
 const badQuantity:ResourceQuantity=x;
 void [c,r,q,badCommand,badEntity,badQuantity];
}
void compileOnly;
