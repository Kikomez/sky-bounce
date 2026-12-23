// For an empty, dedicated D1 only. Explicit IDs preserve private history pagination.
// Never overwrite a table or embed any data in either site.
import {readFileSync,readdirSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
const dir=new URL('../backend/drizzle/',import.meta.url)
export function createSnapshot(data){
 const schema=readdirSync(dir).filter(n=>n.endsWith('.sql')).sort().map(name=>readFileSync(new URL(name,dir),'utf8')).join('\n')
 const test=new DatabaseSync(':memory:')
 test.exec(schema)
 const tables=test.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map(row=>row.name)
 assert.deepEqual(Object.keys(data).sort(),tables)
 const lines=[schema]
 for(const table of tables){
  const cols=test.prepare('PRAGMA table_info('+table+')').all().map(c=>c.name)
  const stmt=test.prepare('SELECT quote(?) AS value')
  for(const row of data[table]){
   assert.equal(Object.keys(row).length,cols.length)
   const values=cols.map(k=>{
    const v=row[k]
    if(Number.isSafeInteger(v))return String(v)
    assert.ok(v===null||typeof v==='string'&&!v.includes('\0'))
    return stmt.get(v).value
   })
   const sql='INSERT INTO '+table+' ('+cols.join(',')+') VALUES ('+values.join(',')+');'
   assert.ok(Buffer.byteLength(sql)<100000)
   lines.push(sql)
  }
 }
 test.close()
 return lines.join('\n')
}
