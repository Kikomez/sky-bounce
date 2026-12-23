// API adapter for Cloudflare Workers. The original validator remains byte-identical.
const legacy='https://kikomez.github.io'
const canonical='https://sky-bounce.pages.dev'
const routes=new Set(['/api/scores','/api/backup','/api/battle'])
export default {
 async fetch(req,env){
  const url=new URL(req.url)
  if(!url.pathname.startsWith('/api/'))return env.ASSETS.fetch(req)
  if(url.origin!==canonical)return new Response(null,{status:404})
  // Temporary preflight, available only before staging or activation.
  if(url.pathname==='/api/preflight'&&!env.SKY_PHASE&&req.method==='GET'){
   const status=code=>new Response(null,{status:code,headers:{'Cache-Control':'no-store'}})
   try{
    const row=await env.DB.prepare("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*'").first()
    return status(row.n===0?204:409)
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
