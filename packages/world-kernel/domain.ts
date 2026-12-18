// Nominal domain primitives; brands are erased and never change serialized values.
declare const brand:unique symbol;
type Brand<T,K extends string>=T&{readonly [brand]:K};
export type CommandId=Brand<string,'CommandId'>;
export type EntityId=Brand<string,'EntityId'>;
export type SettlementId=Brand<string,'SettlementId'>;
export type DeviceId=Brand<string,'DeviceId'>;
export type WorldId=Brand<string,'WorldId'>;
export type Revision=Brand<number,'Revision'>;
export type Tick=Brand<number,'Tick'>;
export type Milliseconds=Brand<number,'Milliseconds'>;
export type BlockCoordinate=Brand<number,'BlockCoordinate'>;
export type ResourceQuantity=Brand<number,'ResourceQuantity'>;
export type BlocksPerSecond=Brand<number,'BlocksPerSecond'>;
export type BlocksPerSecondSquared=Brand<number,'BlocksPerSecondSquared'>;
function identifier<K extends string>(v:unknown):Brand<string,K>{if(typeof v!=='string'||! /^[a-zA-Z0-9_-]{1,80}$/.test(v))throw Error('Invalid identifier');return v as Brand<string,K>;}
function integer<K extends string>(v:unknown,min:number,max:number):Brand<number,K>{if(typeof v!=='number'||!Number.isSafeInteger(v)||v<min||v>max)throw Error('Invalid integer unit');return v as Brand<number,K>;}
function finite<K extends string>(v:unknown,min:number):Brand<number,K>{if(typeof v!=='number'||!Number.isFinite(v)||v<min)throw Error('Invalid measurement');return v as Brand<number,K>;}
export const commandId=(v:unknown):CommandId=>identifier<'CommandId'>(v);
export const entityId=(v:unknown):EntityId=>identifier<'EntityId'>(v);
export const settlementId=(v:unknown):SettlementId=>identifier<'SettlementId'>(v);
export const deviceId=(v:unknown):DeviceId=>identifier<'DeviceId'>(v);
export const worldId=(v:unknown):WorldId=>identifier<'WorldId'>(v);
export const revision=(v:unknown):Revision=>integer<'Revision'>(v,0,Number.MAX_SAFE_INTEGER);
export const tick=(v:unknown):Tick=>integer<'Tick'>(v,0,Number.MAX_SAFE_INTEGER);
export const milliseconds=(v:unknown):Milliseconds=>finite<'Milliseconds'>(v,0);
export const blockCoordinate=(v:unknown):BlockCoordinate=>integer<'BlockCoordinate'>(v,-100000,100000);
export const resourceQuantity=(v:unknown):ResourceQuantity=>integer<'ResourceQuantity'>(v,0,Number.MAX_SAFE_INTEGER);
export const blocksPerSecond=(v:unknown):BlocksPerSecond=>finite<'BlocksPerSecond'>(v,-Infinity);
export const blocksPerSecondSquared=(v:unknown):BlocksPerSecondSquared=>finite<'BlocksPerSecondSquared'>(v,-Infinity);
export const nextRevision=(v:Revision):Revision=>revision(v+1);
export const nextTick=(v:Tick):Tick=>tick(v+1);
