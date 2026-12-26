// Viewport-owned gameplay stage. Owns logical canvas size, resize invalidation
// and the single resize path for camera, projection and picks.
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
 let size: StageSize = {width: canvas.width || 1, height: canvas.height || 1};

 function apply(next: StageSize) {
  if (next.width === size.width && next.height === size.height) return false;
  size = next;
  canvas.width = next.width;
  canvas.height = next.height;
  options.onResize?.(next);
  return true;
 }

 function measure(): StageSize | undefined {
  const bounds = shell.getBoundingClientRect();
  if (bounds.width <= 0 || bounds.height <= 0) return;
  const scale = Math.min(1, maxLogical / Math.max(bounds.width, bounds.height));
  return {
   width: Math.max(1, Math.round(bounds.width * scale)),
   height: Math.max(1, Math.round(bounds.height * scale)),
  };
 }

 function resize() {
  const next = measure();
  if (next) apply(next);
 }

 window.addEventListener('resize', resize);
 const observer = new ResizeObserver(resize);
 observer.observe(shell);
 resize();

 return {
  get size() {
   return size;
  },
  resize,
  dispose() {
   window.removeEventListener('resize', resize);
   observer.disconnect();
  },
 };
}
