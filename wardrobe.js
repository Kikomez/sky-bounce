'use strict'
const gear={
 skin:names,
 pad:['Aqua','Rosa','Oro','Plasma','Magma','Ártica','Tesla','Dragón','Prisma','Fantasma','Imperial','Singularidad','Alien','Sintetizador','Katana','Corsaria','Trineo','Coral','Olimpo','Circuito'],
 trail:['Firma','Cometa','Chispas','Aurora','Fuego','Nieve','Corazones','Sakura','Meteoritos','Burbujas','Rayos','Píxeles','Murciélagos','Monedas','Galaxia','Dragón','Notas','Veneno','Lunas','Hojas','Espuma','Runas','Cometa rojo','Diamantes'],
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
const grade=(k,i)=>k==='skin'?tier(i):Math.min(4,Math.floor(i*5/gear[k].length))
const baseCost=(k,i)=>k==='skin'&&i>=4?[100,250,500,1000,2500][tier(i)]:['pad','trail','skin'].includes(k)&&i<4?i*20:[60,100,180,320,550][grade(k,i)]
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
function platform(c,x,y,width,id,t){
 c.save();c.translate(x,y);c.scale(width/100,width/100)
 const glow=ink[id],dark='#130b38'
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const tooth=[4,3,2,4,7,6,3,8,4,6,8,3,5,7,2,6,5,6,4,4][id]
 rect(-50,0,100,12,dark);rect(-46,12,92,4,dark)
 c.shadowColor=glow;c.shadowBlur=6
 rect(-48,1,96,7,glow);c.shadowBlur=0
 rect(-46,1,92,2,'white');rect(-40,6,80,7,'#2a1c56')
 for(let j=0;j<15;j++){
  const u=j*5-37,phase=t*5+j*.87
  const col=id===8?'hsl('+((j*24+t*100)%360)+' 100% 68%)':glow
  if(id===13||id===4||id===9)rect(u,7,4,3+(3+Math.sin(phase)*3)*(id===13?soundtrack.beat():1),col)
  else if(id===6||id===19)rect(u,7+Math.round(Math.sin(phase)*2),6,2,col)
  else if(id===11||id===12)rect(u,8,4,3,j===7?'white':'hsl('+(id===11?280:155)+' 88% '+(45+30*Math.cos(phase))+'%)')
  else if(id===14)rect(u,7,3,5,j%2?'#ff477c':'white')
  else if((j+id)%3===0)rect(u,7,3,4,col)
  if(id===5&&j%3===0)rect(u,13,3,3+j%7,col)
 }
 for(const sign of [-1,1]){
  c.save();c.scale(sign,1)
  rect(39,3,9,9,glow);rect(42,5,4,4,'white')
  if(id>=4){
   rect(34,11,10,tooth,glow)
   rect(45,-tooth,4,tooth+2,glow)
   if(id===7||id===10||id===18){
    rect(35,-7,4,9,glow);rect(40,-13,4,14,glow);rect(41,-6,3,4,'#fff')
    if(id===7){rect(33,-2,14,5,'#ffb331');rect(38,-4,5,3,'#bfff60')}
   }
  }
  c.restore()
 }
 rect(-10,0,20,3,'white')
 if(id>=4&&id!==13)stamp(c,['🔥','❄','ϟ','◆','♦','☾','♛','◉','👽','','✿','☠','★','⚓','☀','⌘'][id-4],0,10,13,glow)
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
  if(id===11){c.fillStyle=ink[j%4];c.fillRect(px-size/2,py-size/2,size,size)}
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
