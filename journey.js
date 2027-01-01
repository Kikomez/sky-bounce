'use strict'
// Separate campaign state. No campaign tape, scores or powers enter competitive modes.
const realms=[
 ['Bosque encantado',2,'Roble colosal','#90ffab',13],
 ['Reino submarino',1,'Reina de las mareas','#5aefff',8],
 ['Volcán',3,'Corazón de magma','#ff9042',14],
 ['Ciudad eléctrica',4,'Centinela de neón','#ef94ff',10],
 ['Templo celestial',5,'Guardián del sol','#ffe472',19]
]
const powers=[
 ['Tiempo','Detén la pelota y los ataques 2 s. Puedes mover la base.'],
 ['Rescate','Activa un escudo para salvar la próxima caída.'],
 ['Doble','Duplica puntos y daño durante 8 s.'],
 ['Espejo','Crea otra base que se mueve en sentido contrario durante 10 s.']
]
const campaign=profile.expedition??={cleared:0,stats:{}}
const powerBtn=document.createElement('button')
powerBtn.id='cast';powerBtn.hidden=true;powerBtn.onclick=castSpell
document.body.append(powerBtn)
function mission(index){
 const zone=Math.floor(index/3),type=index%3
 const quota=[6+zone*4,15+zone*10,8+zone*4][type]
 const [name,sky,boss,color,hero]=realms[zone]
 return {index,zone,type,quota,name,sky,boss,color,hero,
  task:[quota+' rebotes',quota+' puntos',boss+' · '+quota+' PV'][type]}
}
function journeyMap(){
 const cards=realms.map(([name,sky,boss,color],j)=>{
  const background=art[sky]+'.webp'
  return '<article class="realm" style="--tone:'+color+';background-image:linear-gradient(90deg,#0d083be8,#170c41a6),url('+background+')"><b>'+name+'</b><nav>'+
   [0,1,2].map(n=>{
    const i=3*j+n
    return '<button data-quest="'+i+'" '+(i>campaign.cleared?'disabled':'')+'>'+(i<campaign.cleared?'✓ ':i===campaign.cleared?'▶ ':'')+(n===2?'Jefe':i+1)+'</button>'
   }).join('')+'</nav><small>'+boss+'</small></article>'
 }).join('')
 modal('AVENTURA · '+campaign.cleared+'/15','<small>Campaña individual · Sin ranking</small>'+cards,[['ÁLBUM',album],['MENÚ',home]])
 for(const el of panel.querySelectorAll('[data-quest]'))el.onclick=()=>brief(+el.dataset.quest)
 const active=panel.querySelector('[data-quest="'+Math.min(14,campaign.cleared)+'"]')
 if(active&&campaign.cleared>=6)panel.querySelector('section').scrollTop=active.closest('article').offsetTop-panel.querySelector('section').offsetTop-26
}
function brief(index){
 if(index>campaign.cleared)return
 const q=mission(index),power=powers[profile.skin%4]
 const rules=q.type===2?'Cada devolución impacta en el jefe. Un perfecto quita 2 PV. Aparta la base de las marcas rojas antes del impacto. Tienes dos corazones.':'Mantén la pelota en juego hasta lograr el objetivo.'
 modal(q.name.toUpperCase(),'<article class="brief">'+(q.type===2?'<canvas id="enemy" width="640" height="448"></canvas>':avatar(profile.skin))+'<strong>'+q.task+'</strong><p>'+rules+'</p><b>'+names[profile.skin]+' · '+power[0]+'</b><p>'+power[1]+' Toca el poder o pulsa Espacio. Recarga con 6 rebotes.</p><small>'+(index===campaign.cleared?'Premio · '+(q.type===2?'100 monedas y 3 ◆':'30 monedas'):'Nivel completado · Entrenamiento')+'</small></article>',[['JUGAR',()=>launch(index)],['MAPA',journeyMap]])
 paintHeroes(panel)
 const portrait=$('enemy')
 if(portrait){
  const c=portrait.getContext('2d')
  function idle(ms){
   if(!portrait.isConnected||!panel.open)return
   c.clearRect(0,0,640,448);q.age=ms*.06;guardian(c,q,320,228,380)
   if(!reducedMotion.matches)requestAnimationFrame(idle)
  }
  idle(0)
 }
}
function launch(index){
 if(index>campaign.cleared||index<0||index>=15)return
 const q=mission(index)
 run=createRun(7,Math.floor(random()*4294967296))
 run.quest=Object.assign(q,{power:profile.skin%4,charge:6,freeze:0,timer:0,hp:q.quota,lives:2,age:0,strikes:[],next:180,flash:0})
 run.previous=Infinity;input=.5;acc=until=0;tape=msg='';particles=[]
 world(q.sky);mode('play');showGoals(run);missionHud(run)
 soundtrack.cue('start')
}
function castSpell(){
 const r=run,q=r?.quest
 if(state!=='play'||!q||q.charge<6||q.timer||q.freeze||$('mixer').open)return
 if(q.power===1&&r.shield)return
 q.charge=0
 if(q.power===0)q.freeze=120
 if(q.power===1)r.shield=true
 if(q.power===2)q.timer=480
 if(q.power===3)q.timer=600
 soundtrack.cue('item',r);missionHud(r)
}
function missionHud(r){
 const q=r.quest
 const counter=q.freeze||q.timer
 powerBtn.disabled=!!counter||q.charge<6||q.power===1&&r.shield
 powerBtn.textContent=powers[q.power][0]+' '+(counter?Math.ceil(counter/60)+' s':q.charge<6?q.charge+'/6':powerBtn.disabled?'✓':'✦')
 $('score').textContent=r.points
 $('hint').textContent=q.type===2?q.boss+' · '+q.hp+' PV · '+'♥'.repeat(q.lives):
  (q.type?r.points:r.hits)+' / '+q.task
 $('bonus').textContent=q.freeze?'Tiempo detenido':q.flash>0?'¡Impacto!':r.tick<until?msg:''
}
function missionTick(r,n){
 const q=r.quest
 if(q.freeze){
  q.freeze--;r.p=Math.min(1-r.width/2,Math.max(r.width/2,n/255))
  missionHud(r);return
 }
 q.age++
 const mirror=q.power===3&&q.timer>0
 const b=r.balls[0],primary=Math.min(1-r.width/2,Math.max(r.width/2,n/255))
 // Only transfer control to the reflected paddle for the collision frame.
 const catchMirror=mirror&&b.vy>0&&b.y>.70&&Math.abs(b.x-primary)>Math.abs(b.x-(1-primary))
 advance(r,catchMirror?255-n:n,(type,ball,gain)=>{
  if(type==='hit'||type==='perfect'){
   q.charge=Math.min(6,q.charge+1)
   const twice=q.timer&&q.power===2
   if(twice){r.points+=gain;gain*=2}
   if(q.type===2){
    q.hp=Math.max(0,q.hp-(type==='perfect'?2:1)*(twice?2:1))
    q.flash=12;q.source=ball.x
   }
  }
  effect(type,ball,gain)
 })
 if(catchMirror)r.p=primary
 if(q.timer)q.timer--
 if(q.flash)q.flash--
 if(q.type===2&&q.hp){
  if(q.age>=q.next){
   const lane=q.zone===0 ? .12+.76*random():q.zone===1 ? .5+.34*Math.sin(q.age/100):r.p
   q.strikes.push({x:lane,start:q.age})
   if(q.zone>=3)q.strikes.push({x:lane<.5?lane+.4:lane-.4,start:q.age})
   if(q.zone===4)q.strikes.push({x:Math.min(.88,Math.max(.12,1-lane)),start:q.age+35})
   q.next=q.age+220-24*q.zone
  }
  q.strikes=q.strikes.filter(s=>{
   if(q.age-s.start<95-q.zone*7)return true
   if(Math.abs(r.p-s.x)<.11){
    if(r.shield)r.shield=false
    else q.lives=Math.max(0,q.lives-1)
    msg='¡Cuidado con la marca roja!';until=r.tick+42;soundtrack.cue('lose')
   }
   return false
  })
 }
 const won=q.type===2?!q.hp:(q.type?r.points:r.hits)>=q.quota
 if(won||r.over||!q.lives)return finishQuest(r,won)
 for(const ball of r.balls){
  ball.trail??=[];ball.trail.push({x:ball.x,y:ball.y});if(ball.trail.length>12)ball.trail.shift()
 }
 for(const a of particles){a.life-=1/60;a.x+=a.vx/60;a.y+=a.vy/60;a.vy+=.03}
 particles=particles.filter(a=>a.life>0)
 soundtrack.intensity(r);missionHud(r)
}
function finishQuest(r,won){
 if(state!=='play'||r!==run)return
 mode('end')
 const q=r.quest,id=profile.skin,first=won&&q.index===campaign.cleared
 const stat=campaign.stats[id]??=[0,0]
 stat[0]++;if(won)stat[1]++
 const prize=first?(q.type===2?100:30):0
 if(first){campaign.cleared++;profile.coins+=prize;if(q.type===2)profile.shards+=3}
 const evolved=earnHits(id,r.hits)
 profile.xp+=r.points;save()
 soundtrack.cue(won?'fanfare':'lose')
 const actions=[]
 if(won&&q.index<14)actions.push(['SIGUIENTE',()=>brief(q.index+1)])
 else actions.push(['REPETIR',()=>launch(q.index)])
 actions.push(['MAPA',journeyMap],['MENÚ',home])
 modal(won?q.index===14?'¡CIELOS LIBRES!':'¡NIVEL SUPERADO!':'OTRO INTENTO',q.name+' · '+(q.index+1)+' / 15<p>'+r.hits+' rebotes · +'+r.points+' XP</p>'+
  (first?'+'+prize+' monedas'+(q.type===2?' · +3 ◆':''):won?'Ya recogiste esta recompensa':q.type===2?'Al jefe le quedaban '+q.hp+' PV':q.task)+progressCard(id,evolved),actions)
}
function drawQuest(c,r){
 const q=r.quest
 c.save()
 if(q.power===3&&q.timer){
  c.globalAlpha=.72;pad(L+(1-r.p)*A,.79*H+.023*A,r.width*A);c.globalAlpha=1
 }
 if(q.type===2){
  const x=L+A*(.5+.28*Math.sin(q.age/65)),y=.265*H,size=Math.min(.14*A,.096*H)
  c.fillStyle='#160b42';c.fillRect(x-size,y-size*.85,size*2,6)
  c.fillStyle=q.color;c.fillRect(x-size,y-size*.85,size*2*q.hp/q.quota,6)
  if(q.flash&&!reducedMotion.matches){
   c.globalAlpha=q.flash/12;c.strokeStyle=q.color;c.lineWidth=3
   c.beginPath();c.moveTo(L+q.source*A,.79*H);c.lineTo(x,y);c.stroke();c.globalAlpha=1
  }
  guardian(c,q,x,y,size)
  for(const s of q.strikes){
   if(s.start>q.age)continue
   const f=(q.age-s.start)/(95-q.zone*7),lane=L+s.x*A
   c.fillStyle='#ff446632';c.fillRect(lane-.11*A,.31*H,.22*A,.5*H)
   c.fillStyle='#ff4667';c.fillRect(lane-.11*A,.78*H,.22*A,5)
   const px=x+(lane-x)*f,py=H*(.31+.47*f)
   c.strokeStyle='#fff';c.lineWidth=1.5;c.beginPath();c.moveTo(px,py+10);c.lineTo(px-9,py-6);c.lineTo(px+9,py-6);c.closePath();c.fill();c.stroke()
  }
 }
 c.restore()
}

