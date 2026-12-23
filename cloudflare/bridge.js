'use strict'
;(()=>{
 const from='https://kikomez.github.io',to='https://sky-bounce.pages.dev'
 const move=document.getElementById('move'),play=document.getElementById('play')
 const say=text=>document.getElementById('info').textContent=text
 const allowed=k=>/^sky(Player|Key|Alias|Cloud|Social|Invisible|Rename|Mixer|Sound|StylePending|Rules|Scores[0-6]?|Recent[0-6]|Pending:[a-f0-9]{32})$/.test(k)
 const snapshot=()=>Object.fromEntries(Object.keys(localStorage).filter(allowed).map(k=>[k,localStorage.getItem(k)]))
 const valid=data=>data&&typeof data==='object'&&Object.entries(data).every(([k,v])=>allowed(k)&&typeof v==='string')&&/^[a-f0-9]{64}$/.test(data.skyKey)
 const entry=to+'/'+location.search+location.hash
 const $=id=>document.getElementById(id)
 function restore(data){
  if(!valid(data)){say('Copia no válida. Vuelve al juego original.');return false}
  const inserted=[]
  try{
   if(Object.entries(snapshot()).some(([k,v])=>v!==data[k])){
    say('Ya hay datos diferentes en este navegador. Se conservan ambos perfiles. No borres ninguno.');return false
   }
   for(const [k,v] of Object.entries(data)){
    if(localStorage.getItem(k)===v)continue
    if(localStorage.getItem(k)!==null)throw Error()
    localStorage.setItem(k,v);inserted.push(k)
   }
   if(!Object.entries(data).every(([k,v])=>localStorage.getItem(k)===v))throw Error()
  }catch{
   for(const k of inserted)if(localStorage.getItem(k)===data[k])localStorage.removeItem(k)
   say('No se pudo guardar la copia. Tu perfil sigue en el juego original.');return false
  }
  say('Progreso copiado y verificado. Puedes seguir jugando.')
  play.href=entry;play.textContent='Ir al juego';play.hidden=false
  move.hidden=$('fresh').hidden=$('fallback').hidden=true
  return true
 }
 // Encrypted file transfer for standalone apps and browsers that isolate popups.
 const keyFor=raw=>crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt'])
 function backup(){
  $('fallback').hidden=$('save').hidden=false
  $('help').textContent='Descarga tu copia y guarda el código por separado. Abre sky-bounce.pages.dev/bienvenida para importarla. No compartas el código.'
  $('save').onclick=async()=>{
   try{
    const data=snapshot()
    if(!valid(data))throw Error()
    const secret=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12))
    const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv},await keyFor(secret),new TextEncoder().encode(JSON.stringify(data)))
    const link=document.createElement('a')
    link.href=URL.createObjectURL(new Blob([iv,bytes],{type:'application/octet-stream'}))
    link.download='SkyBounce.sky'
    $('code').textContent=Array.from(secret,n=>n.toString(16).padStart(2,'0')).join('')
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),60000)
   }catch{say('No se pudo crear el archivo. La copia original sigue aquí.')}
  }
 }
 function importFile(){
  $('fallback').hidden=$('file').hidden=false
  $('help').textContent='Selecciona tu archivo SkyBounce.sky. Necesitarás el código que apareció al descargarlo.'
  $('file').onchange=async e=>{
   const f=e.target.files[0];e.target.value=''
   if(!f)return
   try{
    const code=prompt('Código de tu archivo de Sky Bounce')?.trim()
    if(!code)return
    if(!/^[a-f0-9]{32}$/i.test(code)||f.size>32000000)throw Error()
    const key=await keyFor(Uint8Array.from(code.match(/../g),n=>parseInt(n,16)))
    const bytes=new Uint8Array(await f.arrayBuffer())
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12))
    restore(JSON.parse(new TextDecoder().decode(plain)))
   }catch{say('Comprueba el archivo y su código. No se modificó tu progreso.')}
  }
 }
 // The browser keeps the one-use key in the fragment. Only ciphertext is
 // submitted to the receiving page, which does not access D1 or store the form.
 const manual=()=>from+'/sky-bounce/?archivo=1'
 const hex=b=>Array.from(b,n=>n.toString(16).padStart(2,'0')).join('')
 async function send(data){
  const secret=crypto.getRandomValues(new Uint8Array(32))
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const plain=new TextEncoder().encode(JSON.stringify({data,search:location.search,hash:location.hash}))
  const bytes=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await keyFor(secret),plain))
  if(bytes.length>8000000||JSON.stringify(snapshot())!==JSON.stringify(data))throw Error()
  const form=document.createElement('form'),input=document.createElement('input')
  form.method='post'
  form.action=to+'/api/traslado#'+hex(secret)
  form.enctype='text/plain'
  input.type='hidden';input.name='copy'
  let binary=String.fromCharCode(...iv)
  for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192))
  input.value=btoa(binary)
  form.append(input);document.body.append(form)
  form.submit()
 }
 async function receive(){
  const code=location.hash.slice(1)
  history.replaceState(null,'','/traslado')
  const box=$('packet')
  const payload=box.textContent
  box.remove()
  if(!/^[a-f0-9]{64}$/.test(code))throw Error()
  const bytes=Uint8Array.from(atob(payload),c=>c.charCodeAt(0))
  const key=await keyFor(Uint8Array.from(code.match(/../g),n=>parseInt(n,16)))
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12))
  const {data,search,hash}=JSON.parse(new TextDecoder().decode(plain))
  if(!valid(data))throw Error()
  const dest=new URL(to+'/')
  dest.search=search;dest.searchParams.delete('recuperar');dest.hash=hash
  const current=snapshot()
  if(current.skyKey===data.skyKey){
   // A previous transfer may have accumulated more progress at this origin.
   location.replace(dest.href);return
  }
  if(restore(data)){location.replace(dest.href);return}
  if(valid(current)){
   play.href=dest.href;play.textContent='Continuar con el jugador de este navegador';play.hidden=false
  }
 }
 function manualLink(){
  say('No se pudo completar el traslado automático. La copia original sigue a salvo.')
  play.href=manual();play.textContent='Recuperar mediante archivo';play.hidden=false
 }
 if(window.top!==window)return
 try{
  if(location.origin===from){
   if(!navigator.onLine){say('Conéctate a internet y recarga para continuar el traslado. Tu copia local sigue aquí.');return}
   const initial=snapshot()
   if(!Object.keys(initial).length){
    if(new URLSearchParams(location.search).has('recuperar')){
     say('No hay un perfil aquí. Abre la dirección antigua en el dispositivo, navegador o app donde jugabas.');return
    }
    location.replace(to+'/entrada'+location.search+location.hash);return
   }
   if(!valid(initial)){say('No se pudo identificar tu perfil. Los datos originales siguen aquí. No borres el almacenamiento.');return}
   const archive=()=>{
    backup();$('fallback').open=true
    say('Conserva tu perfil con una copia cifrada. Tu progreso original seguirá guardado aquí.')
   }
   if(new URLSearchParams(location.search).has('archivo')){archive();return}
   if(!document.querySelector('meta[name="auto-transfer"]')){archive();return}
   say('Trasladando tu jugador a Sky Bounce…')
   send(initial).catch(archive)
  }else if(location.origin===to){
   if($('packet')){receive().catch(manualLink);return}
   if(location.pathname==='/entrada'){
    if(!Object.keys(snapshot()).length)sessionStorage.skyStart='new'
    location.replace(entry);return
   }
   importFile()
   if(location.pathname.startsWith('/bienvenida')){
    document.querySelector('h1').textContent='Sky Bounce'
    if(valid(snapshot())){location.replace(entry);return}
    say('¿Ya jugabas? Recupera tu perfil desde el navegador o la app donde jugabas antes. Conservarás tus monedas, compras y récords.')
    play.href=from+'/sky-bounce/?recuperar=1'+(location.search?'&'+location.search.slice(1):'')+location.hash
    play.textContent='Recuperar mi jugador';play.hidden=false
    $('fresh').hidden=false
    $('fresh').onclick=()=>{
     if(Object.keys(snapshot()).length){say('Hay datos guardados. Se conservan sin cambios.');return}
     sessionStorage.skyStart='new';location.replace(entry)
    }
    return
   }
   if(!opener){say('Inicia el traslado desde la antigua página de Sky Bounce en el navegador donde jugabas.');return}
   say('Confirma que quieres copiar en este dispositivo tu jugador de kikomez.github.io. No se sustituirá un progreso existente.')
   move.hidden=false;move.textContent='Confirmar traslado'
   let requested=false
   move.onclick=()=>{requested=true;opener.postMessage('sky-ready',from);say('Esperando al juego original…')}
   addEventListener('message',e=>{
    if(!requested||e.origin!==from||e.source!==opener||e.data?.kind!=='sky-copy')return
    requested=false;move.hidden=true
    if(restore(e.data.data))opener.postMessage('sky-done',from)
   })
  }
 }catch{say('No se puede acceder a los datos del navegador. Conserva el juego original y no borres su almacenamiento.')}
})()
