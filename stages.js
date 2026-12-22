'use strict'
// Names and scenery for the stages that physics.js runs from rebound 36.
const stageInfo=[
 ['Viento','#8ff3ff'],['Luna','#c9b8ff'],['Estrellas','#ffe046'],['Base cambiante','#ff88e7'],['Turbo ×2','#ff7a3c']
]
const stageName=stage=>stageInfo[stage.kind][0]+(stage.kind?'':stage.wind>0?' →':' ←')
const stageNote=r=>stageName(r.stage)+' · '+(r.stage.end-r.hits)+(r.stage.end-r.hits===1?' rebote':' rebotes')
const goalNames=['Perfectos','Rebotes','Objetos','Seguidos','Fuego','Etapas','Estrellas']
const goalsDone=r=>r.goals.filter(g=>g.done).length
function showGoals(r){
 if(r.duo&&r.rules>=47)return frenzyGoals(r)
 const box=$('goals'),dare=r.dare
 const parts=!r.goals?[]:dare?['Doble o nada · '+dare.have+' de '+dare.need+' perfectos · '+(dare.left===1?'queda 1':'quedan '+dare.left)]:
  r.goals.map(g=>g.done?'✓ '+goalNames[g.kind]:goalNames[g.kind]+' '+g.have+'/'+g.need)
 const key=parts.join('|')
 if(box.dataset.key===key)return
 box.dataset.key=key
 box.replaceChildren(...parts.map((text,i)=>{
  const chip=document.createElement('span')
  chip.textContent=text;chip.className=dare?'dare':r.goals[i].done?'done':''
  return chip
 }))
}
// Notices wait for their turn and never stop the game.
function notify(r,text,ticks=80){(r.notices??=[]).push({text,ticks})}
function currentNotice(r){
 if(r.notice&&r.tick>=r.notice.until)r.notice=null
 const next=!r.notice&&r.notices?.shift()
 if(next)r.notice={text:next.text,until:r.tick+next.ticks}
 return r.notice?.text
}
function goalEffect(type,b,gain,r){
 if(type==='goal'){
  if(goalsDone(r)===3)return true
  notify(r,'✓ '+goalNames[b.kind]+' · '+goalsDone(r)+' de 3');soundtrack.cue('item',r)
 }else if(type==='tier'){notify(r,'¡Nivel '+(r.tier-1)+' completo! +'+gain,110);soundtrack.cue('win',r)}
 else if(type==='dare'){notify(r,'¡Reto! '+r.dare.need+' perfectos en '+r.dare.left,100);soundtrack.cue('hero',r)}
 else if(type==='dareWon'){notify(r,'¡Doble! +'+gain,100);soundtrack.cue('win',r)}
 else if(type==='dareLost')notify(r,'Sin premio · ¡Sigue!')
 else return false
 return true
}
function drawGift(z,r,x,y,w,h){
 if(!r.gift)return
 const cx=x+w*r.gift.x,cy=y+h*r.gift.y,label='★ DOBLE O NADA'
 z.save();z.font='bold 17px Pixel, monospace';z.textAlign='center'
 const size=z.measureText(label).width+18
 z.shadowColor='#ffd23a';z.shadowBlur=16;z.fillStyle='#6b3300';z.fillRect(cx-size/2-2,cy-16,size+4,32)
 z.shadowBlur=0;z.fillStyle='#ffd23a';z.fillRect(cx-size/2,cy-14,size,28)
 z.fillStyle='#fff4b0';z.fillRect(cx-size/2,cy-14,size,4)
 z.fillStyle='#3a1500';z.fillText(label,cx,cy+6);z.restore()
}
function stageSummary(r){
 if(!r.stages)return ''
 const left=(r.stage?.end??firstStageAt)-r.hits,gap=left+(left===1?' rebote':' rebotes')
 const goals=r.goals?'<br>Objetivos · Nivel '+r.tier+', '+goalsDone(r)+' de 3':''
 if(!r.stage)return 'A '+gap+' de la primera etapa'+goals
 const number=r.lap*5+5-r.queue.length
 return 'Etapa '+number+' · Caíste en '+stageInfo[r.stage.kind][0]+'<br>A '+gap+' de '+(r.queue.length?stageInfo[r.queue[0]][0]:'otra vuelta')+goals
}
function stageBackdrop(z,stage,age,alpha,x,y,w,h){
 const kind=stage.kind,color=stageInfo[kind][1],still=lessMotion.matches
 z.save()
 z.globalAlpha=.1*alpha;z.fillStyle=color;z.fillRect(x,y,w,h)
 z.globalAlpha=.45*alpha
 if(kind===0)for(let i=0;i<14;i++){
  const u=((i*.37+(still?0:age*stage.wind*(.006+i%3*.002)))%1+1)%1
  z.fillRect(x+u*w,y+h*(.16+i*.044),w*(.05+i%4*.02),2)
 }
 if(kind===1){
  z.shadowColor=color;z.shadowBlur=24;z.beginPath();z.arc(x+w*.8,y+h*.3,w*.085,0,Math.PI*2);z.fill()
  z.shadowBlur=0;z.fillStyle='#34246e'
  for(const [a,b,c] of [[-.03,-.02,.018],[.03,.02,.024],[-.01,.045,.012]]){z.beginPath();z.arc(x+w*(.8+a),y+h*.3+w*b,w*c,0,Math.PI*2);z.fill()}
 }
 if(kind===4)for(let i=0;i<12;i++){
  const u=(i*.29+(still?0:age*.022))%1
  z.fillRect(x+w*((i*.618)%1),y+h*(.14+.62*u),2,h*.05)
 }
 z.restore()
}
function drawStage(z,r,x,y,w,h){
 const stage=r.stage
 if(!stage)return
 const {kind,star}=stage,color=stageInfo[kind][1],age=r.tick-stage.at,still=lessMotion.matches
 const f=still?1:Math.min(1,age/40),mix=f*f*(3-2*f)
 // Only scenery fades. Collectible stars always follow the current stage.
 if(r.previousStage&&mix<1)stageBackdrop(z,r.previousStage,r.tick-r.previousStage.at,1-mix,x,y,w,h)
 stageBackdrop(z,stage,age,mix,x,y,w,h)
 z.save()
 if(star){
  const size=w*.05*(still?1:1+.12*Math.sin(age*.12)),cx=x+w*star.x,cy=y+h*star.y
  z.fillStyle=color;z.strokeStyle='#5a2a00';z.lineWidth=3;z.shadowColor=color;z.shadowBlur=14
  z.beginPath()
  for(let i=0;i<10;i++){
   const a=i*Math.PI/5-Math.PI/2,d=i%2?size*.48:size
   z.lineTo(cx+Math.cos(a)*d,cy+Math.sin(a)*d)
  }
  z.closePath();z.fill();z.shadowBlur=0;z.stroke()
 }
 z.restore()
}
