const cacheName='sky-bounce-v6'
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(['./','index.html','sky.webp','portrait.webp','pixel.woff2','game.js','physics.js','music.js','battle.js','ocean.webp','jungle.webp','lava.webp','neon.webp','style.css','icon.png','small.png','app.webmanifest'])))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('sky-bounce-')&&k!==cacheName).map(k=>caches.delete(k)))))
self.onfetch=e=>{
 if(!e.request.url.startsWith(self.registration.scope))return
 e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))
}
