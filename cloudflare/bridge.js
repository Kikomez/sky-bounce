'use strict'
;(()=>{
 const from='https://kikomez.github.io',to='https://sky-bounce.pages.dev'
 const move=document.getElementById('move'),play=document.getElementById('play')
 const say=text=>document.getElementById('info').textContent=text
 const allowed=k=>/^sky(Player|Key|Alias|Cloud|Social|Invisible|Rename|Mixer|Sound|StylePending|Rules|Scores[0-6]?|Recent[0-6]|Pending:[a-f0-9]{32})$/.test(k)
 const snapshot=()=>Object.fromEntries(Object.keys(localStorage).filter(allowed).map(k=>[k,localStorage.getItem(k)]))
 const valid=data=>data&&typeof data==='object'&&Object.entries(data).every(([k,v])=>allowed(k)&&typeof v==='string')&&/^[a-f0-9]{64}$/.test(data.skyKey)
 const entry=to+'/'+location.search+location.hash
 if(window.top!==window)return
 try{
  if(location.origin===from){
   if(!navigator.onLine){say('Conéctate a internet y recarga para continuar el traslado. Tu copia local sigue aquí.');return}
   const initial=snapshot()
   if(!Object.keys(initial).length||localStorage.skyTransferDone===initial.skyKey){
    location.replace(entry);return
   }
   if(!valid(initial)){say('No se pudo identificar tu perfil. Los datos originales siguen aquí. No borres el almacenamiento.');return}
   say('Sky Bounce se muda a sky-bounce.pages.dev. Cierra las demás partidas. Puedes copiar tu jugador, inventario, récords, clave de recuperación y envíos pendientes en este navegador. Conservarás la copia original.')
   move.hidden=false
   let child,sent
   move.onclick=()=>{
    sent=null
    child=window.open(to+'/traslado'+location.search+location.hash,'_blank')
    say(child?'Confirma el traslado en la nueva pestaña.':'Permite abrir la nueva pestaña para copiar tu progreso y vuelve a intentarlo.')
   }
   addEventListener('message',e=>{
    if(!child||e.source!==child||e.origin!==to)return
    if(e.data==='sky-ready'){
     sent=snapshot()
     if(!valid(sent)||sent.skyKey!==initial.skyKey){say('El jugador ha cambiado. Recarga para volver a intentarlo.');return}
     child.postMessage({kind:'sky-copy',data:sent},to)
    }else if(e.data==='sky-done'&&sent){
     if(JSON.stringify(snapshot())!==JSON.stringify(sent)){say('El perfil ha cambiado durante el traslado. Se conservan ambas copias.');return}
     localStorage.skyTransferDone=sent.skyKey
     say('Copia verificada. Juega a partir de ahora en la nueva dirección.');move.hidden=true;play.href=entry;play.hidden=false
    }
   })
  }else if(location.origin===to){
   if(!opener){say('Inicia el traslado desde la antigua página de Sky Bounce en el navegador donde jugabas.');return}
   say('Confirma que quieres copiar en este dispositivo tu jugador de kikomez.github.io. No se sustituirá un progreso existente.')
   move.hidden=false;move.textContent='Confirmar traslado'
   let requested=false
   move.onclick=()=>{requested=true;opener.postMessage('sky-ready',from);say('Esperando al juego original…')}
   addEventListener('message',e=>{
    if(!requested||e.origin!==from||e.source!==opener||e.data?.kind!=='sky-copy')return
    requested=false;move.hidden=true
    const data=e.data.data
    if(!valid(data)){say('Copia no válida. Vuelve al juego original.');return}
    const inserted=[]
    try{
     const current=snapshot()
     if(Object.keys(current).some(k=>current[k]!==data[k])){
      say('Ya hay datos diferentes en este navegador. Se conservan ambos perfiles. No borres ninguno.');return
     }
     for(const [k,v] of Object.entries(data)){
      if(localStorage.getItem(k)===v)continue
      if(localStorage.getItem(k)!==null)throw Error()
      localStorage.setItem(k,v);inserted.push(k)
     }
     if(!Object.entries(data).every(([k,v])=>localStorage.getItem(k)===v))throw Error()
    }catch{
     for(const k of inserted)if(localStorage.getItem(k)===data[k])localStorage.removeItem(k)
     say('No se pudo guardar la copia. Tu perfil sigue en el juego original.');return
    }
    opener.postMessage('sky-done',from)
    say('Progreso copiado y verificado. Puedes seguir jugando.');play.href=entry;play.hidden=false
   })
  }
 }catch{say('No se puede acceder a los datos del navegador. Conserva el juego original y no borres su almacenamiento.')}
})()
