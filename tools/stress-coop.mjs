import {tmpdir} from 'node:os'
import {fork} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {once} from 'node:events'
import {randomBytes} from 'node:crypto'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const uri=pathToFileURL(process.cwd()+'/.typed-build/').href
const {initialize}=await import(uri+'server/world.js')
const {receiver}=await import(uri+'packages/runtime/stream.js')
const dir=mkdtempSync(tmpdir()+'/valley-'),keys=[1,2].map(()=>randomBytes(32).toString('hex'))
const world=initialize(dir+'/shared.sqlite')
const host=fork('.typed-build/server/host.js',[],{execArgv:[],env:{...process.env,VALLEY_DIR:dir,VALLEY_P1:keys[0],VALLEY_P2:keys[1],PORT:'0'}})
try{
 const [port]=await once(host,'message'),origin='http://127.0.0.1:'+port
 let transfer=0,original=0
 const client=[receiver(),receiver()]
 async function post(path,data,cookie='',j=0){
  const r=await fetch(origin+'/'+path,{method:'POST',headers:{origin,cookie,'content-type':'application/json','x-valley-view':client[j].cursor()},body:JSON.stringify(data)})
  assert.ok(r.ok)
  if(path==='pair')return r.headers.get('set-cookie').split(';')[0]
  const bytes=await r.text(),msg=JSON.parse(bytes),{frame,...meta}=msg
  const {raw}=client[j].receive(msg)
  transfer+=bytes.length;original+=JSON.stringify({...meta,raw}).length
  return {...meta,raw}
 }
 const cookies=await Promise.all(keys.map(key=>post('pair',key)))
 const sync=(j,cmd=null)=>post('sync',cmd,cookies[j],j)
 for(let i=0;i<200;i++){
  const cmds=[0,1].map(j=>({world,version:2,sequence:i+1,revision:2*i,expectedActor:'p'+(j+1),action:{type:'move',dx:(i%2?1:-1)*(j?-1:1),dz:0}}))
  const replies=await Promise.all(cmds.map((c,j)=>sync(j,c)))
  assert.deepEqual(replies.map(r=>r.result),['accepted','accepted'])
  const dup=await Promise.all(cmds.map((c,j)=>sync(j,c)))
  assert.deepEqual(dup.map(r=>r.result),['duplicate','duplicate'])
 }
 const snapshots=await Promise.all([sync(0),sync(1)])
 assert.deepEqual(snapshots.map(s=>JSON.parse(s.raw).revision),[400,400])
 assert.deepEqual(snapshots.map(s=>s.sequence),[200,200])
 console.log({transfer,original,requests:802,revision:400,accepted:400,duplicates:400})
}finally{host.kill();await once(host,'exit');rmSync(dir,{recursive:true,force:true})}
