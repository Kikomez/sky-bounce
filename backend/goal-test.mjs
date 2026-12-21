import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {createRun,advance}=Function(readFileSync('../physics.js','utf8')+';return {createRun,advance}')()
for(const [mode,rules] of [[0,45],[1,46],[2,46],[3,46],[6,46]]){
 const r=createRun(mode,3,rules)
 for(let i=0;i<900&&!r.over;i++)advance(r,Math.round(255*(r.balls[0]?.x??.5)))
 assert.equal(r.goals,null)
}
const count={goal:0,tier:0,dare:0,dareWon:0,dareLost:0},kinds=new Set()
let declined=0
// Seeds alternate accepting and avoiding the capsule, and accurate and sloppy hits.
for(let seed=0;seed<120;seed++){
 const r=createRun([0,4,5][seed%3],seed),accept=seed%2===0,sloppy=seed%4<2
 let extra=0,dared=false
 while(!r.over&&r.hits<260){
  const b=r.balls[0],points=r.points,tier=r.tier,set=r.goals
  if(r.dare)dared=true
  const offset=sloppy&&r.dare?.3*r.width:0
  let x=b.x+(b.x>.5?-offset:offset)
  if(r.gift?.y>.7&&b.y<.6)x=accept?r.gift.x:r.gift.x>.5?0:1
  const gift=r.gift
  let gained=0
  advance(r,Math.round(255*Math.max(0,Math.min(1,x))),(type,item,gain)=>{
   if(type in count)count[type]++
   if(type==='goal'){assert.ok(item.done&&item.have>=item.need);kinds.add(item.kind)}
   if(type==='tier'){
    assert.equal(gain,10*Math.min(5,tier));assert.equal(r.tier,tier+1)
    assert.ok(set.every(g=>g.done));gained+=gain
   }
   if(type==='dare')assert.notEqual(r.stage?.kind,4)
   if(type==='dareWon')gained+=gain
   if(type==='perfect'||type==='hit'||type==='star')gained+=gain
   if(type==='dareLost')assert.equal(gain,0)
  })
  if(gift&&!r.gift&&!r.dare)declined++
  // Every point comes from an announced event, and nothing is ever taken away.
  assert.equal(r.points-points,gained)
  if(r.goals){
   assert.equal(new Set(r.goals.map(g=>g.kind)).size,3)
   assert.ok(r.goals.some(g=>!g.done))
   assert.ok(!(r.gift&&r.dare))
   if(r.dare)assert.ok(r.dare.left>=r.dare.need-r.dare.have)
  }
 }
}
assert.equal(kinds.size,7)
assert.ok(count.dareWon>20&&count.dareLost>20&&declined>20)
assert.ok(count.dare>=count.dareWon+count.dareLost)
console.log('120 games with goals · scoring, tiers, double or nothing OK · '+JSON.stringify({...count,declined}))
