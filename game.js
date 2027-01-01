'use strict'
const $=id=>document.getElementById(id)
const scene=$('scene'),ctx=scene.getContext('2d'),panel=$('panel')
const letters={
 S:[62,99,96,62,3,99,62],K:[99,102,108,120,108,102,99],Y:[99,99,54,28,28,28,28],
 B:[126,99,99,126,99,99,126],O:[62,99,99,99,99,99,62],U:[99,99,99,99,99,99,62],
 N:[99,115,123,127,111,103,99],C:[62,99,96,96,96,99,62],E:[127,96,96,126,96,96,127]
}
function logo(){
 const c=detailCanvas($('logo'),520,210,2)
 function line(word,y,size,colors){
  for(const [pad,dy,shade] of [[8,9,'#100630'],[7,0,'#100630'],[2,9,colors[0]],[0,5,colors[1]],[0,0,null]]){
   for(let i=0;i<word.length;i++)letters[word[i]].forEach((bits,row)=>{
    for(let j=0;j<7;j++)if(bits&(64>>j)){
     c.fillStyle=shade||colors[2+Math.floor(row/2)]
     const x=260+size*(8*i+j-(8*word.length-1)/2)
     c.fillRect(x-pad,y+row*size+dy-pad,size+pad*2,size+pad*2)
     if(!shade&&row===0){c.fillStyle='#fffede';c.fillRect(x,y,size,3)}
    }
   })
  }
 }
 line('SKY',9,12,['#4237af','#4483fc','#fff','#edfcff','#bdfaff','#70e7ff'])
 line('BOUNCE',112,10,['#9f2862','#ff651c','#fff184','#ffdf32','#ffbc21','#ff9623'])
 for(let s of [-1,1]){
  c.save();c.translate(260,50);c.scale(s,1)
  for(let i=0;i<3;i++){
   c.fillStyle=['#fff','#b7faff','#65dafe'][i]
   c.fillRect(158+i*3,i*13-13,48-13*i,8)
  }
  c.restore()
 }
}
logo()
function orb(c,x,y,d,face,id,gesture){
 const p={...palette,...skins[id]}
 c.save();c.translate(x,y);c.scale(d/100,d/100)
 function oval(color,x,y,a,b,angle=0){
  c.beginPath();c.ellipse(x,y,a,b,angle,0,Math.PI*2);c.fillStyle=color;c.fill()
 }
 const glass=c.createRadialGradient(-12,-19,4,0,2,49)
 for(const [stop,color] of [[0,p.l],[.42,p.g],[.76,p.o],[1,p.b]])glass.addColorStop(stop,color)
 oval(p.k,0,0,50,50);oval(glass,0,0,46,46)
 c.lineCap='round';c.lineWidth=2.5;c.strokeStyle='#ffffff88'
 c.beginPath();c.arc(0,0,43,3.35,5.75);c.stroke()
 oval('#fff',-21,-28,11,5,-.58);oval('#fff',-6,-35,3.2,2.4)
 for(const side of [-1,1]){
  oval('#ff617ba8',side*27,12,8,4)
  if(gesture?.blink>.4&&(gesture.both||side===gesture.side)){
   c.strokeStyle=p.k;c.lineWidth=3.6;c.beginPath()
   c.moveTo(side*16-7,1);c.quadraticCurveTo(side*16,-7,side*16+7,1);c.stroke()
   continue
  }
  oval(p.k,side*16,-1,5.8,10)
  oval('white',side*16-1,-5,2.1,2.6)
 }
 if(gesture?.hop){
  const gape=gesture.hop*(5+4*Math.abs(Math.sin(gesture.hop*4)))
  if(gesture.kiss){oval('#ff6684',0,15,6,3+gape);oval(p.k,0,15,3,1+gape*.7)}
  else{oval(p.k,0,15,10,2+gape);oval('#ff6684',0,16+gape*.52,6,gape*.38)}
 }else if(face){oval(p.k,0,15,10,8);oval('#ff6684',0,18,6,3)}
 else{
  c.strokeStyle=p.k;c.lineWidth=4
  c.beginPath();c.moveTo(-7,12);c.quadraticCurveTo(0,20,7,12);c.stroke()
 }
 c.restore()
}
const palette={k:'#210b43',w:'#fff',l:'#fff79e',g:'#ffcf25',o:'#ff931c',b:'#f15124',s:'#ff9980',r:'#ff7960'}
function sprite(c,x,y,d,face=false,id=profile.skin,stage=profile.evolution?.[id]||0,path,finish,gesture){
 if(stage>=2)regalia(c,x,y,d,id,stage,false,path,finish)
 c.save()
 const tm=reducedMotion.matches?0:artTime()
 c.translate(x,y)
 if(d>=45){
  if(!reducedMotion.matches)c.rotate(.055*Math.sin(tm*(2+id%4)+id))
  const breath=.028*Math.sin(tm*3+id)
  c.scale(1-breath,1+breath)
 }
 if(id===13&&stage>=3&&d>=40){
  halo(c,0,0,d,stage)
  broteFace(c,d,tm,heroTint(id,path,finish),gesture)
 }else heroCore(c,0,0,d,face,id,stage,gesture)
 c.restore()
 if(stage===1){
  c.save();c.fillStyle='#beffff'
  for(const side of [-1,1]){
   c.beginPath();c.arc(x+side*d*.44,y-d*(.17+.08*Math.sin(4*tm)),d*.055,0,Math.PI*2);c.fill()
  }
  c.restore()
 }
 if(stage>=2||finish||profile.enamel?.[id])regalia(c,x,y,d,id,stage,true,path,finish)
}
function heroCore(c,x,y,d,face,id,stage,gesture){
 if(stage)halo(c,x,y,d,stage)
 if(id>=4&&heroAtlas.naturalWidth){
  const [a,b,w,h]=bounds[id-4],size=d*1.08/Math.max(w,h)
  c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.translate(x,y)
  if(face)c.rotate(.10)
  c.drawImage(heroAtlas,a*2,b*2,w*2,h*2,-w*size/2,-h*size/2,w*size,h*size)
  if(gesture)greetAtlas(c,d,id,gesture)
  c.restore();return
 }
 orb(c,x,y,d,face,id%4,gesture)
}
function pad(x,y,w){platform(ctx,x,y,w,profile.pad,artTime())}
// Allow 3x phone screens, bounding the cost of fullscreen drawing on large displays.
// Adapt only the drawing budget. Input sampling and replay stay at 60 Hz.
let quality=0,frameCount=0,frameTime=0,stableWindows=0
function tuneGraphics(dt){
 if(document.hidden||dt<=0||dt>.15||!(state==='play'||state==='battle')){
  frameCount=frameTime=stableWindows=0
  return
 }
 frameTime+=dt;frameCount++
 if(frameTime<1.6)return
 const fps=frameCount/frameTime
 frameCount=frameTime=0
 const previous=quality
 stableWindows=fps>=57?stableWindows+1:0
 if(fps<48&&quality<2)quality++
 else if(stableWindows>=6&&quality>0){quality--;stableWindows=0}
 if(quality!==previous)resize()
}
function fieldRatio(w,h){
 const normal=Math.min(devicePixelRatio,3,Math.sqrt(4500000/(w*h)))
 return Math.min(normal,Math.max(1,normal*[1,.74,.55][quality]))
}
function detailCanvas(el,w,h,scale){
 const c=el.getContext('2d')
 if(el.width!==w*scale||el.height!==h*scale){el.width=w*scale;el.height=h*scale}
 c.setTransform(scale,0,0,scale,0,0)
 return c
}
let W,H,A,L,state='menu',keys={},particles=[],run,input=.5,tape='',acc=0,msg='',until=0
const skins=[{},{g:'#4ceaff',o:'#189de4',l:'#a6ffff',b:'#3850c4'},{g:'#fd83dc',o:'#d449aa',l:'#ffc5ed',b:'#a4299a'},{g:'#99f64b',l:'#ebffa0',o:'#4fb936',b:'#12685b'}]
const colors=['#15dfed','#ff5eae','#ffbc28','#85ff65']
const icons=['🟡','🔵','🟣','🟢','🐱','🐸','🐼','🐥','🦇','👻','🤖','🦊','🐺','🐲','👹','🦄','🥷','🦁','🌌','🐉']
const worlds=['Espacio','Océano','Selva','Volcán','Neón','Templo','Glaciar','Santuario','Cosmos','Alba']
const art=['','ocean','jungle','lava','neon','temple','frost','shrine','astral','dawn']
const items={wide:'Gigante',slow:'Cámara lenta',magnet:'Imán',shield:'Escudo'}
const hints=['Etapas distintas desde 36 rebotes','Suma puntos durante 60 s','Más rápido y sin ayudas','Frenesí · De 2 a 5 pelotas','CPU, meta personal o reto por enlace','La misma semilla para todos','Obstáculos desde 10 pts · Supera el impacto y gana +3']
const get=(key,def)=>{try{return JSON.parse(localStorage.getItem(key))??def}catch{return def}}
const put=(key,v)=>{try{localStorage.setItem(key,JSON.stringify(v))}catch{}}
const profile=get('skyPlayer',{xp:0,coins:0,skin:0,pad:0,trail:0,world:0,owned:[],badges:[],country:'',daily:{}})
const level=()=>1+Math.floor(profile.xp/100)
const params=new URLSearchParams(location.search)
let target=Math.min(99999,Math.max(1,parseInt(params.get('duelo'))||10))
let selected=params.has('duelo')?4:0
let challenge=params.has('duelo')
let duelSeed=Number(params.get('seed'))>>>0||12345
const invitedMode=Math.max(0,Math.min(modes.length-1,parseInt(params.get('modo'))||0))
const scoreKey=()=>selected?'skyScores'+selected:'skyScores'
function save(){put('skyPlayer',profile);refresh();window.dispatchEvent(new Event('sky-save'))}
let backdrop=-1
function playSong(){return profile.music?6+profile.music:1+backdrop%5}
function world(n){
 if(!Number.isInteger(n)||n<0||n>=art.length)n=0
 if(backdrop===n)return
 backdrop=n
 if(state==="play")soundtrack.track(playSong())
 landscape(n)
}
const random=Math.random,stars=Array.from({length:55},()=>[random(),random(),random()*6])
function resize(){
 W=innerWidth;H=innerHeight;A=Math.min(W,H*1.12);L=(W-A)/2
 const d=fieldRatio(W,H)
 scene.width=W*d;scene.height=H*d;ctx.setTransform(d,0,0,d,0,0)
}
resize();window.onresize=resize
let scores=[]
function refresh(){
 scores=get(scoreKey(),[]);world(profile.world);$('choose').textContent='MODO · '+modes[selected].toUpperCase()+'  ▾';$('wallet').innerHTML='NV '+level()+' · '+Number(profile.coins)+' <i class="goldPixel" aria-label="Monedas"></i>'
 $('high').textContent=scores[0]?.points||0
}
refresh()
soundtrack.init()
function mode(s){
 state=s;keys={};publicName()
 const campaignPlay=s==='play'&&run?.quest
 if($('cast'))$('cast').hidden=!campaignPlay
 $('best').style.visibility=campaignPlay?'hidden':''
 if(s!=='play'&&s!=='pause')soundtrack.mood(null)
 if(s!=='play'){
  $('best').classList.remove('surpassed')
  $('hud').querySelectorAll('.confetti,.recordBanner').forEach(bit=>bit.remove())
 }
 $('progress').hidden=s!=='menu';$('score').hidden=s==='menu'||s==='end'
 $('dock').hidden=s!=='menu'
 if(s!=='menu')$('hub').hidden=true
 soundtrack.track(s==='menu'||s==='battle'?0:s==='play'?playSong():-1)
 $('menu').hidden=s!=='menu';$('hud').hidden=s==='menu'||s==='end'
 $('pause').hidden=s!=='play';$('help').hidden=s!=='menu';$('best').disabled=s!=='menu'
}
function modal(title,body,actions){
 panel.querySelectorAll('.confetti,.recordBanner').forEach(bit=>bit.remove())
 panel.classList.remove('champion','summary','bookPanel','heroPanel')
 panel.querySelector('.award')?.remove()
 $('heading').textContent=title
 panel.querySelector('section').innerHTML=body
 const foot=panel.querySelector('footer');foot.replaceChildren()
 foot.classList.toggle('playMenu',actions.length===2&&actions[0][0]==='JUGAR'&&actions[1][0]==='MENÚ')
 actions.forEach(([label,fn],i)=>{
  let b=document.createElement('button');b.textContent=label
  if(!i)b.className='primary'
  b.onclick=()=>{panel.close();fn()};foot.append(b)
 })
 if(panel.querySelector('.codex,.family,.realm,.brief')){
  panel.classList.add('bookPanel')
  $('heading').tabIndex=-1
 }
 panel.showModal()
 if(panel.classList.contains('bookPanel')){
  $('heading').focus({preventScroll:true});$('heading').removeAttribute('tabindex')
 }
 panel.querySelector('section').scrollTop=0
}
function home(){mode('menu');refresh();identifyHero()}
const api='https://sky-bounce-ranking-kikomez.escosa-4242.chatgpt.site/scores'
let playerKey,alias=''
try{playerKey=localStorage.skyKey;alias=localStorage.skyAlias||''}catch{}
const publishedGame=location.origin==='https://kikomez.github.io'
const randomId=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('')
if(!/^[a-f0-9]{64}$/.test(playerKey||''))playerKey=randomId()
if(!alias)alias='Sky'+randomId().slice(0,6).toUpperCase()
try{localStorage.skyKey=playerKey;localStorage.skyAlias=alias}catch{}
function publicName(){
 $('publicName').textContent=alias+' ✎'
 $('identity').querySelector('span').textContent=/^Sky[A-F0-9]{6,9}$/.test(alias)?'Elige tu nombre':'Editar nombre'
 $('identity').hidden=state!=='menu'
}
publicName()
const installId=(()=>{
 try{
  if(!/^[a-f0-9]{32}$/.test(localStorage.skyInstall||''))localStorage.skyInstall=randomId().slice(0,32)
  return localStorage.skyInstall
 }catch{return randomId().slice(0,32)}
})()
let alertTimer
function syncAlert(text){
 let el=$('syncAlert')
 if(!el){
  el=document.createElement('aside');el.id='syncAlert';el.setAttribute('role','status')
  document.body.append(el)
 }
 el.textContent=text;el.hidden=false
 clearTimeout(alertTimer);alertTimer=setTimeout(()=>el.hidden=true,6500)
}
function useName(name){
 alias=name
 try{localStorage.skyAlias=name}catch{}
 publicName()
}
async function inspectProfile(show=false){
 if(!publishedGame)return
 const before=alias
 const data=await socialRequest({op:'profile',device:installId})
 if(data.name&&before===alias&&alias!==data.name&&!get('skyRename',false)){
  useName(data.name)
  syncAlert('Nombre de tu perfil · '+alias)
  if($('alias')?.value===before)$('alias').value=alias
 }
 const others=data.devices.filter(d=>!d.current)
 const seen=get('skySeenDevices',[])
 if(!show&&others.some(d=>!seen.includes(d.label))){
  syncAlert('Otra instalación de tu perfil · Consulta Perfil → Dispositivos')
  put('skySeenDevices',others.map(d=>d.label))
 }
 if(show){
  put('skySeenDevices',others.map(d=>d.label))
  const list=$('deviceList')
  if(!list)return
  list.replaceChildren()
  for(const d of data.devices){
   const el=document.createElement('p')
   el.textContent=(d.current?'Este navegador':'Otro navegador')+' · '+d.label.toUpperCase()+' · '+new Date(d.seen).toLocaleString('es')
   list.append(el)
  }
  if(!data.devices.length)list.textContent='Verás la actividad tras guardar un nombre o publicar una partida.'
 }
}
let lastDeviceCheck=0
function checkDevices(){
 if(document.hidden||Date.now()-lastDeviceCheck<300000)return
 lastDeviceCheck=Date.now()
 inspectProfile().catch(()=>{lastDeviceCheck=0})
}
window.addEventListener('sky-loaded',checkDevices)
document.addEventListener('visibilitychange',checkDevices)
window.addEventListener('storage',e=>{
 if(e.key==='skyKey'&&e.newValue!==playerKey)location.reload()
 if(e.key==='skyAlias'&&e.newValue&&localStorage.skyKey===playerKey)useName(e.newValue)
})

