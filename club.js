'use strict'
const heroAtlas=new Image()
heroAtlas.src='heroes.webp'
const bounds=[
 [13,14,95,99],[117,17,101,96],[224,17,98,96],[330,10,101,103],
 [0,123,122,95],[123,125,94,92],[222,114,102,104],[327,118,102,99],
 [7,222,104,104],[110,222,113,102],[223,222,100,103],[325,217,114,108],
 [6,337,108,97],[114,326,109,108],[222,330,100,105],[321,325,119,108]
]
const names=['Sol','Hielo','Chicle','Lima','Michi','Croac','Bao','Pío','Echo','Nube','Bit','Foxy','Glaciar','Brote','Inferno','Iris','Sombra','Rex','Galaxy','Zenit']
const mottos=['Siempre sale otra vez.','Pies fríos, pulso firme.','Un salto de fresa.','Velocidad cítrica.','Nueve vidas, un rebote.','Del estanque a las nubes.','Equilibrio de bambú.','El pequeño gran salto.','Navega por el sonido.','Flota entre dimensiones.','Calcula cada curva.','Más listo que la gravedad.','Guardián del hielo.','Dragón del bosque.','Nació en un volcán.','Deja arcoíris al pasar.','Un destello en la noche.','El rugido de la cima.','Una galaxia en cada ojo.','Dragón del amanecer.']
const signature=i=>['#ffe828','#69ecff','#ff86ca','#aaff52','#ff933d','#00ffa6','#f3e5ff','#fff231','#a678ff','#e1eaff','#66cfff','#ff5534','#6ff6ff','#a2ff40','#ff5510','#ff6bd9','#ff383d','#ffcb38','#bc72ff','#fff8a5'][i]
const rarity=['Común','Especial','Épica','Legendaria','Mítica']
const tones=['#adc4ff','#42eeed','#cb84ff','#ffc543','#ff68bd']
const tier=i=>Math.floor(i/4)
const limits=[0,300,600,1000,1500,2500]
const leagues=['Bronce','Plata','Oro','Diamante','Maestro','Leyenda']
const metals=['#ffac72','#d5ecff','#ffd349','#52f5ff','#cb8aff','#ff727c']
const stages=['Cielo','Templo','Glaciar','Santuario','Cosmos']
const landscapes=['sky','temple','frost','shrine','astral']
const gear={skin:names,pad:['Aqua','Rosa','Oro','Plasma'],trail:['Firma','Cometa','Chispas','Aurora'],world:worlds}
const cost=(kind,i)=>kind==='skin'&&i>=4?[100,250,500,1000,2500][tier(i)]:20*i
const owns=(kind,i)=>kind==='world'?level()>i:!i||profile.owned.includes(kind+i)||profile[kind]===i
const trophies=()=>profile.wins*50
const division=()=>limits.filter(n=>n<=trophies()).length-1
const utcWeek=()=>Math.floor((dayOf()+3)/7)
const hub=$('hub')
let section='home',leagueBusy=false,leagueError=false
Object.assign(profile,{shards:0,claimedWins:0,wins:0,weekly:0,arena:0,evolution:{},...profile})
const symbol={
 shop:'M2 3h12l2 5-2 2-2-2-2 2-2-2-2 2-2-2-2 2-2-2zM2 10h2v3h3v-3h7v5H2z',
 bag:'M1 3h4v11H1zm5-2h9v12H6zm2 6 2 2 3-3-2-2z',
 home:'M2 2h3v1h2v1h2v1h2v1h2v1h2v2h-2v1h-2v1H9v1H7v1H5v1H2z',
 league:'M4 1h8v1h4v6h-3v2h-3v1H9v2h3v2H4v-2h3v-2H6v-1H3V8H0V2h4zm0 3H2v2h2zm8 0v2h2V4z',
 social:'M1 2h6v6H1zm9 1h5v5h-5zM0 10h2V9h5v1h2v5H0zm10 0h5v1h1v4h-5v-4h-1z'
}
function svg(key){return '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill-rule="evenodd" d="'+symbol[key]+'"/></svg>'}
function chest(){
 return '<svg class="chest" viewBox="0 0 32 26" aria-hidden="true"><path fill="#13073c" d="M1 5h3V2h3V0h18v2h3v3h3v19h-3v2H4v-2H1z"/><path fill="#f69720" d="M3 6h3V4h20v2h3v16H3z"/><path fill="#fff078" d="M4 6h24v4H4z"/><path fill="#913be1" d="M8 4h16v9H8zM8 16h16v6H8z"/><path fill="#d58aff" d="M8 6h16v3H8z"/><path fill="#3c146f" d="M3 12h26v3H3zM8 19h16v3H8z"/><path fill="#ffe150" d="M12 10h8v9h-8z"/><path fill="#42174e" d="M14 12h4v3h-1v2h-2v-2h-1z"/></svg>'
}
for(const [key,name] of [['shop','Tienda'],['bag','Colección'],['home','Jugar'],['league','Ligas'],['social','Social']]){
 const b=document.createElement('button')
 b.id=key==='shop'?key:'go-'+key;b.dataset.page=key
 b.innerHTML=svg(key)+name
 b.onclick=()=>{club(key);if(key==='league')refreshLeague()}
 $('dock').append(b)
}
$('gift').onclick=()=>{club('chests');refreshLeague()}
$('gift').querySelector('span').innerHTML=chest()
function rewards(){
 return [profile.lastGift!==dayOf(),profile.wins>profile.claimedWins,profile.weekly>0&&profile.week===utcWeek()&&profile.lastWeek!==utcWeek()]
}
function badgesUI(){
 $('gift').classList.toggle('available',rewards().some(Boolean))
 $('gift').querySelector('b').textContent=rewards().some(Boolean)?'¡ABRIR!':'COFRES'
}
badgesUI()
function avatar(i,cls=''){
 return '<canvas width="142" height="142" class="avatar '+cls+'" data-hero="'+i+'"></canvas>'
}
function paintHeroes(root){
 for(const el of root.querySelectorAll('canvas[data-hero]')){
  const c=el.getContext('2d')
  c.clearRect(0,0,142,142);sprite(c,71,71,104,false,+el.dataset.hero)
 }
}
heroAtlas.onload=()=>paintHeroes(document)
function title(name){
 return '<div class="hubtop"><button id="backClub" aria-label="Volver a jugar">‹</button><h2>'+name+'</h2><span>'+profile.coins+' 🪙 <em>◆ '+profile.shards+'</em></span></div>'
}
function club(page,kind='skin'){
 if(panel.open)panel.close()
 section=page;hub.hidden=page==='home'
 $('menu').hidden=!hub.hidden
 document.querySelector('header').hidden=!hub.hidden
 $('dock').querySelectorAll('button').forEach(el=>el.setAttribute('aria-current',el.dataset.page===page?'page':'false'))
 badgesUI()
 if(hub.hidden){hub.replaceChildren();home();return}
 hub.scrollTop=0
 if(page==='shop'||page==='bag')catalog(page,kind)
 if(page==='league')leaguePage()
 if(page==='chests')chestPage()
 if(page==='social')social()
 $('backClub').onclick=()=>club('home')
 paintHeroes(hub)
}
function preview(kind,i){
 if(kind==='skin')return avatar(i)
 if(kind==='world')return '<img class="scenery" src="'+(art[i]||'sky')+'.webp" alt="">'
 return '<span class="'+kind+'demo" style="--ink:'+colors[i]+'"></span>'
}
function catalog(page,kind){
 const bag=page==='bag',total=names.filter((_,i)=>owns('skin',i)).length
 let cards=''
 gear[kind].forEach((name,i)=>{
  const mine=owns(kind,i),worn=profile[kind]===i
  if(bag&&!mine)return
  const label=worn?'✓ Equipado':mine?'Equipar':kind==='world'?'Nivel '+(i+1):cost(kind,i)+' 🪙'
  const color=kind==='skin'?tones[tier(i)]:colors[i%4]
  cards+='<button class="card'+(worn?' equipped':'')+'" data-index="'+i+'" style="--accent:'+color+'"><small>'+(kind==='skin'?rarity[tier(i)]+(profile.evolution[i]?' ★'.repeat(profile.evolution[i]):''):['','Base','Estela','Mundo'][Object.keys(gear).indexOf(kind)])+'</small>'+preview(kind,i)+'<strong>'+name+'</strong><span>'+label+'</span></button>'
 })
 hub.innerHTML=title(bag?'Colección':'Tienda')+
 '<button id="openChests">'+chest()+'<span><strong>'+(bag?total+' de 20 personajes':'Cofres y recompensas')+'</strong><small>'+(rewards().some(Boolean)?'Tienes un cofre disponible':'Consigue monedas y fragmentos')+'</small></span>›</button>'+
 '<div class="filters">'+['Personajes','Bases','Estelas','Mundos'].map((n,i)=>'<button aria-pressed="'+(Object.keys(gear)[i]===kind)+'">'+n+'</button>').join('')+'</div><div class="cards">'+cards+'</div>'
 $('openChests').onclick=$('gift').onclick
 hub.querySelectorAll('.filters button').forEach((b,i)=>b.onclick=()=>club(page,Object.keys(gear)[i]))
 for(const card of hub.querySelectorAll('.card'))card.onclick=()=>detail(kind,+card.dataset.index)
}
function detail(kind,i){
 const mine=owns(kind,i),price=cost(kind,i),skin=kind==='skin',stars=profile.evolution[i]||0
 const actions=[]
 const change=fn=>{
  const scroll=hub.scrollTop
  fn();save();soundtrack.cue('hero');club(section,kind);hub.scrollTop=scroll
 }
 let info=skin?rarity[tier(i)]+' · '+mottos[i]:''
 if(!mine&&kind==='world')info='Se desbloquea en el nivel '+(i+1)
 else if(!mine&&profile.coins<price)info+=' <p>Te faltan '+(price-profile.coins)+' monedas</p>'
 else if(profile[kind]!==i)actions.push([mine?'EQUIPAR':'COMPRAR · '+price,()=>change(()=>{
  if(!owns(kind,i)){
   if(profile.coins<price)return
   profile.coins-=price;profile.owned.push(kind+i)
  }
  profile[kind]=i
 })])
 if(mine&&skin){
  const needed=(stars+1)*5
  info+='<p>'+(stars===2?'★ ★ Evolución máxima':'Aura '+(stars?'dorada':'turquesa')+' · '+profile.shards+'/'+needed+' ◆')+'</p>'
  if(stars<2&&profile.shards>=needed)actions.push(['EVOLUCIONAR',()=>change(()=>{profile.shards-=needed;profile.evolution[i]=stars+1})])
 }
 actions.push(['VOLVER',()=>{}])
 modal(gear[kind][i],'<figure class="bigItem">'+preview(kind,i)+'</figure>'+info,actions)
 paintHeroes(panel)
}
function chestPage(){
 const titles=['Diario','Victoria','Semanal']
 const hints=['Uno al día · 00:00 UTC','Uno por serie ganada','Una victoria esta semana · Carta nueva']
 const ready=rewards()
 hub.innerHTML=title('Cofres')+'<p>Abre cofres para conseguir monedas y fragmentos de evolución.</p><div class="chests">'+titles.map((name,i)=>'<button data-chest="'+i+'" '+(ready[i]?'':'disabled')+'>'+chest()+'<strong>'+name+'</strong><small>'+hints[i]+'</small><b>'+(ready[i]?'ABRIR'+(i===1?' ×'+(profile.wins-profile.claimedWins):''):i===0||i===2&&profile.lastWeek===utcWeek()?'Recogido':'Bloqueado')+'</b></button>').join('')+'</div><small>'+(leagueError?'Sin conexión · Se muestran las últimas victorias guardadas.':'Los fragmentos sirven para cualquier personaje de tu colección.')+'</small><button class="wide" id="toBag">Mi colección</button>'
 $('toBag').onclick=()=>club('bag')
 hub.querySelectorAll('[data-chest]').forEach((el,i)=>el.onclick=()=>{
  if(!rewards()[i])return
  if(i===0)profile.lastGift=dayOf()
  if(i===1)profile.claimedWins++
  if(i===2)profile.lastWeek=utcWeek()
  const coins=[60,80,240][i]+Math.floor(Math.random()*5)*10,shards=[2,3,6][i]
  const locked=names.map((_,n)=>n).filter(n=>!owns('skin',n))
  const bonus=i===2&&locked.length?locked[Math.floor(Math.random()*locked.length)]:null
  if(bonus!==null)profile.owned.push('skin'+bonus)
  profile.coins+=coins;profile.shards+=shards
  save();badgesUI();club('chests');soundtrack.cue('record')
  modal('¡COFRE ABIERTO!','<figure class="prize">'+(bonus===null?chest():avatar(bonus))+'</figure><p class="treasure">+'+coins+' 🪙 · +'+shards+' ◆</p>'+(bonus===null?'Fragmentos para evolucionar':'¡'+names[bonus]+' se une a tu colección!'),[['GENIAL',()=>{}]])
  paintHeroes(panel)
 })
}
async function refreshLeague(){
 if(leagueBusy||!publishedGame||!window.getStats)return
 leagueBusy=true
 try{
  const {wins,weekly,week}=await window.getStats()
  if(!Number.isInteger(wins))throw Error()
  leagueError=false
  if(wins!==profile.wins||week!==profile.week||weekly!==profile.weekly){
   Object.assign(profile,{wins,week,weekly});save()
  }
 }catch{leagueError=true}finally{
  leagueBusy=false;badgesUI()
  if(!hub.hidden&&!panel.open){
   if(section==='league')leaguePage()
   if(section==='chests')chestPage()
   if(!$('friends'))$('backClub').onclick=()=>club('home')
  }
 }
}
function leaguePage(){
 const rank=division(),next=limits[rank+1],points=trophies()
 hub.innerHTML=title('Ligas')+'<div class="medal" style="--metal:'+metals[rank]+'">'+svg('league')+'<strong>'+leagues[rank]+' · '+points+' 🏆</strong><small>'+profile.wins+' victorias · +50 por serie ganada</small><progress max="'+(next||points)+'" value="'+points+'"></progress><small>'+(next?'Faltan '+(next-points)+' trofeos para '+leagues[rank+1]:'¡Liga máxima!')+'</small></div><div class="ladder">'+leagues.map((label,i)=>'<div style="--metal:'+metals[i]+'">'+svg('league')+label+'<small>'+limits[i]+' 🏆 '+(i<=rank?'✓':'')+'</small></div>').join('')+'</div><button id="compete" class="wide">Sky Battle · 1 vs 1</button><h3>Arenas de batalla</h3><div class="arenas">'+stages.map((n,i)=>'<button style="background-image:linear-gradient(transparent,#0b0439ed),url('+landscapes[i]+'.webp)" aria-pressed="'+(i===profile.arena)+'" '+(i>rank?'disabled':'')+'>'+n+' · '+(i>rank?leagues[i]:i===profile.arena?'✓':'Usar')+'</button>').join('')+'</div><small>'+(leagueError?'Sin conexión · Progreso guardado en el dispositivo':'Las arenas cambian tu fondo en Sky Battle.')+'</small>'
 $('compete').onclick=()=>{club('home');$('battle').click()}
 hub.querySelectorAll('.arenas button').forEach((b,i)=>b.onclick=()=>{
  profile.arena=i;save();leaguePage();$('backClub').onclick=()=>club('home')
 })
}
function social(){
 hub.innerHTML=title('Social')+'<div class="profileStrip">'+avatar(profile.skin)+'<strong id="myName"></strong><small>Nivel '+level()+' · '+leagues[division()]+'</small></div><div class="links">'+
 ['Amigos|Rivales, retos y clasificación','Sky Battle|Crear sala, unirme o mirar','Duelo por enlace|Reta a un amigo por WhatsApp','Ranking|Récords y mis partidas','Perfil|Alias y bandera','Progreso en la nube|Guardar o recuperar en otro móvil'].map(s=>'<button><span>'+s.split('|')[0]+'<small>'+s.split('|')[1]+'</small></span>›</button>').join('')+'</div>'
 $('myName').textContent=alias
 const actions=[openFriends,()=>$('battle').click(),()=>{selected=4;challenge=true;refresh();duel()},()=>ranks(),()=>$('identity').click(),()=>cloudPanel()]
 hub.querySelectorAll('.links button').forEach((b,i)=>b.onclick=()=>{if(i!==5&&i!==0)club('home');actions[i]()})
}
$('dock').hidden=state!=='menu'
$('go-home').setAttribute('aria-current','page')
window.addEventListener('load',()=>{if(publishedGame)refreshLeague()})
addEventListener('online',refreshLeague)
