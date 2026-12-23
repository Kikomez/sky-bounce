// Catch the mistakes that only show up after publishing.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
const read=file=>readFileSync('../'+file,'utf8')
assert.ok(readFileSync('worker/index.js','utf8').startsWith(read('physics.js')),'physics.js y backend/worker/index.js no coinciden')
const {version}=JSON.parse(read('version.json')),html=read('cloudflare/game/index.html'),sw=read('cloudflare/game/sw.js')
assert.ok(html.includes('name="release" content="'+version+'"'),'Versión de index.html')
assert.ok(sw.includes("const release='"+version+"'"),'Versión de sw.js')
const files=JSON.parse(sw.match(/const files=(\[.*\])/)[1].replaceAll("'",'"'))
for(const file of files)assert.ok(existsSync('../'+file),'Falta '+file)
for(const [,file] of html.matchAll(/(?:src|href)="([^"]+)"/g))assert.ok(files.includes(file),file+' no está en sw.js')
console.log('Release '+version+' · shared physics, versions and offline files OK')

for(const [file,source] of Object.entries({'index.html':'bridge.html','actualizar.html':'bridge.html','bridge.js':'bridge.js','sw.js':'redirect-sw.js'})){
 assert.equal(read(file),read('cloudflare/'+source),'Actualizar la página de traslado '+file)
}
