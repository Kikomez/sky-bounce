// API adapter for Cloudflare Workers. The original validator remains byte-identical.
const legacy='https://kikomez.github.io'
const canonical='https://sky-bounce.pages.dev'
const routes=new Set(['/api/scores','/api/backup','/api/battle'])
export default {
 async fetch(req,env){
  env={...env,SKY_PHASE:env.SKY_PHASE||/*DEPLOY_PHASE*/''}
  const url=new URL(req.url)
  if(!url.pathname.startsWith('/api/'))return env.ASSETS.fetch(req)
  if(url.origin!==canonical)return new Response(null,{status:404})
  // One response to a top-level form navigation. Never persist or log the payload.
  if(url.pathname==='/api/traslado'){
   const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff'}
   const fail=status=>new Response('No se pudo trasladar el perfil. La copia original sigue guardada. Vuelve a https://kikomez.github.io/sky-bounce/?archivo=1',{status,headers})
   if(req.method!=='POST'||req.headers.get('Origin')!==legacy||env.SKY_PHASE!=='live')return fail(403)
   if(req.headers.get('Sec-Fetch-Dest')&&req.headers.get('Sec-Fetch-Dest')!=='document')return fail(403)
   if(!req.headers.get('Content-Type')?.startsWith('text/plain'))return fail(415)
   const size=Number(req.headers.get('Content-Length'))
   if(!size||size>11000000)return fail(413)
   const body=(await req.text()).trimEnd()
   const value=body.slice(5)
   if(!body.startsWith('copy=')||value.length<40||/[^A-Za-z0-9+/=]/.test(value))return fail(400)
   const html=/*RECEIVER*/null
   return new Response(html.replace('__CIPHER__',value),{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})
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
  if(!same&&url.pathname==='/scores'&&req.method==='GET'){
   const check=new Response(response.body,response)
   check.headers.set('X-Sky-Phase',env.SKY_PHASE==='live'?'live':'read')
   return check
  }
  if(!same)return response
  const result=new Response(response.body,response)
  result.headers.set('Access-Control-Allow-Origin',origin)
  result.headers.set('Vary','Origin')
  return result
 }
}
