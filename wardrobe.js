'use strict'
const gear={
 skin:names,
 pad:['Aqua','Rosa','Oro','Plasma','Magma','Ártica','Tesla','Dragón','Prisma','Fantasma','Imperial','Singularidad','Alien','Sintetizador','Katana','Corsaria','Trineo','Coral','Olimpo','Circuito','Solsticio','Trono solar'],
 trail:['Firma','Cometa','Chispas','Aurora','Fuego','Nieve','Corazones','Sakura','Meteoritos','Burbujas','Rayos','Píxeles','Murciélagos','Monedas','Galaxia','Dragón','Notas','Veneno','Lunas','Hojas','Espuma','Runas','Cometa rojo','Diamantes','Velo lunar','Serafín'],
 world:worlds,
 burst:['Destello','Lava','Escarcha','Pétalos','Voltaje','Calaveras','Estrellas','Burbujas','Runas','Espectros','Confeti','Diamantes'],
 guard:['Luz','Llamas','Cristal','Cerezo','Láser','Ancla','Celestial','Marea','Alas','Fantasmas'],
 party:['Confeti','Corazones','Monedas','Nevada','Fénix','Pétalos','Supernova','Diamantes'],
 emotion:['Aplausos','Fuego','Sudor','Rayo','Corona','Sorpresa','Risa','Gafas','Corazón','Fantasma','Fuerza','Hielo','Dragón','Cohete','Fiesta','Saludo'],
 frame:['Clásico','Dragón','Escarcha','Samurái','Circuito','Pirata','Galaxia','Coral','Olimpo','Espectral','Imperial','Prisma'],
 epithet:['Sin título','Imparable','Rey del rebote','Leyenda','Alquimista','Ninja','Capitán','Explorador','Mago','Huracán','Fénix','Cometa','Imperial','Invicto','Estrella','Maestro','Titán','Centella','Oráculo','Guardián'],
 music:['Por mundo','Luceros','Boreal','Kilovatio','Sakura'],
 theme:['Índigo','Rubí','Laguna','Ámbar','Bosque'],
 chaosSkin:['Original','Solar','Hielo','Radioactivo','Carmesí']
}
const categories={skin:'Personajes',pad:'Bases',trail:'Estelas',world:'Mundos',burst:'Rebotes',guard:'Escudos',party:'Fiestas',emotion:'Emociones',frame:'Marcos',epithet:'Títulos',music:'Música',theme:'Temas',chaosSkin:'Chaos'}
const emotes=['👏','🔥','😅','⚡','👑','😮','😂','😎','❤️','👻','💪','🥶','🐉','🚀','🥳','👋']
const ink=['#65faff','#ff76b9','#ffca46','#85ff65','#ff6034','#91dfff','#d994ff','#ff3c46','#ffe865','#bc99ff','#ffbc39','#c56eff','#50fbaf','#f37eff','#ffb9cf','#ff904c','#84ffdf','#51cfed','#fff0ad','#66f2ff','#98fff7','#bcaaff','#ff724a','#5cedff']
const themeColors=['#9274ff','#ff628a','#4ee6ff','#ffb541','#65ef9e']
const sigils=['✦','🔥','❄','🌸','ϟ','☠','★','○','◆','👻','♛','♦']
const partyIcons=['','♥','🪙','❄','🔥','🌸','✦','💎']
const trailIcons=['','','','','🔥','❄','♥','🌸','☄','○','ϟ','','🦇','🪙','✦','🐉','♫','☣','☾','🍃','°','ᚱ','✧','♦']
const trailInk=['','#72ffff','#ff88ed','#fff','#ff6421','#9ff8ff','#ff4488','#ffb3cf','#ffba43','#8affff','#fffb65','#48ffb2','#c580ff','#ffe43f','#b97aff','#45ff9c','#ffbeff','#a2ff40','#ffdc80','#82f544','#9efffe','#dcabff','#ff414b','#77edff']
const ensembleKeys=['skin','pad','trail','burst','guard','frame']
const ensembles=[
 ['Dragón infernal',13,7,15],['Navidad',12,16,5],['Samurái',16,14,7],['Cyberpunk',10,19,10],['Piratas',11,15,13],['Galaxia',18,11,14],['Océano',5,17,20],['Mitología',17,18,21],['Halloween',9,9,12]
].map(([name,s,p,t],j)=>({name,parts:[s,p,t,j+1,j+1,j+1]}))
for(const k in gear)if(!Number.isInteger(profile[k])||!gear[k][profile[k]])profile[k]=0
if(!Array.isArray(profile.wishes))profile.wishes=[]
const byLevel=(k,i)=>k==='world'&&i<5
const owns=(k,i)=>byLevel(k,i)?level()>i:!i||k==='emotion'&&i<4||profile.owned.includes(k+i)||profile[k]===i
const complete=set=>set.parts.every((v,n)=>owns(ensembleKeys[n],v))
const outfit=look=>ensembles.findIndex(set=>set.parts.every((v,n)=>look[ensembleKeys[n]]===v))
// Fixed denominators preserve the rarity and price of every pre-6.0.2 item.
const originalCount={pad:20,trail:24}
function grade(k,i){
 if(k==='skin')return tier(i)
 const length=originalCount[k]??gear[k].length
 return i>=length?5+i-length:Math.min(4,Math.floor(i*5/length))
}
const baseCost=(k,i)=>k==='skin'&&i>=4?[100,250,500,1000,2500][tier(i)]:['pad','trail','skin'].includes(k)&&i<4?i*20:[60,100,180,320,550,850,1300][grade(k,i)]
const accessories=Object.keys(gear).filter(k=>k!=='skin')
const captureGear=look=>Object.fromEntries(accessories.map(k=>[k,look[k]]))
profile.owned??=[]
// Capture once before any purchase. Old backups may only record a worn item.
if(!Array.isArray(profile.legacyGear)){
 for(const k of Object.keys(gear)){
  const i=profile[k]
  if(i&&!byLevel(k,i)&&!profile.owned.includes(k+i))profile.owned.push(k+i)
 }
 profile.legacyGear=profile.owned.slice()
 profile.initialGear=captureGear(profile)
}
profile.loadouts??={}
function requirement(k,i){
 if(!i||k==='skin'||byLevel(k,i)||profile.legacyGear.includes(k+i))return 0
 return Math.max(0,grade(k,i)-1)
}
function gearLock(k,i,id){
 const required=requirement(k,i)
 if(!required)return null
 const m=mastery(id)
 if(m.level>=required)return null
 return {required,remaining:milestones[required]-m.hits}
}
function lockText(lock,id){
 return '🔒 '+names[id]+' necesita '+(lock.remaining===1?'1 rebote':lock.remaining.toLocaleString('es-ES')+' rebotes')+' para llegar a '+forms[lock.required]+'.'
}
function blockedGear(look){
 return accessories.map(k=>gearLock(k,look[k],look.skin)).filter(Boolean).sort((a,b)=>b.required-a.required)[0]
}
function savedLook(id){
 const stored=profile.loadouts[id]??profile.initialGear??{}
 const look={...profile,skin:id}
 for(const k of accessories){
  const i=stored[k]
  look[k]=Number.isInteger(i)&&gear[k][i]&&owns(k,i)&&!gearLock(k,i,id)?i:0
 }
 return look
}
const stock=Object.entries(gear).flatMap(([k,arr])=>arr.map((_,i)=>({k,i}))).filter(({k,i})=>i&&!byLevel(k,i)&&!(k==='emotion'&&i<4))
function specials(day=dayOf()){
 const gold=stock.filter(({k,i})=>grade(k,i)===3)
 const weekly=gold[Math.floor((day+3)/7)%gold.length]
 const pool=stock.filter(v=>v!==weekly)
 let seed=day
 const daily=Array.from({length:6},()=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return pool.splice(seed%pool.length,1)[0]
 })
 return {daily,weekly}
}
function discount(k,i){
 const {weekly,daily}=specials()
 if(weekly.k===k&&weekly.i===i)return 40
 const n=ensembleKeys.indexOf(k)
 if(n!==-1&&ensembles.some(s=>s.parts[n]===i&&s.parts.every((v,j)=>n===j||owns(ensembleKeys[j],v))))return 35
 return daily.some(v=>v.k===k&&v.i===i)?25:0
}
const cost=(k,i)=>Math.ceil(baseCost(k,i)*(100-discount(k,i))/100)
const artTime=()=>performance.now()/1000
function applyStyle(){
 document.documentElement.style.setProperty('--jewel',themeColors[profile.theme])
 document.body.dataset.theme=profile.theme
}
applyStyle()
let syncingStyle=false
async function syncStyle(){
 if(!publishedGame||syncingStyle||!window.socialRequest)return
 syncingStyle=true
 try{
  while(get('skyStylePending',false)){
   const {frame,epithet}=profile
   await socialRequest({op:'style',frame,epithet})
   if(frame===profile.frame&&epithet===profile.epithet)put('skyStylePending',false)
  }
 }catch{}finally{syncingStyle=false}
}
addEventListener('load',syncStyle)
addEventListener('online',syncStyle)
function decorateRow(li,row){
 const cell=li.children[1],f=row.frame||0
 if(!f&&!row.epithet)return
 const icon=document.createElement('i')
 icon.textContent=icons[row.avatar||0]
 if(f){icon.style.borderColor=ink[f+3];icon.style.boxShadow='0 0 6px '+ink[f+3];icon.dataset.mark=sigils[f]}
 cell.textContent=flag(row.country)+' '+row.alias
 cell.prepend(icon)
 if(row.epithet){
  const small=document.createElement('small');small.textContent=gear.epithet[row.epithet]
  cell.append(small)
 }
 cell.className='styledPlayer'
}
function stamp(c,mark,x,y,size,color){
 c.fillStyle=color;c.font=size+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(mark,x,y)
}
// Coordinates are in game units. Stretch the rail, keeping its end caps and
// details proportional to its thickness, even with the giant power-up.
function platform(c,x,y,width,id,t){
 const h=Math.min(width*.19,10+width*.057,29)
 const half=width/2,edge=half-h*.98
 const neon=id===20?'#9cfbff':id===21?'#ffde70':ink[id],shade='#090c31'
 const light=['#1b7ee9','#b72383','#d45212','#0d9882','#bb143f','#485ce5','#6a28e4','#af1350','#7349e9','#4f38ad','#9f431e','#4c1aba','#07836f','#7033dc','#cd4086','#a9381b','#128874','#166bad','#c27530','#1669ee','#7656fa','#fa6c3e'][id]
 c.save();c.translate(x,y)
 c.shadowBlur=0
 function gradient(...colors){
  const g=c.createLinearGradient(0,0,0,h)
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
  return g
 }
 function shape(fill,...coords){
  c.fillStyle=fill;c.beginPath();c.moveTo(coords[0],coords[1])
  for(let n=2;n<coords.length;n+=2)c.lineTo(coords[n],coords[n+1])
  c.closePath();c.fill()
 }
 function rect(color,x,y,w,height){c.fillStyle=color;c.fillRect(x,y,w,height)}
 function shell(a,b,d,r,color){
  shape(color,-a+r,b,a-r,b,a,b+r,a,d-r,a-r,d,-a+r,d,-a,d-r,-a,b+r)
 }
 c.shadowBlur=Math.min(16,h*.55)*Math.min(2,c.getTransform().a)
 c.shadowColor=neon
 shell(half,0,h,h*.24,shade)
 c.shadowBlur=0
 shell(half-h*.07,h*.06,h*.89,h*.19,gradient('#fff',neon,light,'#161446',light))
 shell(half-h*.24,h*.32,h*.79,h*.12,shade)
 const rail=id===8?c.createLinearGradient(-half,0,half,0):neon
 if(id===8)for(let n=0;n<=6;n++)rail.addColorStop(n/6,'hsl('+(n*60+t*70)%360+' 100% 70%)')
 rect(rail,-half+.25*h,0,width-.5*h,h*.21)
 // The central 32% matches the perfect-hit threshold in physics.js.
 rect('#fff',-width*.16,0,width*.32,h*.21)
 const center=width*.16
 shape('#fff',-center,0,-center+h*.22,0,-center,h*.33)
 shape('#fff',center,0,center-h*.22,0,center,h*.33)
 const count=Math.max(2,Math.floor(edge/(h*.32))),pitch=edge/count
 const beat=id===13?soundtrack.beat():1
 for(const sign of [-1,1]){
  c.save();c.scale(sign,1)
  for(let i=1;i<count;i++){
   const u=i*pitch,phase=t*4-i*.67
   const wave=(1+Math.cos(phase))*.5
   c.globalAlpha=.4+wave*.6
   if(id===20){
    const cy=h*(.55+.10*Math.sin(phase))
    shape(i%3?neon:'#c7a6ff',u,cy-.16*h,u+pitch*.45,cy,u,cy+.16*h,u-pitch*.45,cy)
   }else if(id===21){
    shape(i%2?neon:'#ff9954',u,h*.74,u+pitch*.1,h*(.45-.17*wave),u+pitch*.84,h*.74)
   }else if(id===6||id===19){
    c.strokeStyle=neon;c.lineWidth=h*.085;c.beginPath()
    c.moveTo(u,h*(.45+.22*(i%2)));c.lineTo(u+pitch,h*(.45+.22*((i+1)%2)));c.stroke()
   }else if(id===4||id===13){
    const height=h*(.12+.26*wave*beat)
    rect(id===4&&wave>.55?'#ffcd49':neon,u,h*.74-height,pitch*.68,height)
   }else if(id===8||id===14||id===16){
    shape(id===8?rail:i%2?neon:'#fff',u,h*.72,u+h*.15,h*.4,u+pitch*.85+h*.15,h*.4,u+pitch*.85,h*.72)
   }else if(id===11||id===12||id===9){
    c.fillStyle=neon;c.beginPath();c.arc(u,h*.55,h*(.052+wave*.07),0,Math.PI*2);c.fill()
   }else{
    rect(neon,u,h*.45,pitch*.62,h*.19)
    rect('#fff',u,h*.45,pitch*.62,h*.045)
   }
   if(id===5){
    const depth=h*(.08+.28*((i*7)%5)/4)
    shape(i%2?neon:'#477abd',u,h*.92,u+pitch,h*.92,u+pitch*.3,h+depth)
   }
  }
  c.globalAlpha=1
  c.translate(half,0);c.scale(h,h)
  shape(light,-1.03,.28,-.19,.28,-.08,.51,-.32,.93,-.77,.93)
  shape(neon,-.98,.31,-.23,.31,-.12,.52,-.32,.74,-.73,.74)
  shape(shade,-.77,.38,-.29,.38,-.44,.64,-.63,.64)
  rect('white',-.61,.43,.21,.1)
  if([7,10,18].includes(id)){
   shape(id===7?'#ffc341':neon,-1.2,.25,-.85,.13,-.66,.25,-.4,.02,-.32,.24,0,.07,-.29,.62,-.69,.75)
   shape(shade,-.85,.31,-.25,.25,-.55,.54)
   rect('#fff',-.58,.31,.16,.09)
  }
  if(id===20||id===21){
   const wing=id===20?'#bba7ff':'#fff4bb'
   shape(wing,-1,.45,-.58,.22,-.04,0,-.25,.46,-.08,.38,-.39,.76)
   shape(light,-.87,.48,-.26,.19,-.48,.5)
  }
  if(id===15||id===17)shape(neon,-.88,.75,-.53,1.14,-.2,.7,-.5,.87)
  c.restore()
 }
 // Faceted jewel along the centre line.
 const r=h*.33
 c.translate(0,h*.57)
 shape(shade,-r*1.35,0,0,-r,r*1.35,0,0,r)
 shape(neon,-r,0,0,-r*.76,r,0,0,r*.76)
 shape('white',-r,0,0,-r*.76,r*.42,0)
 shape(light,-r,0,r,0,0,r*.76)
 c.restore()
}
function ribbon(c,id,points,x,y,w,h,d,combo,skin){
 if(id<4)return
 c.save()
 const enhanced=combo>=3&&id>=14
 points.forEach((v,j)=>{
  const fraction=(j+1)/points.length
  c.globalAlpha=fraction*.88
  const px=x+w*v.x,py=y+h*v.y,size=d*(.26+fraction*.47)*(enhanced?1.26:1)
  if(id===24||id===25){
   const lunar=id===24
   const radius=size*.38
   c.save();c.translate(px,py);c.rotate(j*.45)
   c.fillStyle=lunar?'#97faff':'#ffe276'
   if(lunar){
    c.beginPath();c.arc(0,0,radius,.55,Math.PI*2-.55)
    c.bezierCurveTo(-radius*.57,-radius*.56,-radius*.57,radius*.56,radius*.85,radius*.52);c.fill()
   }else{
    for(let i=0;i<4;i++){
     c.rotate(Math.PI/2);c.beginPath();c.moveTo(0,0)
     c.quadraticCurveTo(radius*.5,-radius*.7,radius*1.6,0)
     c.quadraticCurveTo(radius*.5,radius*.7,0,0);c.fill()
    }
   }
   c.fillStyle=lunar?'#dabbff':'white'
   c.beginPath();c.arc(lunar?radius*.46:0,0,radius*.22,0,Math.PI*2);c.fill()
   c.restore()
  }else if(id===11){c.fillStyle=ink[j%4];c.fillRect(px-size/2,py-size/2,size,size)}
  else if(j%2===0)stamp(c,trailIcons[id],px,py,size,trailInk[id])
  if(enhanced)stamp(c,'✦',px+Math.sin(j)*d,py,size*.64,'#fffdaa')
 })
 c.restore()
}
function barrier(c,x,y,w,id,t){
 c.save()
 const color=ink[id+3]
 c.strokeStyle=color;c.lineWidth=Math.max(2,w/140);c.shadowColor=color;c.shadowBlur=7
 c.beginPath()
 for(let j=0;j<=60;j++)c.lineTo(x+j*w/60,y+(id?Math.sin(j*.5+t*4)*w*.009:0))
 c.stroke()
 if(id)for(let j=1;j<=6;j++)stamp(c,['','🔥','❄','🌸','ϟ','⚓','✦','○','🪽','👻'][id],x+w*(j-.5)/6,y,w*.052,color)
 c.restore()
}
function burstArt(c,id,x,y,d,p){
 if(p<0||p>=1)return
 c.save();c.globalAlpha=1-p
 for(let j=0;j<10;j++){
  const a=j*Math.PI/5+p*.4
  stamp(c,sigils[id],x+Math.cos(a)*d*p,y+Math.sin(a)*d*p,d*.24,ink[id+3])
 }
 c.restore()
}
function transformArt(c,x,y,d,index,t){
 if(index<0)return
 c.save()
 const hue=ink[index+4]
 c.fillStyle=hue;c.globalAlpha=.72
 for(const sign of [-1,1]){
  c.save();c.translate(x,y);c.scale(sign*d,d)
  const flap=Math.sin(6*t)*.1
  for(let n=0;n<4;n++){
   c.fillRect(.43+n*.11,-.15+flap-n*.09,.12,.55-n*.09)
  }
  c.restore()
 }
 c.restore()
 c.save();c.strokeStyle=ink[index+4];c.shadowColor=c.strokeStyle;c.shadowBlur=6;c.lineWidth=d*.055
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3+t*2
  c.beginPath();c.arc(x,y,d*.7,a,a+.55);c.stroke()
 }
 stamp(c,sigils[index+1],x,y-d*.87,d*.48,c.strokeStyle);c.restore()
}
