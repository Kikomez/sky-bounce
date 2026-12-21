import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const source=readFileSync('../physics.js','utf8')
// Results of other Math functions may differ between browsers and the server.
assert.deepEqual([...new Set(source.match(/Math\.\w+/g))].filter(f=>!['Math.floor','Math.round','Math.min','Math.max','Math.abs','Math.sign','Math.sqrt','Math.imul'].includes(f)),[])
const {createRun,advance}=Function(source+';return {createRun,advance}')()
for(const mode of [1,2,3,6]){
 const r=createRun(mode,5)
 while(!r.over&&r.hits<60&&r.tick<8000)advance(r,Math.round(255*(r.balls.reduce((a,b)=>b.y>a.y?b:a).x)))
 assert.equal(r.stage,null)
}
let stars=0
const lengths=[[]]
for(let seed=0;seed<60;seed++){
 const r=createRun([0,4,5][seed%3],seed),kinds=[]
 let start=0,last=0,previous=null
 while(!r.over&&r.hits<400){
  const points=r.points,double=r.stage?.kind===4
  advance(r,Math.round(255*r.balls[0].x),(type,b,gain)=>{
   if(type==='star'){stars++;assert.equal(gain,2)}
   if(type==='perfect')assert.equal(gain,2*(r.fire?3:1)*(double?2:1))
   if(type==='perfect'||type==='hit'){
    // Every flight leaves time to react.
    const time=(r.tick-last)/60;last=r.tick
    if(r.hits>40)assert.ok(time>=.5,'Vuelo de '+time)
    if(previous&&r.stage)lengths[0].push(time)
   }
   if(type==='stage'){
    assert.equal(r.hits,start+(kinds.length?kinds.at(-1)===4?10:20:36))
    start=r.hits;kinds.push(r.stage.kind);previous=r.stage
   }
  })
  assert.ok(r.points>=points&&r.width>.08&&r.width<.4)
  if(r.balls[0])assert.ok(r.balls[0].y>.1&&Math.abs(r.balls[0].vx)<=1.5)
 }
 assert.equal(r.hits,400)
 for(let i=0;i+5<=kinds.length;i+=5)assert.equal(new Set(kinds.slice(i,i+5)).size,5)
 assert.ok(kinds.every((k,i)=>k!==kinds[i-1]))
}
assert.ok(stars>100)
console.log('60 staged games · order, length, scoring and reaction time OK · '+stars+' stars · fastest '+Math.min(...lengths[0]).toFixed(2)+' s')
