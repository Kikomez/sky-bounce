'use strict'
;(()=>{
 try{
  if(!/^[a-f0-9]{64}$/.test(localStorage.skyKey||'')&&sessionStorage.skyStart!=='new'){
   location.replace('./bienvenida'+location.search+location.hash)
   return
  }
  sessionStorage.removeItem('skyStart')
  const scripts=[...document.querySelector('#scripts').content.querySelectorAll('script')]
  let loaded=0
  for(const tag of scripts){
   const el=document.createElement('script')
   el.async=false
   el.onload=()=>{if(++loaded===scripts.length)dispatchEvent(new Event('sky-loaded'))}
   el.onerror=()=>{document.body.textContent='No se pudo cargar el juego. Vuelve a cargar la página. Tu progreso se conserva.'}
   el.src=tag.getAttribute('src')
   document.body.append(el)
  }
 }catch{
  document.body.textContent='Activa el almacenamiento de este navegador para conservar tu progreso y vuelve a abrir Sky Bounce.'
 }
})()
