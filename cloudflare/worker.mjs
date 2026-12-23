// API adapter for Cloudflare Workers. The original validator remains byte-identical.
const legacy='https://kikomez.github.io'
const canonical='https://sky-bounce.pages.dev'
const routes=new Set(['/api/scores','/api/backup','/api/battle'])
export default {
 async fetch(req,env){
  const url=new URL(req.url)
  if(!url.pathname.startsWith('/api/'))return env.ASSETS.fetch(req)
  if(url.origin!==canonical)return new Response(null,{status:404})
  if(url.pathname==='/api/transfer'&&!env.SKY_PHASE&&req.method==='POST'&&!req.headers.has('Origin')){
   const reply=code=>new Response(null,{status:code,headers:{'Cache-Control':'no-store'}})
   if(Number(req.headers.get('Content-Length'))>200000)return reply(413)
   const buf=await req.arrayBuffer()
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf)),x=>x.toString(16).padStart(2,'0')).join('')
   if(hash!=='91b26bb49c8f2729c20d0b5ff7adc3ebd33617c49d09e4694e7708d6ac197520')return reply(403)
   const {data}=JSON.parse(new TextDecoder().decode(buf))
   const tables=Object.keys(data)
   const columns=t=>Object.keys(data[t][0])
   const signature=(t,rows)=>JSON.stringify(rows.map(r=>JSON.stringify(columns(t).map(k=>r[k]))).sort())
   const verify=async()=>{
    const rows=await env.DB.batch(tables.map(t=>env.DB.prepare('SELECT * FROM '+t)))
    return rows.every(({results},i)=>results.length===data[tables[i]].length&&(!results.length||signature(tables[i],results)===signature(tables[i],data[tables[i]])))
   }
   const ready=await this.fetch(new Request(canonical+'/api/preflight'),env)
   if(ready.status===412)return reply(await verify()?200:409)
   if(ready.status!==204)return reply(409)
   const inserts=tables.filter(t=>data[t].length).map(t=>{
    const names=columns(t)
    const fields=names.map((_,i)=>"json_extract(value,'$["+i+"]')")
    const rows=data[t].map(r=>names.map(k=>r[k]))
    return env.DB.prepare('INSERT INTO '+t+' ('+names.join(',')+') SELECT '+fields.join(',')+' FROM json_each(?)').bind(JSON.stringify(rows))
   })
   await env.DB.batch(inserts)
   return reply(await verify()?201:422)
  }
  // Temporary preflight, available only before staging or activation.
  if(url.pathname==='/api/preflight'&&!env.SKY_PHASE&&req.method==='GET'){
   const status=code=>new Response(null,{status:code,headers:{'Cache-Control':'no-store'}})
   try{
    const schema=/*SCHEMA*/[]
    const normalize=s=>s.replace(/\s+/g,'').toLowerCase()
    const {results}=await env.DB.prepare("SELECT sql FROM sqlite_master WHERE name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*'").all()
    const actual=new Set(results.map(r=>normalize(r.sql)))
    if(actual.size!==schema.length||schema.some(s=>!actual.has(normalize(s))))return status(409)
    const tables=schema.filter(s=>s.startsWith('CREATE TABLE ')).map(s=>s.split(' ')[2])
    const check=tables.map(t=>'EXISTS(SELECT 1 FROM '+t+')').join(' OR ')
    const row=await env.DB.prepare('SELECT '+check+' AS occupied').first()
    return status(row.occupied===0?204:412)
   }catch{return status(503)}
  }
  if(!routes.has(url.pathname))return new Response(null,{status:404})
  const origin=req.headers.get('Origin')
  const same=origin===url.origin
  if(origin&&!same&&origin!==legacy||req.method==='POST'&&!origin)return new Response(null,{status:403})
  // Fail closed until the destination has been verified.
  if(env.SKY_PHASE!=='live'&&!(env.SKY_PHASE==='read'&&req.method==='GET'&&url.pathname==='/api/scores'))
   return new Response(null,{status:503,headers:{'Cache-Control':'no-store','Retry-After':'60'}})
  url.pathname=url.pathname.slice(4)
  const forwarded=new Request(url,req)
  if(same)forwarded.headers.set('Origin',legacy)
  const response=await game.fetch(forwarded,env)
  if(!same)return response
  const result=new Response(response.body,response)
  result.headers.set('Access-Control-Allow-Origin',origin)
  result.headers.set('Vary','Origin')
  return result
 }
}
