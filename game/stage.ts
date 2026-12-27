// Viewport-owned gameplay stage. Logical input coordinates are independent of
// the Canvas 2D backing: GPU play uses the same transparent input element but
// must not retain a second full-resolution invisible framebuffer.
export type StageSize = {width: number; height: number};

export function createStage(
 shell: HTMLElement,
 canvas: HTMLCanvasElement,
 options: {
  maxLogical?: number;
  onResize?: (size: StageSize) => void;
 } = {},
) {
 const maxLogical = options.maxLogical ?? 960;
 if(!Number.isSafeInteger(maxLogical)||maxLogical<1||maxLogical>960)throw Error('Invalid stage size limit');
 let size: StageSize = {width: canvas.width || 1, height: canvas.height || 1};
 let backingActive=true,disposed=false;
 function syncBacking(){
  const width=backingActive?size.width:1,height=backingActive?size.height:1;
  if(canvas.width===width&&canvas.height===height)return;
  // Release old storage before replacement; intermediate dimensions cannot
  // allocate two differently sized viewport backings during rotation.
  canvas.width=0;canvas.height=0;canvas.width=width;canvas.height=height;
 }
 function apply(next: StageSize) {
  if (next.width === size.width && next.height === size.height) return false;
  size = next;
  syncBacking();
  options.onResize?.(next);
  return true;
 }
 function measure(): StageSize | undefined {
  const bounds = shell.getBoundingClientRect();
  if (bounds.width <= 0 || bounds.height <= 0) return;
  const scale = Math.min(1, maxLogical / Math.max(bounds.width, bounds.height));
  return {width: Math.max(1, Math.round(bounds.width * scale)),height: Math.max(1, Math.round(bounds.height * scale))};
 }
 function resize() {
  if(disposed)return;
  const next = measure();
  if (next) apply(next);
 }
 window.addEventListener('resize', resize);
 const observer = new ResizeObserver(resize);
 observer.observe(shell);
 resize();
 return {
  get size() {return size;},
  resize,
  setBackingActive(active:boolean){if(disposed)throw Error('Stage disposed');if(backingActive===active)return;backingActive=active;syncBacking();},
  report(){return {logicalWidth:size.width,logicalHeight:size.height,backingWidth:canvas.width,backingHeight:canvas.height,estimatedBackingBytes:canvas.width*canvas.height*4,backingActive,disposed};},
  dispose() {
   if(disposed)return;disposed=true;backingActive=false;
   window.removeEventListener('resize', resize);observer.disconnect();syncBacking();
  },
 };
}
