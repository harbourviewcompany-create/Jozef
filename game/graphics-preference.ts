// Touch-first 3D uses the existing hardware terrain renderer. Explicit
// compatibility preferences (including query links) always win.
export function preferHardware3D(query:string|null,stored:string|null,coarse:boolean,touchPoints:number,userAgent=""):boolean{
 if(query==='1')return true;
 if(query==='0')return false;
 if(stored==='true')return true;
 if(stored==='false')return false;
 // WebKit may expose a fine pointer in an iPhone viewport (including paired
 // trackpads and embedded browser contexts). Prefer GPU for actual iPhone/iPod
 // user agents independently of pointer media-query reporting.
 return (coarse&&touchPoints>0)||/\b(iPhone|iPod)\b/i.test(userAgent);
}
