import type {Inventory,Material} from '../packages/world-kernel/contracts.js';
export type TerrainTool='mine'|Material;
export const toolLabel=(tool:TerrainTool)=>tool==='mine'?'Mine':tool==='dirt'?'Build earth':'Build stone';
export function canEquip(tool:TerrainTool,stock:Inventory):boolean{
 return tool==='mine'||stock[tool]>0;
}
// The existing quick-cycle order is retained for available resources. Do not
// equip an unavailable resource simply because it is next in the cycle.
export function nextTerrainTool(tool:TerrainTool,stock:Inventory):TerrainTool{
 if(tool==='mine')return stock.dirt>0?'dirt':stock.stone>0?'stone':'mine';
 if(tool==='dirt'&&stock.stone>0)return 'stone';
 return 'mine';
}
export function terrainToolView(tool:TerrainTool,stock:Inventory){
 const slots=(['mine','dirt','stone'] as const).map(id=>({
  id,label:id==='mine'?'Mine terrain':toolLabel(id)+' · '+stock[id],
  selected:tool===id,available:canEquip(id,stock)
 }));
 return {slots,label:toolLabel(tool),note:tool==='mine'?'Tap terrain to collect resources.':
  canEquip(tool,stock)?'Tap a valid adjacent surface to place '+(tool==='dirt'?'earth.':'stone.'):
  'Selected material depleted. Mine more or select another material.'};
}

/** Compact presentation of the same inventory and tool authority. */
export function hotbarSlots(tool:TerrainTool,stock:Inventory){
 return terrainToolView(tool,stock).slots.map(slot=>({...slot,short:slot.id==='mine'?'Mine':(slot.id==='dirt'?'Earth ':'Stone ')+stock[slot.id]}));
}
