// The last transparent source row determines a fully opaque suffix. Include
// one whole destination pixel beyond the projected boundary to conservatively
// cover nearest-neighbour edge rounding. Never omit an unproven pixel.
export function opaqueUnderlayRows(firstOpaqueRow:number,rasterHeight:number,logicalHeight:number):number{
 if(!Number.isSafeInteger(logicalHeight)||logicalHeight<1||!Number.isSafeInteger(rasterHeight)||rasterHeight<1||!Number.isSafeInteger(firstOpaqueRow)||firstOpaqueRow<0||firstOpaqueRow>rasterHeight)return logicalHeight;
 if(firstOpaqueRow===0)return 0;
 if(firstOpaqueRow===rasterHeight)return logicalHeight;
 return Math.min(logicalHeight,Math.ceil(firstOpaqueRow/rasterHeight*logicalHeight)+1);
}
