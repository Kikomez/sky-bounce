import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import worker from './worker/index.js'
import assert from 'node:assert/strict'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0002_battle.sql','utf8'))
db.exec(readFileSync('drizzle/0006_friends.sql','utf8'))
db.exec(readFileSync('drizzle/0001_boards.sql','utf8'))
db.exec(readFileSync('drizzle/0007_style.sql','utf8'))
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
 await call('a','sync',{id:s.id,round:s.round,emoji:15})
 await call('b')
 const spec=await call('c','watch')
 assert.equal(spec.me,-1);assert.equal(spec.players,undefined);assert.equal(spec.cheers[0][0],15)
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
const firstPilot=await call('a','friends')
const secondPilot=await call('b','friends')
const A=firstPilot.tag,B=secondPilot.tag
assert.equal(firstPilot.rows.find(r=>r.tag===B).victories,1)
await call('a','addFriend',{target:B})
await call('a','acceptFriend',{target:B},403)
await call('a','create',{target:B},403)
assert.equal((await call('b','pulse')).pending,1)
await call('b','acceptFriend',{target:A})
await call('a','favorite',{target:B,star:true})
assert.equal((await call('a','friends')).rows.find(r=>r.tag===B).favorite,1)
assert.equal((await call('b','friends')).rows.find(r=>r.tag===A).favorite,0)
assert.deepEqual((await call('a','rivalry',{target:B})).streak,[0,1])
await call('b','rename',{alias:'Luna'})
assert.equal((await call('a','records')).history[0].opponent,'Luna')
code=(await call('a','create',{target:B})).code
assert.equal((await call('b','pulse')).invite.room,code)
await call('c','join',{},403)
await call('b','decline',{target:A})
assert.equal((await call('a')).closed,true)
code=(await call('a','create',{target:B})).code
assert.equal((await call('b','join')).me,1)
assert.equal((await call('b','pulse')).invite,null)
await call('b','pulse',{busy:true})
await call('a','create',{target:B},409)
await call('b','pulse',{invisible:true})
assert.equal((await call('a','friends')).rows.find(r=>r.tag===B).presence,0)
await call('b','pulse')
code=(await call('a','create',{target:B})).code
now+=61000
assert.equal((await call('b','pulse')).invite,null)
assert.equal((await call('a')).closed,true)
await call('b','join',{},409)
await call('a','removeFriend',{target:B})
await call('b','rivalry',{target:A},403)
console.log('Friends OK')
code=(await call('a','create',{chaos:true})).code
await call('b','join',{},426)
s=await call('b','join',{chaosVersion:1})
await call('a','sync',ready())
s=await call('b','sync',ready())
const {battleRun,advance}=Function(readFileSync('../physics.js','utf8')+';return {battleRun,advance}')()
const runs=[battleRun(s,0),battleRun(s,1)],raw=['','']
let landed=0
for(let n=30;n<=1800;n+=30){
 now=s.start+n*1000/60
 for(let i=0;i<2;i++){
  const r=runs[i]
  r.incoming=s.attacks[i]
  while(r.tick<n){
   const input=Math.round(r.balls[0].x*255)
   raw[i]+=String.fromCharCode(input)
   advance(r,input,type=>{if(type==='impact')landed++})
  }
  s=await call(i?'b':'a','sync',{round:1,id:s.id,inputs:btoa(raw[i])})
  if(n<1800)assert.equal(s.points[i],r.points)
 }
}
assert.deepEqual(s.log[0].points,runs.map(r=>r.points))
assert.ok(runs.every(r=>r.shots.length>=2))

const wins=async who=>(await call(who,'records')).wins
const begin=async()=>{
 code=(await call('d','create')).code;s=await call('e','join')
 await call('d','sync',ready());s=await call('e','sync',ready())
}
code=(await call('d','create')).code
await call('e','join')
assert.equal((await call('e','leave')).winner,null)
assert.equal(await wins('d'),0)
await begin()
now=s.start+15000;await call('d');await call('e')
now=s.start+30100
await submit('d',0);s=await submit('e',128)
assert.deepEqual(s.wins,[0,1])
// The rival leads, then leaves: the player who stays wins.
s=await call('e','leave')
assert.equal(s.closed,true);assert.equal(s.winner,0);assert.deepEqual(s.wins,[2,1])
await call('e','leave');await call('d')
assert.equal(await wins('d'),1);assert.equal(await wins('e'),0)
const [lost]=(await call('e','records')).history
assert.equal(lost.won,0);assert.equal(lost.tally,1)
// Losing the connection counts once the rival has waited 20 seconds.
await begin()
now+=15000;assert.equal((await call('d')).winner,null)
now+=6000;s=await call('d')
assert.equal(s.winner,0);assert.equal(s.forfeit,true);assert.equal(await wins('d'),2)
// Nobody wins if both were away.
await begin()
now+=21000;s=await call('e')
assert.equal(s.closed,true);assert.equal(s.winner,null)
assert.equal(await wins('d'),2);assert.equal(await wins('e'),0)
// Leaving after the end changes nothing, and a decided last round still counts.
await begin()
for(let n=0;n<2;n++){
 now=s.start+5000;await call('d');await call('e')
 now=s.start+15000;await call('d');await call('e')
 now=s.start+30100;await submit('d',128);s=await submit('e',0)
}
assert.equal(s.winner,0);assert.equal((await call('d','leave')).forfeit,undefined)
assert.equal(await wins('d'),3);assert.equal(await wins('e'),0)
console.log('Forfeit OK')
console.log('Chaos sync OK',s.log[0].points,landed)
