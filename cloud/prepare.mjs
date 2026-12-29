// Collects the browser files that Cloudflare serves directly.
import {cpSync,rmSync,mkdirSync} from 'node:fs';
rmSync('cloud/public',{recursive:true,force:true});mkdirSync('cloud/public');
for(const name of ['index.html','sw.js','game','packages'])
 cpSync('.typed-build/'+name,'cloud/public/'+name,{recursive:true,filter:source=>!source.endsWith('.d.ts')});
// Cloudflare static asset responses bypass the API's reply helper.
cpSync('cloud/_headers','cloud/public/_headers');
