'use strict'
const artwork=(i)=>(art[i]||'sky')+(i===9?'.svg':'.webp')
function preview(k,i){
 if(k==='skin')return avatar(i)
 if(k==='world')return '<img class="scenery" src="'+artwork(i)+'" alt="">'
 return '<canvas class="swatch" data-kind="'+k+'" data-art="'+i+'" width="208" height="152"></canvas>'
}
function swatch(el,t){
 const k=el.dataset.kind,i=+el.dataset.art,c=detailCanvas(el,208,152,el.closest('dialog')?3:2)
 c.clearRect(0,0,208,152);c.save()
 const hue=ink[i+3]||ink[i%18]
 const pulse=1+.09*Math.sin(t*5)
 if(k==='pad')platform(c,104,69,166,i,t)
 if(k==='trail'){
  const dots=Array.from({length:12},(_,j)=>({x:.14+j*.061,y:.74-j*.036+.08*Math.sin(t*4+j*.48)}))
  if(i>=4)ribbon(c,i,dots,0,0,208,152,52,4,0)
  else dots.forEach((v,j)=>stamp(c,i===2?'✦':'◆',v.x*208,v.y*152,6+j*2,i===3?ink[j%4]:trailInk[i]||signature(profile.skin)))
  sprite(c,170,dots[11].y*152,38,true)
 }
 if(k==='burst')burstArt(c,i,104,80,85,.28+.56*(t%1))
 if(k==='guard'){sprite(c,104,53+7*Math.sin(t*4),49,true);barrier(c,12,104,184,i,t)}
 if(k==='emotion')stamp(c,emotes[i],104,80,77*pulse,'white')
 if(k==='party'){
  for(let n=0;n<10;n++)stamp(c,partyIcons[i]||'✦',17+n*19,(t*87+71*n)%152,26,ink[n])
  stamp(c,'🏆',104,80,72*pulse,'gold')
 }
 if(k==='frame'){
  c.strokeStyle=hue;c.lineWidth=7;c.shadowColor=hue;c.shadowBlur=15
  c.strokeRect(51,25,106,103);c.shadowBlur=0
  sprite(c,104,76,80,true)
  stamp(c,sigils[i],155,117,41,hue)
 }
 if(k==='epithet'){
  c.fillStyle=hue;c.fillRect(22,51,164,50);c.fillStyle='#160c47';c.fillRect(28,57,152,38)
  stamp(c,i?'★ '+String(i).padStart(2,'0')+' ★':'—',104,77,27,hue)
 }
 if(k==='chaosSkin')drawChaos(c,{chaos:true,tick:Math.floor(60*t),mode:6,hazard:{kind:Math.floor(t)%4,armed:true,x:.5,y:.5,at:0,end:Infinity}},-310,-218,828,588,true,false,i)
 if(k==='theme'){
  c.fillStyle=themeColors[i];c.fillRect(45,24,118,104)
  c.fillStyle='#140d41';c.fillRect(51,30,106,92)
  c.fillStyle=themeColors[i];for(let n=0;n<3;n++)c.fillRect(62,43+n*26,84,17)
 }
 if(k==='music')for(let n=0;n<13;n++){const h=12+72*Math.abs(Math.sin(t*4+n*(i+1)*.47));c.fillStyle=ink[(i*4+n)%24];c.fillRect(28+n*12,76-h/2,8,h)}
 c.restore()
}
const lessMotion=matchMedia('(prefers-reduced-motion: reduce)')
let lastPaint=0
function showSamples(t){
 if(t-lastPaint<.04)return
 lastPaint=t
 const root=panel.open?panel:hub
 if(root.hidden)return
 if(!lessMotion.matches)shopMotion(root,t)
 for(const el of root.querySelectorAll('.swatch')){
  const rect=el.getBoundingClientRect()
  if(rect.bottom>0&&rect.top<H)swatch(el,lessMotion.matches?.45:t)
 }
}
function card(k,i){
 const mine=owns(k,i),worn=profile[k]===i,off=mine||byLevel(k,i)?0:discount(k,i)
 const lock=gearLock(k,i,profile.skin)
 const label=worn?'✓ Equipado':mine?(lock?'En colección':'Equipar'):byLevel(k,i)?'Nivel '+(i+1):cost(k,i)+' 🪙'
 const g=grade(k,i)
 return '<button class="card'+(worn?' equipped':'')+'" data-key="'+k+'" data-index="'+i+'" style="--accent:'+tones[g]+'"><small>'+(off?'−'+off+'%':rarity[g])+(k==='skin'?' ★'.repeat(profile.evolution[i]||0):'')+'</small>'+preview(k,i)+'<strong>'+gear[k][i]+'</strong>'+(lock?'<em class="gearLock">🔒 '+lock.remaining.toLocaleString('es-ES')+' reb.</em>':'')+'<span>'+label+'</span></button>'
}
function catalog(page,kind){
 const bag=page==='bag',keys=Object.keys(gear)
 const total=keys.reduce((sum,k)=>sum+gear[k].filter((_,i)=>owns(k,i)).length,0)
 const tabs=[['deals','Ofertas'],['sets','Conjuntos'],['wish','♡ Deseos'],['fit','Probar']]
 let html=title(bag?'Colección':'Tienda')+
 '<button id="openBook" class="wide">'+(bag?'★ Álbum · Familias y secretos':'✦ Taller · Evoluciones y aspectos')+'</button>'+
 '<button id="openChests">'+chest()+'<span><strong>'+(bag?total+' de '+Object.values(gear).flat().length+' artículos':'Cofres y recompensas')+'</strong><small>'+(rewards().some(Boolean)?'Tienes un cofre disponible':'Consigue monedas y fragmentos')+'</small></span>›</button>'+
 '<div class="storeTabs">'+tabs.map(([k,label])=>'<button data-group="'+k+'" aria-pressed="'+(k===kind)+'">'+label+'</button>').join('')+'</div>'
 html+='<button id="gearHelp">'+names[profile.skin]+' · '+forms[mastery(profile.skin).level]+' <span>🔒 Cómo equipar</span></button>'
 const list=items=>'<div class="cards">'+items.map(({k,i})=>card(k,i)).join('')+'</div>'
 const active=keys.indexOf(kind)
 html+='<div class="categoryBar"><button id="departPick" aria-label="Todas las categorías"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1 2h14v2H1zm0 5h14v2H1zm0 5h14v2H1z"/></svg></button><div class="departments">'+keys.map(k=>'<button data-group="'+k+'" aria-pressed="'+(kind===k)+'">'+categories[k]+'</button>').join('')+'</div></div>'
 if(kind==='deals'){
  const {daily,weekly}=specials()
  html+='<button id="mystery" class="wide">Cofre misterioso · 180 🪙</button><h3>Ofertas del día · −25%</h3><small id="countdown" data-day="'+dayOf()+'">Renovación a las 00:00 UTC</small>'+list(daily)+'<h3>Legendario semanal · −40%</h3>'+list([weekly])
 }else if(kind==='wish'){
  const all=stock.filter(({k,i})=>profile.wishes.includes(k+i)&&!owns(k,i))
  html+=all.length?list(all):'<p>Abre un artículo y toca ♡ para guardarlo aquí.</p>'
 }else if(kind==='sets'){
  html+='<p>Última pieza al −35%. Equipa las seis para activar la transformación.</p>'+ensembles.map((set,j)=>{
   const count=set.parts.filter((i,n)=>owns(ensembleKeys[n],i)).length
   return '<button class="suit" data-suit="'+j+'">'+avatar(set.parts[0])+'<span>'+set.name+'<small>'+count+' / 6 · '+(count===6?'Transformación disponible':'Ver piezas')+'</small></span>›</button>'
  }).join('')
 }else if(kind.startsWith('set')){
  const set=ensembles[+kind.slice(3)],ready=complete(set)&&!blockedGear(setLook(set))
  html+='<h3>'+set.name+'</h3><button id="testSet" class="wide">'+(ready?'Transformar y equipar':'Probar conjunto')+'</button>'+list(set.parts.map((i,n)=>({k:ensembleKeys[n],i})))
 }else{
  const items=gear[kind].map((_,i)=>({k:kind,i})).filter(v=>!bag||owns(kind,v.i))
  html+='<h3>'+categories[kind]+' · '+items.length+'</h3>'+list(items)
 }
 hub.innerHTML=html
 $('gearHelp').onclick=()=>modal('EQUIPAMIENTO','Cada personaje recuerda su equipo. Cambia de personaje para recuperar su combinación.<p>Común y Especial están disponibles desde Normal. Las demás piezas piden la evolución indicada por su rareza. El candado muestra cuántos rebotes faltan.</p><p>Puedes probar y comprar por adelantado. Si falta evolución, la compra se guarda sin cambiar tu equipo. Tus piezas anteriores a 6.0.2 siguen disponibles con cualquier personaje.</p>',[['VER MI PERSONAJE',()=>heroPage(profile.skin)],['VOLVER',()=>{}]])
 $('openBook').onclick=()=>bag?album():heroPage(profile.skin)
 $('openChests').onclick=$('gift').onclick
 $('departPick').onclick=()=>{
  modal('CATEGORÍAS','<article class="allKinds">'+keys.map(k=>'<button data-k="'+k+'">'+categories[k]+' <b>'+gear[k].length+'</b></button>').join('')+'</article>',[['VOLVER',()=>{}]])
  panel.querySelectorAll('[data-k]').forEach(el=>el.onclick=()=>club(page,el.dataset.k))
 }
 const strip=hub.querySelector('.departments')
 if(active>=0)strip.scrollLeft=Math.max(0,strip.children[active].offsetLeft-strip.offsetLeft-strip.clientWidth/3)
 hub.querySelectorAll('[data-group]').forEach(b=>b.onclick=()=>{
  const k=b.dataset.group
  if(k==='fit')return fitting({...profile})
  club(page,k)
 })
 hub.querySelectorAll('[data-suit]').forEach(b=>b.onclick=()=>club(page,'set'+b.dataset.suit))
 hub.querySelectorAll('.card').forEach(b=>b.onclick=()=>detail(b.dataset.key,+b.dataset.index,kind))
 if($('mystery'))$('mystery').onclick=mystery
 if($('testSet'))$('testSet').onclick=()=>{
  const set=ensembles[+kind.slice(3)],look=setLook(set)
  if(complete(set)&&equip(look)){club(page,kind);soundtrack.cue('fanfare')}
  else fitting(look,new Set(ensembleKeys.slice(1)))
 }
}
function setLook(set){
 const look=savedLook(set.parts[0])
 ensembleKeys.forEach((k,n)=>look[k]=set.parts[n])
 return look
}
function equip(look){
 if(Object.keys(gear).some(k=>!owns(k,look[k]))||blockedGear(look))return false
 profile.loadouts[profile.skin]=captureGear(profile)
 const changed=look.frame!==profile.frame||look.epithet!==profile.epithet
 for(const k in gear)profile[k]=look[k]
 profile.loadouts[profile.skin]=captureGear(profile)
 applyStyle();save();identifyHero()
 if(changed){put('skyStylePending',true);syncStyle()}
 return true
}
function buy(look,quoted){
 const needed=Object.keys(gear).filter(k=>!owns(k,look[k]))
 const price=needed.reduce((sum,k)=>sum+cost(k,look[k]),0)
 if(needed.some(k=>byLevel(k,look[k]))||price!==quoted||price>profile.coins){
  modal('REVISA LA COMPRA','El precio o tu saldo ha cambiado. Revisa los artículos antes de comprar.',[['VOLVER',()=>{}]]);return false
 }
 profile.coins-=price
 for(const k of needed)profile.owned.push(k+look[k])
 profile.wishes=profile.wishes.filter(key=>!profile.owned.includes(key))
 if(!equip(look)){
  if(!needed.length)return false
  save();syncAlert('Compra guardada en Colección · Tu equipo sigue igual')
 }
 soundtrack.cue(outfit(look)>=0?'fanfare':'hero')
 return true
}
function detail(k,i,origin=k){
 const mine=owns(k,i),price=cost(k,i),skin=k==='skin',stars=profile.evolution[i]||0
 const actions=[],look=skin?savedLook(i):{...profile,[k]:i}
 const lock=gearLock(k,i,profile.skin)
 const change=fn=>{
  const scroll=hub.scrollTop
  if(fn()===false)return
  club(section,origin);hub.scrollTop=scroll
 }
 let info=skin?rarity[tier(i)]+' · '+mottos[i]:categories[k]+' · '+rarity[grade(k,i)]
 if(lock)info+='<p class="gearLock">'+lockText(lock,profile.skin)+'</p><small>'+(mine?'Ya está en tu colección.':'La compra se guardará sin equipar.')+'</small>'
 if(!mine&&byLevel(k,i))info='Se desbloquea en el nivel '+(i+1)
 else if(!mine&&profile.coins<price)info+='<p>Te faltan '+(price-profile.coins)+' monedas</p>'
 else if(profile[k]!==i&&!(mine&&lock))actions.push([mine?'EQUIPAR':(lock?'COMPRAR SIN EQUIPAR · ':'COMPRAR · ')+price,()=>change(()=>buy(look,mine?0:price))])
 if(!mine&&!byLevel(k,i)){
  if(discount(k,i))info+='<p><s>'+baseCost(k,i)+'</s> → '+price+' 🪙</p>'
  const key=k+i,marked=profile.wishes.includes(key)
  actions.push([marked?'♥ QUITAR DE DESEOS':'♡ GUARDAR EN DESEOS',()=>change(()=>{
   profile.wishes=marked?profile.wishes.filter(v=>v!==key):[...profile.wishes,key];save()
  })])
 }
 if(skin)info+='<button id="seeHero" class="wide">Historia y evoluciones</button>'
 if(mine&&skin){
  const needed=(stars+1)*5
  info+=progressCard(i)
  if(stars<2)info+='<small>O usa fragmentos · '+profile.shards+'/'+needed+' ◆</small>'
  if(stars<2&&profile.shards>=needed)actions.push(['EVOLUCIONAR · '+needed+' ◆',()=>change(()=>{profile.shards-=needed;profile.evolution[i]=stars+1;save();soundtrack.cue('fanfare')})])
 }
 actions.push(['PROBAR',()=>{fitting(look,new Set(skin?[]:[k]));demo.feature=k}],['VOLVER',()=>{}])
 modal(gear[k][i],'<figure class="bigItem">'+preview(k,i)+'</figure>'+info,actions)
 if(lock&&!mine&&profile.coins>=price)panel.querySelector('footer .primary').classList.add('reserveGear')
 paintHeroes(panel)
 if(skin){
  $('seeHero').onclick=()=>heroPage(i)
  const actor=panel.querySelector('.bigItem .avatar')
  actor.onclick=()=>{actor.dataset.jump=artTime();soundtrack.cue('hero')}
 }
 if(k==='music')audition(i)
}
function mystery(){
 const pool=stock.filter(({k,i})=>baseCost(k,i)>=180&&!owns(k,i))
 if(!pool.length||profile.coins<180)return modal('COFRE MISTERIOSO',pool.length?'Necesitas 180 monedas.':'¡Ya tienes todos los premios!',[['VOLVER',()=>{}]])
 modal('COFRE MISTERIOSO','<figure class="prize">'+chest()+'</figure>Una pieza nueva de precio base ≥ 180 monedas. Cada una de las '+pool.length+' disponibles tiene la misma probabilidad.',[['ABRIR · 180 🪙',()=>{
  const {k,i}=pool[Math.floor(Math.random()*pool.length)]
  if(profile.coins<180||owns(k,i))return
  profile.coins-=180;profile.owned.push(k+i);profile.wishes=profile.wishes.filter(v=>v!==k+i)
  save();soundtrack.cue('record');club(section,'deals')
  modal('¡NUEVA PIEZA!','<figure class="bigItem prize">'+preview(k,i)+'</figure>'+gear[k][i],[['VER PIEZA',()=>detail(k,i,'deals')],['VOLVER',()=>{}]])
  paintHeroes(panel)
 }],['VOLVER',()=>{}]])
}
let demo
function audition(i){
 soundtrack.track(i?6+i:0)
}
panel.addEventListener('close',()=>{
 if(!panel.open&&state==='menu')soundtrack.track(0)
})
function fitting(look,touched=new Set()){
 const keys=Object.keys(gear)
 const missing=keys.filter(k=>!owns(k,look[k]))
 const price=missing.reduce((n,k)=>n+cost(k,look[k]),0)
 const locked=missing.some(k=>byLevel(k,look[k]))
 const lock=blockedGear(look)
 const set=outfit(look)
 const actions=[]
 if(!locked&&profile.coins>=price&&(!lock||price))actions.push([price?(lock?'COMPRAR SIN EQUIPAR · ':'COMPRAR Y EQUIPAR · ')+price:'EQUIPAR',()=>{
  if(buy(look,price))club(section,'skin')
 }])
 actions.push(['VOLVER',()=>{}])
 modal('PROBADOR','<canvas id="demo" width="520" height="290"></canvas><small id="demoNote"></small><article id="fittings">'+keys.map(k=>'<article><button aria-label="Anterior '+categories[k]+'">‹</button><span><small>'+categories[k]+'</small><b></b></span><button aria-label="Siguiente '+categories[k]+'">›</button></article>').join('')+'</article>',actions)
 if(lock&&price&&!locked&&profile.coins>=price)panel.querySelector('footer .primary').classList.add('reserveGear')
 const canvas=$('demo')
 canvas.style.backgroundImage='url('+artwork(look.world)+')'
 demo={look,canvas,r:createRun(1,124),last:performance.now(),input:null}
 const move=e=>{const box=canvas.getBoundingClientRect();demo.input=Math.max(0,Math.min(1,(e.clientX-box.left)/box.width))}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);move(e)}
 canvas.onpointermove=e=>{if(e.buttons)move(e)}
 canvas.onlostpointercapture=()=>{if(demo?.canvas===canvas)demo.input=null}
 $('demoNote').textContent=(set>=0?ensembles[set].name+' ✦ ':'Arrastra la base · ')+(locked?'Mundo por desbloquear':price?'Total '+price+' 🪙 · Saldo '+profile.coins:'Todo en tu colección')
 if(lock)$('demoNote').textContent+=' · '+lockText(lock,look.skin)
 $('fittings').querySelectorAll('article').forEach((el,j)=>{
  const k=keys[j],i=look[k],n=gear[k].length
  const need=gearLock(k,i,look.skin)
  el.querySelector('b').textContent=gear[k][i]+(need?' 🔒 '+need.remaining:'')+(owns(k,i)?'':byLevel(k,i)?' 🔒':' · '+cost(k,i))
  el.querySelectorAll('button').forEach((b,a)=>b.onclick=()=>{
   const scroll=panel.querySelector('section').scrollTop
   const next=(i+(a?1:-1)+n)%n
   if(k==='skin'){
    // Restore the hero's gear, keeping only explicit fitting-room choices.
    const restored=savedLook(next)
    for(const key of touched)restored[key]=look[key]
    fitting(restored,touched)
   }else{
    touched.add(k);look[k]=next;fitting(look,touched)
   }
   demo.feature=k
   panel.querySelector('section').scrollTop=scroll
  })
 })
 audition(look.music)
}
function drawDemo(){
 if(!demo||!panel.open||!demo.canvas.isConnected){demo=null;return}
 const {canvas,r,look}=demo,c=detailCanvas(canvas,520,290,2)
 const now=performance.now(),steps=Math.min(6,Math.floor((now-demo.last)*.06))
 if(r.over){demo.r=createRun(1,124);return}
 for(let i=0;i<steps;i++){
  const ball=r.balls[0]
  advance(r,Math.round((demo.input??ball.x)*255),(type,b)=>{
   if(type==='perfect'||type==='hit'){demo.flash=r.tick;contact(r,b,look.skin,type==='perfect')}
  })
  ball.trail??=[];ball.trail.push({x:ball.x,y:ball.y});if(ball.trail.length>12)ball.trail.shift()
 }
 demo.last+=steps*1000/60
 c.clearRect(0,0,520,290);c.fillStyle='#08033652';c.fillRect(0,0,520,290)
 const b=r.balls[0],x=b.x*520,y=b.y*290
 platform(c,r.p*520,241,r.width*520,look.pad,now/1000)
 barrier(c,0,266,520,look.guard,now/1000)
 if(look.trail<4)for(const v of b.trail||[])stamp(c,look.trail===2?'✦':'◆',520*v.x,290*v.y,13,look.trail===3?ink[Math.floor(v.y*20)%4]:trailInk[look.trail]||signature(look.skin))
 else ribbon(c,look.trail,b.trail||[],0,0,520,290,34,r.combo,look.skin)
 if(demo.flash)burstArt(c,look.burst,r.p*520,219,75,(r.tick-demo.flash)/30)
 drawContact(c,r,0,241,520,34)
 evolvedTrail(c,b,look.skin,0,0,520,290,34)
 movingHero(c,r,b,x,y,34,look.skin,undefined,greeting(look.skin,now/1000));transformArt(c,x,y,34,outfit(look),now/1000)
 if(look.epithet||look.frame){
  c.strokeStyle=ink[look.frame+3];c.lineWidth=3;c.strokeRect(10,9,180,35)
  c.fillStyle='#160b4c';c.fillRect(12,11,176,31)
  stamp(c,sigils[look.frame]+' '+(look.epithet?gear.epithet[look.epithet]:'Sky'),100,26,17,'white')
 }
 if(demo.feature==='party'||demo.feature==='emotion'){
  const mark=demo.feature==='party'?partyIcons[look.party]||'✦':emotes[look.emotion]
  for(let n=0;n<6;n++)stamp(c,mark,48+n*83,(now*.08+41*n)%225,27,ink[n])
 }
 if(demo.feature==='chaosSkin')drawChaos(c,{mode:6,tick:r.tick,chaos:true,hazard:{at:0,end:Infinity,x:.7,y:.32,kind:0,armed:true}},0,0,520,290,true,false,look.chaosSkin)
 canvas.style.borderColor=themeColors[look.theme]
}
setInterval(()=>{
 const clock=$('countdown')
 if(!clock)return
 const seconds=86400-Math.floor(Date.now()/1000)%86400
 if(+clock.dataset.day!==dayOf()&&!panel.open)club(section,'deals')
 else clock.textContent='Se renuevan en '+new Date(seconds*1000).toISOString().slice(11,19)+' · 00:00 UTC'
},1000)

