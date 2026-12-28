// Benchmark-only dependency. Never copied into the production entry point.
import {mkdir,copyFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const version='8.39.0',root=new URL('../',import.meta.url);
const vendor=new URL('.typed-build/benchmarks/vendor/',root);
await mkdir(vendor,{recursive:true});
for(const name of ['index.html','graphics.mjs'])await copyFile(new URL('benchmarks/'+name,root),new URL('.typed-build/benchmarks/'+name,root));
const url=`https://cdn.jsdelivr.net/npm/babylonjs@${version}/babylon.js`;
// curl honors the managed environment HTTPS proxy and verifies TLS.
const source=execFileSync('curl',['-fsSL','--max-time','90',url],{maxBuffer:16*1024*1024});
const digest=createHash('sha256').update(source).digest('hex');
if(digest!=='de6affc40576e7cf701378ebbb43b076b67fa842495b78c93588cc4232338936')throw Error('Pinned Babylon.js integrity mismatch');
await writeFile(new URL('babylon.js',vendor),source);
await writeFile(new URL('.typed-build/benchmarks/vendor.json',root),JSON.stringify({version,url,bytes:source.byteLength,sha256:digest,license:'Apache-2.0',licenseUrl:`https://cdn.jsdelivr.net/npm/babylonjs@${version}/license.md`},null,2));
console.log(`Prepared benchmark-only Babylon.js ${version}, ${source.byteLength} bytes, sha256 ${digest}`);
