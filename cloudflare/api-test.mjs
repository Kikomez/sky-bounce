import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'
import worker from './build/test-worker.mjs'
const db=new DatabaseSync(':memory:')
const probe=new Request('https://sky-bounce.pages.dev/api/preflight')
const pending={DB:{prepare(q){return {all:()=>({results:db.prepare(q).all()}),first:()=>db.prepare(q).get()}}}}
assert.equal((await worker.fetch(probe,pending)).status,409)
assert.equal((await worker.fetch(probe,{})).status,503)
assert.equal((await worker.fetch(probe,{...pending,SKY_PHASE:'live'})).status,404)
assert.equal((await worker.fetch(new Request(probe.url,{method:'POST'}),pending)).status,404)
const dir=new URL('../backend/drizzle/',import.meta.url)
for(const name of readdirSync(dir).filter(n=>n.endsWith('.sql')).sort())db.exec(readFileSync(new URL(name,dir),'utf8'))
assert.equal((await worker.fetch(probe,pending)).status,204)
const env={SKY_PHASE:'live',DB:{
 prepare(q){const stmt=db.prepare(q);return {bind(...v){return {
  all:()=>({results:stmt.all(...v)}),first:()=>stmt.get(...v),run:()=>({meta:stmt.run(...v)})
 }}}},
 batch:async list=>list.map(x=>x.run())
}}
const site='https://sky-bounce.pages.dev'
const call=(path,payload,origin=site)=>worker.fetch(new Request(site+'/api/'+path,{method:payload?'POST':'GET',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(payload)}),env)
const {createRun,advance}=Function(readFileSync(new URL('../physics.js',import.meta.url),'utf8')+';return {createRun,advance}')()
const key='a'.repeat(64),r=createRun(3,27)
let inputs=''
while(!r.over){
 const n=r.hits<5?Math.round(r.balls.reduce((a,b)=>a.y>b.y?a:b).x*255):0
 inputs+=String.fromCharCode(n);advance(r,n)
}
assert.ok(r.points>0)
const mark={rules:r.rules,runId:crypto.randomUUID(),key,alias:'Prueba',points:r.points,seed:r.seed,inputs:btoa(inputs),country:'ES',avatar:0}
assert.equal((await call('scores?mode=3',mark,'https://other.invalid')).status,403)
for(const origin of [site,'https://kikomez.github.io']){
 const response=await call('scores?mode=3',mark,origin)
 assert.equal(response.status,200)
 assert.equal(response.headers.get('Access-Control-Allow-Origin'),origin)
}
assert.equal(db.prepare('SELECT count(*) AS n FROM partidas').get().n,1)
assert.equal((await (await call('scores?mode=3')).json()).rows[0].points,r.points)
assert.equal((await call('battle',{op:'records',key})).status,200)
const trial={token:'a'.repeat(64),payload:btoa('x'.repeat(200)),version:0,op:'save'}
assert.equal((await call('backup',trial)).status,200)
assert.equal((await (await call('backup',{...trial,op:'read'})).json()).payload,trial.payload)
assert.equal((await worker.fetch(probe,pending)).status,412)
db.exec('DROP INDEX leaderboard')
assert.equal((await worker.fetch(probe,pending)).status,409)
db.close()
console.log('Cloudflare adapter · same-origin and legacy scores, retries, battle, backups and foreign origins OK')
const transfer=(origin,body)=>worker.fetch(new Request(site+'/api/traslado',{method:'POST',headers:{Origin:origin,'Content-Type':'text/plain','Content-Length':String(body.length)},body}),{SKY_PHASE:'live'})
const encrypted='copy='+'A'.repeat(48)
assert.equal((await transfer('https://other.invalid',encrypted)).status,403)
assert.equal((await transfer('https://kikomez.github.io',encrypted+'<script>')).status,400)
const page=await transfer('https://kikomez.github.io',encrypted)
assert.equal(page.status,200)
assert.match(page.headers.get('Cache-Control'),/no-store/)
assert.ok((await page.text()).includes('id="packet">'+encrypted.slice(5)+'</div>'))
