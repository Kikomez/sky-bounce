const release='5.2.1'
const cacheName='sky-bounce-'+release
const files=['index.html','sky.webp','portrait.webp','pixel.woff2','scenery.js','frenzy.js','game.js','duel.js','stages.js','chaos.js','physics.js','music.js','battle.js','friends.js','ocean.webp','jungle.webp','lava.webp','neon.webp','style.css','club.css','boutique.css','evolution.js','boutique.js','wardrobe.js','dawn.svg','club.js','cloud.js','heroes.webp','temple.webp','frost.webp','shrine.webp','astral.webp','icon.png','small.png','app.webmanifest']
self.oninstall=e=>e.waitUntil((async()=>{
 const cache=await caches.open(cacheName)
 // A new release must not reuse responses from the browser's HTTP cache.
 await Promise.all(files.map(async file=>{
  const res=await fetch(file+'?build='+release,{cache:'no-store'})
  if(!res.ok)throw Error(file)
  if(file==='index.html'&&!(await res.clone().text()).includes('name="release" content="'+release+'"'))throw Error('Release mismatch')
  await cache.put(file,res)
 }))
 await self.skipWaiting()
})())
self.onactivate=e=>e.waitUntil((async()=>{
 await self.clients.claim()
 const keys=await caches.keys()
 await Promise.all(keys.filter(k=>k.startsWith('sky-bounce-')&&k!==cacheName).map(k=>caches.delete(k)))
})())
self.onmessage=e=>{
 if(e.data==='version')e.ports[0]?.postMessage(release)
}
self.onfetch=e=>{
 const scope=self.registration.scope,url=new URL(e.request.url)
 if(e.request.method!=='GET'||!url.href.startsWith(scope))return
 const file=url.href.slice(scope.length).split('?')[0]||'index.html'
 if(!files.includes(file))return
 e.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(file))||fetch(e.request)))
}
