import {readdir,copyFile,mkdir} from 'node:fs/promises';
import {join,dirname} from 'node:path';
async function publish(dir){for(const entry of await readdir(dir,{withFileTypes:true})){const path=join(dir,entry.name);if(entry.isDirectory())await publish(path);else if(entry.name.endsWith('.js')){const target=path.slice('.typed-build/'.length);await mkdir(dirname(target),{recursive:true});await copyFile(path,target);}}}
await publish('.typed-build/packages');

await publish('.typed-build/game');