// Vector portraits use the same local coordinates at every display density.
const guardPaths=new Map()
function guardian(c,q,x,y,size){
 const t=reducedMotion.matches?0:q.age/60,z=q.zone
 const palettes=[
  ['#ffd786','#ae6034','#442037','#26b568','#b4ff65'],
  ['#e1fdff','#5199e9','#372479','#2468ad','#59fff5'],
  ['#a87479','#592440','#22132b','#e73524','#ffcd37'],
  ['#e6ceff','#8261be','#191546','#a235fb','#54ffff'],
  ['#fff8c4','#f6992d','#743451','#ffcf4c','#fff9aa']
 ]
 const [light,mid,shadow,accent,glint]=palettes[z],ink='#130b31'
 c.save();c.translate(x,y+size*.025*Math.sin(t*3));c.scale(size/120,size/120)
 c.lineJoin='round';c.lineCap='round'
 const shade=(a,b,d)=>{
  const g=c.createLinearGradient(-18,-45,15,48)
  g.addColorStop(0,a);g.addColorStop(.52,b);g.addColorStop(1,d);return g
 }
 const shell=shade(light,mid,shadow),trim=shade(glint,accent,shadow)
 function path(s,fill,edge=ink,width=3){
  if(!guardPaths.has(s))guardPaths.set(s,new Path2D(s))
  const p=guardPaths.get(s)
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke(p)}
 }
 function gem(x,y,r,color,outline=ink){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()
  if(outline){c.strokeStyle=outline;c.lineWidth=2;c.stroke()}
 }
 function pair(draw){
  for(const side of [-1,1]){c.save();c.scale(side,1);draw();c.restore()}
 }
 if(z===4){
  c.save();c.rotate(t*.33)
  for(let i=0;i<12;i++){
   c.rotate(Math.PI/6)
   path('M-7 -40 L0 -64 L7 -40Z',i%2?light:mid,shadow,2)
  }
  gem(0,0,47,shadow,glint);gem(0,0,42,mid,ink);c.restore()
 }
 pair(()=>{
  c.save();c.translate(35,0);c.rotate(Math.sin(3*t+z)*.12)
  if(z===0){
   path('M-7 28 Q27 18 23 -6 L12 -31 L26 -25 L34 -11 L48 -24 L45 -6 L35 4 Q34 27 9 38Z',shell)
   path('M16 -25 Q8 -51 38 -40 Q37 -21 16 -25 M32 -18 Q37 -38 56 -33 Q52 -15 32 -18',trim)
   path('M14 26 Q35 5 23 -14',null,light,2)
  }else if(z===1){
   path('M-11 -18 Q18 -23 48 -46 Q49 -21 31 -12 Q52 -9 46 3 Q27 12 16 7 Q37 22 17 32 L-4 18Z',trim)
   path('M0 0 L40 -34 M5 -2 L39 -3 M2 4 L18 22',null,glint,2)
   for(let i=0;i<2;i++){
    c.save();c.translate(-15+i*14,23);c.rotate(.19*Math.sin(t*3+i))
    path('M-4 -1 C-15 33 32 47 30 18 Q18 37 7 -3Z',shell)
    gem(6,22,3,glint,null);c.restore()
   }
  }else if(z===2){
   path('M-15 17 L3 -14 L4 -40 L21 -27 L30 -49 L38 -9 L22 16 L29 23 L4 35Z',trim)
   path('M-21 -23 Q17 -27 29 -59 Q37 -12 7 -1Z',shade('#ffed84','#fd6b16','#922138'))
   path('M7 -30 L19 -18 M16 -38 L26 -29',null,shadow)
  }else if(z===3){
   path('M0 -12 L39 -45 L28 -16 L50 -22 L12 23 L22 -6 L0 1Z',glint,accent,4)
   path('M-6 -22 L10 -25 L21 -13 L21 14 L7 25 L-9 22Z',shell)
   path('M10 -12 V12',null,glint,5)
  }else{
   for(let i=0;i<3;i++){
    c.save();c.rotate(i*.37)
    path('M-9 -4 Q12 -27 50 -43 Q44 -14 14 0 L24 0 Q11 9 -9 8Z',shell)
    path('M-2 0 L37 -29',null,light,2);c.restore()
   }
  }
  c.restore()
 })
 if(z===0){
  path('M-39 -24 L39 -24 L35 15 L43 33 L25 29 L19 45 L9 39 L0 55 L-12 38 L-25 43 L-26 27 L-44 32 L-35 12Z',shell)
  pair(()=>{
   path('M11 22 L16 32 L19 20 M26 14 L29 24 M29 -17 L23 -7',null,shadow,3)
   path('M0 -29 Q17 -62 52 -43 L42 -39 Q65 -33 57 -13 Q36 -7 18 -16 L3 -6Z',trim)
   path('M16 -28 Q28 -40 39 -36',null,glint,3)
  })
  path('M0 -12 Q-24 -35 0 -60 Q24 -35 0 -12Z',trim)
  path('M0 -18 V-47',null,light,2)
 }else if(z===1){
  path('M-36 18 Q-60 -27 0 -39 Q60 -27 36 18 Q0 62 -36 18Z',shell)
  path('M-39 -4 L-48 -45 L-20 -29 L0 -62 L20 -29 L48 -45 L39 -4 L0 -14Z',shade('#fff599','#ffba36','#81368a'))
  pair(()=>{gem(31,-22,5,glint);gem(38,16,6,light);gem(40,28,4,glint)})
 }else if(z===2){
  path('M0 -53 L15 -38 L34 -41 L44 -8 L34 27 L13 48 L-13 48 L-34 27 L-44 -8 L-34 -41 L-15 -38Z',shell)
  pair(()=>{
   path('M39 -17 L21 -27 L12 -18 L0 -24 M36 9 L19 14 L24 28 L9 41',null,accent,7)
   path('M39 -17 L21 -27 L12 -18 L0 -24 M36 9 L19 14 L24 28 L9 41',null,glint,2)
  })
 }else if(z===3){
  path('M-23 -31 L-31 -53 M23 -31 L31 -53',null,glint,4)
  pair(()=>gem(31,-53,5,accent))
  path('M-46 -14 L-32 -36 L0 -43 L32 -36 L46 -14 L42 23 L23 39 L-23 39 L-42 23Z',shell)
  path('M-36 -14 L-19 -22 L19 -22 L36 -14 V12 L26 19 H-26 L-36 12Z',ink,glint,2)
  path('M-13 30 H13',null,glint,3)
 }else{
  path('M0 -46 L41 -22 L29 23 L0 51 L-29 23 L-41 -22Z',shell)
  pair(()=>path('M0 -24 L34 -22 L24 7 L0 31Z','#56356e'))
  path('M0 -19 L9 8 L0 34 L-9 8Z',light)
 }
 const pulse=q.flash&&!reducedMotion.matches?'#fff':glint
 path('M0 -39 L9 -25 L0 -12 L-9 -25Z',pulse,ink,2)
 path('M0 -35 L-5 -25 L0 -20Z','#fff',null)
 pair(()=>{
  c.translate(0,2);c.scale(1,.95+.05*Math.sin(t*3))
  path('M5 -4 L33 -13 Q26 16 9 8Z',ink)
  path('M10 -2 L27 -7 Q21 7 12 5Z',pulse,null)
  gem(17,0,2,'#fff',null)
 })
 if(z!==4){
  c.save();c.translate(0,19+1.6*Math.sin(t*4))
  path('M-14 -1 Q0 -7 14 -1 L8 9 L0 6 L-8 9Z',ink)
  path('M-10 -1 L-6 5 L-4 -2 M10 -1 L6 5 L4 -2',light,null)
  c.restore()
 }
 c.restore()
}
