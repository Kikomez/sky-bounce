'use strict'
const $=id=>document.getElementById(id)
const scene=$('scene'),ctx=scene.getContext('2d'),panel=$('panel')
const letters={
 S:[62,99,96,62,3,99,62],K:[99,102,108,120,108,102,99],Y:[99,99,54,28,28,28,28],
 B:[126,99,99,126,99,99,126],O:[62,99,99,99,99,99,62],U:[99,99,99,99,99,99,62],
 N:[99,115,123,127,111,103,99],C:[62,99,96,96,96,99,62],E:[127,96,96,126,96,96,127]
}
function logo(){
 const c=$('logo').getContext('2d')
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
const ball=[
 '.....kkkkkk.....','...kkllllllkk...','..kllwwwwggggk..','.klwwgggggggook.','.klwggggggggook.',
 'klwggggggggggook','klgggkkgggkkgook','klgggkkgggkkgook','kggggkkgggkkgook','kggrrgggggggrrok',
 'kggggggkkggggobk','.kgggggggggoobk.','.koggggggooobbk.','..kboooooobbsk..','...kkbbssbbkk...','.....kkkkkk.....']
const palette={k:'#210b43',w:'#fff',l:'#fff79e',g:'#ffcf25',o:'#ff931c',b:'#f15124',s:'#ff9980',r:'#ff7960'}
function sprite(c,x,y,d){
 c.save();c.translate(Math.round(x-d/2),Math.round(y-d/2))
 ball.forEach((row,i)=>[...row].forEach((p,j)=>{
  if(p!=='.'){c.fillStyle=palette[p];c.fillRect(Math.floor(j*d/16),Math.floor(i*d/16),Math.ceil(d/16),Math.ceil(d/16))}
 }))
 c.restore()
}
function pad(x,y,w){
 const u=w/44
 ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(u,u)
 function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 rect(-20,-1,40,9,'#130737');rect(-22,1,44,5,'#130737')
 rect(-21,1,42,4,'#2885df');rect(-19,0,38,3,'#75ffff')
 rect(-18,0,36,1,'#fff');rect(-19,2,38,2,'#15dfed')
 rect(-19,5,38,2,'#4334ac');rect(-14,4,28,2,'#152267')
 for(const i of [-18,15])rect(i,3,3,3,'#70ffff')
 for(let i=-9;i<=9;i+=3)rect(i,4,2,1,'#45eaff')
 rect(-5,0,10,2,'#fffed4')
 ctx.restore()
}
let W,H,A,L,state='menu',x,y,p,vx,vy,points,hits,streak,shield,g,r,width,flash=0,trail=[],particles=[],keys={}
const random=Math.random,stars=Array.from({length:55},()=>[random(),random(),random()*6])
function resize(){
 W=innerWidth;H=innerHeight;A=Math.min(W,H*1.12);L=(W-A)/2
 const d=Math.min(devicePixelRatio,2)
 scene.width=W*d;scene.height=H*d;ctx.setTransform(d,0,0,d,0,0)
}
resize();window.onresize=resize
let scores=[],sound=true,ac
try{scores=JSON.parse(localStorage.skyScores||'[]');sound=localStorage.skySound!=='off'}catch{}
function refresh(){
 $('high').textContent=scores[0]?.points||0
 $('waves').setAttribute('d',sound?'M10 5h1v1h1v4h-1v1h-1zM12 2h1v1h1v2h1v6h-1v2h-1v1h-1v-2h1V4h-1z':'M10 5l2 2 2-2 1 1-2 2 2 2-1 1-2-2-2 2-1-1 2-2-2-2z')
 $('audio').setAttribute('aria-pressed',sound)
}
refresh()
function tone(f,d=.13,delay=0){
 if(!sound||!window.AudioContext)return
 ac??=new AudioContext()
 if(ac.state==='suspended')ac.resume()
 let t=ac.currentTime+delay,o=ac.createOscillator(),v=ac.createGain()
 o.type='triangle';o.frequency.value=f;v.gain.setValueAtTime(.23,t);v.gain.exponentialRampToValueAtTime(.001,t+d)
 o.connect(v).connect(ac.destination);o.start(t);o.stop(t+d)
}
$('audio').onclick=()=>{sound=!sound;refresh();tone(880);try{localStorage.skySound=sound?'on':'off'}catch{}}
function mode(s){
 state=s;keys={}
 $('menu').hidden=s!=='menu';$('hud').hidden=s==='menu'
 $('pause').hidden=s!=='play';$('help').hidden=s!=='menu';$('best').disabled=s!=='menu'
}
function modal(title,body,actions){
 $('heading').textContent=title
 panel.querySelector('section').innerHTML=body
 const foot=panel.querySelector('footer');foot.replaceChildren()
 actions.forEach(([label,fn],i)=>{
  let b=document.createElement('button');b.textContent=label
  if(!i)b.className='primary'
  b.onclick=()=>{panel.close();fn()};foot.append(b)
 })
 panel.showModal()
}
function home(){mode('menu')}
const api='https://sky-bounce-ranking-kikomez.escosa-4242.chatgpt.site/scores'
let started,playerKey,alias=''
try{playerKey=localStorage.skyKey;alias=localStorage.skyAlias||''}catch{}
async function requestScore(payload){
 const controller=new AbortController()
 const timer=setTimeout(()=>controller.abort(),8000)
 try{
  const response=await fetch(api,{signal:controller.signal,credentials:'omit',cache:'no-store',
   ...(payload?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{})})
  if(!response.ok)throw Error(response.status)
  return await response.json()
 }finally{clearTimeout(timer)}
}
function ranks(local=false,note=''){
 if(typeof local!=='boolean')local=false
 modal('RANKING','<nav><button id="world">MUNDIAL</button><button id="local">LOCAL</button></nav><small id="note"></small><ol id="rows"></ol>',[['JUGAR',start],['MENÚ',home]])
 const rows=$('rows')
 $('note').textContent=note||(local?'Tus mejores partidas':'Los 10 mejores jugadores')
 for(const id of ['local','world']){
  $(id).setAttribute('aria-pressed',local===(id==='local'))
  $(id).onclick=()=>ranks(id==='local')
 }
 function show(list){
  rows.replaceChildren()
  if(!list.length)rows.textContent=local?'Aún no tienes marcas.':'¡Sé el primero en puntuar!'
  list.forEach((s,i)=>{
   const li=document.createElement('li')
   for(const value of ['#'+(i+1),local?new Date(s.date).toLocaleDateString('es'):s.alias,s.points+' pts']){
    const span=document.createElement('span');span.textContent=value;li.append(span)
   }
   rows.append(li)
  })
 }
 if(local)return show(scores)
 rows.textContent='Cargando…'
 requestScore().then(data=>show(data.rows)).catch(()=>{rows.textContent='Sin conexión. Consulta Local o toca Mundial para reintentar.'})
}
function submitForm(run){
 modal('SUBIR MARCA','<b>'+run.points+' puntos</b><p>Tu alias y tu mejor puntuación serán públicos.</p><label>Alias<input id="alias" maxlength="12" autocomplete="off" autocapitalize="off" spellcheck="false"></label><small id="status" role="status">Usa de 2 a 12 letras, números, _ o -</small>',[['PUBLICAR',()=>{}],['VOLVER',()=>results(run)]])
 const input=$('alias'),status=$('status'),button=panel.querySelector('footer button')
 input.value=alias
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();button.click()}}
 button.onclick=async()=>{
  const name=input.value.trim()
  if(!/^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ0-9_-]{2,12}$/.test(name)){
   status.textContent='Alias no válido. Usa de 2 a 12 letras, números, _ o -';input.focus();return
  }
  playerKey||=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('')
  alias=name
  try{localStorage.skyKey=playerKey;localStorage.skyAlias=name}catch{}
  button.disabled=true;status.textContent='Enviando…'
  try{
   const {best,updated}=await requestScore({key:playerKey,alias:name,points:run.points,hits:run.hits,ms:run.ms})
   if(button.isConnected&&panel.open)ranks(false,(updated?'¡Marca publicada! ':'Tu mejor marca sigue en el ' )+'#'+best.pos+' · '+best.points+' pts')
  }catch(error){
   status.textContent=error.message==='400'?'Marca no válida.':'No se pudo enviar. Vuelve a intentarlo.'
  }finally{button.disabled=false}
 }
}
function results(run){
 const actions=[['REPETIR',start]]
 if(run.points&&location.origin==='https://kikomez.github.io')actions.push(['SUBIR MARCA',()=>submitForm(run)])
 actions.push(['MENÚ',home])
 modal(run.record?'¡NUEVO RÉCORD!':'FIN DE PARTIDA','<b style="font-size:2em">'+run.points+' pts</b><p>'+run.hits+' rebotes · '+(run.points-run.hits)+' perfectos</p>',actions)
}
$('rank').onclick=$('best').onclick=ranks
$('help').onclick=()=>modal('CÓMO JUGAR','Desliza el dedo, mueve el ratón o usa las flechas para que la pelota no caiga.<p>Cada rebote vale 1 punto. Si golpeas con el centro, ganas 2.</p>Tres perfectos seguidos te dan un escudo de un solo uso.',[['JUGAR',start],['VOLVER',home]])
function pause(){
 if(state!=='play')return
 mode('pause');modal('PAUSA',points+' puntos',[['SEGUIR',resume],['SALIR',home]])
}
function resume(){mode('play')}
panel.oncancel=e=>{e.preventDefault();panel.close();state==='pause'?resume():home()}
$('pause').onclick=pause
document.onvisibilitychange=()=>{if(document.hidden)pause()}
window.onblur=pause
function start(){
 started=performance.now()
 mode('play');points=hits=streak=flash=0;shield=false;trail=[];particles=[]
 x=p=.5;y=.28;vx=vy=0;g=1.2;width=.23;r=.023
 $('score').textContent=0;$('bonus').textContent=''
 $('hint').textContent=matchMedia('(pointer:coarse)').matches?'← Desliza para moverte →':'← Mueve el ratón o usa las flechas →'
 tone(440);tone(660,.2,.08)
}
$('play').onclick=start
function end(){
 mode('end');tone(275,.25);tone(146,.4,.14)
 let record=points>Number($('high').textContent)
 if(points){
  scores.push({points,date:Date.now()});scores.sort((a,b)=>b.points-a.points);scores=scores.slice(0,5)
  try{localStorage.skyScores=JSON.stringify(scores)}catch{}
  refresh()
 }
 results({record,points,hits,ms:Math.round(performance.now()-started)})
}
const clamp=v=>Math.min(1-width/2,Math.max(width/2,v))
function move(e){
 if(state==='play'&&e.isPrimary&&(e.pointerType!=='touch'||e.buttons))p=clamp((e.clientX-L)/A)
}
scene.onpointerdown=scene.onpointermove=move
onkeydown=e=>{
 if(e.repeat)return
 if(panel.open)return
 if(e.key==='Escape'||e.code==='KeyP')pause()
 else if(e.code==='Space'&&state==='menu'&&document.activeElement===document.body)start()
 else keys[e.code]=true
}
onkeyup=e=>keys[e.code]=false
function rebound(save){
 const delta=(x-p)/width,perfect=Math.abs(delta)<.16
 if(save){shield=false;streak=0;tone(220);$('bonus').textContent='¡SALVADA!'}
 else{
  hits++;points+=perfect?2:1;streak=perfect?streak+1:0
  $('score').textContent=points;$('hint').textContent=''
  $('bonus').textContent=perfect?'¡PERFECTO! +2':''
  tone(perfect?780+streak*55:490)
  if(streak===3){
   shield=true;streak=0;$('bonus').textContent='¡ESCUDO!'
   tone(1050,.22,.07);tone(1320,.22,.15)
  }
 }
 flash=.46
 const level=Math.min(hits/32,1)
 g=3.15+5*level;width=.23-.08*level
 vy=-Math.sqrt(2*g*(.53+random()*.072))
 const direction=save||Math.abs(delta)<.1?(vx?Math.sign(vx):random()<.5?-1:1):Math.sign(delta)
 vx=direction*(.32+.4*level+.17*random())
 for(let i=0;i<16;i++)particles.push({x,y,vx:random()-.5,vy:-random()*.55,life:.45,color:i%2?'#fff':perfect?'#ffdb3a':'#4cfff9'})
}
function update(dt){
 p=clamp(p+dt*1.25*(Number(!!(keys.ArrowRight||keys.KeyD))-Number(!!(keys.ArrowLeft||keys.KeyA))))
 let old=y
 vy+=g*dt;y+=vy*dt;x+=vx*dt
 if(x<r||x>1-r){x=Math.max(r,Math.min(1-r,x));vx=-vx;tone(340,.08)}
 const floor=.81-r*A/H
 if(old<=floor&&y>=floor){
  if(Math.abs(x-p)<width/2+r*.7){y=floor;rebound(false)}
  else if(shield){y=floor;rebound(true)}
 }
 if(y>1.08)end()
 flash-=dt
 if(flash<=0)$('bonus').textContent=shield?'◆ ESCUDO':streak?'✦ '.repeat(streak):''
 for(let a of particles){a.life-=dt;a.x+=a.vx*dt;a.y+=a.vy*dt;a.vy+=dt*1.8}
 particles=particles.filter(a=>a.life>0)
}
function star(x,y,s,color){
 ctx.fillStyle=color
 for(let i=-2;i<=2;i++){let b=[3,1,.5][Math.abs(i)];ctx.fillRect(Math.round(x-b*s),Math.round(y+i*s),Math.ceil(2*b*s),Math.ceil(s))}
}
function render(t){
 ctx.clearRect(0,0,W,H)
 for(let [a,b,c] of stars){
  ctx.globalAlpha=.5+.46*Math.sin(t*2+c)
  star(a*W,b*H,c>5?1.6:.6,'#fff')
 }
 ctx.globalAlpha=1
 if(state==='menu'){
  const unit=Math.min(H/800,W/435),center=W/2,py=.599*H
  let by=py-unit*(50+68*Math.abs(Math.sin(t*2.35)))
  for(let i=0;i<10;i++){
   let f=(i/10+t*.8)%1,side=i%2?1:-1
   star(center+side*(52+23*Math.sin(i*8))*unit,py-unit*(12+130*f),unit*(1+Math.sin(f*3)*2),i%3?'#fff5b8':'#6efbff')
  }
  ctx.shadowColor='#00edff';ctx.shadowBlur=18
  pad(center,py,unit*176);ctx.shadowBlur=0
  sprite(ctx,center,by,Math.round(unit*72))
 }else{
  ctx.fillStyle='#08033638';ctx.fillRect(0,0,W,H)
  ctx.fillStyle='#ffffff38'
  if(L>1)for(let i=.17;i<.85;i+=.026)for(let xx of [L,W-L])ctx.fillRect(xx,H*i,2,7)
  if(shield){ctx.fillStyle='#67fff9';ctx.fillRect(L,H*.85,A,3)}
  for(const a of particles){ctx.fillStyle=a.color;ctx.fillRect(L+A*a.x,H*a.y,14*a.life,14*a.life)}
  for(let [i,a] of trail.entries()){
   ctx.globalAlpha=i/23;ctx.fillStyle='#ffde40'
   let size=A*r*i/9;ctx.fillRect(L+a.x*A-size/2,a.y*H-size/2,size,size)
  }
  ctx.globalAlpha=1;pad(L+p*A,H*.81,width*A)
  sprite(ctx,L+x*A,y*H,Math.round(2*r*A))
 }
}
let last=0
function frame(ms){
 let dt=Math.min(.05,(ms-last)/1000);last=ms
 if(state==='play'){
  trail.push({x,y});if(trail.length>11)trail.shift()
  while(dt>0&&state==='play'){let step=Math.min(dt,1/180);update(step);dt-=step}
 }
 render(ms/1000);requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js')
