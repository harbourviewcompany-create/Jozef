// Shared canvas / tile coordinate helpers for production picking and browser tests.

/** Client-space point for a classic tile column/row on a responsive canvas. */
export function classicClientPoint(
 canvas: {width: number; height: number; getBoundingClientRect(): DOMRect},
 column: number,
 row: number,
) {
 const b = canvas.getBoundingClientRect();
 const cols = Math.ceil(canvas.width / 32);
 const rows = Math.ceil(canvas.height / 32);
 return {
  x: (Math.floor(cols / 2) + column - 12 + 0.5) * 32 * (b.width / canvas.width),
  y: (Math.floor(rows / 2) + row - 8 + 0.5) * 32 * (b.height / canvas.height),
 };
}

/** Classic tile under a logical canvas point given a classicView projection origin. */
export function classicTileFromLogical(
 projection: {x: number; y: number; z: number},
 logicalX: number,
 logicalY: number,
) {
 return {
  x: projection.x + Math.floor(logicalX / 32),
  y: projection.y - Math.floor(logicalY / 32),
  z: projection.z,
 };
}

/** Logical canvas point for a valley/isometric offset from player (legacy test helper shape). */
export function valleyClientPoint(
 canvas: {width: number; height: number; clientWidth: number; clientHeight: number},
 offsetX: number,
 offsetY: number,
) {
 return {
  x: (canvas.width / 2 + offsetX) * (canvas.clientWidth / canvas.width),
  y: (canvas.height / 2 + offsetY) * (canvas.clientHeight / canvas.height),
 };
}
