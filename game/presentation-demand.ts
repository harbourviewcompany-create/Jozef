// A simulation tick can advance while the view borrows an identical durable
// snapshot during journal admission. It cannot change that borrowed image.
// Only exact object identity is accepted: all dirty, camera, animation,
// interpolation and newly published snapshots still request presentation.
export function needsPresentation<T>(selected:T|undefined,submitted:T|undefined,dirty:boolean,travel:boolean,animating:boolean):boolean{
 return dirty||travel||animating||selected!==submitted;
}
