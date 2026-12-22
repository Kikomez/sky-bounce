import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import worker from './worker/index.js'
import assert from 'node:assert/strict'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0000_scores.sql','utf8'))
db.exec(readFileSync('drizzle/0001_boards.sql','utf8'))
db.exec(readFileSync('drizzle/0003_partidas.sql','utf8'))
db.exec(readFileSync('drizzle/0004_history.sql','utf8'))
db.exec(readFileSync('drizzle/0006_friends.sql','utf8'))
db.exec(readFileSync('drizzle/0007_style.sql','utf8'))
const env={DB:{batch:stmts=>stmts.map(s=>s.run()),prepare(q){const stmt=db.prepare(q);return {bind(...v){return {all:()=>({results:stmt.all(...v)}),first:()=>stmt.get(...v),run:()=>stmt.run(...v)}}}}}}
const call=(mode,data,period='all')=>worker.fetch(new Request('https://test/scores?mode='+mode+'&period='+period,data?{method:'POST',headers:{Origin:'https://kikomez.github.io','Content-Type':'application/json'},body:JSON.stringify(data)}:{}),env)
db.exec("INSERT INTO scores VALUES('legacy','Legacy',99,1)")
const {createRun,advance,dayOf}=Function(readFileSync('../physics.js','utf8')+';return {createRun,advance,dayOf}')()
for(let mode=0;mode<7;mode++){
 const seed=dayOf(),r=createRun(mode,seed)
 let tape=''
 while(!r.over){
  const n=Math.round(255*(r.tick<720?(r.balls[0]?.x??.5):0))
  tape+=String.fromCharCode(n);advance(r,n)
 }
 const mark={rules:r.rules,runId:crypto.randomUUID(),alias:'Ana',key:'a'.repeat(64),points:r.points,seed,country:'ES',avatar:19,inputs:btoa(tape)}
 console.log(mode,r.tick,r.points,r.maxCombo)
 assert.equal((await call(mode,{...mark,avatar:20})).status,400)
 if(mode===1)assert.equal(r.tick,3600)
 assert.equal((await call(mode,{...mark,points:r.points+1})).status,400)
 assert.equal((await call(mode,{...mark,alias:'<svg>'})).status,400)
 assert.equal((await call(mode,mark)).status,200)
 assert.equal((await call(mode,mark)).status,200)
 for(const period of ['today','week','all']){
  const {rows}=await (await call(mode,null,period)).json()
  assert.equal(rows.length,mode===0&&period==='all'?2:1)
  assert.equal(rows.find(s=>s.alias==='Ana').avatar,19)
  assert.equal(rows.find(s=>s.alias==='Ana').points,r.points)
 }
}
// Multibola accepts both current rule sets, but no longer the original one.
const finish=(rules,hits)=>{
 const r=createRun(3,7,rules);let tape='',most=0
 while(!r.over){
  const next=r.balls.reduce((a,b)=>(1-a.phase)*a.duration<(1-b.phase)*b.duration?a:b)
  const n=Math.round(255*(r.hits<hits?next.x:next.x>.5?0:1))
  tape+=String.fromCharCode(n);advance(r,n);most=Math.max(most,r.balls.length)
 }
 return {most,mark:{rules,runId:crypto.randomUUID(),alias:'Bea',key:'c'.repeat(64),points:r.points,seed:7,country:'',avatar:0,inputs:btoa(tape)}}
}
const two=finish(43,45),three=finish(44,45)
assert.equal(two.most,2);assert.equal(three.most,3)
assert.equal((await call(3,two.mark)).status,200)
assert.equal((await call(3,three.mark)).status,200)
assert.equal((await call(3,{...three.mark,rules:43,runId:crypto.randomUUID()})).status,400)
for(const rules of [undefined,42,45])assert.equal((await call(3,{...two.mark,rules,runId:crypto.randomUUID()})).status,400)
const five=finish(47,520)
assert.equal(five.most,5);assert.ok(five.mark.points>800)
assert.equal((await call(3,five.mark)).status,200)
assert.equal((await call(3,{...five.mark,points:five.mark.points+1,runId:crypto.randomUUID()})).status,400)
console.log('Reglas de Multibola OK')
// Older clients keep their rules, and staged games only validate as such.
for(const mode of [0,4,5]){
 const seed=mode===5?dayOf():99
 const staged=rules=>{
  const r=createRun(mode,seed,rules);let tape=''
  while(!r.over){
   const x=r.balls[0]?.x??.5,n=Math.round(255*(r.hits<120?x:x>.5?0:1))
   tape+=String.fromCharCode(n);advance(r,n)
  }
  return {r,mark:{rules,runId:crypto.randomUUID(),alias:'Eva',key:'d'.repeat(64),points:r.points,seed,country:'',avatar:0,inputs:btoa(tape)}}
 }
 const before=staged(44),after=staged(45),goals=staged(46)
 assert.equal(before.r.stage,null);assert.ok(after.r.stage)
 assert.equal(after.r.goals,null);assert.ok(goals.r.tier>1)
 for(const {mark} of [before,after,goals])assert.equal((await call(mode,mark)).status,200)
 assert.equal((await call(mode,{...goals.mark,rules:45,runId:crypto.randomUUID()})).status,400)
 assert.equal((await call(mode,{...after.mark,rules:44,runId:crypto.randomUUID()})).status,400)
}
console.log('Reglas de etapas OK')
const auth={key:'a'.repeat(64)}
assert.equal((await call(0,null,'games')).status,403)
assert.equal((await call(0,{},'games')).status,403)
const other={key:'b'.repeat(64)}
assert.deepEqual((await (await call(0,other,'games')).json()).rows,[])
const games=async()=> (await (await call(0,auth,'games')).json()).rows
assert.equal((await games()).length,1)
const zero=createRun(0,42)
while(!zero.over)advance(zero,0)
assert.equal(zero.points,0)
const mark={alias:'Ana',key:'a'.repeat(64),points:0,seed:42,country:'ES',avatar:1,inputs:btoa('\0'.repeat(zero.tick))}
for(let i=0;i<11;i++)assert.equal((await call(0,{...mark,runId:crypto.randomUUID()})).status,200)
const page=await (await call(0,auth,'games')).json()
assert.equal(page.rows.length,10)
assert.equal(page.rows[0].points,0)
assert.equal((await (await call(0,auth,'games&before='+page.next)).json()).rows.length,2)
assert.ok((await (await call(0)).json()).rows.find(s=>s.alias==='Ana').points>0)
console.log('Reintentos, paginación y récord conservado OK')

