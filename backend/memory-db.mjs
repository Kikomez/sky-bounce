// SQLite adapter with D1-like deferred preparation and atomic batches.
export function memoryDB(db){
 return {
  prepare(sql){
   const bound=(...args)=>({
    all:()=>({results:db.prepare(sql).all(...args)}),
    first:()=>db.prepare(sql).get(...args),
    run:()=>({meta:db.prepare(sql).run(...args)})
   })
   return {...bound(),bind:bound}
  },
  batch(items){
   db.exec('BEGIN')
   try{
    const out=items.map(x=>x.run())
    db.exec('COMMIT')
    return out
   }catch(e){db.exec('ROLLBACK');throw e}
  }
 }
}
