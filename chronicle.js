'use strict'
const stories=[
 'Enciende el amanecer con cada salto. Siempre vuelve a intentarlo.',
 'Patinó hasta el cielo sobre un lago helado. Calcula cada giro.',
 'Escapó de una fábrica de dulces y rebota de pura alegría.',
 'Cruzó el huerto de un salto. Nunca espera la señal de salida.',
 'Robó un ovillo de estrellas y aún persigue la última hebra.',
 'Aprendió a saltar contando las gotas de su estanque.',
 'Guarda un bosque de bambú. Prefiere ganar sin hacer ruido.',
 'Salió del nido antes de tener plumas. Sueña con volar.',
 'Recorre las cavernas del mar guiándose por el eco de su voz.',
 'Nació en la espuma de una ola. Viaja donde la lleve el viento.',
 'Un píxel fugitivo que aprendió a bailar con las tormentas.',
 'Conoce todos los atajos del bosque. Le encanta despistar.',
 'Despertó bajo el hielo polar. Protege la última aurora.',
 'Guardián del bosque. Este dragón curioso nació entre las raíces de un árbol milenario.',
 'Hijo de un volcán dormido. Su risa enciende la lava.',
 'Colecciona los colores que deja la lluvia sobre las islas.',
 'Esconde la luna al anochecer para jugar al escondite.',
 'Salió de un huevo de piedra. Desafía a quien le dobla en tamaño.',
 'Dibuja constelaciones para que nadie se pierda en la noche.',
 'Llegó a la cima del templo y decidió subir hasta las estrellas.'
]
const branches=['Volcánica','Glacial','Eléctrica','Ancestral']
const branchInk=['#ff713b','#7eeaff','#e9a1ff','#94ff85']
const finishes=['Original','Ópalo','Ocaso','Eclipse']
const finishInk=['','#82ffe6','#ff85a9','#be9aff']
const houses=['Alba','Arboleda','Marea','Prisma','Órbita']
const pathsFor=id=>profile.paths?.[id]??(id===13?3:id%4)
function heroTint(id,path=pathsFor(id),finish=profile.enamel?.[id]||0){
 const stars=prestige(profile.mastery?.[id]||0)
 return finishInk[finish]||(stars?['#ffd968','#ff8591','#89fffe','#aff876'][stars%4]:branchInk[path])
}
// Appendages pivot at the shoulders. The original sprite remains the collision core.
function regalia(c,x,y,d,id,rank,front,path=pathsFor(id),finish=profile.enamel?.[id]||0){
 const t=reducedMotion.matches?0:artTime(),tone=heroTint(id,path,finish)
 const stars=prestige(profile.mastery?.[id]||0)
 c.save();c.translate(x,y);c.scale(d,d)
 function jewel(points,color){
  c.beginPath()
  for(const [a,b] of points)c.lineTo(a,b)
  c.closePath();c.fillStyle=color;c.fill();c.strokeStyle='#281447';c.lineWidth=.022;c.stroke()
 }
 if(!front){
  for(const side of [-1,1]){
   c.save();c.scale(side,1)
   if(rank>=3){
    c.save();c.translate(.31,-.04);c.rotate(.19*Math.sin(t*5+id))
    const wing=path===0?[[0,0],[.45,-.5],[.4,-.14],[.55,-.24],[.33,.16],[0,.32]]:
     path===1?[[0,0],[.52,-.41],[.36,-.05],[.55,-.08],[.25,.25],[0,.31]]:
     path===2?[[0,0],[.5,-.48],[.35,-.1],[.58,-.16],[.09,.39],[.21,.08]]:
     [[0,0],[.16,-.28],[.54,-.38],[.47,-.02],[.26,.19],[0,.25]]
    jewel(wing,tone)
    jewel([[.03,.12],[.39,-.21],[.24,.05]],'#fffacb')
    c.restore()
   }
   jewel([[.1,-.28],[.34,-.6],[.39,-.28]],rank>=3?tone:'#ffd95c')
   c.restore()
  }
  if(rank>=5){
   c.rotate(t*.36)
   for(let i=0;i<8;i++){
    c.rotate(Math.PI/4)
    jewel([[0,-.55],[.05,-.65],[0,-.72],[-.05,-.65]],i%2?tone:'#fff39a')
   }
  }
 }else{
  if(rank>=3||finish){
   c.strokeStyle=tone;c.lineWidth=.04;c.beginPath();c.arc(0,0,.47,.23,Math.PI-.23);c.stroke()
   jewel([[0,.32],[.09,.43],[0,.54],[-.09,.43]],tone)
  }
  if(rank>=4){
   c.globalCompositeOperation='screen'
   c.fillStyle=tone+'55';c.beginPath();c.arc(0,0,.41,0,Math.PI*2);c.fill()
   c.globalCompositeOperation='source-over'
   for(let i=-1;i<=1;i++)jewel([[.13*i,-.37],[.13*i+.055,-.44],[.13*i,-.53],[.13*i-.055,-.44]],'#fff8bf')
  }
  if(stars||rank===5){
   const lift=.025*Math.sin(t*3)
   c.translate(0,lift)
   jewel([[-.24,-.45],[-.3,-.67],[-.11,-.56],[0,-.76],[.11,-.56],[.3,-.67],[.24,-.45]],stars?tone:'#ffdf4d')
  }
 }
 c.restore()
}
function identifyHero(){
 const id=profile.skin??0
 $('heroName').textContent=names[id]+' · '+forms[mastery(id).level]+' ›'
}
function heroPage(id,rank=mastery(id).level,path=pathsFor(id),finish=profile.enamel?.[id]||0){
 const mine=owns('skin',id),m=mastery(id),stars=prestige(m.hits)
 const stats=profile.expedition?.stats?.[id]||[0,0]
 const paint=rank>=3||finish?heroTint(id,path,finish):formColor[rank]||signature(id),preview=rank!==m.level
 const owned=!finish||profile.dyes?.includes(finish),price=finish*120
 const body='<article class="codex" style="--tone:'+paint+'"><canvas id="modelHero" width="460" height="270"></canvas>'+
 '<b>'+forms[rank]+(preview?' · Vista previa':'')+(stars?' · ★ '+stars:'')+'</b>'+
 '<p>'+stories[id]+'</p><small>'+houses[Math.floor(id/4)]+' · '+powers[id%4][0]+' en Aventura</small>'+
 '<nav>'+forms.map((v,i)=>'<button data-form="'+i+'" aria-pressed="'+(rank===i)+'">'+v+'<small>'+milestones[i]+'</small></button>').join('')+'</nav>'+
 '<small>Rebotes necesarios · Toca una forma para probarla</small>'+
 progressCard(id)+'<p>Especialización · '+(m.level>=3?'Elige gratis':'Desde Mítico')+'</p>'+
 '<nav>'+branches.map((v,i)=>'<button data-path="'+i+'" aria-pressed="'+(path===i)+'">'+v+'</button>').join('')+'</nav>'+
 '<p>Acabados · '+profile.coins+' monedas</p><nav>'+finishes.map((v,i)=>'<button data-dye="'+i+'" aria-pressed="'+(finish===i)+'">'+v+'<small>'+(!i||profile.dyes?.includes(i)?'Disponible':i*120+' monedas')+'</small></button>').join('')+'</nav>'+
 '<small>Los acabados se comparten entre todos tus personajes. Solo cambian la apariencia.</small><p>Aventura · '+stats[0]+' intentos · '+stats[1]+' victorias</p>'+
 '<small>Desde Divino, cada 5.000 rebotes suman una estrella y cambian el color de la corona.</small></article>'
 const actions=[]
 if(!mine)actions.push(['VER EN TIENDA',()=>{club('shop');detail('skin',id)}])
 else if(!owned)actions.push(['COMPRAR · '+price,()=>{
  if(profile.coins<price)return modal('FALTAN MONEDAS','Te faltan '+(price-profile.coins)+' monedas.',[['VOLVER',()=>heroPage(id,rank,path,finish)]])
  modal(finishes[finish].toUpperCase(),'Desbloquear este acabado para todos por '+price+' monedas. Te quedarán '+(profile.coins-price)+'.',[['CONFIRMAR',()=>{
   if(profile.coins>=price&&!profile.dyes?.includes(finish)){profile.coins-=price;(profile.dyes??=[]).push(finish);save()}
   heroPage(id,m.level,path,finish)
  }],['CANCELAR',()=>heroPage(id,rank,path,finish)]])
 }])
 else actions.push([preview?'VOLVER A MI FORMA':'EQUIPAR',()=>{
  if(preview)return heroPage(id,m.level,path,finish)
  if(m.level>=3)(profile.paths??={})[id]=path
  ;(profile.enamel??={})[id]=finish
  profile.skin=id;save();club('home');soundtrack.cue('hero')
 }])
 actions.push(['ÁLBUM',album],['VOLVER',()=>{}])
 modal(names[id].toUpperCase(),body,actions)
 const model=$('modelHero'),c=model.getContext('2d'),start=performance.now()
 let action=start
 model.onclick=()=>{action=performance.now();soundtrack.cue('hero')}
 model.title='Toca para ver su movimiento'
 function animate(time){
  if(!panel.open||!model.isConnected)return
  const t=reducedMotion.matches?0:(time-start)/1000
  c.clearRect(0,0,460,270);c.save();c.translate(230,143+9*Math.sin(t*3));c.rotate(.09*Math.sin(t*2+id))
  const elapsed=(time-action)/1000
  if(!reducedMotion.matches&&elapsed<1.1){
   const f=elapsed/1.1,pulse=Math.sin(Math.PI*f)
   const phase=f*f*(3-2*f),side=id%2?1:-1
   // Five families of movement, with a different rhythm for each companion.
   switch(Math.floor(id/4)){
    case 0:c.rotate(side*phase*2*Math.PI);break
    case 1:c.translate(48*pulse*Math.sin(f*6.28),-19*Math.abs(Math.sin(f*6.28)));break
    case 2:c.translate(68*Math.sin(f*6.28),-12*pulse);c.rotate(.32*Math.cos(f*6.28)*pulse);break
    case 3:c.translate(46*Math.sin(f*6.28)*pulse,-19*pulse);c.scale(1+.12*pulse,1+.12*pulse);break
    case 4:c.rotate(-side*phase*Math.PI*2);c.translate(30*pulse,0);break
   }
   for(let j=0;j<12;j++){
    const a=j*Math.PI/6+t,radius=65+phase*93
    stamp(c,motifs[id],radius*Math.cos(a),radius*Math.sin(a),pulse*22,paint)
   }
  }
  sprite(c,0,0,145,false,id,rank,path,finish);c.restore()
  if(!reducedMotion.matches)requestAnimationFrame(animate)
 }
 animate(start)
 const pick=(key,fn)=>panel.querySelectorAll('[data-'+key+']').forEach(el=>el.onclick=()=>{
  const top=panel.querySelector('section').scrollTop
  fn(+el.dataset[key]);panel.querySelector('section').scrollTop=key==='form'?top:0
 })
 pick('form',v=>heroPage(id,v,path,finish))
 pick('path',v=>heroPage(id,Math.max(rank,3),v,finish))
 pick('dye',v=>heroPage(id,rank,path,v))
}
function album(){
 const all=names.map((_,i)=>owns('skin',i))
 const body=houses.map((house,j)=>{
  const group=all.slice(j*4,j*4+4),complete=group.every(Boolean),claimed=profile.families?.includes(j)
  return '<article class="family"><h3>'+house+' · '+group.filter(Boolean).length+'/4</h3><nav>'+group.map((mine,k)=>{
   const i=j*4+k
   return '<button data-book="'+i+'" class="'+(mine?'':'shade')+'">'+avatar(i)+(mine?names[i]:'???')+'</button>'
  }).join('')+'</nav>'+(claimed?'★ '+['Amanecer doble','Raíz de plata','Perla lunar','Cristal del alba','Órbita infinita'][j]:complete?'<button data-claim="'+j+'">Revelar secreto · +100 monedas y 5 ◆</button>':'Reúne la familia para revelar su secreto')+'</article>'
 }).join('')
 modal('ÁLBUM · '+all.filter(Boolean).length+'/20',body,[['AVENTURA',()=>{club('home');journeyMap()}],['VOLVER',()=>{}]])
 paintHeroes(panel)
 panel.querySelectorAll('[data-book]').forEach(el=>el.onclick=()=>heroPage(+el.dataset.book))
 panel.querySelectorAll('[data-claim]').forEach(el=>el.onclick=()=>{
  const id=+el.dataset.claim
  if(profile.families?.includes(id))return
  ;(profile.families??=[]).push(id);profile.coins+=100;profile.shards+=5;save();soundtrack.cue('fanfare');album()
 })
}
// Missing fields are normal on pre-6 profiles.
profile.skin??=0
profile.owned??=[]
for(let id=0;id<names.length;id++)if(profile.mastery?.[id])earnHits(id,0)
identifyHero()
$('heroName').onclick=()=>heroPage(profile.skin)
