import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {createRun,advance,nextDuo,duoLeft,duoPromotion}=Function(readFileSync('../physics.js','utf8')+';return {createRun,advance,nextDuo,duoLeft,duoPromotion}')()
for(const [hits,perfects,n] of [[19,19,2],[20,0,3],[74,60,3],[75,17,3],[75,18,4],[115,0,4],[149,90,4],[150,44,4],[150,45,5],[220,0,5]]){
 assert.equal(duoPromotion({hits,perfects}),n)
}
let min=Infinity,low=Infinity,fastest=Infinity
const seen=new Set(),rescued=new Set()
for(let seed=0;seed<40;seed++){
 const r=createRun(3,seed,47)
 let prev=0,lost=false,restored=false
 const miss=[0,12,20,31,46,74,120,168,250,403][seed%10]
 const onEvent=(type,b,gain)=>{
  if(type==='wave')seen.add(b.kind)
  if(type==='promote')assert.equal(r.balls.length,gain)
  if(type==='lost'){lost=true;rescued.add(r.capacity)}
  if(type==='restored')restored=true
  if(['perfect','hit','lost','restored','recover'].includes(type)){
   min=Math.min(min,r.tick-prev);prev=r.tick
   assert.ok(min>=37)
   assert.ok(r.balls.length<=5)
   assert.equal(new Set(r.balls.map(b=>b.number)).size,r.balls.length)
   const slots=r.balls.map(duoLeft).sort((a,b)=>a-b)
   for(let i=1;i<slots.length;i++)assert.ok(slots[i]-slots[i-1]>=37)
  }
 }
 while(!r.over&&r.hits<640){
  const b=nextDuo(r)
  const input=!lost&&r.hits>=miss?(b.x>.5?0:255):Math.round(b.x*255)
  advance(r,input,onEvent)
  if(r.points>=800)fastest=Math.min(fastest,r.tick)
 }
 assert.ok(lost&&restored&&!r.over&&r.capacity===5)
 low=Math.min(low,r.points)
 assert.ok(r.points>800)
 while(!r.over)advance(r,nextDuo(r).x>.5?0:255)
 assert.ok(r.tick<108000)
}
assert.equal(seen.size,7)
assert.equal(rescued.size,4)
console.log('40 Frenzy runs · 640 hits, 7 events, rescues at 2–5 balls · min points',low,'· fastest 800 s',fastest/60,'· min gap',min/60)
