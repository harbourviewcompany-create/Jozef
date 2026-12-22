import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {initialize,openAuthority,backup,recover} from '../.typed-build/server/world.js';

function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'valley-storage-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const file=join(dir,'world'),id=initialize(file);
 const host=openAuthority(file),db=new DatabaseSync(file);
 t.after(()=>{host.close();db.close();});
 const mine={world:id,version:2,expectedActor:'p1',revision:0,sequence:1,action:{type:'mine',position:{x:1,y:0,z:0}}};
 return {file,id,host,db,mine};
}
function read(file){return JSON.parse(JSON.parse(JSON.parse(readFileSync(file,'utf8')).body).raw);}
test('an abort between a chunk write and a player update rolls the entire transaction back',t=>{
 const {host,db,mine}=fixture(t);
 db.exec("CREATE TRIGGER stop BEFORE UPDATE ON world BEGIN SELECT RAISE(ABORT,'stop'); END");
 assert.throws(()=>host.sync('p1',mine),/stop/);
 assert.equal(db.prepare('SELECT count(*) AS n FROM terrain').get().n,0);
 db.exec('DROP TRIGGER stop');
 const w=JSON.parse(host.sync('p1').raw);
 assert.equal(w.revision,0);
 assert.equal(w.players.p1.dirt,0);
 assert.equal(host.sync('p1',mine).result,'accepted');
});
test('missing or damaged edits never silently become generated terrain',t=>{
 const {host,db,mine,file}=fixture(t);
 host.sync('p1',mine);
 db.exec("UPDATE terrain SET body='{}'");
 assert.throws(()=>host.sync('p1'),/Damaged terrain/);
 assert.throws(()=>backup(file,file+'.backup'),/Damaged terrain/);
 db.exec('DELETE FROM terrain');
 assert.throws(()=>host.sync('p2'),/Missing terrain/);
});
test('far edits are loaded on boundary crossing, unchanged by travel and included in recovery',t=>{
 const {file,id}=fixture(t);
 backup(file,file+'.start');
 const archive=JSON.parse(readFileSync(file+'.start','utf8'));
 const body=JSON.parse(archive.body),w=JSON.parse(body.raw);
 w.chunks['2,0,0']={0:'stone'};
 w.chunks['-6000,0,0']={3:null};
 w.entities.p1.position={x:15,y:5,z:0};
 body.raw=JSON.stringify(w);
 archive.body=JSON.stringify(body);
 archive.checksum=createHash('sha256').update(archive.body).digest('hex');
 writeFileSync(file+'.start',JSON.stringify(archive));
 recover(file+'.start',file+'.next',id);
 const b=openAuthority(file+'.next');
 assert.deepEqual(JSON.parse(b.sync('p1').raw).chunks,{});
 const reply=b.sync('p1',{world:id,expectedActor:'p1',version:2,sequence:1,revision:0,action:{type:'move',dx:1,dz:0}});
 assert.equal(reply.result,'accepted');
 assert.deepEqual(JSON.parse(reply.raw).chunks,{'2,0,0':{0:'stone'}});
 b.close();
 backup(file+'.next',file+'.after');
 assert.deepEqual(read(file+'.after').chunks,w.chunks);
});
test('legacy SQLite worlds remain readable without an in-place schema migration',t=>{
 const {file,id,mine}=fixture(t);
 backup(file,file+'.archive');
 const {body,checksum}=JSON.parse(readFileSync(file+'.archive','utf8'));
 const legacy=file+'.legacy',db=new DatabaseSync(legacy);
 db.exec('CREATE TABLE world(slot INTEGER PRIMARY KEY,body TEXT NOT NULL,checksum TEXT NOT NULL)');
 db.prepare('INSERT INTO world VALUES(1,?,?)').run(body,checksum);
 writeFileSync(legacy+'.id',id);
 const a=openAuthority(legacy);
 assert.equal(a.sync('p1',mine).result,'accepted');
 a.close();
 assert.equal(db.prepare("SELECT name FROM sqlite_master WHERE name='terrain'").get(),undefined);
 db.close();
 backup(legacy,file+'.export');
 recover(file+'.export',file+'.converted',id);
 const converted=openAuthority(file+'.converted');
 assert.equal(converted.sync('p1',mine).result,'duplicate');
 converted.close();
});
