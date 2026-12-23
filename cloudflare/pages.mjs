// Pages Git build. Keep players on the original site until the verified cutover.
import './build.mjs'
await import('./api-test.mjs')
import {mkdir,copyFile,readdir,rm} from 'node:fs/promises'
const build=new URL('./build/',import.meta.url)
const pages=new URL('pages/',build)
const site=new URL('public/',build)
const live=process.env.SKY_PHASE==='live'
await rm(pages,{recursive:true,force:true})
await mkdir(pages)
const files=live?await readdir(site):['_worker.js','_routes.json']
for(const name of files)await copyFile(new URL(name,site),new URL(name,pages))
if(!live){
 await copyFile(new URL('./reserve.html',import.meta.url),new URL('index.html',pages))
}
console.log(live?'Juego preparado':'Traslado pendiente. Juego en GitHub Pages.')
