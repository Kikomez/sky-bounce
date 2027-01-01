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
import {memoryDB} from '../backend/memory-db.mjs'
const env={SKY_PHASE:'live',DB:memoryDB(db)}
const site='https://sky-bounce.pages.dev'
const call=(path,payload,origin=site)=>worker.fetch(new Request(site+'/api/'+path,{method:payload?'POST':'GET',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(payload)}),env)
db.exec("INSERT INTO scores VALUES('p1','Kik',120,12),('p2','kik',140,15)")
const existing=await (await call('scores?mode=0')).json()
assert.equal(existing.rows.length,2)
assert.equal(existing.rows[1].alias,'Kik')
assert.match(existing.rows[0].alias,/^Sky/)
assert.equal(db.prepare("SELECT count(*) n FROM scores").get().n,2)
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
 assert.equal((await response.clone().json()).comparison.place,1)
 assert.equal(response.headers.get('Access-Control-Allow-Origin'),origin)
}
assert.equal(db.prepare('SELECT count(*) AS n FROM partidas').get().n,1)
assert.equal((await (await call('scores?mode=3')).json()).rows[0].points,r.points)
assert.equal((await call('battle',{op:'records',key})).status,200)
const device='b'.repeat(32),other='c'.repeat(64)
const profileCall=(op,alias,player=key)=>call('battle',{op,key:player,device,alias,country:'ES'})
assert.equal((await (await profileCall('available','pRUEBA',other)).json()).available,false)
assert.equal((await profileCall('rename','prUEba',other)).status,409)
assert.equal((await profileCall('rename','Águila')).status,200)
assert.equal((await profileCall('rename','áGUILA',other)).status,409)
assert.equal((await profileCall('rename','Prueba',other)).status,409)
assert.equal((await (await call('scores?mode=3')).json()).rows[0].alias,'Águila')
assert.equal((await (await call('scores?mode=3&period=today')).json()).rows.length,0)
const playedAt=Date.now()-9*86400000
const delayed={...mark,device,playedAt,runId:crypto.randomUUID(),queued:true}
assert.equal((await call('scores?mode=3',delayed)).status,200)
assert.equal((await call('scores?mode=3',{...delayed,playedAt:Date.now()})).status,200)
for(const period of ['today','week'])assert.equal((await (await call('scores?mode=3&period='+period)).json()).rows.length,0)
const history=async()=> (await (await call('scores?mode=3&period=games',{key})).json()).rows
const saved=await history()
assert.equal(saved.length,2)
assert.equal(saved[0].played,playedAt)
assert.equal(saved[0].delayed,1)
assert.equal(saved[1].played,null)
assert.ok(db.prepare('SELECT 1 FROM boards WHERE period=?').get('d'+Math.floor(playedAt/86400000)))
const devices=await (await call('battle',{key,op:'profile',device:'a'.repeat(32)})).json()
assert.equal(devices.devices.length,2)
assert.equal(devices.devices.find(x=>!x.current).label,saved[0].device)
assert.equal((await (await call('scores?mode=3&period=games',{key:other})).json()).rows.length,0)
assert.equal((await call('scores?mode=3',{...mark,playedAt:Date.now(),device,runId:crypto.randomUUID()})).status,200)
assert.equal((await (await call('scores?mode=3&period=today')).json()).rows[0].alias,'Águila')
db.exec("UPDATE sky_holds SET until_ms=0")
assert.equal((await profileCall('rename','Prueba',other)).status,200)
console.log('5.3 · alias, reserva, dispositivos, reenvíos y períodos OK')
const trial={token:'a'.repeat(64),payload:btoa('x'.repeat(200)),version:0,op:'save'}
assert.equal((await call('backup',trial)).status,200)
assert.equal((await (await call('backup',{...trial,op:'read'})).json()).payload,trial.payload)
assert.equal((await worker.fetch(probe,pending)).status,409)
db.prepare("UPDATE boards SET points=? WHERE mode=3 AND period='all'").run(r.points+50)
db.prepare("INSERT INTO boards VALUES(3,'all','other','Luna',?,1,'',0)").run(r.points)
const compared=await (await call('scores?mode=3',mark)).json()
assert.equal(compared.best.pos,1)
assert.deepEqual(compared.comparison,{place:2,target:r.points,opponent:'Luna'})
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