assert.equal((await call(0,{...mark,...other,runId:crypto.randomUUID()})).status,200)
assert.equal((await (await call(0,other,'games')).json()).rows.length,1)
assert.equal((await games())[0].id,page.rows[0].id)
for(const period of ['today','week','all']){
 const rows=(await (await call(0,null,period)).json()).rows
 assert.equal(rows.filter(row=>row.alias==='Ana').length,1)
 assert.ok(rows.every((row,i)=>row.points>0&&(!i||row.points<=rows[i-1].points)))
}
console.log('Historial privado y orden OK')
const change=await worker.fetch(new Request('https://test/battle',{method:'POST',headers:{Origin:'https://kikomez.github.io','Content-Type':'application/json'},body:JSON.stringify({...auth,op:'rename',alias:'Nueva',country:'AR'})}),env)
assert.equal(change.status,200)
for(const period of ['today','week','all']){
 const rows=(await (await call(1,null,period)).json()).rows
 assert.equal(rows[0].alias,'Nueva')
 assert.equal(rows[0].country,'AR')
}
console.log('Renamed OK')

const style=frame=>worker.fetch(new Request('https://test/battle',{method:'POST',headers:{Origin:'https://kikomez.github.io','Content-Type':'application/json'},body:JSON.stringify({...auth,op:'style',frame,epithet:19})}),env)
assert.equal((await style(12)).status,400)
assert.equal((await style(11)).status,200)
const decorated=(await (await call(1,null)).json()).rows[0]
assert.equal(decorated.frame,11)
assert.equal(decorated.epithet,19)
console.log('Style OK')
