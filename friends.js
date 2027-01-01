'use strict'
const socialCall=(op,fields={})=>socialRequest({op,alias,country:profile.country,hero:profile.skin,invisible:get('skyInvisible',false),busy:state!=='menu'||panel.open||document.hidden,...fields})
let nameSync=false
async function syncPilot(){
 if(!publishedGame)return
 put('skyRename',true)
 if(nameSync)return
 nameSync=true
 try{
  do{
   const sent=alias,region=profile.country
   await socialCall('rename')
   if(alias===sent&&profile.country===region)put('skyRename',false)
  }while(get('skyRename',false))
 }catch(e){
  if(e.message==='409'){
   put('skyRename',false)
   syncAlert('Nombre ocupado. Elige otro en Perfil.')
   inspectProfile().catch(()=>{})
  }
 }finally{nameSync=false}
}
const pilotLabel=r=>flag(r.country||'')+' '+r.name
const tagText=tag=>tag.match(/.{4}/g).join('-')
let directory,friendTab=0,friendView=0,pulsing=false
const friendlyError=e=>({'404':'No encontramos ese código. Tu amigo debe abrir Amigos primero.','400':'Comprueba el código de jugador.','409':'Ya hay una solicitud o amistad.','429':'Tienes 30 solicitudes pendientes.'})[e.message]||'Sin conexión. Vuelve a intentarlo.'
async function openFriends(){
 const view=++friendView
 hub.innerHTML=title('Amigos')+'<section id="friends"><p>Buscando rivales…</p></section>'
 $('backClub').onclick=()=>club('social')
 hub.scrollTop=0
 const box=$('friends')
 if(!publishedGame){box.textContent='Abre Sky Bounce en sky-bounce.pages.dev para jugar con amigos.';return}
 try{
  const data=await socialCall('friends')
  if(!box.isConnected||view!==friendView)return
  directory=data
  box.innerHTML='<article class="pass"><small>Tu código de jugador</small><button id="copyPilot">'+tagText(data.tag)+' ⧉</button><button id="presence"></button></article>'+
   '<form id="addPilot"><input aria-label="Código de amigo" autocomplete="off" placeholder="Código de amigo" maxlength="14"><button>Añadir</button></form><small role="status" id="friendMsg"></small>'+
   '<nav class="filters">'+['Amigos','Rivales','Ranking'].map((v,i)=>'<button data-tab="'+i+'">'+v+'</button>').join('')+'</nav><article id="roster"></article>'
  const presence=$('presence')
  const redraw=()=>presence.textContent=get('skyInvisible',false)?'Invisible · Activar retos':'● Visible para amigos · Ocultarme'
  redraw()
  presence.onclick=async()=>{
   put('skyInvisible',!get('skyInvisible',false));redraw()
   try{await socialCall('pulse')}catch{if(box.isConnected)$('friendMsg').textContent='Se sincronizará al conectar.'}
  }
  $('copyPilot').onclick=async()=>{
   try{await navigator.clipboard.writeText(tagText(data.tag));$('friendMsg').textContent='Código copiado. Compártelo con tus amigos.'}
   catch{$('friendMsg').textContent=tagText(data.tag)}
  }
  $('addPilot').onsubmit=e=>{
   e.preventDefault()
   const target=e.target.querySelector('input').value.toUpperCase().replace(/[-\s]/g,'')
   if(!/^[A-F0-9]{12}$/.test(target)||target===data.tag){$('friendMsg').textContent='Introduce el código de 12 caracteres de otro jugador.';return}
   friendTab=0;friendAction('addFriend',target)
  }
  box.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{friendTab=+b.dataset.tab;showRoster()})
  showRoster()
  put('skySocial',true);pulse()
 }catch(e){if(box.isConnected)box.textContent=friendlyError(e)}
}
async function friendAction(op,target,fields={}){
 const box=$('friends')
 try{
  await socialCall(op,{target,...fields})
  if(box?.isConnected)await openFriends()
 }catch(e){if(box?.isConnected)$('friendMsg').textContent=friendlyError(e)}
}
function showRoster(){
 const list=$('roster')
 if(!list)return
 const {rows,tag}=directory
 list.replaceChildren()
 const pending=rows.filter(r=>r.accepted===0&&!r.outgoing)
 $('friends').querySelectorAll('[data-tab]').forEach((b,i)=>{
  b.setAttribute('aria-pressed',i===friendTab)
  if(!i)b.textContent='Amigos'+(pending.length?' · '+pending.length:'')
 })
 const people=friendTab===2?rows.filter(r=>r.accepted||r.tag===tag).sort((a,b)=>b.trophies-a.trophies||b.best-a.best):
  friendTab===1?rows.filter(r=>r.games).sort((a,b)=>b.games-a.games||b.recent-a.recent):
  [...pending,...rows.filter(r=>r.accepted||r.outgoing)]
 if(friendTab===2)list.innerHTML='<small>Por trofeos · Desempate por récord clásico</small>'
 if(!people.length)list.innerHTML='<p>'+(friendTab?'Tus rivales aparecerán al terminar una serie de Sky Battle.':'Comparte tu código o añade a alguien desde Rivales.')+'</p>'
 people.forEach((r,i)=>{
  const row=document.createElement('article')
  row.className='pilot'
  const info=document.createElement(r.accepted?'button':'span')
  info.className='pilotName'
  if(r.accepted)info.onclick=()=>rivalry(r)
  const intro=friendTab===2?'#'+(i+1)+' ':r.favorite?'★ ':''
  info.textContent=intro+pilotLabel(r)+(r.tag===tag?' (tú)':'')
  const sub=document.createElement('small')
  sub.textContent=friendTab===2?r.trophies+' 🏆 · '+(r.best||0)+' pts':
   friendTab===1?r.victories+' victorias · '+(r.games-r.victories)+' derrotas':
   r.accepted?['Sin conexión','● Disponible','En partida u ocupado'][r.presence]+' · '+r.trophies+' 🏆':r.outgoing?'Solicitud enviada':'Quiere ser tu amigo'
  if(r.presence===1)sub.className='available'
  if(r.accepted===0)sub.textContent+=' · '+tagText(r.tag)
  info.append(sub)
  const icon=document.createElement('span')
  icon.innerHTML=avatar(r.hero||0);row.append(icon,info)
  function action(label,fn,hint){
   const b=document.createElement('button');b.textContent=label;b.onclick=fn
   if(hint)b.setAttribute('aria-label',hint)
   row.append(b)
  }
  if(r.accepted&&friendTab!==2){
   action(r.favorite?'★':'☆',()=>friendAction('favorite',r.tag,{star:!r.favorite}),'Favorito')
   if(r.presence===1)action('Retar',()=>friendBattle(r.tag))
   else action('Ficha',()=>rivalry(r))
  }else if(r.accepted===0){
   if(!r.outgoing)action('Aceptar',()=>friendAction('acceptFriend',r.tag))
   action('×',()=>friendAction('removeFriend',r.tag),r.outgoing?'Cancelar solicitud':'Rechazar')
  }else if(friendTab===1){
   if(r.active)action('Añadir',()=>friendAction('addFriend',r.tag))
   else row.append('Sin activar')
  }
  list.append(row)
 })
 paintHeroes(list)
}
async function rivalry(r){
 const box=$('friends')
 try{
  const data=await socialCall('rivalry',{target:r.tag})
  if(!box.isConnected||panel.open)return
  const me=directory.rows.find(v=>v.tag===directory.tag)
  const stats=[['Victorias',r.victories||0,(r.games||0)-(r.victories||0)],['Mejor racha',data.streak[1],data.streak[0]],['Récord clásico',me.best||0,r.best||0],['Trofeos',me.trophies,r.trophies]]
  const buttons=[]
  if(r.presence===1)buttons.push(['RETAR',()=>friendBattle(r.tag)],['RETAR CHAOS',()=>friendBattle(r.tag,null,true)])
  buttons.push(['VOLVER',()=>{}],['QUITAR AMIGO',()=>modal('¿QUITAR AMIGO?','Conservarás el historial de partidas.',[['CANCELAR',()=>{}],['QUITAR',()=>friendAction('removeFriend',r.tag)]])])
  modal('RIVALIDAD','<small>'+tagText(r.tag)+'</small><table id="versus"><tr><td></td><td>Tú</td><td id="rivalName"></td></tr>'+stats.map(values=>'<tr>'+values.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</table>'+
   (data.games.length?'<small>Últimas series</small><aside class="series">'+data.games.map(g=>'<div>'+new Date(g.finished).toLocaleDateString('es')+' · '+(g.won?'Victoria 2 – '+g.tally:'Derrota '+g.tally+' – 2')+'</div>').join('')+'</aside>':'Aún no habéis jugado.'),buttons)
  $('rivalName').textContent=pilotLabel(r)
 }catch(e){if(box.isConnected)$('friendMsg').textContent=friendlyError(e)}
}
async function pulse(){
 if(!publishedGame||pulsing||document.hidden||!navigator.onLine)return
 if(get('skyRename',false)&&!nameSync)syncPilot()
 if(!get('skySocial',false))return
 pulsing=true
 try{
  const {invite,pending}=await socialCall('pulse')
  $('go-social').classList.toggle('waiting',!!pending)
  if(state!=='menu'||panel.open||$('mixer').open||document.hidden||document.activeElement?.tagName==='INPUT')return
  if(invite&&!get('skyInvisible',false)){
   modal('¡TE RETAN!','<p id="fromPilot"></p>Sky Battle · Al mejor de tres',[['ACEPTAR',()=>friendBattle(undefined,invite.room)],['RECHAZAR',()=>socialCall('decline',{target:invite.tag,code:invite.room}).catch(()=>{})]])
   const from=$('fromPilot')
   from.textContent=invite.name+' · '+tagText(invite.tag)
   setTimeout(()=>{if(from.isConnected&&panel.open)panel.close()},Math.max(0,invite.remaining))
   soundtrack.cue('hero')
  }else if($('roster')){
   const list=$('roster'),data=await socialCall('friends')
   if(list.isConnected&&JSON.stringify(data)!==JSON.stringify(directory)){directory=data;showRoster()}
  }
 }catch{if($('friendMsg'))$('friendMsg').textContent='Sin conexión. Mostrando los últimos datos.'}
 finally{pulsing=false}
}
setInterval(pulse,7000)
addEventListener('online',pulse)
document.addEventListener('visibilitychange',pulse)
pulse()
