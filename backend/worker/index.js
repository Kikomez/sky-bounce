// Fixed 60 Hz simulation shared by the client and the leaderboard verifier.
const modes=['Clásico','Contrarreloj','Hardcore','Multibola','Duelo','Reto diario']
const dayOf=()=>Math.floor(Date.now()/86400000)
const freshBall=(x=.5,vx=0)=>({x,y:.28,vx,vy:0,g:1.2})
function createRun(mode,seed){
 return {mode,seed,rng:seed,tick:0,points:0,hits:0,perfects:0,combo:0,maxCombo:0,
  shield:false,fire:0,slow:0,magnet:0,wide:0,p:.5,width:.23,balls:[freshBall()],over:false,power:null}
}
function advance(s,input,event=()=>{}){
 const random=()=>((s.rng=(Math.imul(1664525,s.rng)+1013904223)>>>0)/4294967296)
 const hard=s.mode===2,multi=s.mode===3,timed=s.mode===1
 s.tick++
 for(const k of ['slow','magnet','wide','fire'])if(s[k])s[k]--
 const level=Math.min(1,s.hits/36)
 s.width=(multi?.31:hard?.17:.23)-.065*level+(s.wide?.13:0)
 s.p=Math.max(s.width/2,Math.min(1-s.width/2,input/255))
 const dt=(s.slow?.68:1)/60
 if(s.power){
  const u=s.power
  u.y+=dt*.41
  if(u.y>=.8){
   if(Math.abs(s.p-u.x)<s.width/2+.03){
    s[u.kind]=u.kind==='shield'?true:420
    event('item',u)
   }
   s.power=null
  }
 }
 if(multi&&s.tick===150)s.balls.push(freshBall(.5,.12))
 for(const b of [...s.balls]){
  const old=b.y
  b.vy+=dt*b.g;b.y+=dt*b.vy;b.x+=dt*b.vx
  if(s.magnet&&b.vy>0&&b.y>.55)b.x+=(s.p-b.x)*.085
  if(b.x<.023||b.x>.977){b.x=Math.min(.977,Math.max(.023,b.x));b.vx=-b.vx}
  if(old<.79&&b.y>=.79){
   const offset=(b.x-s.p)/s.width
   const miss=Math.abs(b.x-s.p)>s.width/2+.016
   if(miss&&!s.shield){s.combo=0;continue}
   if(miss){s.shield=false;s.combo=0;event('save',b)}
   else{
    const perfect=Math.abs(offset)<.16
    s.hits++;s.combo=perfect?s.combo+1:0
    if(perfect)s.perfects++
    s.maxCombo=Math.max(s.maxCombo,s.combo)
    if(!hard&&s.combo%5===3)s.shield=true
    if(s.combo&&s.combo%5===0)s.fire=600
    const gain=(perfect?2:1)*(s.fire?3:1)
    s.points+=gain
    event(perfect?'perfect':'hit',b,gain)
    if(!hard&&s.hits%6===4&&!s.power){
     s.power={x:.15+random()*.7,y:.23,kind:['wide','slow','magnet','shield'][Math.floor(random()*4)]}
    }
   }
   b.y=.79;b.g=(hard?5:3.15)+level*5
   b.vy=-Math.sqrt(2*b.g*(.51+random()*.06))
   const dir=miss||Math.abs(offset)<.1?(Math.sign(b.vx)||(random()<.5?-1:1)):Math.sign(offset)
   b.vx=dir*((hard?.52:multi?.24:.31)+.35*level+.12*random()+Math.min(.2,Math.abs(offset)*.35))
  }
  if(b.y>1.04){
   if(timed)Object.assign(b,freshBall())
   else s.balls.splice(s.balls.indexOf(b),1)
  }
 }
 s.over=(!s.balls.length&&(!multi||s.tick>=150))||(timed&&s.tick>=3600)||s.tick>=108000
}
const origin='https://kikomez.github.io'
const page='<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sky Bounce · Ranking</title><style>body{background:#100747;color:white;font:18px system-ui;margin:8vh auto;width:min(88%,440px)}h1{color:#ffdc46}li{padding:10px;border-bottom:1px solid #5546aa}strong{float:right;color:#75ffff}p a{display:inline;padding:3px;font-size:14px}a{display:block;color:#281346;text-align:center;background:#ffdc46;padding:12px;border-radius:8px;font-weight:bold;text-decoration:none}</style><h1>Sky Bounce</h1><h2>Ranking mundial</h2>'
const week=d=>Math.floor((d+3)/7)
export default {async fetch(req,env){
 const url=new URL(req.url),path=url.pathname
 const headers={'Cache-Control':'no-store','Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'GET, POST, OPTIONS'}
 const json=(data,status=200)=>Response.json(data,{headers,status})
 const db=env.DB,day=dayOf()
 if(req.method==='OPTIONS')return new Response(null,{headers,status:204})
 const mode=Number(url.searchParams.get('mode')||0)
 if(!Number.isInteger(mode)||!modes[mode])return json({},400)
 const period=({today:'d'+day,week:'w'+week(day)})[url.searchParams.get('period')]||'all'
 // Historical Classic includes the original table without changing it.
 const legacy=mode===0&&period==='all'?
 " UNION ALL SELECT player,alias,points,achieved,'' AS country,0 AS avatar FROM scores":''
 const base='WITH entries AS (SELECT player,alias,points,achieved,country,avatar FROM boards WHERE mode=? AND period=?'+legacy+'), unique_best AS (SELECT *,row_number() OVER(PARTITION BY player ORDER BY points DESC,achieved) AS n FROM entries), ranked AS (SELECT *,row_number() OVER(ORDER BY points DESC,achieved,player) AS pos,lag(points) OVER(ORDER BY points DESC,achieved,player) AS rival FROM unique_best WHERE n=1) '
 const top=async()=> (await db.prepare(base+'SELECT alias,points,country,avatar FROM ranked ORDER BY pos LIMIT 10').bind(mode,period).all()).results
 if(path==='/'&&req.method==='GET'){
  const rows=await top()
  return new Response(page+'<p>'+modes[mode]+' · <a href="?mode='+mode+'&period=today">Hoy</a> <a href="?mode='+mode+'&period=week">Semana</a> <a href="?mode='+mode+'">Histórico</a></p>'+(rows.length?'<ol>'+rows.map(s=>'<li>'+s.alias+'<strong>'+s.points+' pts</strong></li>').join('')+'</ol>':'<p>¡Consigue el primer puesto!</p>')+'<a href="'+origin+'/sky-bounce/">JUGAR</a>',{headers:{'Content-Type':'text/html;charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'"}})
 }
 if(path!=='/scores')return json({},404)
 if(req.method==='GET')return json({rows:await top()})
 if(req.method!=='POST'||req.headers.get('Origin')!==origin)return json({},403)
 if(!req.headers.get('Content-Type')?.startsWith('application/json')||Number(req.headers.get('Content-Length'))>150000)return json({},400)
 const {alias,points,key,seed,inputs,country,avatar}=await req.json().catch(()=>null)||{}
 if(typeof alias!=='string'||!/^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ0-9_-]{2,12}$/.test(alias)||
 typeof key!=='string'||!/^[a-f0-9]{64}$/.test(key)||typeof country!=='string'||!/^([A-Z]{2})?$/.test(country)||
 !Number.isInteger(avatar)||avatar<0||avatar>3||!Number.isInteger(seed)||seed<0||seed>4294967295||
 (mode===5&&seed!==day)||typeof inputs!=='string'||inputs.length>144000||!Number.isSafeInteger(points)||points<1)return json({},400)
 let tape
 try{tape=atob(inputs)}catch{return json({},400)}
 const run=createRun(mode,seed)
 for(let i=0;i<tape.length;i++){
  if(run.over)return json({},400)
  advance(run,tape.charCodeAt(i))
 }
 if(!run.over||run.points!==points)return json({},400)
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key))
 const player=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
 const now=Date.now()
 await db.batch(['all','d'+day,'w'+week(day)].map(tag=>db.prepare('INSERT INTO boards VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(mode,period,player) DO UPDATE SET alias=excluded.alias,points=excluded.points,achieved=excluded.achieved,country=excluded.country,avatar=excluded.avatar WHERE excluded.points>boards.points').bind(mode,tag,player,alias,points,now,country,avatar)))
 const best=await db.prepare(base+'SELECT points,pos,rival FROM ranked WHERE player=?').bind(mode,period,player).first()
 return json({best})
}}
