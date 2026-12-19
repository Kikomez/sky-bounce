import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import worker from './worker/index.js'
import assert from 'node:assert/strict'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0002_battle.sql','utf8'))
const env={DB:{batch:list=>list.map(x=>x.run()),prepare(sql){
 const q=db.prepare(sql)
 return {bind(...v){return {all:()=>({results:q.all(...v)}),first:()=>q.get(...v),run:()=>({meta:q.run(...v)})}}}
}}}
let now=Date.now(),code
Date.now=()=>now
async function call(actor,op='sync',body={},status=200){
 const req=new Request('https://test/battle',{method:'POST',headers:{Origin:'https://kikomez.github.io','Content-Type':'application/json'},body:JSON.stringify({key:actor.repeat(64),alias:'Sky'+actor,code,op,...body})})
 const res=await worker.fetch(req,env)
 assert.equal(res.status,status)
 return res.json()
}
code=(await call('a','create')).code
let s=await call('b','join')
assert.equal(s.me,1)
await call('c','join',{},409)
await call('c','sync',{},403)
const ready=()=>({ready:true,round:s.round,id:s.id})
await call('a','sync',ready())
s=await call('b','sync',ready())
assert.equal(s.round,1)
const tape=(v,n=1800)=>btoa(String.fromCharCode(v).repeat(n))
const submit=(who,v)=>call(who,'sync',{id:s.id,round:s.round,inputs:tape(v)})
now=s.start+100
await call('a','sync',{id:s.id,round:1,inputs:tape(128)},400)
for(const [a,b] of [[0,0],[128,0],[0,128],[128,0]]){
 now=s.start+5000;await call("a");await call("b")
 now=s.start+15000
 await call('a','sync',{id:s.id,round:s.round,emoji:2})
 await call('b')
 const spec=await call('c','watch')
 assert.equal(spec.me,-1);assert.equal(spec.players,undefined);assert.equal(spec.cheers[0][0],2)
 now=s.start+30100
 await submit('a',a);s=await submit('b',b)
}
assert.equal(s.winner,0)
assert.deepEqual(s.wins,[2,1])
assert.equal((await call('a','records')).history[0].won,1)
assert.equal((await call('b','records')).history[0].won,0)
const first=s.id
await call('b','sync',ready());s=await call('a','sync',ready())
assert.notEqual(s.id,first);assert.equal(s.round,1)
assert.equal((await call('c','records')).top[0].wins,1)
now+=21000
assert.equal((await call('a')).closed,true)
now+=16*60000
await call('c','watch',{},404)
console.log('Battle OK')
assert.equal((await call('a','records')).wins,1)
assert.equal((await call('b','records')).wins,0)
db.exec(readFileSync('drizzle/0005_cloud.sql','utf8'))
const backup=(op,version,token='a'.repeat(64))=>worker.fetch(new Request('https://test/backup',{method:'POST',headers:{Origin:'https://kikomez.github.io','Content-Type':'application/json'},body:JSON.stringify({op,version,token,payload:'x'.repeat(100)})}),env)
assert.equal((await backup('save',0)).status,200)
assert.equal((await backup('save',0)).status,409)
assert.equal((await backup('read',0,'b'.repeat(64))).status,404)
assert.equal((await backup('save',1)).status,200)
assert.equal((await (await backup('read')).json()).version,2)
console.log('Cloud OK')
