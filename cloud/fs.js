// Stands in for the few node:fs calls in server/world.ts. Small "files" such as
// the world identity live in a table; databases are the object's own storage.
let sql;
export function useStorage(storage){
 sql=storage.sql;sql.exec('CREATE TABLE IF NOT EXISTS files(path TEXT PRIMARY KEY,body TEXT NOT NULL)');
}
const find=path=>sql.exec('SELECT body FROM files WHERE path=?',String(path)).toArray()[0];
export const existsSync=path=>!!find(path);
export function readFileSync(path){const row=find(path);if(!row)throw Error('Missing file');return row.body;}
export function writeFileSync(path,body,options){
 if(options?.flag==='wx'&&find(path))throw Error('File exists');
 sql.exec('INSERT OR REPLACE INTO files VALUES(?,?)',String(path),String(body));
}
export const statSync=()=>({dev:1,ino:1,nlink:1,size:0});
export const realpathSync=path=>path;
export const mkdirSync=()=>{};
export const linkSync=(from,to)=>writeFileSync(to,existsSync(from)?readFileSync(from):'');
export const rmSync=path=>{sql.exec('DELETE FROM files WHERE path=?',String(path));};
export const openSync=()=>0;
export const closeSync=()=>{};
export const fsyncSync=()=>{};
// Node-only exact SQLite file proof must never be simulated inside a DO.
// The cloud authority keeps its full SQL integrity verification path.
export const constants=Object.freeze({O_RDONLY:0,O_NOFOLLOW:0});
function unsupportedImage(){throw Error('Physical SQLite file proofs unavailable in Durable Object storage');}
export const lstatSync=unsupportedImage;
export const fstatSync=unsupportedImage;
export const readSync=unsupportedImage;
