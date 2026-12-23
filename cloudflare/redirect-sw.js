// Take over old navigations without erasing any existing caches, profiles or pending scores.
const bridgeCache='sky-transfer-v2'
self.oninstall=e=>e.waitUntil((async()=>{
 const cache=await caches.open(bridgeCache)
 for(const file of ['index.html','bridge.js']){
  const res=await fetch(file,{cache:'no-store'})
  if(!res.ok||file==='index.html'&&!(await res.clone().text()).includes('src="./bridge.js"'))throw Error('Incomplete redirect release')
  await cache.put(file,res)
 }
 await self.skipWaiting()
})())
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{
 if(!e.request.url.startsWith(self.registration.scope)||e.request.method!=='GET')return
 const page=e.request.mode==='navigate'
 const path=e.request.url.slice(self.registration.scope.length).split('?')[0]
 if(!page&&path!=='bridge.js')return
 e.respondWith(fetch(e.request,{cache:'no-store'}).catch(async()=>{
  const cache=await caches.open(bridgeCache)
  return await cache.match(page?'index.html':'bridge.js')||Response.error()
 }))
}
// The old app applies a new release only in its menu, never mid-game.
self.onmessage=e=>{
 if(e.data==='version'&&e.ports[0])e.ports[0].postMessage('traslado')
}