async function requestScore(payload,period='all',mode=selected,before=null){
 const controller=new AbortController()
 const timer=setTimeout(()=>controller.abort(),8000)
 try{
  const response=await fetch(api+'?mode='+mode+'&period='+period+(before?'&before='+before:''),{signal:controller.signal,credentials:'omit',cache:'no-store',
   ...(payload?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{})})
  if(!response.ok)throw Error(response.status)
  return await response.json()
 }finally{clearTimeout(timer)}
}
function rowsMenu(title,entries,desc='',actions=[['VOLVER',home]]){
 modal(title,desc+'<div class="list"></div>',actions)
 for(const [name,info,fn,active] of entries){
  const button=document.createElement('button'),small=document.createElement('small')
  button.textContent=name;small.textContent=info;button.append(small)
  if(active)button.className='active'
  button.onclick=fn
  panel.querySelector('.list').append(button)
 }
}
function choose(){
 rowsMenu('MODOS',[['★ Aventura','15 niveles · 5 jefes',journeyMap],...modes.map((name,i)=>[name,hints[i],()=>{
  selected=i;cpuLevel=null;challenge=i===4;refresh()
  if(i===4)duel();else{panel.close();home()}
 },i===selected])])
}
$('choose').onclick=choose
const badges=['Primer rebote','Fuego ×3','50 puntos','Doble órbita','Duelista']
function daily(){
 const day=dayOf()
 if(profile.daily.day!==day){
  // Stage missions are only for players who already reach the stages.
  const staged=serverRules()>=45&&(get('skyScores',[])[0]?.points||0)>=60
  const pick=(list,n)=>list[n%list.length]
  profile.daily={day,hits:0,perfects:0,games:0,done:[],tasks:[
   pick(['hits','points','games'],day),pick(['perfects','combo','items'],day+Math.floor(day/3)),
   pick(staged?['stars','turbos','passed']:['duo','chaos','duel'],day+Math.floor(day/9))]}
 }
 return profile.daily
}
const missions={
 hits:[25,'Rebotes',r=>r.hits],points:[80,'Puntos en total',r=>r.points],games:[3,'Partidas con puntos',()=>1],
 perfects:[10,'Golpes perfectos',r=>r.perfects],combo:[5,'Perfectos seguidos',r=>r.maxCombo,true],items:[4,'Objetos recogidos',r=>r.items||0],
 stars:[5,'Estrellas en etapas',r=>r.stars||0],turbos:[1,'Turbo superado',r=>r.turbos||0],passed:[3,'Etapas superadas',r=>r.passed||0],
 duo:[20,'Rebotes en Multibola',r=>r.duo?r.hits:0],chaos:[15,'Rebotes en Chaos',r=>r.mode===6?r.hits:0],duel:[1,'Duelo ganado',r=>r.dueling&&r.points>target?1:0]
}
const todayTasks=d=>(d.tasks||['hits','perfects','games']).filter(k=>missions[k]).map(k=>[k,...missions[k]])
$('progress').onclick=()=>{
 const d=daily()
 modal('NIVEL '+level(),profile.xp%100+' / 100 XP · '+profile.coins+' 🪙<p>Misiones de hoy · +15 🪙 cada una</p>'+todayTasks(d).map(([k,n,t])=>'<div>'+t+'<b>'+Math.min(n,d[k]||0)+'/'+n+(d.done.includes(k)?' ✓':'')+'</b></div>').join('')+'<p>Logros</p>'+badges.map((b,i)=>(profile.badges.includes(i)?'★ ':'☆ ')+b).join(' · '),[['TIENDA',()=>shop()],['MENÚ',home]])
}
function shop(){club('shop')}
const flag=c=>c?String.fromCodePoint(...[...c].map(x=>127397+x.charCodeAt(0))):''
function ranks(period='all'){
 const games=period==='games',tabs=['today','week','all','games']
 const glyphs=[
  'M6 1h4v2h2v2h1v4h-2v2H5V9H3V5h1V3h2zM1 13h14v2H1z',
  'M6 0h4v2H6zM4 3h8v1h2v2h1v7h-2v2H3v-2H1V6h1V4h2zm0 3v6h8V6zm3 1h2v2h2v2H7z',
  'M8 0h6l-4 6h4L4 16l2-7H2z',
  'M6 0h4v1h1v4h-1v1H6V5H5V1h1zM1 8h4v1h1v4H5v1H1v-1H0V9h1zm10 0h4v1h1v4h-1v1h-4v-1h-1V9h1z',
  'M0 0h3l10 10 2-2 1 2-2 2 2 2-2 2-2-2-2 2-2-1 2-2L0 3zm16 0v3l-5 5-3-3 5-5zM5 8l3 3-2 2 2 2-2 1-2-2-2 2-2-2 2-2-2-2 1-2 2 2z',
  'M7 0h2v3h2v2h5v2h-2v2h-2v3h1v3h-2v-1H9v-1H7v1H5v1H3v-3h1V9H2V7H0V5h5V3h2z'
 ]
 glyphs.push('M1 1h5v2H3v3H1zM10 1h5v5h-2V3h-3zM1 10h2v3h3v2H1zm12 0h2v5h-5v-2h3zM7 4h2v2h2v1h1v2h-1v1H9v2H7v-2H5V9H4V7h1V6h2z')
 const choices=modes.map((name,i)=>'<button aria-pressed="'+(selected===i)+'"><svg aria-hidden="true" viewBox="0 0 16 16"><path fill-rule="evenodd" d="'+glyphs[i]+'"/></svg>'+name+'</button>').join('')
 const periods=['Hoy','Semana','Histórico','Mis partidas'].map((name,i)=>'<button aria-pressed="'+(period===tabs[i])+'">'+name+'</button>').join('')
 modal('RANKING','<aside id="category" role="group" aria-label="Modo de juego">'+choices+'</aside><nav aria-label="Clasificación">'+periods+'</nav><small id="note"></small><ol id="rows"></ol>',[['JUGAR',()=>selected===4?duel():start()],['MENÚ',home]])
 const mode=selected,rows=$('rows'),note=$('note')
 $('category').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
  if(i===selected)return
  selected=i;cpuLevel=null;challenge=i===4;refresh();ranks(period)
  $('category').children[i].focus({preventScroll:true})
 })
 panel.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>{
  ranks(tabs[i])
  panel.querySelector('nav').children[i].focus({preventScroll:true})
 })
 if(games)rows.classList.add('games')
 note.textContent=games?'Solo tú · Más recientes primero':'Top 10 · Mejor marca por jugador'+(period==='all'?'':' · UTC')
 function append(list){
  for(const [i,s] of list.entries()){
   const li=document.createElement('li')
   const date=new Date(s.played??s.published)
   const cells=games?[date.toLocaleDateString('es'),date.toLocaleTimeString('es',{hour:'2-digit',minute:'2-digit'})]:['#'+(i+1),icons[s.avatar||0]+flag(s.country)+' '+s.alias]
   for(const value of [...cells,s.points+' pts']){
    const span=document.createElement('span');span.textContent=value;li.append(span)
   }
   if(!games)decorateRow(li,s)
   rows.append(li)
  }
 }
 const older=document.createElement('button')
 older.hidden=true;rows.after(older)
 const cacheKey='skyRecent'+mode
 async function loadPage(before=null){
  older.disabled=true
  try{
   if(games&&!publishedGame)throw Error()
   const data=await requestScore(games?{key:playerKey}:null,period,mode,before)
   if(!rows.isConnected)return
   if(!before){
    rows.replaceChildren()
    if(games)put(cacheKey,data.rows)
   }
   append(data.rows)
   if(!rows.children.length)rows.textContent=games?'Aún no tienes partidas en este modo.':'¡Sé el primero en puntuar!'
   older.hidden=!data.next
   older.textContent='Ver anteriores'
   older.onclick=()=>loadPage(data.next)
  }catch{
   if(!before){
    rows.replaceChildren()
    if(games){
     note.textContent='Sin conexión · Guardadas en este navegador'
     const recent=get(cacheKey,[])
     append(recent.length?recent:scores.map(s=>({published:s.date,played:s.date,points:s.points})).sort((a,b)=>b.published-a.published))
     if(!rows.children.length)rows.textContent='No hay partidas guardadas.'
    }else rows.textContent='No se pudo cargar el ranking.'
   }
   older.hidden=false;older.textContent='Reintentar';older.onclick=()=>ranks(period)
  }finally{older.disabled=false}
 }
 rows.textContent='Cargando…'
 loadPage()
}
$('identity').onclick=()=>{
 modal('PERFIL','<label>Nombre público único<input id="alias" maxlength="12" autocomplete="off" autocapitalize="off" spellcheck="false"></label><small id="status" role="status">Tu nombre anterior se reserva 30 días para ti.</small><aside id="suggestions"></aside><select id="country" aria-label="Bandera"></select><aside class="profileLinks"><button id="devices">Dispositivos</button><button id="secure">Copia cifrada</button></aside><small class="privateNote">Nombre, bandera, avatar y récords son públicos. Solo tú ves tu historial.</small>',[['GUARDAR',()=>{}],['VOLVER',home]])
 const input=$('alias'),status=$('status'),button=panel.querySelector('footer button'),suggestions=$('suggestions')
 $('secure').onclick=cloudPanel
 $('devices').onclick=()=>{
  modal('DISPOSITIVOS','<small>Últimos accesos y envíos de este perfil desde la versión 5.3. Cada navegador o app tiene un código aleatorio distinto, incluso en el mismo móvil.</small><aside id="deviceList">Consultando…</aside><small>Si no reconoces una instalación, comprueba tus copias y mantén en privado el código de recuperación.</small>',[['VOLVER',()=>$('identity').click()]])
  inspectProfile(true).catch(()=>{if($('deviceList'))$('deviceList').textContent='Sin conexión. Vuelve a intentarlo.'})
 }
 input.value=alias
 input.onfocus=()=>input.select()
 const region=new Intl.DisplayNames(['es'],{type:'region'})
 for(const c of ['',...'ES MX AR US CO CL PE VE EC UY BO PY CR PA GT CU HN NI DO SV PR BR IT FR DE GB CA AU JP IN CN MA CH BE NL SE PL TR IE'.split(' ')])$('country').add(new Option(c?flag(c)+' '+region.of(c):'Sin bandera',c))
 if(profile.country&&!Array.from($('country').options).some(o=>o.value===profile.country))$('country').add(new Option(profile.country,profile.country))
 $('country').value=profile.country
 if(/^Sky[A-F0-9]{6,9}$/.test(alias)){input.focus();input.select()}
 const valid=n=>/^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ0-9_-]{2,12}$/.test(n)
 let timer,revision=0
 function taken(name){
  status.textContent='Nombre ocupado o reservado. Prueba otra opción.'
  suggestions.replaceChildren()
  for(let i=0;i<2;i++){
   const el=document.createElement('button')
   el.textContent=name.slice(0,9)+(100+Math.floor(Math.random()*900))
   el.onclick=()=>{input.value=el.textContent;input.oninput()}
   suggestions.append(el)
  }
 }
 input.oninput=()=>{
  const name=input.value.trim(),rev=++revision
  clearTimeout(timer);suggestions.replaceChildren()
  if(!valid(name)){status.textContent='Usa de 2 a 12 letras, números, _ o -';return}
  status.textContent='Comprobando…'
  timer=setTimeout(async()=>{
   try{
    const {available}=await socialRequest({op:'available',alias:name})
    if(rev!==revision||!input.isConnected)return
    if(available)status.textContent='✓ Disponible · Se reserva al guardar'
    else taken(name)
   }catch{if(rev===revision)status.textContent='Conéctate para comprobar el nombre.'}
  },350)
 }
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();button.click()}}
 button.onclick=async()=>{
  const name=input.value.trim(),country=$('country').value
  if(!valid(name)){status.textContent='Usa de 2 a 12 letras, números, _ o -';input.focus();return}
  revision++;clearTimeout(timer);suggestions.replaceChildren()
  status.textContent='Guardando…';button.disabled=input.disabled=true
  try{
   if(publishedGame)await socialRequest({op:'rename',alias:name,country,hero:profile.skin,invisible:get('skyInvisible',false),device:installId})
   useName(name);profile.country=country;put('skyRename',false);save()
   if(input.isConnected&&panel.open){panel.close();home()}
   inspectProfile().catch(()=>{})
  }catch(e){
   if(e.message==='409')taken(name)
   else status.textContent='No se pudo confirmar. Comprueba tu conexión y vuelve a guardar.'
  }finally{button.disabled=input.disabled=false}
 }
}
// Store each replay separately so a retry never overwrites a newer run or another tab.
const prefix='skyPending:',pending=new Map()
let sending=false,retry
function restorePending(){
 try{
  for(const key of Object.keys(localStorage)){
   if(!key.startsWith(prefix)||pending.has(key))continue
   const item=get(key,null)
   if(item?.payload?.key===playerKey&&Number.isInteger(item.mode))pending.set(key,{...item,recovered:true})
  }
 }catch{}
}
function updateNotice(key,message){
 const notice=$('published')
 if(notice?.dataset.key===key)notice.textContent=message
}
async function flush(){
 if(!publishedGame||sending)return
 sending=true
 let restored=0
 clearTimeout(retry)
 try{
  for(const [key,item] of pending){
   try{
    const recovered=item.recovered||item.payload.queued
    const {best,comparison,alias:stored}=await requestScore({...item.payload,queued:!!recovered},'all',item.mode)
    if(recovered)restored++
    if(stored&&alias===item.payload.alias&&stored!==alias){useName(stored);syncAlert('Nombre actualizado · '+stored)}
    showStanding(key,best,comparison,item.payload.points,item.mode)
   }catch(error){
    if(error.message!=='400'){
     item.recovered=true
     updateNotice(key,'Pendiente · Reintento automático')
     retry=setTimeout(flush,15000)
     break
    }
    updateNotice(key,'No se pudo validar la partida')
   }
   pending.delete(key)
   if(panel.open&&item.mode===selected&&document.querySelector('#rows.games'))ranks('games')
   try{localStorage.removeItem(key)}catch{}
  }
 }finally{
  sending=false
  if(restored)syncAlert(restored===1?'Se sincronizó 1 partida pendiente':'Se sincronizaron '+restored+' partidas pendientes')
 }
}
function publishRun(r){
 if(!publishedGame)return
 const runId=randomId().slice(0,32),key=prefix+runId
 const item={mode:r.mode,payload:{playedAt:Date.now(),device:installId,queued:!navigator.onLine||pending.size>0,rules:r.rules,runId,key:playerKey,alias,points:r.points,seed:r.seed,inputs:r.inputs,country:profile.country,avatar:profile.skin}}
 const notice=$('published')
 notice.dataset.key=key
 notice.textContent=(pending.size||!navigator.onLine?'Pendiente de conexión':'Guardando…')
 pending.set(key,item)
 put(key,item)
 flush()
}
if(publishedGame){
 restorePending();flush()
 window.addEventListener('online',flush)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)flush()})
}
function celebrateRecord(final){
 const host=final?panel:$('hud')
 if(final){
  panel.classList.add('champion')
  const award=document.createElement('aside')
  award.className='award'
  award.setAttribute('aria-hidden','true')
  award.innerHTML='<svg viewBox="0 0 42 32" shape-rendering="crispEdges">'+
   '<path fill="#ffad16" d="M11 4H3v9h2v3h3v2h6v-3H9v-2H7V7h4zm20 0h8v9h-2v3h-3v2h-6v-3h5v-2h2V7h-4z"/>'+
   '<path fill="#de591b" d="M10 2h22v11h-2v4h-3v3h-4v4h4v2H15v-2h4v-4h-4v-3h-3v-4h-2z"/>'+
   '<path fill="#ffbf13" d="M10 2h20v10h-2v4h-3v2h-8v-2h-3v-4h-2V5h-2zm10 17h2v6h-2z"/>'+
   '<path fill="#fff794" d="M9 1h24v3H9zm5 5h2v6h-2zm1 18h12v2H15z"/>'+
   '<path fill="#ad3a19" d="M21 5l2 4h4l-3 3 1 4-4-2-4 2 1-4-3-3h4z"/>'+
   '<path fill="#fff9cd" d="M21 6l1 4h4l-3 2 1 3-3-2-3 2 1-3-3-2h4z"/>'+
   '<path fill="#180935" d="M12 26h18v5H12z"/><path fill="#ffae25" d="M14 27h14v2H14z"/>'+
   '<path fill="#fff" d="M2 19h2v2h2v2H4v2H2v-2H0v-2h2zm36-1h1v2h2v1h-2v2h-1v-2h-2v-1h2z"/></svg>'
  panel.prepend(award)
  panel.scrollTop=0
  soundtrack.cue('fanfare')
 }else{
  soundtrack.cue('milestone')
 }
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||!host.animate)return
 const rank=profile.evolution[profile.skin]||0
 if(!final){
  const ribbon=document.createElement('span')
  ribbon.className='recordBanner';ribbon.textContent='★ NUEVO RÉCORD ★'
  host.append(ribbon)
  setTimeout(()=>ribbon.remove(),1350)
 }
 const palette=[formColor[rank]||'#ffe74d','#ff8e27','#fff','#53ffe7','#ff60cc']
 for(let i=0;i<(final?66:20)/(quality+1);i++){
  const bit=document.createElement('i')
  const side=i%2?'right':'left'
  bit.className='confetti'
  bit.style.cssText='position:fixed;pointer-events:none;z-index:5;width:7px;height:12px;background:'+palette[i%5]+';'+side+':'+(Math.random()*(final?34:8))+'vw;top:-14px'
  if(rank&&i%3===0){
   bit.textContent=rank===2?'♛':motifs[profile.skin]
   bit.style.background='none';bit.style.fontSize='22px';bit.style.color=formColor[rank]
  }else if(profile.party){
   bit.textContent=partyIcons[profile.party];bit.style.background='none';bit.style.fontSize='20px'
   bit.style.color=ink[profile.party+2]
  }
  host.append(bit)
  const drift=(side==='right'?-1:1)*(final?Math.random()*12-5:Math.random()*4)
  const rise=[1,4,6].includes(profile.party)
  if(rise)bit.style.top='100dvh'
  const distance=(rise?-1:1)*(final?110:52)
  const flight=bit.animate([{transform:'rotate(0deg)'},{opacity:1,offset:.65},{opacity:0,transform:'translate('+drift+'vw,'+distance+'dvh) rotateX('+(profile.party===3?0:640)+'deg) rotate('+(profile.party?90:480)+'deg)'}],{duration:(final?1750:800)+Math.random()*650,delay:Math.random()*(final?900:260)})
  flight.onfinish=()=>bit.remove()
 }
}
function summaryCard(r){
 const percent=r.hits?Math.round(100*r.perfects/r.hits):0
 const secs=Math.floor(r.tick/60),time=Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0')
 const columns=[[r.hits,'Rebotes'],[percent+'%','Precisión'],[r.maxCombo,'Racha'],[time,'Tiempo']]
 return '<article class="roundStats">'+columns.map(([value,key])=>'<span><strong>'+value+'</strong>'+key+'</span>').join('')+'</article>'
}
// Keep a rolling baseline apart from the five best scores. UTC matches the boards.
function formKey(mode){return 'skyForm.'+playerKey.slice(0,16)+'.'+mode}
function roundHighlight(r){
 const key=formKey(r.mode),form=get(key,{}),day=dayOf(),week=Math.floor((day+3)/7)
 const recent=Array.isArray(form.recent)?form.recent:[]
 const mean=recent.reduce((a,b)=>a+b,0)/recent.length
 const accuracy=r.hits?Math.round(100*r.perfects/r.hits):null
 const top=form.week===week?form.top:[]
 const prior=form.day===day?form.accuracy:null
 let text=''
 if(accuracy!=null&&prior!=null&&accuracy>prior)text='Mejor precisión de hoy · '+accuracy+'%'
 else if(top.length>=2&&r.points>0&&r.points>=(top[1]||0)&&r.points<top[0])text='Tu segunda mejor marca semanal'
 else if(recent.length>=3&&mean>0&&Math.round(100*r.points/mean)>100)
  text='+'+(Math.round(100*r.points/mean)-100)+' % sobre tu media de '+recent.length+' partidas'
 form.recent=[...recent,r.points].slice(-10)
 form.top=[...top,r.points].sort((a,b)=>b-a).slice(0,2)
 form.accuracy=accuracy==null?prior:Math.max(prior??0,accuracy)
 form.day=day;form.week=week
 put(key,form)
 return text
}
function leadingDays(mode,leading){
 const key=formKey(mode),form=get(key,{}),today=dayOf()
 if(!leading)form.days=0
 else if(!form.days||form.seen!==today)form.days=form.seen===today-1?(form.days||0)+1:1
 form.seen=today
 put(key,form)
 return form.days
}
function animateExperience(points){
 const bar=panel.querySelector('.pilotResult progress'),label=panel.querySelector('.xpLabel')
 const total=profile.xp,from=total-points
 if(reducedMotion.matches||!points||from<0)return
 let last=Math.floor(from/100)
 const start=performance.now(),duration=Math.min(1900,520+points*2.5)
 function frame(t){
  if(!bar.isConnected||!panel.open)return
  const f=Math.max(0,Math.min(1,(t-start)/duration))
  const value=from+Math.floor(f*points),level=Math.floor(value/100)
  bar.value=value%100
  label.firstChild.data='Nivel '+(level+1)
  label.lastElementChild.textContent=bar.value+' / 100 XP'
  if(last!==level&&label.animate){
   label.animate([{color:'#ffda56',transform:'scale(1.06)'},{color:'#fff',transform:'scale(1)'}],{duration:270})
   last=level
  }
  if(f<1)requestAnimationFrame(frame)
 }
 frame(start)
}
function showStanding(key,best,comparison,points,mode=selected){
 const status=$('published')
 if(status?.dataset.key!==key)return
 status.textContent='✓ Guardada · '+points+' pts'
 if(!comparison||!points)return
 const {place,target,opponent}=comparison
 const actual=best.points===points
 const days=leadingDays(mode,best.pos===1)
 $('standing').textContent=place===1?'★ '+(actual?'Lideras el ranking mundial':'Mantienes el liderazgo mundial'):
  actual?'Histórico · #'+place:'Esta partida quedaría #'+place+' · Récord #'+best.pos
 if(days>1&&!$('highlightEnd').textContent)$('highlightEnd').textContent=days+' días seguidos jugando como líder'
 if(best.points>points&&best.points<100000){
  $('recordEnd').textContent='Récord '+best.points+' · A '+(best.points-points+1)+' pts de superarlo'
  $('nextGoal').textContent='Supera tu récord · '+(best.points+1)+' pts'
 }
 if(target!=null)$('nextGoal').textContent='Supera a '+opponent+' · '+(target+1)+' pts'
}
function resultHero(id){
 const rank=mastery(id).level,xp=profile.xp%100
 return '<div class="pilotResult" style="--shine:'+(formColor[rank]||'#87ffef')+'"><canvas id="portraitEnd" width="160" height="160"></canvas><div>'+
 '<strong>'+names[id]+' · '+forms[rank]+'</strong><div class="xpLabel">Nivel '+level()+'<span>'+xp+' / 100 XP</span></div>'+
 '<progress aria-label="Progreso de nivel" max="100" value="'+xp+'"></progress></div></div>'
}
function countScore(points){
 const node=$('totalEnd')
 if(!points||reducedMotion.matches)return
 const start=performance.now()
 function draw(now){
  if(!node.isConnected||!panel.open)return
  const f=Math.min(1,Math.max(0,(now-start)/540))
  node.textContent=Math.floor(points*(1-(1-f)**3))
  if(f<1)requestAnimationFrame(draw)
 }
 draw(start)
}
function results(r){
 const actions=[[r.dueling?'REVANCHA':'REPETIR',start]]
 if(publishedGame)actions.push(['MIS PARTIDAS',()=>ranks('games')])
 actions.push(['MENÚ',home])
 const link='https://kikomez.github.io/sky-bounce/?duelo='+r.points+'&seed='+r.seed+'&modo='+r.mode
 const share=r.points?'<a id="share" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text='+encodeURIComponent('¡Te reto a superar '+r.points+' puntos en Sky Bounce! '+link)+'">Retar por WhatsApp ↗</a>':''
 const title=r.cpu&&r.points===target?'¡EMPATE!':r.dueling?(r.points>target?'¡DUELO GANADO!':'META · '+(target+1)):'FIN DE PARTIDA'
 const id=profile.skin??0
 const record=r.record?(r.previous?'Anterior '+r.previous+' · +'+(r.points-r.previous)+' pts':'Primera marca personal'):
  (r.previous===r.points&&r.points?'Récord igualado':'Récord personal')+' · '+(r.previous||0)+' pts'
 const goal=Math.min(100000,Math.max(5,r.points+Math.ceil(r.points*.05)))
 const score='<div class="newPoints" aria-label="'+r.points+' puntos"><span id="totalEnd">'+r.points+'</span> <small>PTS</small></div><div class="recordEnd" id="recordEnd">'+record+'</div>'
 const duel=(r.record&&r.dueling?title+' · ':'')+(r.cpu?'CPU '+r.cpu.name+' · '+target+' pts':'')
 const details='<details id="moreEnd"><summary>VER DETALLES</summary>'+
  '<div id="nextGoal">Próximo reto · '+goal+' pts</div>'+r.perfects+(r.perfects===1?' perfecto':' perfectos')+
  (r.capacity?' · '+(r.hits>=45?Math.max(4,r.capacity):r.capacity)+' pelotas máx.':'')+
  (r.stages?'<div id="stageEnd">'+stageSummary(r)+'</div>':'')+
  (r.hits?progressCard(id,r.evolved):'')+r.prizes.join(' · ')+share+'</details>'
 const rewards='<div class="rewardsEnd"><span><i class="goldPixel" role="img" aria-label="Monedas"></i> +'+r.coins+'</span><span>✦ +'+r.points+' XP</span></div>'
 modal(r.record?'¡NUEVO RÉCORD!':title,score+duel+summaryCard(r)+rewards+resultHero(id)+
  (r.evolved?'¡EVOLUCIÓN!':'')+'<div id="standing"></div><div id="highlightEnd"></div><small id="published" role="status"></small>'+details,actions)
 panel.classList.add('summary');panel.scrollTop=0
 $('heading').tabIndex=-1
 $('heading').focus({preventScroll:true})
 $('heading').removeAttribute('tabindex')
 $('highlightEnd').textContent=r.highlight||''
 panel.querySelector('footer .primary').insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M4 10a8 8 0 1 1 1 7M4 3v7h7"/></svg>')
 animateExperience(r.points)
 const canvas=$('portraitEnd')
 const draw=()=>sprite(canvas.getContext('2d'),80,80,96,false,id)
 if(id>=4&&!heroAtlas.naturalWidth)heroAtlas.addEventListener('load',draw,{once:true})
 else draw()
 $('moreEnd').ontoggle=e=>{
  const section=panel.querySelector('section')
  if(e.target.open)section.scrollTop=e.target.getBoundingClientRect().top-section.getBoundingClientRect().top+section.scrollTop
  else section.scrollTop=0
  e.target.firstElementChild.textContent=e.target.open?'OCULTAR DETALLES':'VER DETALLES'
 }
 if(r.record)celebrateRecord(true)
 else if(r.evolved)soundtrack.cue('fanfare')
 countScore(r.points)
}
function end(){
 mode('end')
 const r=run,d=daily(),previous=level()
 r.inputs=btoa(tape);r.record=r.points>r.previous
 if(!r.record)soundtrack.cue(r.dueling?(r.points>target?'win':'lose'):selected===1&&r.points?'win':'lose')
 r.coins=Math.ceil(r.hits/2)+(r.record?5:0);r.prizes=[]
 if(r.points){
  scores.push({points:r.points,date:Date.now()});scores.sort((a,b)=>b.points-a.points)
  put(scoreKey(),scores.slice(0,5))
  for(const [k,n,label,gain,best] of todayTasks(d)){
   d[k]=best?Math.max(d[k]||0,gain(r)):(d[k]||0)+gain(r)
   if(d[k]>=n&&!d.done.includes(k)){
    d.done.push(k);r.coins+=15;r.prizes.push('✓ '+label)
   }
  }
  ;[true,r.maxCombo>=5,r.points>=50,selected===3&&r.tick>=150,r.dueling&&r.points>target].forEach((won,i)=>{
   if(won&&!profile.badges.includes(i)){profile.badges.push(i);r.prizes.push('★ '+badges[i]);r.coins+=10}
  })
  r.evolved=earnHits(profile.skin,r.hits)
  profile.xp+=r.points;profile.coins+=r.coins
  if(level()>previous)r.prizes.push('Nivel '+level())
  save()
 }
 r.highlight=roundHighlight(r)
 results(r)
 publishRun(r)
}
$('rank').onclick=$('best').onclick=()=>ranks(selected===5?'today':'all')
const build=document.querySelector('meta[name=release]')
const builtAt=new Intl.DateTimeFormat('es-ES',{dateStyle:'medium',timeStyle:'short'}).format(new Date(build.dataset.built))
$('help').onclick=()=>{
 const update=location.protocol==='file:'?'':'<a href="./actualizar.html">Buscar actualizaciones</a>'
 const details='<div class="version"><b>Versión '+build.content+'</b><time datetime="'+build.dataset.built+'">'+builtAt+' · hora local</time>'+update+'</div>'
 modal('CÓMO JUGAR',details+'Desliza el dedo, mueve el ratón o usa las flechas. Los bordes desvían la pelota y el centro da 2 puntos.<p>3 perfectos dan escudo. Con 5 activas Fuego ×3 durante 10 s.</p>Recoge las cápsulas con la base para obtener imán, escudo, cámara lenta o base gigante.<p>En Clásico, Duelo y Reto diario, desde los 36 rebotes se suceden etapas en orden variable: el viento empuja la pelota, la luna la frena, las estrellas dan 2 puntos si las alcanzas, la base cambia de tamaño y el turbo dobla los puntos.</p><p>En esos modos tienes tres objetivos a la vez. Al completarlos ganas puntos y llegan otros más difíciles. Si recoges la cápsula dorada aceptas un doble o nada: 5 perfectos en 10 rebotes repiten el premio. Si no lo logras, sigues jugando sin perder puntos.</p><p>Elige un modo sobre Jugar. En Duelo puedes medirte con una CPU local, fijar una meta o compartir tu marca.</p><p> Multibola Frenesí empieza con dos pelotas. La flecha marca la próxima. Tras un fallo, devuelve dos rebotes sin puntuar para recuperarla. El segundo fallo termina la partida.</p><p>A los 10 rebotes llega la dorada ×3, a los 20 la tercera pelota, a los 30 el Arcoíris y a los 45 una ráfaga de cuatro durante 8 s. La cuarta se queda con 75 rebotes y 18 perfectos o al llegar a 115 rebotes. La quinta entra con 150 y 45 perfectos o a los 220 rebotes.</p><p>Desde 60 rebotes se alternan Fusión, Turbo con aviso, Diana (+10), Arcoíris (+8 por devolver todos los colores), Dorada y Frenesí (×2 durante 10 s).</p><p>En Chaos, desde 10 puntos, los aros avisan 1,5 s antes de activarse. El bumper desvía, el cristal invierte la dirección, el planeta atrae y los portales te transportan. Tras tocarlos, devuelve la pelota para ganar 3 puntos. Tres perfectos los neutralizan.</p><p>En Sky Battle Chaos cada rebote carga un ataque automático. Los perfectos cargan el doble y tres seguidos ante un obstáculo lo devuelven.</p><p>Cada personaje evoluciona al completar partidas con él. Toca el nombre bajo tu personaje para abrir el taller y el álbum. Suma 100 rebotes para Épico, 400 para Legendario, 1.500 para Mítico, 5.000 para Celestial y 15.000 para Divino. Desde Mítico puedes elegir una especialización gratis. En Divino ganas una estrella cada 5.000 rebotes más.</p><p>En Modo → Aventura, usa el botón de poder o Espacio. Las misiones dan XP y rebotes para evolucionar. Los premios se cobran una vez y las partidas no entran en el ranking. En Colección también puedes usar fragmentos. Las mejoras son visuales.</p><p>En Clásico, una salvada en el extremo activa un instante de cámara lenta. Con movimiento reducido se desactiva. Cada victoria en Sky Battle suma 50 trofeos.</p>',[['JUGAR',()=>selected===4?duel():start()],['MENÚ',home]])
}
function pause(){
 if(state!=='play')return
 mode('pause');modal('PAUSA',run.points+' puntos',[['SEGUIR',resume],['SALIR',home]])
}
function resume(){mode('play')}
panel.oncancel=e=>{e.preventDefault();panel.close();if(!$('hub').hidden)return;state==='pause'?resume():home()}
$('pause').onclick=pause
document.onvisibilitychange=()=>{if(document.hidden)pause()}
window.onblur=pause
// Play by the newest rules only once the server has confirmed that it can verify them.
const serverRules=()=>publishedGame?get('skyRules',43):47
function start(){
 mode('play')
 if(selected===4&&cpuLevel!==null)duelSeed=Math.floor(random()*4294967296)
 run=createRun(selected,selected===5?dayOf():challenge?duelSeed:Math.floor(random()*4294967296),selected===3?47:serverRules())
 if(selected===4&&cpuLevel!==null){run.cpu=cpuReplay(cpuLevel,duelSeed);target=run.cpu.score}
 run.previous=scores[0]?.points||0
 run.dueling=challenge;tape='';acc=until=0;input=.5;particles=[];msg=''
 $('score').textContent='0';$('bonus').textContent=''
 $('hint').textContent='← Mueve la base →';showGoals(run)
 soundtrack.cue('start')
}
$('play').onclick=()=>selected===4?duel():start()
function move(e){
 if(state==='play'&&e.isPrimary&&(e.pointerType!=='touch'||e.buttons))input=Math.max(0,Math.min(1,(e.clientX-L)/A))
}
scene.onpointerdown=scene.onpointermove=move
onkeydown=e=>{
 if(e.repeat||state==='battle')return
 if(panel.open||$('mixer').open)return
 if(!$('hub').hidden){if(e.key==='Escape')club('home');return}
 if(e.code==='Space'&&state==='play'&&run.quest){e.preventDefault();castSpell();return}
 if(e.key==='Escape'||e.code==='KeyP')pause()
 else if(e.code==='Space'&&state==='menu'&&document.activeElement===document.body)$('play').click()
 else keys[e.code]=true
}
onkeyup=e=>keys[e.code]=false
function effect(type,b,gain){
 const r=run,perfect=type==='perfect'
 if(frenzyEffect(type,b,gain,r)||goalEffect(type,b,gain,r))return
 const landed=perfect||type==='hit'||type==='recover'||type==='restored'
 if(landed)contact(r,b,profile.skin,perfect)
 if(perfect&&profile.burst)r.spark={tick:r.tick,x:b.x}
 msg=type==='save'?'¡Salvada!':type==='item'?items[b.kind]:perfect?'¡Perfecto! +'+gain:'+'+gain
 until=r.tick+28
 if(r.duo&&!gain){
  msg={lost:'¡Rescate! Sin puntos',recover:'¡Un rebote más!',restored:'¡Pelota recuperada!',third:'¡Tercera pelota!'}[type]
  until=r.tick+64;soundtrack.cue(type==='restored'||type==='third'?'milestone':type==='lost'?'lose':'hit',r);return
 }
 if(type==='item')r.items=(r.items||0)+1
 if(type==='star')r.stars=(r.stars||0)+1
 if(type==='stage'){
  if(r.lastStage!==undefined){
   r.passed=(r.passed||0)+1
   if(r.lastStage===4)r.turbos=(r.turbos||0)+1
  }
  r.lastStage=r.stage.kind;soundtrack.mood(r.stage.kind)
  notify(r,'¡'+stageName(r.stage)+'!',90);soundtrack.cue('milestone')
  if(profile.world<5)world((backdrop+1)%Math.min(5,level()))
  return
 }
 if(type==='star'){msg='★ +'+gain;soundtrack.cue('item',r)}
 else if(type==='impact'){msg='¡Devuélvela para ganar +3!';soundtrack.cue('item');return}
 if(type==='bonus'){msg='';soundtrack.cue('milestone');return}
 if(type!=='star')soundtrack.cue(type,r)
 if(!landed)for(let i=0;i<18;i++)particles.push({x:b.x,y:b.y,vx:random()-.5,vy:-random()*.65,life:.46,color:i%2?'#fff':perfect?'#ffdb3a':'#4cfff9'})
 if(!r.quest&&gain&&r.hits%12===0&&!r.stage&&!(r.stages&&r.hits===36)){
  if(profile.world<5)world((backdrop+1)%Math.min(5,level()))
  msg=worlds[backdrop]+' · '+msg
 }
}
function tick(){
 const r=run
 input=Math.min(1,Math.max(0,input+.023*(Number(!!(keys.ArrowRight||keys.KeyD))-Number(!!(keys.ArrowLeft||keys.KeyA)))))
 const n=Math.round(input*255)
 if(r.quest)return missionTick(r,n)
 tape+=String.fromCharCode(n)
 const before=r.points,stage=r.stage
 advance(r,n,effect)
 if(stage!==r.stage)r.previousStage=stage
 if(r.cpu&&!r.cpu.model.over)advance(r.cpu.model,r.cpu.inputs[r.cpu.model.tick])
 if(!r.over&&r.previous&&before<=r.previous&&r.points>r.previous)celebrateRecord(false)
 if(r.points>r.previous){
  $('best').classList.add('surpassed')
  if(before!==r.points)$('high').textContent=r.points
 }
 for(const b of r.balls){
  b.trail??=[];b.trail.push({x:b.x,y:b.y});if(b.trail.length>12)b.trail.shift()
 }
 soundtrack.intensity(r)
 for(const a of particles){a.life-=1/60;a.x+=a.vx/60;a.y+=a.vy/60;a.vy+=.03}
 particles=particles.filter(a=>a.life>0)
 $('score').textContent=r.points
 showGoals(r)
 $('bonus').textContent=currentNotice(r)??(r.tick<until?msg:r.combo?'✦ ×'+r.combo:'')
 const flags=Object.entries(items).filter(([k])=>r[k]).map(([k,v])=>v+(k==='shield'?'':' '+Math.ceil(r[k]/60)))
 if(r.fire)flags.unshift('🔥 ×3 · '+Math.ceil(r.fire/60)+' s')
 const note=r.cpu?'CPU '+r.cpu.name+' · '+(r.points>target?'¡Superada!':'Ganas con '+(target+1)+' pts'):r.duo?(r.recover?'Rescate · Faltan '+r.recover+' rebotes':r.rules>=47?frenzyNote(r):(r.balls.length===3?'Mantén las tres':'Mantén las dos')+(r.rescueUsed?' · Sin rescate':' · 1 rescate'))+(r.dueling?' · Meta '+(target+1):''):selected===1?Math.ceil((3600-r.tick)/60)+' s'+(r.dueling?' · Meta '+(target+1):''):r.stage?stageNote(r)+(r.dueling?r.points>target?' · ¡Superado!':' · Meta '+(target+1):''):r.dueling?(r.points>target?'¡Superado!':'Meta '+(target+1)):r.tick<90?'← Mueve la base →':modes[selected]
 $('hint').textContent=[note,...flags].join(' · ')
 if(r.over)end()
}
function star(x,y,s,color){
 ctx.fillStyle=color
 const r=3*s
 ctx.beginPath();ctx.moveTo(x,y-r)
 ctx.quadraticCurveTo(x+.1*r,y-.1*r,x+r,y);ctx.quadraticCurveTo(x+.1*r,y+.1*r,x,y+r)
 ctx.quadraticCurveTo(x-.1*r,y+.1*r,x-r,y);ctx.quadraticCurveTo(x-.1*r,y-.1*r,x,y-r);ctx.fill()
}
function render(t){
 blendSky(t)
 ctx.clearRect(0,0,W,H)
 const skyTime=quietSky.matches?0:t
 for(let i=0;i<stars.length;i+=quality+1){
  const [a,b,c]=stars[i]
  ctx.globalAlpha=.5+.46*Math.sin(skyTime*2+c)
  star((a*W+skyTime*4*c)%W,(b*H+skyTime*2*c)%H,c>5?1.6:.6,'#fff')
 }
 ctx.globalAlpha=1
 if(state==='battle'||!$('hub').hidden)return
 scenery(ctx,t,W,H)
 if(state==='menu'){
  const unit=Math.min(H/800,W/435),center=W/2,py=.49*H
  let by=py-unit*(46+32*Math.abs(Math.sin(t*2.35)))
  for(let i=0;i<10;i++){
   let f=(i/10+t*.8)%1,side=i%2?1:-1
   star(center+side*(52+23*Math.sin(i*8))*unit,py-unit*(12+130*f),unit*(1+Math.sin(f*3)*2),i%3?'#fff5b8':'#6efbff')
  }
  ctx.shadowColor=ink[profile.pad]
  pad(center,py,unit*176);ctx.shadowBlur=0
  transformArt(ctx,center,by,unit*72,outfit(profile),t)
  sprite(ctx,center,by,Math.round(unit*72),Math.sin(t*2.35)>.75)
 }else{
  const r=run
  ctx.fillStyle=r.fire?'#ff3a131c':'#08033638';ctx.fillRect(0,0,W,H)
  ctx.fillStyle='#ffffff38'
  if(L>1)for(let i=.17;i<.85;i+=.026)for(let xx of [L,W-L])ctx.fillRect(xx,H*i,2,7)
  skyLighting(ctx,r,L,A,H)
  if(r.quest)drawQuest(ctx,r)
  if(r.cpu)drawCPU(r.cpu)
  drawStage(ctx,r,L,0,A,H)
  if(r.shield)barrier(ctx,L,H*.85,A,profile.guard,t)
  if(r.spark)burstArt(ctx,profile.burst,L+A*r.spark.x,.79*H,A*.2,(r.tick-r.spark.tick)/27)
  for(const a of particles){ctx.fillStyle=a.color;ctx.fillRect(L+A*a.x,H*a.y,14*a.life,14*a.life)}
  if(r.power){
   const u=r.power,x=L+u.x*A,y=u.y*H
   ctx.font='bold 17px Pixel, monospace';ctx.textAlign='center'
   const label=items[u.kind],w=ctx.measureText(label).width+14
   ctx.fillStyle='#89ffff';ctx.fillRect(x-w/2,y-12,w,24);ctx.fillStyle='#110539';ctx.fillText(label,x,y+5)
  }
  drawGift(ctx,r,L,0,A,H)
  if(r.duo)drawTarget(ctx,r)
  drawChaos(ctx,r,L,0,A,H)
  pad(L+r.p*A,.79*H+.023*A,r.width*A)
  drawContact(ctx,r,L,.79*H+.023*A,A,A*.046)
  for(const b of r.balls){
   if(profile.trail>=4)ribbon(ctx,profile.trail,b.trail||[],L,0,A,H,A*.046,r.combo,profile.skin)
   else for(const [i,a] of (b.trail||[]).entries()){
    ctx.globalAlpha=i/16
    const color=r.fire?i%2?'#ff7721':'#fff34d':profile.trail===3?colors[i%4]:[signature(profile.skin),'#5cffff','#ff8bef'][profile.trail]
    const size=A*.023*i/9
    ctx.fillStyle=color
    if(profile.trail===2||r.fire)star(L+a.x*A,a.y*H,size/3,color)
    else ctx.fillRect(L+a.x*A-size/2,a.y*H-size/2,size,size)
   }
   ctx.globalAlpha=1
   const diameter=r.duo?duoRing(ctx,r,b):A*.046
   ctx.shadowBlur=quality===2?0:15;ctx.shadowColor=r.fire?'#ff4c11':'#ffc526'
   ctx.fillStyle=ctx.shadowColor;ctx.beginPath();ctx.arc(L+b.x*A,b.y*H,.02*A,0,Math.PI*2);ctx.fill()
   ctx.shadowBlur=0
   transformArt(ctx,L+b.x*A,b.y*H,diameter,outfit(profile),t)
   evolvedTrail(ctx,b,profile.skin,L,0,A,H,A*.046)
   movingHero(ctx,r,b,L+b.x*A,b.y*H,Math.round(diameter),profile.skin)
   ctx.shadowBlur=0
  }
 }
}
let last=0
function frame(ms){
 tuneGraphics((ms-last)/1000)
 const dt=Math.min(.1,(ms-last)/1000);last=ms
 if(state==='play'){
  acc+=dt*(run.tick<run.closeup&&!reducedMotion.matches ? .5 : 1)
  while(acc>=1/60&&state==='play'){acc-=1/60;tick()}
 }
 render(ms/1000);showSamples(ms/1000);drawDemo();requestAnimationFrame(frame)
}
addEventListener('DOMContentLoaded',()=>requestAnimationFrame(frame),{once:true})
if(challenge){selected=invitedMode||4;refresh();duel(true)}
if('serviceWorker' in navigator&&location.protocol!=='file:'){
 const sw=navigator.serviceWorker
 let pendingUpdate=false
 function applyUpdate(){
  if(pendingUpdate&&!document.hidden&&state==='menu'&&!document.querySelector('dialog[open]')){
   pendingUpdate=false
   location.reload()
  }
 }
 function compare(){
  if(!sw.controller)return
  const channel=new MessageChannel()
  channel.port1.onmessage=e=>{
   channel.port1.close()
   pendingUpdate=e.data!==build.content
   applyUpdate()
  }
  sw.controller.postMessage('version',[channel.port2])
 }
 sw.addEventListener('controllerchange',compare)
 sw.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
  compare()
  const check=()=>{if(!document.hidden){applyUpdate();reg.update().catch(()=>{})}}
  document.addEventListener('visibilitychange',check)
  setInterval(check,300000)
  setInterval(()=>{if(pendingUpdate)applyUpdate()},1500)
 }).catch(()=>{})
}
