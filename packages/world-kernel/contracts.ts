import type {CommandId,Revision,Tick,EntityId,ResourceQuantity} from './domain.js';
export type ActorId = 'p1' | 'p2';
export type Position = Readonly<{x:number;y:number;z:number}>;
export type Material = 'dirt' | 'stone';
export type Voxel = Material | null;
export type ChunkEdits = Readonly<Partial<Record<number,Voxel>>>;
export type ChunkDirectory = Readonly<Partial<Record<string,ChunkEdits>>>;
export type FlatEdits = Readonly<Record<string,Voxel>>;
export type EntityKind = 'player'|'citizen'|'building'|'animal'|'vehicle';
// Canonical integer cell address plus an optional fixed-point horizontal offset.
// Legacy players omit the offset and occupy their existing cell center.
export type Subcell = Readonly<{x:number;z:number}>;
export type Entity = Readonly<{id:EntityId;kind:EntityKind;position:Position;subcell?:Subcell}>;
export type Inventory = Readonly<Record<Material,ResourceQuantity>>;
export type CommandBase = Readonly<{id:CommandId;actor:ActorId;revision:Revision}>;
export type LocomotionState=Readonly<{version:1|2;position:Position;velocity:Position;inputX:number;inputZ:number;expires:number;jump:boolean}>;
export type Command = CommandBase & ({readonly type:'set-herd-care';readonly enabled:boolean}|{readonly type:'breed-goats'}|{readonly type:'plant-roots';readonly crop:ResourceQuantity}|{readonly type:'harvest-roots';readonly crop:ResourceQuantity}|{readonly type:'harvest-barley';readonly crop:ResourceQuantity}|{readonly type:'forage';readonly node:string}|{readonly type:'tame-chicken';readonly node:string}|{readonly type:'feed-chicken';readonly node:string}|{readonly type:'tame-goat';readonly node:string}|{readonly type:'feed-goat';readonly node:string}|{readonly type:'cook-food';readonly recipe:'trail'|'milk'|'stew'|'egg'}|{readonly type:'eat-food';readonly food:'berries'|'ration'}|{readonly type:'collect-stone';readonly rock:string}|{readonly type:'harvest';readonly tree:string}|{readonly type:'harvest-renewable';readonly tree:string}|{readonly type:'chop-hatchet';readonly tree:string}|{readonly type:'craft-hatchet'}|{readonly type:'renew-woodland'}|{readonly type:'mill'}|{readonly type:'pitch'}|{readonly type:'kick'}|{readonly type:'trade';readonly offer:'invite'|'buy'|'sell'}|{readonly type:'settle';readonly plan:'cottage'|'field'|'feast'}|{readonly type:'climb'}|{readonly type:'found'|'light'|'home'}|{readonly type:'mine';readonly position:Position}|{readonly type:'build';readonly position:Position;readonly material:Material}|{readonly type:'move';readonly dx:number;readonly dz:number}|{readonly type:'walk';readonly dx:number;readonly dz:number}|{readonly type:'drive';readonly x:number;readonly z:number;readonly jump:boolean;readonly step?:true});
export type TerrainGenerator=1|2;
export type WorldBase = Readonly<{seed:number;revision:Revision;generator?:TerrainGenerator;players:Readonly<Record<ActorId,Inventory>>;receiptFloor?:Revision;receipts:Readonly<Record<string,string>>}>;
// Read-only terrain authority for projection workers; no inventories or receipts.
export type TerrainReadModel = Readonly<{seed:number;generator?:TerrainGenerator}> & ({readonly version:1;readonly edits:FlatEdits}|{readonly version:2;readonly chunks:ChunkDirectory});
export type World = WorldBase & TerrainReadModel;
export type Score=Readonly<{attempts:ResourceQuantity;goals:ResourceQuantity;streak:ResourceQuantity;best:ResourceQuantity;last?:Tick}>;
export type HerdCare=Readonly<{version:1;enabled:boolean;started:Tick;changes:ResourceQuantity;fed:ResourceQuantity;lastFed:Tick|null}>;
export type Settlement=Readonly<{
 version:1;builder:ActorId;founded:Tick;plan:'cottage'|'field'|'feast';
 mill?:Readonly<{version:1;built:Tick;flour:ResourceQuantity;pitch?:Readonly<{opened:Tick;scores:Readonly<Record<ActorId,Score>>}>}>;
 market?:Readonly<{version:1;arrived:Tick;stone:ResourceQuantity;grain:ResourceQuantity}>;
 grain:ResourceQuantity;progress:Tick;harvests:ResourceQuantity;herdCare?:HerdCare;
}>;
export type EntityDirectory=Readonly<Record<ActorId,Entity>&Record<string,Entity>>;
export type WoodlandBase=Readonly<{harvested:Readonly<Record<string,ActorId>>;wood:Readonly<Record<ActorId,ResourceQuantity>>}>;
export type Woodland=WoodlandBase & ({readonly version:1}|{readonly version:2;readonly regrowAt:Readonly<Record<string,Tick>>;readonly nextRegrowth:Tick|null;readonly hatchets?:Readonly<Partial<Record<ActorId,ResourceQuantity>>>});
export type SurvivalKind='Berries'|'Roots'|'Goat'|'Mushrooms'|'Chicken';
export type SurvivalStock=Readonly<{berriesPicked:ResourceQuantity;rootsPicked:ResourceQuantity;meals:ResourceQuantity;milkMeals:ResourceQuantity}>;
export type Nourishment=Readonly<{berriesEaten:ResourceQuantity;rationsEaten:ResourceQuantity;fedUntil:Tick|null;lastFood:'berries'|'ration'|null}>;
type SurvivalBase=Readonly<{stock:Readonly<Record<ActorId,SurvivalStock>>;regrowAt:Readonly<Record<string,Tick>>;nextRegrowth:Tick|null;herd:Readonly<Record<string,Readonly<{owner:ActorId;ready:Tick|null}>>>;feeds:ResourceQuantity}>;
export type GoatBreeding=Readonly<{owner:ActorId;parentA:string;parentB:string;bornAt:Tick;matureAt:Tick;stage:'expecting'|'kid'|'adult'}>;
export type Pantry=Readonly<{mushroomsPicked:ResourceQuantity;stews:ResourceQuantity}>;
export type RootGarden=Readonly<{harvests:ResourceQuantity;plantedAt:Tick|null}>;
export type Chicken=Readonly<{id:string;feeds:ResourceQuantity;eggMeals:ResourceQuantity;ready:Tick|null}>;
export type Survival=SurvivalBase & (Readonly<{version:1}>|Readonly<{version:2;nutrition:Readonly<Record<ActorId,Nourishment>>}>|Readonly<{version:3;nutrition:Readonly<Record<ActorId,Nourishment>>;breeding:GoatBreeding}>|Readonly<{version:4;nutrition:Readonly<Record<ActorId,Nourishment>>;breeding:GoatBreeding|null;pantry:Readonly<Record<ActorId,Pantry>>}>|Readonly<{version:5;nutrition:Readonly<Record<ActorId,Nourishment>>;breeding:GoatBreeding|null;pantry:Readonly<Record<ActorId,Pantry>>;gardens:Readonly<Record<ActorId,RootGarden>>}>|Readonly<{version:6;nutrition:Readonly<Record<ActorId,Nourishment>>;breeding:GoatBreeding|null;pantry:Readonly<Record<ActorId,Pantry>>;gardens:Readonly<Record<ActorId,RootGarden>>;poultry:Readonly<Record<ActorId,Chicken|null>>}>);
export type PhysicalWorld = World & Readonly<{clock:Tick;survival?:Survival;quarried?:Readonly<Record<string,ActorId>>;woodland?:Woodland;locomotion?:Readonly<Partial<Record<ActorId,LocomotionState>>>;beacon?:Readonly<{stage:'kiln';founder:ActorId}|{stage:'lit';founder:ActorId;keeper:ActorId;at:Tick}>;settlement?:Settlement;entities:EntityDirectory}>;
