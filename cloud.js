'use strict'
// Opt-in encrypted backup. The private code is never included in the request.
const cloudState=get('skyCloud',{code:'',version:0})
let cloudBusy=false,cloudTimer,cloudMessage=''
function syncMessage(message){
 cloudMessage=message
 if(panel.open&&$('syncStatus'))$('syncStatus').textContent=message
}
const fingerprint=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),n=>n.toString(16).padStart(2,'0')).join('')
async function cloudRequest(code,op,snapshot){
 const raw=Uint8Array.from(code.match(/../g),n=>parseInt(n,16))
 const token=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),n=>n.toString(16).padStart(2,'0')).join('')
 const secret=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt'])
 const request={op,token,version:cloudState.version}
 if(op==='save'){
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},secret,new TextEncoder().encode(snapshot))
  request.payload=btoa(String.fromCharCode(...iv,...new Uint8Array(encrypted)))
 }
 const abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),9000)
 try{
  const response=await fetch(api.replace('/scores','/backup'),{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',credentials:'omit',body:JSON.stringify(request),signal:abort.signal})
  if(!response.ok)throw Error(response.status)
  const data=await response.json()
  if(op==='read'){
   const bytes=Uint8Array.from(atob(data.payload),c=>c.charCodeAt(0))
   const text=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},secret,bytes.slice(12))
   data.text=new TextDecoder().decode(text)
   data.saved=JSON.parse(data.text)
   const {profile:p,playerKey,alias,scores}=data.saved
   if(Array.isArray(scores)&&scores.length===6)scores.push([])
   const valid=n=>Number.isSafeInteger(n)&&n>=0
   const gearRecord=v=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.entries(v).every(([k,i])=>accessories.includes(k)&&valid(i)&&i<gear[k].length)
   if(!p||!Array.isArray(p.owned)||!Array.isArray(p.badges)||!p.daily||!p.evolution||
      ![p.xp,p.coins,p.shards,p.claimedWins,p.wins,p.weekly].every(valid)||
      !Object.keys(gear).every(k=>p[k]===undefined||valid(p[k])&&p[k]<gear[k].length)||
      ![19,gear.pad.length-1,gear.trail.length-1,9,4].every((max,i)=>{const n=[p.skin,p.pad,p.trail,p.world,p.arena][i];return valid(n)&&n<=max})||
      (p.legacyGear!==undefined&&(!Array.isArray(p.legacyGear)||!p.legacyGear.every(k=>typeof k==='string'&&p.owned.includes(k))))||
      (p.initialGear!==undefined&&!gearRecord(p.initialGear))||
      (p.loadouts!==undefined&&(!p.loadouts||typeof p.loadouts!=='object'||Array.isArray(p.loadouts)||!Object.values(p.loadouts).every(gearRecord)))||
      (p.mastery!==undefined&&(!p.mastery||typeof p.mastery!=='object'||Array.isArray(p.mastery)||!Object.values(p.mastery).every(valid)))||
      (p.expedition!==undefined&&(!valid(p.expedition?.cleared)||p.expedition.cleared>15||!p.expedition.stats||
       !Object.values(p.expedition.stats).every(row=>Array.isArray(row)&&row.length===2&&row.every(valid))))||
      [p.paths,p.enamel].some(v=>v!==undefined&&(!v||typeof v!=='object'||!Object.values(v).every(n=>valid(n)&&n<4)))||
      [p.dyes,p.families].some(v=>v!==undefined&&(!Array.isArray(v)||!v.every(valid)))||
      !Object.values(p.evolution).every(n=>valid(n)&&n<=5)||/[<>]/.test(JSON.stringify(p))||
      !Array.isArray(scores)||scores.length!==modes.length||!scores.every(list=>Array.isArray(list)&&list.every(row=>valid(row.points)))||
      typeof alias!=='string'||!/^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ0-9_-]{2,12}$/.test(alias)||typeof playerKey!=='string'||!/^[a-f0-9]{64}$/.test(playerKey))throw Error('invalid')
  }
  return data
 }finally{clearTimeout(timeout)}
}
function snapshot(){
 return JSON.stringify({profile,playerKey,alias,scores:modes.map((_,i)=>get(i?'skyScores'+i:'skyScores',[]))})
}
async function pushCloud(){
 if(!cloudState.code||cloudBusy||!publishedGame||cloudState.conflict)return
 cloudBusy=true
 const text=snapshot()
 syncMessage('Guardando…')
 try{
  // Remember unconfirmed saves: the server may store one whose reply never arrives.
  const mark=await fingerprint(text)
  cloudState.sent=[...(cloudState.sent||[]).filter(v=>v!==mark),mark].slice(-20)
  put('skyCloud',cloudState)
  let result
  try{result=await cloudRequest(cloudState.code,'save',text)}
  catch(e){
   if(e.message!=='409')throw e
   const stored=await cloudRequest(cloudState.code,'read')
   if(!cloudState.sent.includes(await fingerprint(stored.text)))throw e
   cloudState.version=stored.version
   result=await cloudRequest(cloudState.code,'save',text)
  }
  Object.assign(cloudState,{sent:[],version:result.version,updated:result.updated,dirty:snapshot()!==text})
  put('skyCloud',cloudState)
  syncMessage('Copia guardada · '+new Date(result.updated).toLocaleString('es'))
  if(cloudState.dirty)scheduleCloud()
 }catch(e){
  if(e.message==='409'){
   cloudState.conflict=true;put('skyCloud',cloudState)
   syncMessage('Otro dispositivo ha actualizado la copia. Recupérala o usa un código nuevo.')
  }else syncMessage('Copia pendiente. Comprueba tu conexión.')
 }finally{cloudBusy=false}
}
function scheduleCloud(){
 if(!cloudState.code)return
 cloudState.dirty=true;put('skyCloud',cloudState)
 clearTimeout(cloudTimer);cloudTimer=setTimeout(pushCloud,500)
}
function cloudPanel(){
 if(!publishedGame||!crypto.subtle){modal('NUBE','Abre el juego en sky-bounce.pages.dev para usar la copia cifrada.',[['VOLVER',()=>{}]]);return}
 const linked=!!cloudState.code
 const desc=linked?'Guarda el código en privado. Quien lo tenga puede recuperar tu perfil.':'Guarda tus monedas, compras, récords e identidad en una copia cifrada. Necesitarás el código para recuperarla.'
 const stamp=cloudState.updated?'Última copia · '+new Date(cloudState.updated).toLocaleString('es'):''
 const actions=linked?[[cloudState.conflict?'NUEVO CÓDIGO':'GUARDAR',()=>{}],['RECUPERAR',restoreForm],['VOLVER',()=>{}]]:[['ACTIVAR COPIA',()=>{}],['RECUPERAR',restoreForm],['VOLVER',()=>{}]]
 modal('PROGRESO',desc+(linked?'<button id="showCode">Mostrar código</button><textarea id="recovery" hidden readonly aria-label="Código de recuperación"></textarea><button id="copyCode">Copiar código</button>':'')+'<small id="syncStatus" role="status"></small>',actions)
 syncMessage(cloudState.conflict?'Hay avances en otro dispositivo. Recupera la copia o guarda esta con un código nuevo.':cloudMessage||stamp)
 if(linked){
  const field=$('recovery'),show=$('showCode')
  const hide=()=>{field.hidden=true;field.value='';show.textContent='Mostrar código'}
  show.onclick=()=>{
   if(!field.hidden)return hide()
   field.value=cloudState.code;field.hidden=false;show.textContent='Ocultar código'
   setTimeout(hide,20000)
  }
  panel.addEventListener('close',hide,{once:true})
  $('copyCode').onclick=async()=>{
   try{await navigator.clipboard.writeText(cloudState.code);syncMessage('Código copiado. Guárdalo en privado.')}
   catch{if(field.hidden)show.click();field.select();syncMessage('Copia el texto seleccionado.')}
  }
 }
 panel.querySelector('footer button').onclick=()=>{
  if(cloudBusy)return
  if(!cloudState.code||cloudState.conflict){
   Object.assign(cloudState,{code:randomId(),version:0,sent:[],conflict:false,dirty:true,updated:0})
   put('skyCloud',cloudState);cloudPanel()
  }
  pushCloud()
 }
}
function restoreForm(){
 modal('RECUPERAR','Pega el código privado de la copia.<textarea id="recovery" aria-label="Código de recuperación" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></textarea><small id="syncStatus"></small>',[['COMPROBAR',()=>{}],['VOLVER',cloudPanel]])
 const field=$('recovery')
 panel.querySelector('footer button').onclick=async()=>{
  if(cloudBusy)return syncMessage('Espera a que termine el guardado.')
  if(pending.size)return syncMessage('Espera a que se envíen las partidas pendientes.')
  const code=field.value.trim().toLowerCase()
  if(!/^[a-f0-9]{64}$/.test(code))return syncMessage('Código no válido.')
  syncMessage('Buscando copia…')
  try{
   const data=await cloudRequest(code,'read')
   if(!panel.open||!field.isConnected)return
   const info=data.saved
   field.value=''
   if(info.playerKey!==playerKey&&(profile.xp||profile.coins||profile.owned?.length)&&(!cloudState.code||cloudState.dirty||cloudState.conflict||!cloudState.updated)){
    return syncMessage('Es otro jugador. Guarda primero tu perfil actual en una copia cifrada y conserva su código.')
   }
   modal('¿RESTAURAR?','<b id="owner"></b><p>'+info.profile.coins+' monedas · '+info.profile.xp+' XP</p>Se sustituirá el progreso local por esta copia del '+new Date(data.updated).toLocaleString('es')+'. No se combinarán los avances.',[['RESTAURAR',()=>{
    if(pending.size||cloudBusy||localStorage.skyKey!==playerKey){
     modal('ESPERA','Hay cambios pendientes. Vuelve a comprobar la copia.',[['VOLVER',cloudPanel]])
     return
    }
    clearTimeout(cloudTimer)
    const entries=[['skyPlayer',JSON.stringify(info.profile)],['skyAlias',info.alias],['skyKey',info.playerKey],
     ...info.scores.map((value,i)=>[i?'skyScores'+i:'skyScores',JSON.stringify(value)]),
     ['skyCloud',JSON.stringify({code,version:data.version,updated:data.updated})]]
    const previous=[]
    try{
     for(const [key,value] of entries){
      previous.push([key,localStorage.getItem(key)])
      localStorage.setItem(key,value)
     }
    }catch{
     for(const [key,value] of previous.reverse()){
      if(value===null)localStorage.removeItem(key)
      else localStorage.setItem(key,value)
     }
     modal('SIN ESPACIO','Comprueba el almacenamiento de tu navegador antes de recuperar la copia.',[['VOLVER',cloudPanel]])
     return
    }
    info.scores.forEach((_,i)=>localStorage.removeItem('skyRecent'+i))
    put('skyRename',false)
    put('skySeenDevices',[])
    put('skyStylePending',true)
    location.reload()
   }],['CANCELAR',cloudPanel]])
   $('owner').textContent=info.alias
  }catch{syncMessage('No se pudo recuperar. Comprueba el código y la conexión.')}
 }
}
window.addEventListener('sky-save',scheduleCloud)
window.addEventListener('online',()=>{if(cloudState.dirty)pushCloud()})
if(cloudState.dirty)pushCloud()
