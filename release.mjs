// Run once for each release before committing to Pages.
import {readFileSync,writeFileSync} from 'node:fs'
const version=process.argv[2]
const previous=JSON.parse(readFileSync('version.json','utf8')).version
if(!/^\d+\.\d+\.\d+$/.test(version)||version.localeCompare(previous,'en',{numeric:true})<=0)throw Error('Indica una versión superior a '+previous)
const built=new Date().toISOString()
const html=readFileSync('cloudflare/game/index.html','utf8'),sw=readFileSync('cloudflare/game/sw.js','utf8')
const newHtml=html.replace(/<meta name="release" [^>]+>/,'<meta name="release" content="'+version+'" data-built="'+built+'">')
const newSw=sw.replace("const release='"+previous+"'","const release='"+version+"'")
if(newHtml===html||newSw===sw)throw Error('Revisa las versiones de index.html y sw.js')
writeFileSync('cloudflare/game/index.html',newHtml)
writeFileSync('cloudflare/game/sw.js',newSw)
writeFileSync('version.json',JSON.stringify({version,built})+'\n')
