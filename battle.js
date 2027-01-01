'use strict'
;(()=>{
const overlay=document.createElement('div')
overlay.id='arena';overlay.hidden=true
document.body.append(overlay)
const server=api.replace('/scores','/battle')
const invite=new URLSearchParams(location.hash.slice(1))

let chaos=false,client=null,view='',generation=0
const slug=v=>v.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,7)
function identity(){
 if(!playerKey){
  playerKey=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('')
  try{localStorage.skyKey=playerKey}catch{}
 }
 return playerKey
}
async function request(payload){
 const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),4800)
 try{
  const res=await fetch(server,{method:'POST',credentials:'omit',cache:'no-store',signal:abort.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,key:identity()})})
  if(!res.ok)throw Error(res.status)
  return await res.json()
 }finally{clearTimeout(timeout)}
}
window.socialRequest=request
window.friendBattle=(target,room,attacks=false)=>{
 chaos=attacks
 club('home');lobby(room||'',false,target,!!room)
}
window.getStats=()=>request({op:'records'})
// Settle a round once, after any late Chaos input has been reconciled.
function settle(c){
 if(!c?.s?.round||c.watch||c.s.me<0||c.settled===c.round)return
 c.settled=c.round
 if(!c.local.hits)return
 const id=c.s.heroes?.[c.s.me]??profile.skin
 if(earnHits(id,c.local.hits))c.unlocked=id
 save()
}
function close(){
 settle(client)
 if(client?.s?.me>=0&&!client.s.closed){
  const packet={op:'leave',code:client.code}
  request(packet).catch(()=>request(packet)).catch(()=>{})
 }
 generation++;client=null;overlay.hidden=true;overlay.replaceChildren()
 if(invite.has('sala'))history.replaceState(null,'',location.pathname+location.search)
 home()
}
function ui(html){
 overlay.hidden=false
 overlay.innerHTML='<article>'+html+'</article>'
 if($('back'))$('back').onclick=close
}
function lobby(code='',watch=false,target,joining=false){
 overlay.style.backgroundImage=''
 if(panel.open)panel.close()
 mode('battle');$('hud').hidden=true
 const token=++generation
 ui('<h2>SKY BATTLE</h2><p>Al mejor de tres · 30 s por ronda</p>'+
 '<input id="nick" readonly aria-label="Nombre del perfil" placeholder="Tu alias" maxlength="12" autocomplete="off">'+
 '<div class="pair"><button id="normalBattle">Clásico</button><button id="chaosBattle">⚡ Chaos</button></div><small id="chaosTip" hidden>Los rebotes lanzan ataques automáticos. Devuelve la pelota tras un impacto para ganar +3. Tres perfectos devuelven el ataque.</small>'+
 '<button id="create" class="primary">CREAR SALA</button>'+
 '<input id="room" aria-label="Código de sala" maxlength="8" placeholder="Código de sala" autocapitalize="characters" autocomplete="off">'+
 '<div class="pair"><button id="join">UNIRME</button><button id="watch">VER PARTIDA</button></div>'+
 '<small id="warn"></small><small>Edita tu nombre en Perfil. Tu alias y tus victorias serán públicos.</small>'+
 '<div class="pair"><button id="records">VICTORIAS</button><button id="history">HISTORIAL</button></div><button id="back">MENÚ</button>')
 function variant(on){
  chaos=on
  $('normalBattle').setAttribute('aria-pressed',!on)
  $('chaosBattle').setAttribute('aria-pressed',on)
  $('chaosTip').hidden=!on
  $('create').textContent=on?'CREAR SALA CHAOS':'CREAR SALA'
 }
 variant(chaos)
 $('normalBattle').onclick=()=>variant(false)
 $('chaosBattle').onclick=()=>variant(true)
 $('nick').value=alias
 $('room').value=slug(code)
 $('room').oninput=e=>e.target.value=slug(e.target.value)
 async function enter(op){
  const nick=alias,code=$('room').value
  if(op!=='watch'&&!/^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ0-9_-]{2,12}$/.test(nick)){
   $('warn').textContent='Escribe un alias de 2 a 12 letras, números, _ o -';return
  }
  if(op!=='create'&&code.length!==7){$('warn').textContent='El código tiene 7 caracteres';return}
  overlay.querySelectorAll('button:not(#back)').forEach(b=>b.disabled=true)
  $('warn').textContent='Conectando…'
  try{
   if(op!=='watch'){
    const owner=await request({op:'profile',device:installId})
    if(owner.name&&owner.name!==alias)useName(owner.name)
    if(!owner.name)await socialCall('rename',{alias})
   }
   const data=await request({op,code,chaosVersion:1,chaos,alias,hero:profile.skin,target:op==='create'?target:undefined})
   if(token!==generation)return
   if(op!=='watch')window.dispatchEvent(new Event('sky-save'))
   const c=client={code:data.code||code,watch:op==='watch',s:null,offset:0,round:'',ready:false,emoji:null,miss:0,input:.5,keys:{},remote:[],raw:''}
   view=''
   if(op!=='create')accept(c,data,0)
   else ui('<h2>'+c.code+'</h2><p>Abriendo sala…</p><button id="back">SALIR</button>')
   poll(c)
  }catch(e){
   if(token!==generation)return
   overlay.querySelectorAll('button').forEach(b=>b.disabled=false)
   if(target||joining){$('warn').textContent='Invitación caducada o rival no disponible.';target=undefined;joining=false;return}
   $('warn').textContent=({'404':'Sala no encontrada o caducada','409':'Sala completa. Pulsa Ver partida para verla.'})[e.message]||'No se pudo conectar. Inténtalo otra vez.'
  }
 }
 for(const op of ['join','watch','create'])$(op).onclick=()=>enter(op)
 $('history').onclick=()=>records(true)
 $('records').onclick=()=>records(false)
 if(watch)enter('watch')
 else if(target||joining)enter(joining?'join':'create')
}
async function records(personal){
 const token=++generation
 ui('<h2>'+(personal?'HISTORIAL':'VICTORIAS')+'</h2><p id="list">Cargando…</p><button id="return">VOLVER</button>')
 $('return').onclick=()=>lobby()
 try{
  const data=await request({op:'records'})
  if(token!==generation)return
  const list=$('list'),rows=personal?data.history:data.top
  list.textContent=rows.length?'':personal?'Aún no has terminado ninguna serie.':'Aún no hay victorias.'
  rows.forEach((v,i)=>{
   const row=document.createElement('span'),score=document.createElement('b')
   row.className='board'
   row.textContent=personal?(v.won?'Victoria':'Derrota')+' · '+(v.won?v.opponent:v.champion):'#'+(i+1)+' '+v.champion
   score.textContent=personal?(v.won?'2 – '+v.tally:v.tally+' – 2'):v.wins+' 🏆'
   row.append(score);list.append(row)
  })
 }catch{if(token===generation)$('list').textContent='No hay conexión.'}
}
function accept(c,s,latency){
 if(c.round!==s.id+'-'+s.round||s.winner!==null||s.closed)settle(c)
 c.s=s;c.miss=0
 const estimate=s.now+latency/2-performance.now()
 if(!c.offset||!s.round||s.start>s.now)c.offset=estimate
 const key=s.id+'-'+s.round
 if(c.round!==key){
  c.round=key;c.ready=false;c.raw='';c.input=.5;c.remote=[];c.local=s.round&&s.me>=0?battleRun(s,s.me):createRun(1,s.seed)
 }
 if(s.chaos&&s.round){
  for(let i=0;i<2;i++){
   const r=i===s.me?c.local:c.remote[i]
   if(!r)continue
   const late=s.attacks[i].slice(r.incoming.length).some(a=>a.at-90<=r.tick)
   r.incoming=s.attacks[i]
   if(late){
    // Reconcile delayed announcements with the exact input prefix already sent.
    if(i===s.me){
     c.local=battleRun(s,i)
     for(const input of c.raw)advance(c.local,input.charCodeAt(0))
    }else c.remote[i]=null
   }
  }
 }
 if(s.winner!==null&&!c.finished){c.ready=false;c.finished=true}
 if(s.winner===null)c.finished=false
 c.tapes=s.tapes.map(v=>atob(v))
 const screen=s.closed&&s.winner===null?'closed':s.winner!==null?'end':!s.round?'wait':'live'
 if(screen!==view){
  view=screen
  soundtrack.track(view==='live'?6:view==='end'?-1:0)
  if(view==='end'&&s.me>=0)refreshLeague()
  if(view==='end')soundtrack.cue(s.me<0||s.winner===s.me?'win':'lose')
  build(c)
 }
 if(view==='live')return
 if(view==='closed')return
 $('players').textContent=s.names.join('  VS  ')+(s.names.length===1?' · Esperando rival…':'')
 if(s.closed){$('links').replaceChildren();$('signal').textContent='Serie terminada · Sala cerrada';if($('ready'))$('ready').hidden=true;return}
 if(s.me>=0){
  $('ready').disabled=s.names.length<2||s.ready[s.me]
  $('ready').textContent=s.ready[s.me]?'ESPERANDO AL RIVAL':s.winner!==null?'REVANCHA':'LISTO'
 }
 $('signal').textContent=s.names.map((n,i)=>n+(s.ready[i]?' ✓':' …')).join('   ·   ')
}
function build(c){
 overlay.style.backgroundImage=view==='live'&&profile.arena?'linear-gradient(#06032857,#06032857),url('+landscapes[profile.arena]+'.webp)':''
 const s=c.s
 if(view==='closed'){ui('<h2>SALA CERRADA</h2><p>'+(s.deadline&&s.names.length===1?'El reto ha caducado o se ha rechazado.':'Un jugador salió o perdió la conexión.')+'</p><button id="back">MENÚ</button>');return}
 if(view==='live'){
  overlay.innerHTML='<canvas id="pitch"></canvas><button id="exit" aria-label="Salir de la sala">×</button><button id="liveSound" aria-label="Silenciar"></button><small id="net"></small><div id="emotes"></div>'
  const mute=$('liveSound')
  function icon(off){mute.textContent=off?'🔇':'🔊';mute.setAttribute('aria-pressed',off)}
  icon(soundtrack.muted());mute.onclick=()=>icon(soundtrack.quickMute())
  $('exit').onclick=()=>{
   if(c.watch||c.exitUntil>performance.now())close()
   else{c.exitUntil=performance.now()+3000;$('exit').textContent='¿Salir?';notice(c)}
  }
  const move=e=>{if(e.isPrimary&&(e.pointerType!=='touch'||e.buttons))c.input=Math.max(0,Math.min(1,(e.clientX-L)/A))}
  $('pitch').onpointerdown=$('pitch').onpointermove=move
  if(!c.watch)[...new Set([profile.emotion,0,1,2,3])].slice(0,4).forEach(i=>{
   const v=emotes[i]
   const b=document.createElement('button');b.textContent=v;b.onclick=()=>{c.emoji=i;soundtrack.cue('tap')}
   $('emotes').append(b)
  })
  requestAnimationFrame(()=>draw(c))
  return
 }
 const ended=view==='end'
 const title=ended?(s.winner===s.me?'¡VICTORIA!':c.watch?'FIN DE SERIE':'FIN DE SERIE'):s.chaos?'SALA CHAOS':'SALA'
 ui('<h2>'+title+'</h2><p id="players"></p>'+
 (ended?'<b>'+s.wins.join(' – ')+'</b><p id="champ"></p><small>'+s.log.map(v=>v.points.join(' – ')).join('  ·  ')+'</small>':
 s.deadline?'<small>Reto privado · '+(s.names.length===1?'Invitación válida durante 60 s':'Pulsa Listo para empezar')+'</small>':'<h2>'+c.code+'</h2><small>Comparte el código y pulsa Listo. Gana quien se lleve dos rondas.</small>')+
 '<small id="signal"></small>'+(c.watch?'<small>Estás viendo la partida</small>':'<button id="ready" class="primary">LISTO</button>')+
 '<div id="links"></div><small id="net"></small><button id="back">SALIR</button>')
 if(ended){
  $('champ').textContent='Gana '+s.names[s.winner]+(s.forfeit?' por abandono':'')
  if(c.unlocked!=null)$('champ').insertAdjacentHTML('afterend',progressCard(c.unlocked,true))
  c.unlocked=null
 }
 if(!c.watch)$('ready').onclick=()=>{c.ready=true;$('ready').disabled=true}
 for(const watch of [false,true]){
  if(!watch&&(s.deadline||ended||c.watch||s.names.length===2))continue
  const link='https://kikomez.github.io/sky-bounce/#sala='+c.code+(watch?'&ver=1':'')
  const a=document.createElement('a')
  a.href='https://wa.me/?text='+encodeURIComponent((watch?'Mira mi partida':'Juega conmigo')+' en Sky Battle · '+c.code+' '+link)
  a.target='_blank';a.rel='noopener noreferrer';a.textContent=watch?'Invitar a mirar ↗':'Retar por WhatsApp ↗'
  a.id=watch?'seeLink':'playLink';$('links').append(a)
 }
}
// Older servers do not count an abandoned series, so only warn when they do.
function notice(c){
 if($('net'))$('net').textContent=c.miss?'Reconectando…':c.s?.forfeits&&c.exitUntil>performance.now()?'Si sales, pierdes la serie':''
}
async function poll(c){
 if(client!==c)return
 const s=c.s,t=performance.now(),emoji=c.emoji
 const packet={op:c.watch?'watch':'sync',code:c.code,round:s?.round,id:s?.id,ready:c.ready,emoji}
 if(!c.watch&&s?.round&&s.winner===null)packet.inputs=btoa(c.raw)
 try{
  const next=await request(packet)
  if(client!==c)return
  if(emoji===c.emoji)c.emoji=null
  accept(c,next,performance.now()-t)
  if(next.names.length===2)$('playLink')?.remove()
  if(next.closed)return
 }catch(e){
  if(client!==c)return
  c.miss++
  if(e.message==='403'||(e.message==='404'&&c.miss>=3)){
   view='closed';build(c);return
  }
 }
 notice(c)
 setTimeout(()=>poll(c),view==='live'?Math.max(110,550-(performance.now()-t)):1000)
}
function draw(c){
 if(client!==c||view!=='live')return
 const s=c.s,canvas=$('pitch'),z=canvas.getContext('2d')
 const ratio=fieldRatio(W,H)
 if(canvas.width!==Math.floor(W*ratio)||canvas.height!==Math.floor(H*ratio)){
  canvas.width=W*ratio;canvas.height=H*ratio
 }
 z.setTransform(ratio,0,0,ratio,0,0);z.clearRect(0,0,W,H)
 const now=performance.now()+c.offset,elapsed=now-s.start
 const goal=Math.min(1800,Math.max(0,Math.floor(elapsed*.06)))
 soundtrack.intensity(c.local,elapsed>=20000&&elapsed<30000)
 const scale=Math.min(H/730,W/380)
 if(c.exitUntil<performance.now())$('exit').textContent='×'
 function label(str,x,y,size,color='#fff'){
  z.font=(size*scale)+'px Pixel,monospace';z.textAlign='center';z.fillStyle=color
  z.shadowColor='#0b0737';z.shadowBlur=5;z.fillText(str,x,y);z.shadowBlur=0
 }
 const seconds=Math.max(0,Math.ceil((30000-elapsed)/1000))
 label('RONDA '+s.round+'   ·   '+s.wins.join(' – '),W/2,H*.05,25,'#8efaff')
 label(elapsed<0?'PREPÁRATE':seconds+' s',W/2,H*.094,32,'#ffde54')
 function model(i){
  if(i===s.me){
   while(c.local.tick<goal){
    c.input=Math.min(1,Math.max(0,c.input+.024*((c.keys.ArrowRight||c.keys.KeyD?1:0)-(c.keys.ArrowLeft||c.keys.KeyA?1:0))))
    const n=Math.round(c.input*255)
    c.raw+=String.fromCharCode(n)
    advance(c.local,n,(type,b)=>{if(type==='hit'||type==='perfect')contact(c.local,b,s.heroes?.[i]??profile.skin,type==='perfect')
     if(type==='perfect'&&profile.burst)c.local.spark={x:b.x,tick:c.local.tick};if(goal-c.local.tick<5)soundtrack.cue(type==='impact'?'item':type==='bonus'?'milestone':type,c.local)})
    const b=c.local.balls[0]
    b.trail??=[];b.trail.push({x:b.x,y:b.y});if(b.trail.length>12)b.trail.shift()
   }
   return c.local
  }
  const r=c.remote[i]??=battleRun(s,i)
  const target=Math.min(c.tapes[i].length,Math.max(0,Math.floor((elapsed-1000)*.06)))
  while(r.tick<target)advance(r,c.tapes[i].charCodeAt(r.tick),(type,b)=>{
   if(type==='perfect'||type==='hit')contact(r,b,s.heroes?.[i]??0,type==='perfect')
  })
  return r
 }
 function field(i,x,y,w,h,mini){
  const r=model(i)
  const tint=i?'#ffa1ed':'#59fff7'
  if(mini||c.watch){
   z.fillStyle='#100943db';z.fillRect(x,y,w,h)
   z.strokeStyle=tint;z.lineWidth=2;z.strokeRect(x,y,w,h)
  }
  const size=mini?18:26
  label(s.names[i]+(i===s.me?' · TÚ':''),x+w/2,y+size*scale,size,tint)
  label(String(i===s.me?r.points:s.points[i]),x+w/2,y+size*2.35*scale,size*1.65,'#fff')
  const ballSize=Math.min(w*.052,h*.08)
  const pw=r.width*w,py=y+.79*h+ballSize/2
  platform(z,x+r.p*w,py,pw,i===s.me?profile.pad:i,now/1000)
  drawContact(z,r,x,py,w,ballSize)
  if(r.shield)barrier(z,x,y+.88*h,w,i===s.me?profile.guard:0,now/1000)
  if(r.spark)burstArt(z,profile.burst,x+r.spark.x*w,y+.79*h,w*.2,(r.tick-r.spark.tick)/27)
  if(r.power){
   z.fillStyle='#87fff9';z.fillRect(x+r.power.x*w-ballSize/2,y+r.power.y*h,ballSize,ballSize)
   if(!mini)label(items[r.power.kind],x+r.power.x*w,y+r.power.y*h-6,19)
  }
  drawChaos(z,r,x,y,w,h,mini,c.watch)
  for(const b of r.balls){
   if(b.y>.98)continue
   if(r.fire){z.fillStyle='#ff6011';z.beginPath();z.arc(x+b.x*w,y+b.y*h,ballSize*.8,0,Math.PI*2);z.fill()}
   if(i===s.me){
    evolvedTrail(z,b,profile.skin,x,y,w,h,ballSize)
    ribbon(z,profile.trail,b.trail||[],x,y,w,h,ballSize,r.combo,profile.skin)
    transformArt(z,x+b.x*w,y+b.y*h,ballSize,outfit(profile),now/1000)
   }
   movingHero(z,r,b,x+b.x*w,y+b.y*h,Math.max(8,Math.round(ballSize)),s.heroes?.[i]??0,i===s.me?profile.evolution[profile.skin]:0)
  }
  if(!mini)label([r.fire?'🔥 ×3':'',...Object.keys(items).filter(k=>r[k]).map(k=>items[k])].join(' '),x+w/2,y+h*(c.watch?.96:.131),18,tint)
  const cheer=s.cheers[i]
  if(cheer&&now-cheer[1]<2300)label(emotes[cheer[0]],x+w*.74,y+h*.51,mini?28:48)
 }
 if(c.watch){
  const vertical=W<H*.85
  for(let i=0;i<2;i++){
   if(vertical)field(i,W*.09,H*(.13+i*.43),W*.82,H*.39,false)
   else field(i,W*(.03+i*.49),H*.15,W*.45,H*.76,false)
  }
 }else{
  field(s.me,L,H*.105,A,H*.80,false)
  const w=Math.min(W*.25,H*.21)
  field(1-s.me,W-w-9,H*.018,w,w*1.14,true)
 }
 if(elapsed<0){
  const last=s.log.at(-1)
  if(last)label((last.win===null?'Empate':s.names[last.win]+' gana')+' · '+last.points.join(' – '),W/2,H*.42,30)
  label(Math.ceil(-elapsed/1000),W/2,H*.55,82,'#ffe05c')
 }else if(!seconds)label('Validando ronda…',W/2,H*.5,34)
 requestAnimationFrame(()=>draw(c))
}
addEventListener('keydown',e=>{if(client)client.keys[e.code]=true})
addEventListener('keyup',e=>{if(client)client.keys[e.code]=false})
addEventListener('blur',()=>{if(client)client.keys={}})
$('battle').onclick=()=>lobby()
if(invite.has('sala'))lobby(invite.get('sala'),invite.get('ver')==='1')
})()
