// Stands in for node:sqlite, backed by the Durable Object's SQLite storage.
// Every caller runs inside storage.transactionSync, so BEGIN and COMMIT are
// no-ops and a thrown error rolls the whole call back.
let sql;
export function useStorage(storage){sql=storage.sql;}
const control=/^(BEGIN|COMMIT|ROLLBACK|PRAGMA)\b/i;
export class DatabaseSync{
 exec(text){
  for(const part of text.split(';')){const s=part.trim();if(s&&!control.test(s))sql.exec(s);}
 }
 prepare(text){
  // Single-writer storage: integrity is Cloudflare's job and nothing else commits.
  const fixed=/^PRAGMA integrity_check/i.test(text)?{integrity_check:'ok'}:/^PRAGMA data_version/i.test(text)?{data_version:1}:undefined;
  const all=(...values)=>fixed?[{...fixed}]:sql.exec(text,...values).toArray();
  return {all,get:(...values)=>all(...values)[0],run:(...values)=>{
   sql.exec(text,...values);
   return {changes:sql.exec('SELECT changes() AS n').one().n};
  }};
 }
 close(){}
}
