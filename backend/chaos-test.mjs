import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const physics=readFileSync('../physics.js','utf8')
assert.ok(readFileSync('worker/index.js','utf8').startsWith(physics))
const {createRun,advance,spawnHazard,chaosContact,chaosHit}=Function(physics+';return {createRun,advance,spawnHazard,chaosContact,chaosHit}')()
for(let kind=0;kind<4;kind++){
 const r=createRun(6,23),b=r.balls[0]
 spawnHazard(r,kind,90,0)
 r.tick=89;r.hazard.armed=true
 Object.assign(b,{x:.3,y:.32,vx:.55,vy:1.2,g:8})
 chaosContact(r,b,1/60,()=>{})
 assert.equal(r.bonus,undefined)
 r.tick++
 chaosContact(r,b,1/60,()=>{})
 assert.equal(r.hazard,null)
 if(kind===3)assert.equal(b.x,.72)
 if(kind===0)assert.ok(b.vx>.55)
 if(kind===1)assert.ok(b.vx<0)
 if(kind===2)assert.ok(b.vx<.55)
 for(let i=0;i<24;i++)advance(r,Math.round(b.x*255))
 assert.equal(r.hits,0)
 while(!r.hits)advance(r,Math.round(b.x*255))
 assert.equal(r.points,5)
}
const s=createRun(1,111)
s.chaos=true;s.incoming=[]
spawnHazard(s,2,90,0)
for(let i=0;i<3;i++)chaosHit(s,s.balls[0],true,()=>{})
advance(s,127)
assert.equal(s.hazard,null)
assert.equal(s.shots[0].kind,2)
assert.equal(s.points,3)
console.log('Chaos · 4 hazards, warning, reaction window, bonus and reflection OK')
