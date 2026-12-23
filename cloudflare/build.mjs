// Build outside the playable site. Never publish the repository as a static directory.
import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const root=fileURLToPath(new URL('../',import.meta.url))
const read=file=>readFile(resolve(root,file),'utf8')
const sw=await read('cloudflare/game/sw.js')
const files=JSON.parse(sw.match(/const files=(\[.*\])/)[1].replaceAll("'",'"'))
const out=resolve(root,'cloudflare/build')
const site=resolve(out,'public')
await mkdir(site,{recursive:true})
const old='https://kikomez.github.io/sky-bounce/'
function change(s,from,to){
 if(!s.includes(from))throw Error('Missing build marker '+from)
 return s.replaceAll(from,to)
}
for(const f of [...files,'version.json','actualizar.html','sw.js','FONT-LICENSE.txt']){
 if(!/^[a-zA-Z0-9._-]+$/.test(f)||f.startsWith('.'))throw Error('Invalid asset')
 if(f==='index.html'){
  const html=change(change(await read('cloudflare/game/index.html'),'<script src="music.js">','<template id="scripts"><script src="music.js">'),'</body>','</template><script src="start.js"></script></body>')
  await writeFile(resolve(site,f),html)
  continue
 }
 if(f==='sw.js'){
  await writeFile(resolve(site,f),change(sw,"const files=['index.html'","const files=['start.js','index.html'"))
  continue
 }
 if(!['game.js','battle.js'].includes(f)){
  await copyFile(resolve(root,f==='actualizar.html'?'cloudflare/game/'+f:f),resolve(site,f))
  continue
 }
 let src=await read(f)
 if(f==='game.js'){
  src=change(src,"addEventListener('DOMContentLoaded',()=>requestAnimationFrame(frame),{once:true})","addEventListener('sky-loaded',()=>requestAnimationFrame(frame),{once:true})")
  src=change(src,"const api='https://sky-bounce-ranking-kikomez.escosa-4242.chatgpt.site/scores'","const api=location.origin+'/api/scores'")
  src=change(src,"const publishedGame=location.origin==='https://kikomez.github.io'","const publishedGame=location.protocol==='https:'||location.hostname==='localhost'")
 }
 src=change(src,"'"+old,"location.origin+'/")
 await writeFile(resolve(site,f),src)
}
await writeFile(resolve(site,'_headers'),'/sw.js\n  Cache-Control: no-cache\n/version.json\n  Cache-Control: no-store\n/actualizar.html\n  Cache-Control: no-store\n')
const server=await read('backend/worker/index.js')
if(!server.startsWith(await read('physics.js')))throw Error('Replay mismatch')
// Cloudflare Pages advanced mode. One self-contained module; only API routes invoke it.
const schema=(await read('cloudflare/esquema-d1.txt')).split(';').map(s=>s.trim()).filter(s=>s.startsWith('CREATE '))
assert.equal(schema.length,17)
const adapter=change(await read('cloudflare/worker.mjs'),'/*SCHEMA*/[]',JSON.stringify(schema))
const receiver=(await read('cloudflare/bridge.html')).replace('src="./bridge.js"','src="/bridge.js?auto=1"').replace('<main>','<main><div hidden id="packet">__CIPHER__</div>')
const code=change(server,'export default {async fetch','const game={async fetch')+'\n'+change(adapter,'/*RECEIVER*/null',JSON.stringify(receiver))
assert.equal((code.match(/export default/g)||[]).length,1)
await writeFile(resolve(site,'_worker.js'),code)
await writeFile(resolve(site,'_routes.json'),JSON.stringify({version:1,include:['/api/*'],exclude:[]}))
await writeFile(resolve(out,'test-worker.mjs'),code)
// Keep the old URL's transition page separate from both production deployments.
const redirect=resolve(out,'redirect')
await mkdir(redirect,{recursive:true})
const copy=(name,dest)=>copyFile(resolve(root,'cloudflare',name),dest)
await copy('bridge.html',resolve(site,'traslado.html'))
await copy('bridge.js',resolve(site,'bridge.js'))
for(const name of ['index.html','actualizar.html'])await copy('bridge.html',resolve(redirect,name))
await copy('bridge.js',resolve(redirect,'bridge.js'))
await copy('redirect-sw.js',resolve(redirect,'sw.js'))

await copy('start.js',resolve(site,'start.js'))
await copy('bridge.html',resolve(site,'bienvenida.html'))
await copy('bridge.html',resolve(site,'entrada.html'))
