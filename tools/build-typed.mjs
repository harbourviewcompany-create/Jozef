// Stage the static entry and art beside compiler output, never over source.
import {access,copyFile,readFile,writeFile} from 'node:fs/promises';
await access('.typed-build/game/main.js');
await copyFile('game/style.css','.typed-build/game/style.css');
const declared=process.env.VERCEL_GIT_COMMIT_SHA??process.env.GITHUB_SHA??process.env.JOZEF_SOURCE_COMMIT??'';
const verified=/^[0-9a-f]{40}$/i.test(declared)?declared:null;
const entry=await readFile('index.html','utf8');
const shell=process.env.JOZEF_ROLLING_ROOT==='1'?entry.replace('<head>','<head><meta name="rolling-root" content="1">'):entry;
await writeFile('.typed-build/index.html',shell.replace('Living Valley · build pending','Living Valley · '+(verified?.slice(0,8)??'local build')).replace('Build pending','Build '+(verified?.slice(0,8)??'local')));

await copyFile('gpu-certification.html','.typed-build/gpu-certification.html');
await writeFile('.typed-build/gpu-certification-build.json',JSON.stringify({declaredCommit:verified,source:process.env.VERCEL_GIT_COMMIT_SHA?'vercel-git':process.env.GITHUB_SHA?'github-actions':process.env.JOZEF_SOURCE_COMMIT?'operator-declared':'unverified-local-build'}));

// Offline shell: one coherent content-addressed build per worker lifetime.
// Only listed files are handled, so sync and setup requests are never cached.
const {readdir}=await import('node:fs/promises');
const {createHash}=await import('node:crypto');
const files=['./','./game/style.css'];
for(const root of ['game','packages'])
 for(const name of await readdir('.typed-build/'+root,{recursive:true}))
  if(name.endsWith('.js'))files.push('./'+root+'/'+name.replaceAll('\\','/'));
files.sort();
const version=createHash('sha256').update('jw371-coherent-shell-v3');
for(const file of files)version.update(file).update(await readFile('.typed-build/'+(file==='./'?'index.html':file.slice(2))));
await writeFile('.typed-build/sw.js',`const name='valley-${version.digest('hex').slice(0,16)}';
const files=${JSON.stringify(files)};
const known=new Set(files.map(f=>new URL(f,self.location).pathname));
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(files.map(f=>new Request(f,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(all=>Promise.all(all.filter(k=>k.startsWith('valley-')&&k!==name).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url),path=['/shared','/index.html'].includes(url.pathname)?'/':url.pathname;
 if(e.request.method!=='GET'||url.origin!==self.location.origin||!known.has(path))return;
 // Never mix a newer online module with an older cached entry point.
 e.respondWith((async()=>{
  // Absolute keys avoid engine-specific relative Cache.match resolution.
  const cached=await (await caches.open(name)).match(new URL(path,self.location.origin).href);
  if(!cached)return Response.error();
  if(e.request.mode!=='navigate')return cached;
  // A navigation to /shared or a query-bearing entry point must keep its
  // requested URL, not inherit the cached root response URL. Synthesize
  // only the already verified static HTML, preserving the body and headers.
  const headers=new Headers(cached.headers);
  headers.delete('Content-Encoding');headers.delete('Content-Length');headers.delete('Transfer-Encoding');
  return new Response(await cached.arrayBuffer(),{status:cached.status,statusText:cached.statusText,headers});
 })());
});
`);
