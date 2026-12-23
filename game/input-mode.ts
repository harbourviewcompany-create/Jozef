// Single presentation input mode. All cancel/reject paths route through setMode.
export type InputMode = 'gameplay' | 'menu' | 'lost' | 'hidden';

export type InputModeControllers = {
 cancelCamera: () => void;
 cancelMovement: () => void;
 /** Solo simulation only; shared authority must not pause. */
 suspendSolo?: () => void;
 resumeSolo?: () => void;
 shared: boolean;
 onChange?: (mode: InputMode, previous: InputMode) => void;
};

export function createInputMode(controllers: InputModeControllers) {
 let mode: InputMode = 'gameplay';

 function setMode(next: InputMode) {
  if (next === mode) return mode;
  const previous = mode;
  mode = next;
  controllers.cancelCamera();
  controllers.cancelMovement();
  if (!controllers.shared) {
   if (next === 'menu' || next === 'hidden' || next === 'lost') controllers.suspendSolo?.();
   else if (previous !== 'gameplay' && next === 'gameplay') controllers.resumeSolo?.();
  }
  controllers.onChange?.(next, previous);
  return mode;
 }

 function allowsGameplay() {
  return mode === 'gameplay';
 }

 return {
  get mode() {
   return mode;
  },
  setMode,
  allowsGameplay,
 };
}
