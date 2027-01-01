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
 modal(q.name.toUpperCase(),'<article class="brief">'+(q.type===2?'<canvas id="enemy" width="220" height="160"></canvas>':avatar(profile.skin))+'<strong>'+q.task+'</strong><p>'+rules+'</p><b>'+names[profile.skin]+' · '+power[0]+'</b><p>'+power[1]+' Toca el poder o pulsa Espacio. Recarga con 6 rebotes.</p><small>'+(index===campaign.cleared?'Premio · '+(q.type===2?'100 monedas y 3 ◆':'30 monedas'):'Nivel completado · Entrenamiento')+'</small></article>',[['JUGAR',()=>launch(index)],['MAPA',journeyMap]])
 paintHeroes(panel)
 if($('enemy'))guardian($('enemy').getContext('2d'),{...q,age:0},110,80,130)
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

// Bilateral pixel masks. The arms, jaw and eyes move independently of the face.
const guardians=[
 ['...g...','..ggg..','.gglgg.','gggggll','gglblbb','.bbdbbb','..bblbb','..bbbbb','..bblbb','.bbb..b'],
 ['...l..l','...glgg','..glggg','..gglgg','.gggggg','.gbbbbb','.bbbbbb','.blbblb','..bgggg','..g...g'],
 ['......l','...l.gg','..gggll','l.ggggb','ggbbgbb','.bbbgbb','..bbbbb','..bbgbb','...bglb','....bbg'],
 ['..l....','..b..l.','..bbbbb','.bggglg','gbbbbbb','gbbbbbb','.bbbbbb','..bgblb','...bbbb','....glg'],
 ['...l..l','...glgg','l..gggg','.ggblbb','.gbbgbb','ggbbbbb','.gbbbbb','.gbbgbb','..bblbg','...glg.']
]
function guardian(c,q,x,y,size){
 const t=reducedMotion.matches?0:q.age/60,z=q.zone
 const tones={g:q.color,l:'#fff9bf',b:['#834626','#403a99','#7d1b32','#383380','#a66720'][z],d:'#221744'}
 c.save();c.translate(x,y);c.scale(size/12,size/12);c.translate(0,-5)
 const box=(x,y,w,h,tint)=>{c.fillStyle=tint;c.fillRect(x,y,w,h)}
 for(const sign of [-1,1]){
  c.save();c.scale(sign,1)
  c.save();c.translate(5,5);c.rotate(Math.sin(4*t+z)*.23)
  if(z===1){
   for(let i=0;i<6;i++)box(1+Math.sin(t*5+i*.8),i,1.6,1.15,i%2?tones.g:tones.b)
  }else if(z===3){
   box(1,-2,2,6,tones.b);box(2,-1,1,4,tones.g);box(1,1,1,1,tones.l)
  }else{
   for(let i=0;i<3;i++)box(i,-i,2,2,z===0?tones.b:tones.g)
   box(2,-3,2,2,tones.g);box(3,-3,1,1,tones.l)
  }
  c.restore()
  guardians[z].forEach((row,j)=>{
   for(let i=0;i<7;i++)if(row[i]!=='.')box(6-i,j,1.03,1.03,tones[row[i]])
  })
  box(1,5,3,2,tones.d);box(2,5,2,1.4,q.flash?'#fff':'#ff5169')
  box(1,6,1,.65,tones.l);box(0,8+Math.sin(5*t)*.2,1.6,.8,tones.d)
  box(1,8,.6,.7,tones.l)
  c.restore()
 }
 c.restore()
}
