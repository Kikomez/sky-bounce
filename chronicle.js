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
   if(rank>=3&&id===13&&d>=40){
    dragonWing(c,t,tone,path)
    c.restore();continue
   }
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
function heroPage(id,rank=mastery(id).level,path=pathsFor(id),finish=profile.enamel?.[id]||0,tab=0,enter=true){
 const mine=owns('skin',id),m=mastery(id),stars=prestige(m.hits)
 const stats=profile.expedition?.stats?.[id]||[0,0]
 const paint=rank>=3||finish?heroTint(id,path,finish):formColor[rank]||signature(id),preview=rank!==m.level
 const owned=!finish||profile.dyes?.includes(finish),price=finish*120
 const tabs=['Personaje','Evolución','Personalizar']
 const power=powers[id%4]
 const left=m.next?m.next-m.hits:5000-(m.hits-15000)%5000
 const number=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'.')
 const progress='<aside class="heroProgress"><span>'+number(m.hits)+' rebotes</span><span>'+number(left)+' para '+(m.next?forms[m.level+1]:'★ '+(stars+1))+'</span>'+
  '<progress aria-label="Progreso de evolución" max="'+(m.next||5000)+'" value="'+(m.next?m.hits:5000-left)+'"></progress></aside>'
 const tabBar='<nav class="heroTabs" aria-label="Ficha del personaje">'+tabs.map((name,i)=>'<button data-tab="'+i+'" aria-pressed="'+(tab===i)+'">'+name+'</button>').join('')+'</nav>'
 const about='<p>'+stories[id]+'</p><p class="powerInfo"><b>Aventura · '+power[0]+'</b><br>'+power[1]+'</p><small>Familia '+houses[Math.floor(id/4)]+' · '+stats[0]+' intentos · '+stats[1]+' victorias</small>'
 const levels='<nav class="forms">'+forms.map((v,i)=>'<button data-form="'+i+'" aria-pressed="'+(rank===i)+'">'+v+'<small>'+(i<=m.level?'✓ ':'')+number(milestones[i])+'</small></button>').join('')+'</nav>'+
  '<small>Toca una forma para probarla. Desde Divino, cada 5.000 rebotes ganas una estrella y cambia el color de tu corona.</small>'
 const style='<strong>Especialización · '+(m.level>=3?'Gratis':'Desde Mítico')+'</strong>'+
  '<nav class="colors">'+branches.map((v,i)=>'<button data-path="'+i+'" style="--swatch:'+branchInk[i]+'" aria-pressed="'+(path===i)+'">'+v+'</button>').join('')+'</nav>'+
  '<strong>Acabados · '+profile.coins+' monedas</strong><nav class="colors">'+finishes.map((v,i)=>'<button data-dye="'+i+'" style="--swatch:'+(finishInk[i]||signature(id))+'" aria-pressed="'+(finish===i)+'">'+v+(!i||profile.dyes?.includes(i)?'':' · '+i*120)+'</button>').join('')+'</nav>'
 const body='<article class="codex" style="--tone:'+paint+'"><article class="heroTop"><canvas id="modelHero" width="640" height="360" role="button" tabindex="0" aria-label="Animar a '+names[id]+'"></canvas>'+
 '<b>'+forms[rank]+(preview?' · Vista previa':'')+(stars?' · ★ '+stars:'')+'</b>'+progress+'</article>'+tabBar+
 '<article class="heroText">'+[about,levels,style][tab]+'</article></article>'
 const equipped=mine&&!preview&&profile.skin===id&&(m.level<3||pathsFor(id)===path)&&(profile.enamel?.[id]||0)===finish
 const actions=[]
 if(!mine)actions.push(['VER EN TIENDA',()=>{club('shop');detail('skin',id)}])
 else if(!owned)actions.push(['COMPRAR · '+price,()=>{
  if(profile.coins<price)return modal('FALTAN MONEDAS','Te faltan '+(price-profile.coins)+' monedas.',[['VOLVER',()=>heroPage(id,rank,path,finish,tab,false)]])
  modal(finishes[finish].toUpperCase(),'Desbloquear este acabado para todos por '+price+' monedas. Te quedarán '+(profile.coins-price)+'.',[['CONFIRMAR',()=>{
   if(profile.coins>=price&&!profile.dyes?.includes(finish)){profile.coins-=price;(profile.dyes??=[]).push(finish);save()}
   heroPage(id,m.level,path,finish,tab,false)
  }],['CANCELAR',()=>heroPage(id,rank,path,finish,tab,false)]])
 }])
 else actions.push([preview?'VOLVER A MI FORMA':equipped?'EQUIPADO ✓':'EQUIPAR',()=>{
  if(preview)return heroPage(id,m.level,path,finish,tab,false)
  if(m.level>=3)(profile.paths??={})[id]=path
  ;(profile.enamel??={})[id]=finish
  if(equip(savedLook(id))){club('home');soundtrack.cue('hero')}
 }])
 actions.push(['ÁLBUM',album],['VOLVER',()=>{}])
 modal(names[id].toUpperCase(),body,actions)
 panel.classList.add('heroPanel')
 panel.querySelector('footer .primary').disabled=equipped
 const model=$('modelHero'),c=model.getContext('2d'),start=performance.now()
 let action=enter?start:-2000,trick=0
 model.onclick=()=>{action=performance.now();trick=trick%3+1;soundtrack.cue('hero')}
 model.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();model.click()}}
 model.title='Toca para ver su movimiento'
 function animate(time){
  if(!panel.open||!model.isConnected)return
  const t=reducedMotion.matches?0:(time-start)/1000
  c.clearRect(0,0,640,360);c.save();c.translate(320,192+9*Math.sin(t*3));c.rotate(.09*Math.sin(t*2+id))
  const elapsed=(time-action)/1000
  let expression=greeting(id,t)
  if(!reducedMotion.matches&&elapsed>=0&&elapsed<1.1){
   const f=elapsed/1.1,pulse=Math.sin(Math.PI*f)
   const phase=f*f*(3-2*f),side=id%2?1:-1
   // Five families of movement, with a different rhythm for each companion.
   if(trick){
    expression={blink:f<.45?Math.sin(f*Math.PI/.45):0,hop:pulse,side,both:trick===3,kiss:trick===2}
    if(trick===2)stamp(c,'♥',95+100*f,25-130*f,pulse*52,'#ff87b3')
    if(trick===3){c.translate(0,-27*pulse);c.scale(1-.13*pulse,1-.10*pulse)}
   }
   if((trick===1||!trick&&[0,4].includes(Math.floor(id/4)))&&rank>=3)c.scale(1-.34*pulse,1-.34*pulse)
   switch(trick===1?0:trick===2?3:trick===3?1:Math.floor(id/4)){
    case 0:c.rotate(side*phase*2*Math.PI);break
    case 1:c.translate(48*pulse*Math.sin(f*6.28),-19*Math.abs(Math.sin(f*6.28)));break
    case 2:c.translate(68*Math.sin(f*6.28),-12*pulse);c.rotate(.32*Math.cos(f*6.28)*pulse);break
    case 3:c.translate(32*Math.sin(f*6.28)*pulse,-16*pulse);c.scale(1+.055*pulse,1+.055*pulse);break
    case 4:c.rotate(-side*phase*Math.PI*2);c.translate(30*pulse,0);break
   }
   for(let j=0;j<12;j++){
    const a=j*Math.PI/6+t,radius=65+phase*93
    stamp(c,motifs[id],radius*Math.cos(a),radius*Math.sin(a),pulse*22,paint)
   }
  }
  sprite(c,0,0,220,false,id,rank,path,finish,expression);c.restore()
  if(!reducedMotion.matches)requestAnimationFrame(animate)
 }
 animate(start)
 const pick=(key,fn)=>panel.querySelectorAll('[data-'+key+']').forEach(el=>el.onclick=()=>{
  fn(+el.dataset[key])
  const active=panel.querySelector('[data-'+key+'="'+el.dataset[key]+'"]')
  if(active)active.focus({preventScroll:true})
 })
 pick('tab',v=>heroPage(id,rank,path,finish,v,false))
 pick('form',v=>heroPage(id,v,path,finish,tab,false))
 pick('path',v=>heroPage(id,Math.max(rank,3),v,finish,tab,false))
 pick('dye',v=>heroPage(id,rank,path,v,tab,false))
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

