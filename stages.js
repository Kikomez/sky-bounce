'use strict'
// Names and scenery for the stages that physics.js runs from rebound 36.
const stageInfo=[
 ['Viento','#8ff3ff'],['Luna','#c9b8ff'],['Estrellas','#ffe046'],['Base cambiante','#ff88e7'],['Turbo ×2','#ff7a3c']
]
const stageName=stage=>stageInfo[stage.kind][0]+(stage.kind?'':stage.wind>0?' →':' ←')
const stageNote=r=>stageName(r.stage)+' · '+(r.stage.end-r.hits)+(r.stage.end-r.hits===1?' rebote':' rebotes')
function stageSummary(r){
 if(!r.stages)return ''
 const left=(r.stage?.end??firstStageAt)-r.hits,gap=left+(left===1?' rebote':' rebotes')
 if(!r.stage)return 'A '+gap+' de la primera etapa'
 const number=r.lap*5+5-r.queue.length
 return 'Etapa '+number+' · Caíste en '+stageInfo[r.stage.kind][0]+'<br>A '+gap+' de '+(r.queue.length?stageInfo[r.queue[0]][0]:'otra vuelta')
}
function drawStage(z,r,x,y,w,h){
 const stage=r.stage
 if(!stage)return
 const {kind,star}=stage,color=stageInfo[kind][1],age=r.tick-stage.at,still=lessMotion.matches
 z.save()
 z.globalAlpha=.1;z.fillStyle=color;z.fillRect(x,y,w,h)
 z.globalAlpha=Math.min(1,age/40)*.45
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
 z.globalAlpha=1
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
