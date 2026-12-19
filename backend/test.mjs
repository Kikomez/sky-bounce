import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import worker from './worker/index.js'
import assert from 'node:assert/strict'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0000_scores.sql','utf8'))
db.exec(readFileSync('drizzle/0001_boards.sql','utf8'))
const env={DB:{batch:stmts=>stmts.map(s=>s.run()),prepare(q){const stmt=db.prepare(q);return {bind(...v){return {all:()=>({results:stmt.all(...v)}),first:()=>stmt.get(...v),run:()=>stmt.run(...v)}}}}}}
const call=(mode,data,period='all')=>worker.fetch(new Request('https://test/scores?mode='+mode+'&period='+period,data?{method:'POST',headers:{Origin:'https://kikomez.github.io','Content-Type':'application/json'},body:JSON.stringify(data)}:{}),env)
db.exec("INSERT INTO scores VALUES('legacy','Legacy',99,1)")
const {createRun,advance,dayOf}=Function(readFileSync('../physics.js','utf8')+';return {createRun,advance,dayOf}')()
for(let mode=0;mode<6;mode++){
 const seed=dayOf(),r=createRun(mode,seed)
 let tape=''
 while(!r.over){
  const n=Math.round(255*(r.tick<720?(r.balls[0]?.x??.5):0))
  tape+=String.fromCharCode(n);advance(r,n)
 }
 const mark={alias:'Ana',key:'a'.repeat(64),points:r.points,seed,country:'ES',avatar:1,inputs:btoa(tape)}
 console.log(mode,r.tick,r.points,r.maxCombo)
 if(mode===1)assert.equal(r.tick,3600)
 assert.equal((await call(mode,{...mark,points:r.points+1})).status,400)
 assert.equal((await call(mode,{...mark,alias:'<svg>'})).status,400)
 assert.equal((await call(mode,mark)).status,200)
 assert.equal((await call(mode,mark)).status,200)
 for(const period of ['today','week','all']){
  const {rows}=await (await call(mode,null,period)).json()
  assert.equal(rows.length,mode===0&&period==='all'?2:1)
  assert.equal(rows.find(s=>s.alias==='Ana').points,r.points)
 }
}