// Eye positions in the 140-unit reference portraits. A few heroes smile
// with both eyes closed by default, so their greeting opens one eye.
const shopEyes=[
 [28,4,14,9,'#ffb657',1],[35,-39,14,14,'#41dbb5'],[32,-1,12,16,'#43394b'],[28,3,12,13,'#ffdb23'],
 [21,2,12,8,'#743789',1],[26,-12,12,15,'#f3f4ff'],[21,12,14,10,'#081638',1],[26,7,14,9,'#fa5435',1],
 [23,4,13,11,'#f2fcff'],[22,4,12,12,'#72b030'],[25,4,13,10,'#b82f16'],[23,14,13,8,'#ffcae5',1],
 [20,1,11,9,'#ffcfb3'],[22,1,10,10,'#ffd85b'],[27,0,14,8,'#351966',1],[22,9,10,9,'#ebf3ff']
]
function greeting(id,time){
 if(lessMotion.matches)return null
 const span=3.6+id%5*.47,phase=(time+id*1.73)%span
 const blink=phase<.58?Math.min(1,Math.sin(phase*Math.PI/.58)*1.8):0
 const hop=phase<1?Math.sin(phase*Math.PI):0
 const cycle=Math.floor((time+id*1.73)/span)
 const spin=(time+id*2.39)%12
 const turn=spin<1.32?spin/1.32:0
 const rotation=(id%2?1:-1)*turn*turn*(3-2*turn)*2*Math.PI
 return {blink,hop,rotation,kiss:(cycle+id)%3===1,side:cycle%2?1:-1,both:cycle%3===2,tilt:.06*Math.sin(time*2.7+id)+.16*hop}
}
function greetAtlas(c,d,id,gesture){
 if(!gesture?.blink&&!gesture?.hop)return
 const [x,y,w,h,tint,closed]=shopEyes[id-4]
 c.save();c.scale(d/140,d/140)
 speak(c,id,gesture)
 for(const sign of [-1,1]){
  if(!gesture.blink||!gesture.both&&sign!==gesture.side)continue
  c.save();c.translate(sign*x,y);c.globalAlpha=gesture.blink
  c.fillStyle=tint;c.beginPath();c.ellipse(0,0,w+1,h+1,0,0,Math.PI*2);c.fill()
  const color=id===10?'#68ffff':id===18?'white':'#1c102a'
  if(closed){
   c.fillStyle=color;c.beginPath();c.ellipse(0,0,w*.66,h*1.14,0,0,Math.PI*2);c.fill()
   c.fillStyle=id===18?'#6730af':'white';c.beginPath();c.arc(-2,-3,3,0,Math.PI*2);c.fill()
  }else{
   c.strokeStyle=color;c.lineWidth=4;c.lineCap='round'
   c.beginPath();c.moveTo(-w*.8,1);c.quadraticCurveTo(0,-h*.85,w*.8,1);c.stroke()
  }
  c.restore()
 }
 c.restore()
}
function shopMotion(root,t){
 const area=root===panel?panel.querySelector('section'):root
 const portraits=root.querySelectorAll('.card .avatar,.bigItem .avatar,.suit .avatar')
 if(!portraits.length)return
 const box=area.getBoundingClientRect()
 for(const el of portraits){
  const pos=el.getBoundingClientRect()
  if(pos.bottom<=box.top||pos.top>=box.bottom||!pos.width)continue
  const id=+el.dataset.hero,g=greeting(id,t)
  const elapsed=t-Number(el.dataset.jump)
  if(elapsed>=0&&elapsed<1.1){
   const f=elapsed/1.1
   g.hop=Math.sin(Math.PI*f);g.rotation=2*Math.PI*f*f*(3-2*f)
   g.blink=Math.max(0,Math.sin(2*Math.PI*f));g.kiss=false
  }
  const c=detailCanvas(el,142,142,Math.min(3,Math.ceil(devicePixelRatio)))
  c.clearRect(0,0,142,142);c.save();c.translate(71,73-9*(g?.hop||0));c.rotate(g.tilt+g.rotation)
  const stretch=Math.sin(g.hop*2*Math.PI)*.06
  c.scale(1-stretch,1+stretch)
  const d=mastery(id).level>=3?60:102
  sprite(c,0,0,d,g?.hop>.36,id,undefined,undefined,undefined,g)
  if(g.hop>.25)stamp(c,g.kiss?'♥':'✦',41+g.hop*10,-7-g.hop*27,g.hop*23,g.kiss?'#ff88ac':'#fff37b')
  c.restore()
 }
}

