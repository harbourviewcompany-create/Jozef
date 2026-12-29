// Exercise the actual Worker routes with a local transactional SQLite model.
// This is not the Cloudflare runtime; native DO certification is separate.
export function resolve(specifier,context,next){
 if(specifier==='cloudflare:workers')return {url:'data:text/javascript,export class DurableObject{constructor(ctx,env){this.ctx=ctx;this.env=env;}}',shortCircuit:true};
 if(context.parentURL?.includes('/.typed-build/server/')){
  if(specifier==='node:sqlite')return {url:new URL('../../cloud/sql.js',import.meta.url).href,shortCircuit:true};
  if(specifier==='node:fs')return {url:new URL('../../cloud/fs.js',import.meta.url).href,shortCircuit:true};
 }
 return next(specifier,context);
}
