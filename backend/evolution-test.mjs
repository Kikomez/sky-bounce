import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const profile={evolution:{2:1,3:2}}
const motion={matches:false}
const source=readFileSync('../evolution.js','utf8')
const {earnHits,mastery,contact,motifs}=Function('profile','matchMedia',source+';return {earnHits,mastery,contact,motifs}')(profile,()=>motion)
assert.equal(motifs.length,20)
assert.equal(earnHits(0,99),false)
assert.equal(earnHits(1,1),false)
assert.equal(earnHits(0,1),true)
assert.deepEqual(mastery(0),{level:1,hits:100,next:400})
assert.equal(earnHits(0,300),true)
assert.equal(earnHits(0,5),false)
assert.deepEqual(mastery(0),{level:2,hits:405,next:1500})
assert.equal(mastery(1).hits,1)
for(const id of [2,3]){
 assert.equal(earnHits(id,5),false)
 assert.equal(mastery(id).level,id-1)
}
for(const mode of [0,1,2,3,4,5,6]){
 const r={p:.5,width:.2,tick:60,mode}
 contact(r,{x:.5},0,true)
 assert.equal(r.closeup,undefined)
 contact(r,{x:.599},0,false)
 assert.equal(r.closeup,mode===0?66:undefined)
 r.tick=100
 contact(r,{x:.599},0,false)
 assert.equal(r.closeup,mode===0?66:undefined)
}
for(const options of [{dueling:true},{cpu:true},{}]){
 motion.matches=!Object.keys(options).length
 const r={p:.5,width:.2,tick:60,mode:0,...options}
 contact(r,{x:.599},0,false)
 assert.equal(r.closeup,undefined)
}
console.log('Evolution · 20 motifs, milestones, existing upgrades and close saves OK')

for(const [hits,level,next] of [[2254,3,5000],[5000,4,15000],[15000,5,0],[25000,5,0]]){
 earnHits(0,hits-mastery(0).hits)
 assert.deepEqual(mastery(0),{hits,level,next})
}
