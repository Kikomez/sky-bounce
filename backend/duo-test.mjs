import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {createRun,advance}=Function(readFileSync('../physics.js','utf8')+';return {createRun,advance}')()
const left=b=>(1-b.phase)*b.duration
const nextBall=r=>r.balls.reduce((a,b)=>left(a)<left(b)?a:b)
// Rules 43 keep two balls. Rules 44 add the third after 30 hits.
for(const rules of [43,44])for(let seed=0;seed<100;seed++){
 // Miss early, just before the third ball, or with every ball in play.
 for(const goal of [10,29,80]){
  const r=createRun(3,seed,rules)
  let prev=0,joined=0
  const play=()=>advance(r,Math.round(nextBall(r).x*255),type=>{
   if(type==='third'){joined++;assert.equal(r.hits,30);return}
   if(type==='restored')return
   assert.ok(r.tick-prev>=42)
   prev=r.tick
  })
  const miss=()=>advance(r,nextBall(r).x>.5?0:255,()=>prev=r.tick)
  while(r.hits<goal&&!r.over)play()
  assert.equal(r.hits,goal)
  const full=rules===44&&goal===80?3:2
  assert.equal(r.balls.length,full)
  while(!r.recover&&!r.over)miss()
  assert.equal(r.recover,2)
  assert.equal(r.balls.length,full-1)
  const score=r.points
  while(r.recover&&!r.over)play()
  assert.equal(r.points,score)
  assert.equal(r.balls.length,full)
  assert.equal(new Set(r.balls.map(b=>b.number)).size,full)
  while(r.hits<100&&!r.over)play()
  assert.equal(r.hits,100)
  assert.equal(joined,rules===44?1:0)
  assert.equal(r.balls.length,rules===44?3:2)
  const final=r.points
  while(!r.over)miss()
  assert.equal(r.points,final)
 }
}
console.log('600 Multibola games · spacing, third ball, recovery and second miss OK')