// The beak, visor and ninja mask have their own expressions.
const smiles=[
 [3,28,14,15,'#ffecdb'],[0,11,18,17,'#44e3ad'],[0,24,12,14,'#fff0e8'],[0,15,12,14,'#ffde25'],
 [2,24,19,14,'#703582'],[-2,15,15,13,'#f5f5ff'],[0,25,9,7,'#0c1538'],[1,34,11,12,'#ffdfd3'],
 [1,32,12,10,'#f3fbff'],[0,27,17,12,'#a5cb48'],[0,33,19,16,'#a52236'],[0,33,12,10,'#ffcdea'],
 [0,20,10,7,'#211d37'],[0,25,12,10,'#ffda88'],[0,20,15,13,'#261452'],[0,31,11,8,'#fff']
]
function speak(c,id,g){
 const [x,y,w,h,tint]=smiles[id-4]
 const f=g.hop
 if(!f)return
 c.save();c.translate(x,y);c.globalAlpha*=Math.min(1,f*3)
 if(id===16){
  stamp(c,'✧',27,-7,22*f,'#ffe777')
 }else if(id===10){
  for(let i=-2;i<=2;i++){
   const height=3+10*Math.abs(Math.sin(i+f*7))
   c.fillStyle='#77ffff';c.fillRect(4*i,-height/2,2.5,height)
  }
 }else{
  c.beginPath();c.ellipse(0,0,w+1,h+1,0,0,Math.PI*2);c.fillStyle=tint;c.fill()
  c.scale(w,h)
  const open=.25+.7*Math.abs(Math.sin(f*4.4))
  c.lineWidth=.2;c.strokeStyle='#1f102c'
  if(g.kiss){
   c.fillStyle='#681b40';c.beginPath();c.ellipse(0,0,.4,.32+open*.4,0,0,Math.PI*2);c.fill()
   c.strokeStyle='#ff788d';c.stroke()
  }else{
   c.beginPath();c.moveTo(-.9,-.45);c.quadraticCurveTo(0,-.25,.9,-.45)
   c.bezierCurveTo(.75,open*1.35,-.75,open*1.35,-.9,-.45)
   c.save();c.fillStyle='#59173d';c.fill();c.stroke();c.clip()
   c.fillStyle='#ff7a91';c.beginPath();c.ellipse(0,open*.78,.65,.36,0,0,Math.PI*2);c.fill()
   if([8,13,14,19].includes(id)){
    c.fillStyle='#fff9e0'
    for(const s of [-1,1]){
     c.beginPath();c.moveTo(s*.76,-.55);c.lineTo(s*.52,.14);c.lineTo(s*.33,-.55);c.fill()
    }
   }
   c.restore()
  }
  if(id===7){
   c.beginPath();c.moveTo(-1,-.28);c.lineTo(0,-1);c.lineTo(1,-.28);c.closePath()
   c.fillStyle='#ff9226';c.fill();c.stroke()
  }
 }
 c.restore()
}
