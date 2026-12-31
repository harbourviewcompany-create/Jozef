// Restore an archive into a temporary database and compare it with the source.
import {readFileSync} from 'node:fs';
import {drill} from '../.typed-build/server/vault.js';
const path=process.argv[2];
if(!path)throw Error('Supply a .valley archive');
const {id}=JSON.parse(JSON.parse(readFileSync(path,'utf8')).body);
console.log('Restore drill passed',drill(path,id));
