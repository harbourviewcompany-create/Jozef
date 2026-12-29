// Read-only export pages, pinned to the current checkpoint checksum.
// A change between requests aborts the export rather than mixing revisions.
export function exportWorld(sql,data){
 const row=sql.exec('SELECT body,checksum FROM world WHERE slot=1').one();
 const has=name=>sql.exec("SELECT name FROM sqlite_master WHERE type='table' AND name=?",name).toArray().length>0;
 const count=name=>has(name)?sql.exec('SELECT COUNT(*) AS n FROM '+name).one().n:0;
 if(data.action==='export-start'){
  return {status:200,value:{row,terrain:count('terrain'),history:count('chronicle')}};
 }
 if(data.pin!==row.checksum)return {status:409};
 if(data.kind==='history'&&Number.isSafeInteger(data.after)&&data.after>=0){
  const rows=has('chronicle')?sql.exec('SELECT revision,event FROM chronicle WHERE revision>? ORDER BY revision LIMIT 128',data.after).toArray():[];
  return {status:200,value:rows};
 }
 if(data.kind==='terrain'&&typeof data.after==='string'&&data.after.length<=64){
  const rows=has('terrain')?sql.exec('SELECT coord,body,digest FROM terrain WHERE coord>? ORDER BY coord LIMIT 16',data.after).toArray():[];
  return {status:200,value:rows};
 }
 return {status:400};
}
