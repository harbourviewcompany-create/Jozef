// DESTRUCTIVE: replaces the live family world with a backup archive.
// Usage: VALLEY_SETUP_CODE=... node tools/cloud-restore.mjs https://ORIGIN backup.valley --replace
import {readFileSync} from 'node:fs';
const [address,source,confirm]=process.argv.slice(2);
const code=process.env.VALLEY_SETUP_CODE;
if(!address||!source||confirm!=='--replace'||!code)throw Error('Supply HTTPS origin, archive, --replace and VALLEY_SETUP_CODE');
const url=new URL('/restore',address);
if(url.protocol!=='https:')throw Error('HTTPS required');
const reply=await fetch(url,{method:'POST',redirect:'error',headers:{Origin:url.origin,'Content-Type':'application/json','X-Setup-Code':code},body:readFileSync(source)});
if(!reply.ok)throw Error('Restore refused: '+reply.status+'. The current world is unchanged.');
console.log('Restored world',(await reply.json()).world);
