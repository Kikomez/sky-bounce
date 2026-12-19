import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import worker from './worker/index.js'
import assert from 'node:assert/strict'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0000_scores.sql','utf8'))
const env={DB:{prepare(q){const stmt=db.prepare(q);return {all:()=>({results:stmt.all()}),bind(...v){return {first:()=>stmt.get(...v),run:()=>({meta:stmt.run(...v)})}}}}}}
const call=(data)=>worker.fetch(new Request('https://test/scores',data?{method:'POST',headers:{Origin:'https://kikomez.github.io','Content-Type':'application/json'},body:JSON.stringify(data)}:{}),env)
const mark={alias:'Ana',key:'a'.repeat(64),points:12,hits:8,ms:12000}
assert.equal((await call({...mark,points:19})).status,400)
assert.equal((await call({...mark,alias:'<svg>'})).status,400)
assert.equal((await (await call(mark)).json()).best.pos,1)
assert.equal((await (await call({...mark,key:'b'.repeat(64),alias:'Sol'})).json()).best.pos,2)
assert.equal((await (await call({...mark,points:11})).json()).updated,false)
assert.equal((await (await call({...mark,points:14})).json()).updated,true)
assert.deepEqual((await (await call()).json()).rows,[{alias:'Ana',points:14},{alias:'Sol',points:12}])
console.log('OK')
