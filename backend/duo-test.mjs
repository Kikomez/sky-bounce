import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {createRun,advance}=Function(readFileSync('../physics.js','utf8')+';return {createRun,advance}')()
for(let seed=0;seed<100;seed++){
 const r=createRun(3,seed)
 let prev=0
 while(r.hits<80&&!r.over){
  const next=r.balls.reduce((a,b)=>a.phase>b.phase?a:b)
  advance(r,Math.round(next.x*255),()=>{
   assert.ok(r.tick-prev>=42)
   prev=r.tick
  })
 }
 assert.equal(r.hits,80)
 assert.equal(r.balls.length,2)
 const miss=()=>advance(r,r.balls.find(b=>b.phase>=.5)?.x>.5?0:255)
 while(!r.recover&&!r.over)miss()
 assert.equal(r.recover,2)
 const score=r.points
 while(r.recover&&!r.over)advance(r,Math.round(r.balls[0].x*255))
 assert.equal(r.points,score)
 assert.equal(r.balls.length,2)
 while(!r.over)miss()
 assert.equal(r.points,score)
}
console.log('100 Multibola games · spacing, recovery and second miss OK')
