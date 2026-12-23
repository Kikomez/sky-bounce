// Pages Git build. Keep players on the original site until the verified cutover.
import './build.mjs'
await import('./api-test.mjs')
import {mkdir,copyFile,readdir,rm,readFile,writeFile} from 'node:fs/promises'
const build=new URL('./build/',import.meta.url)
const pages=new URL('pages/',build)
const site=new URL('public/',build)
const phase=process.env.SKY_PHASE||'live'
const live=false // API first. Keep the public landing page during verification.
await rm(pages,{recursive:true,force:true})
await mkdir(pages)
const files=live?await readdir(site):['_worker.js','_routes.json']
for(const name of files)await copyFile(new URL(name,site),new URL(name,pages))
const moduleFile=new URL('_worker.js',pages)
const code=await readFile(moduleFile,'utf8')
if(!code.includes("/*DEPLOY_PHASE*/''"))throw Error('Missing phase marker')
await writeFile(moduleFile,code.replace("/*DEPLOY_PHASE*/''",JSON.stringify(phase)))
if(!live){
 await copyFile(new URL('./reserve.html',import.meta.url),new URL('index.html',pages))
}
console.log(live?'Juego preparado':'Traslado pendiente. Juego en GitHub Pages.')
// Expose only the short revision, so releases can be verified independently of D1.
const revision=process.env.CF_PAGES_COMMIT_SHA
if(revision&&/^[a-f0-9]{40}$/i.test(revision)){
 const {writeFile}=await import('node:fs/promises')
 await writeFile(new URL('revision.txt',pages),revision.slice(0,7)+'\n')
}