// Two joints per side. The outer wing trails the shoulder as the membrane folds.
function dragonWing(c,t,tone,path){
 const lift=Math.sin(t*4.3),fold=Math.sin(t*4.3-.85)
 c.save();c.translate(.28,.03);c.rotate(-.27*lift)
 c.scale(.95+.09*fold,1)
 const elbow=-.32-.09*fold,tip=-.42-.16*fold
 const g=c.createLinearGradient(0,.1,.61,-.3)
 g.addColorStop(0,'#11464b');g.addColorStop(.52,tone);g.addColorStop(1,'#fff5b4')
 c.beginPath();c.moveTo(0,.25)
 c.quadraticCurveTo(.09,elbow,.26,elbow)
 c.quadraticCurveTo(.48,tip-.1,.69,tip)
 if(path===1||path===2){
  c.lineTo(.51,-.14);c.lineTo(.63,-.17);c.lineTo(.39,.06);c.lineTo(.44,.07);c.lineTo(.15,.23)
 }else{
  c.quadraticCurveTo(.53,tip+.04,.56,-.02)
  c.quadraticCurveTo(.42,-.07,.38,.14)
  c.quadraticCurveTo(.26,.065,.19,.26)
 }
 c.closePath();c.fillStyle=g;c.fill()
 c.lineJoin='round';c.lineWidth=.039;c.strokeStyle='#190e37';c.stroke()
 c.beginPath();c.moveTo(.01,.08);c.quadraticCurveTo(.12,elbow,.26,elbow)
 c.quadraticCurveTo(.48,tip-.1,.69,tip)
 for(const [x,y] of [[.56,-.02],[.38,.14],[.19,.25]]){
  c.moveTo(.26,elbow);c.quadraticCurveTo(x-.08,y-.17,x,y)
 }
 c.strokeStyle='#154039';c.lineWidth=.032;c.stroke()
 c.strokeStyle=tone;c.lineWidth=.012;c.stroke()
 c.fillStyle='#ffec84';c.beginPath();c.arc(.26,elbow,.034,0,Math.PI*2);c.fill()
 c.restore()
}
// Facial features share a local coordinate system with the head's breathing motion.
function broteFace(c,d,t,tone,gesture){
 c.save();c.scale(d,d)
 const outline='#140e32'
 function shape(path,color,width=.027){
  c.fillStyle=color;c.fill(path)
  if(width){c.strokeStyle=outline;c.lineWidth=width;c.stroke(path)}
 }
 function oval(x,y,w,h,color,line=0){
  const p=new Path2D();p.ellipse(x,y,w,h,0,0,Math.PI*2);shape(p,color,line)
 }
 const skin=c.createRadialGradient(-.12,-.22,.025,0,0,.46)
 skin.addColorStop(0,'#bbff65');skin.addColorStop(.56,'#5cbd39');skin.addColorStop(1,'#125642')
 const blink=reducedMotion.matches?1:Math.max(.06,Math.min(1,Math.abs((t+1.6)%3.8-1.9)*11))
 for(const side of [-1,1]){
  c.save();c.scale(side,1)
  shape(new Path2D('M.25 -.11 Q.42 -.28 .56 -.18 Q.44 -.12 .43 .05 L.28 .09Z'),skin)
  shape(new Path2D('M.32 -.08 Q.4 -.17 .47 -.16 L.36 .01Z'),'#ffca91',.012)
  c.restore()
 }
 oval(0,0,.37,.38,skin,.035)
 oval(0,.22,.245,.15,'#ffec9b',.015)
 for(const side of [-1,1]){
  c.save();c.scale(side,1)
  const horn=c.createLinearGradient(.08,0,.34,0)
  horn.addColorStop(0,'#a45b25');horn.addColorStop(.48,'#ffca65');horn.addColorStop(1,'#fffdd3')
  shape(new Path2D('M.09 -.30 Q.28 -.37 .28 -.57 Q.42 -.36 .22 -.20 Q.12 -.20 .09 -.30'),horn)
  shape(new Path2D('M.19 -.36 L.31 -.31 M.25 -.435 L.326 -.414'),'transparent',.013)
  for(const [x,y] of [[.08,-.21],[.16,-.18],[.28,.10],[.24,.15],[.29,.19]]){
   c.save();c.translate(x,y)
   shape(new Path2D('M-.034 -.02 Q0 -.048 .034 -.02 L0 .03Z'),'#abf863',.008);c.restore()
  }
  c.save();c.translate(.154,-.035);c.scale(1,gesture&&(gesture.both||gesture.side===side)?Math.max(.05,1-gesture.blink):blink)
  oval(0,0,.102,.127,'#fffad1',.026)
  oval(-.014,.005,.085,.112,'#c98317')
  oval(-.022,-.012,.07,.092,outline)
  oval(-.044,-.061,.031,.033,'white');oval(.016,.022,.015,.015,'#fff9c1')
  c.restore()
  oval(.066,.112,.02,.012,'#183929')
  c.restore()
 }
 shape(new Path2D('M0 -.16 L-.072 -.30 L0 -.45 L.072 -.30Z'),tone,.018)
 shape(new Path2D('M0 -.19 L-.04 -.30 L0 -.40Z'),'#fffdd5',0)
 c.save();c.translate(0,.18)
 const smile=gesture?.hop||0
 c.scale(gesture?.kiss?1-.56*smile:1,1+.32*smile*Math.sin(5*smile))
 c.translate(0,-.18)
 shape(new Path2D('M-.13 .178 Q0 .215 .13 .178 Q.018 .39 -.13 .178Z'),'#722440',.021)
 oval(0,.246,.059,.026,'#ff8294')
 c.restore()
 c.restore()
}
