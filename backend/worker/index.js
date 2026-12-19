const origin='https://kikomez.github.io'
const page='<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sky Bounce · Ranking</title><style>body{background:#100747;color:white;font:18px system-ui;margin:8vh auto;width:min(88%,440px)}h1{color:#ffdc46}li{padding:10px;border-bottom:1px solid #5546aa}strong{float:right;color:#75ffff}a{display:block;color:#281346;text-align:center;background:#ffdc46;padding:12px;border-radius:8px;font-weight:bold;text-decoration:none}</style><h1>Sky Bounce</h1><h2>Ranking mundial</h2>'
export default {async fetch(req,env){
 const path=new URL(req.url).pathname
 const headers={'Cache-Control':'no-store','Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'GET, POST, OPTIONS'}
 const json=(data,status=200)=>Response.json(data,{headers,status})
 const db=env.DB
 const top=async()=> (await db.prepare('SELECT alias, points FROM scores ORDER BY points DESC, achieved, player LIMIT 10').all()).results
 if(path==='/'&&req.method==='GET'){
  const rows=await top()
  return new Response(page+(rows.length?'<ol>'+rows.map(s=>'<li>'+s.alias+'<strong>'+s.points+' pts</strong></li>').join('')+'</ol>':'<p>¡Consigue el primer puesto!</p>')+'<a href="'+origin+'/sky-bounce/">JUGAR</a>',{headers:{'Content-Type':'text/html;charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'"}})
 }
 if(path!=='/scores')return json({},404)
 if(req.method==='OPTIONS')return new Response(null,{headers,status:204})
 if(req.method==='GET')return json({rows:await top()})
 if(req.method!=='POST')return json({},405)
 if(req.headers.get('Origin')!==origin)return json({},403)
 if(!req.headers.get('Content-Type')?.startsWith('application/json')||Number(req.headers.get('Content-Length'))>512)return json({},400)
 const {alias,points,hits,key,ms}=await req.json().catch(()=>null)||{}
 if(typeof alias!=='string'||!/^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ0-9_-]{2,12}$/.test(alias)||
 typeof key!=='string'||!/^([a-f0-9]{64})$/.test(key)||
 ![points,hits,ms].every(Number.isSafeInteger)||hits<1||points<hits||points>hits*2||points>100000||ms<850+(hits-1)*690)return json({},400)
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key))
 const player=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
 const result=await db.prepare('INSERT INTO scores(player,alias,points,achieved) VALUES(?,?,?,?) ON CONFLICT(player) DO UPDATE SET alias=excluded.alias,points=excluded.points,achieved=excluded.achieved WHERE excluded.points>scores.points').bind(player,alias,points,Date.now()).run()
 const best=await db.prepare('SELECT points, (SELECT count(*)+1 FROM scores t WHERE t.points>s.points OR (t.points=s.points AND (t.achieved,t.player)<(s.achieved,s.player))) AS pos FROM scores s WHERE player=?').bind(player).first()
 return json({best,updated:!!result.meta.changes})
}}
