// Local rehearsal. Never print rows, backup payloads or player identifiers.
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {createSnapshot} from './sql.mjs'
import worker from './build/test-worker.mjs'
const data=JSON.parse(readFileSync(0,'utf8'))
const db=new DatabaseSync(':memory:')
const sql=createSnapshot(data)
db.exec(sql)
assert.throws(()=>db.exec(sql),/already exists/)
const tables=db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map(row=>row.name)
assert.deepEqual(Object.keys(data).sort(),tables)
db.exec('BEGIN')
for(const table of tables){
 const cols=db.prepare('PRAGMA table_info('+table+')').all().map(c=>c.name)
 const rows=db.prepare('SELECT * FROM '+table+' ORDER BY rowid').all()
 const signature=rows=>JSON.stringify(rows.map(r=>JSON.stringify(cols.map(k=>r[k]))).sort())
 assert.ok(signature(rows)===signature(data[table]),table+' mismatch')
 console.log(table,rows.length)
}
assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
db.exec('COMMIT')
const env={DB:{prepare(q){const stmt=db.prepare(q);return {bind(...v){return {all:()=>({results:stmt.all(...v)})}}}}}}
const call=(path,headers={},method='GET')=>worker.fetch(new Request('https://sky-bounce.pages.dev/api/'+path,{method,headers}),env)
assert.equal((await call('scores')).status,503)
env.SKY_PHASE='read'
assert.equal((await call('backup',{Origin:'https://sky-bounce.pages.dev'},'POST')).status,503)
assert.equal((await call('scores',{Origin:'https://example.org'},'POST')).status,403)
for(let i=0;i<7;i++){
 const response=await call('scores?mode='+i)
 assert.equal(response.status,200)
 const {rows}=await response.json()
 assert.ok(rows.every((r,j)=>r.points>0&&(!j||r.points<=rows[j-1].points)))
 console.log('mode',i,rows.length,createHash('sha256').update(JSON.stringify({rows})).digest('hex'))

}
db.close()
