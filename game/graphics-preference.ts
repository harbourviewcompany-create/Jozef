// Touch-first 3D uses the existing hardware terrain renderer. Explicit
// compatibility preferences (including query links) always win.
export function preferHardware3D(query:string|null,stored:string|null,coarse:boolean,touchPoints:number):boolean{
 if(query==='1')return true;
 if(query==='0')return false;
 if(stored==='true')return true;
 if(stored==='false')return false;
 return coarse&&touchPoints>0;
}
