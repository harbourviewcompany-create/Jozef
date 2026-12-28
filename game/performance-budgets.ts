// JW354: distinct classifications of the SAME unrounded samples.
// Preview authorization never certifies production or physical display latency.
export const PERFORMANCE_GATE_VERSION='JW354-v1';
export const FRAME_LIMITS=Object.freeze({
 preview:Object.freeze({frameP95:40,frameP99:83.3}),
 production:Object.freeze({frameP95:33.4,frameP99:50})
});
export const SIMULATION_P95_LIMIT=4;
export const FRAME_MIN_SAMPLES=120;
export function assessPerformance(observed:number|null,samples:number,limit:number){
 const status=observed===null||!Number.isFinite(observed)||observed<0||!Number.isSafeInteger(samples)||samples<FRAME_MIN_SAMPLES?'insufficient-samples':observed<=limit?'pass':'fail';
 return {limit,observed,samples,status};
}
export function frameBudgets(p95:number|null,p99:number|null,samples:number){
 const assess=(tier:keyof typeof FRAME_LIMITS)=>({
  frameP95:assessPerformance(p95,samples,FRAME_LIMITS[tier].frameP95),
  frameP99:assessPerformance(p99,samples,FRAME_LIMITS[tier].frameP99)
 });
 return {preview:assess('preview'),production:assess('production')};
}
