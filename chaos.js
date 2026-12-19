'use strict'
const hazardNames=['Bumper','Cristal','Planeta','Portales']
const hazardColors=['#fc74ff','#74fffb','#ffbd51','#7eff92']
function drawChaos(z,r,x,y,w,h,mini=false,watch=false,style=profile.chaosSkin){
 if(!r.chaos)return
 const o=r.hazard,t=r.tick
 z.save()
 const scale=Math.min(w/375,h/660)
 z.textAlign='center'
 z.font=Math.max(11,21*scale)+'px Pixel,monospace'
 z.lineWidth=3
 function label(str,fy,color){
  if(mini)return
  z.strokeStyle='#130837';z.strokeText(str,x+w/2,y+fy*h)
  z.fillStyle=color;z.fillText(str,x+w/2,y+fy*h)
 }
 if(r.mode===1&&!watch&&!mini){
  const u=w*.047
  for(let i=0;i<4;i++){
   z.fillStyle=i<r.charge?'#ffe046':'#564385'
   z.fillRect(x+w/2+(i-2)*u,y+h*.145,u*.9,Math.max(3,6*scale))
  }
  const wait=Math.ceil((r.readyAt-t)/60)
  label(t-r.sent<70?'¡ATAQUE ENVIADO!':t>1609?'ÚLTIMOS SEGUNDOS':wait>0?'Recarga · '+wait+' s':'Carga de ataque',.19,'#ffec78')
 }
 if(t-r.reward<55)label(t-r.blocked<55?(r.mode===1?'¡Contraataque! +3':'¡Neutralizado! +3'):'¡Superado! +3',.48,'#83ffe4')
 if(o){
  const color=style?['','#ffbf42','#6adfff','#ccff42','#ff437a'][style]:hazardColors[o.kind],warning=t<o.at
  const size=Math.min(.072*w,.043*h)
  const left=warning?o.at-t:o.end-t
  if(!watch)label((warning?'¡Atención! ':'')+hazardNames[o.kind]+' · '+Math.ceil(left/60)+' s'+(o.defense?' · '+o.defense+'/3':''),.4,warning?'#fff885':color)
  for(const cx of o.kind===3?[o.x,1-o.x]:[o.x]){
   z.save()
   z.translate(x+w*cx,y+h*o.y);z.scale(size/24,size/24)
   z.shadowColor=color;z.shadowBlur=mini?0:10
   z.strokeStyle=color;z.fillStyle='#160c49';z.lineWidth=3
   function ring(radius,start=0,end=Math.PI*2){
    z.beginPath();z.arc(0,0,radius,start,end);z.stroke()
   }
   if(warning||!o.armed){
    z.rotate(t*.04);z.setLineDash([6,6]);ring(20+3*Math.sin(t*.16))
    z.setLineDash([]);z.rotate(-t*.04)
    z.fillStyle='#fff48e';z.fillRect(-3,-12,6,14);z.fillRect(-3,6,6,5)
   }else{
    z.beginPath();z.arc(0,0,20,0,Math.PI*2);z.fill()
    if(o.kind===0){
     z.rotate(t*.025);z.lineWidth=6;ring(19);z.strokeStyle='#fff';z.lineWidth=2;ring(12)
     z.fillStyle=color
     for(let i=0;i<4;i++){z.fillRect(-3,-23,6,8);z.rotate(Math.PI/2)}
     z.fillRect(-5,-5,10,10)
    }else if(o.kind===1){
     z.beginPath();z.moveTo(0,-24);z.lineTo(19,-4);z.lineTo(0,23);z.lineTo(-19,-4);z.closePath()
     z.fillStyle='#3774d4';z.fill();z.stroke()
     z.fillStyle='#cfffff';z.beginPath();z.moveTo(0,-22);z.lineTo(0,17);z.lineTo(-12,-4);z.fill()
     z.fillStyle=color;z.fillRect(-16,-5,32,3)
    }else if(o.kind===2){
     z.rotate(-.43);z.fillStyle='#ed6b34';z.beginPath();z.arc(0,0,17,0,Math.PI*2);z.fill()
     ring(17);z.fillStyle='#ffec87';z.fillRect(-7,-12,8,4)
     z.beginPath();z.ellipse(0,0,26,6,0,0,Math.PI);z.stroke()
    }else{
     z.rotate((cx<.5?1:-1)*t*.07)
     for(let i=0;i<3;i++){ring(19,0,1.65);ring(12,.6,2.2);z.rotate(2*Math.PI/3)}
     z.strokeStyle='white';ring(5)
    }
   }
   if(style&&o.armed&&!warning){
    z.shadowBlur=0;z.fillStyle=color
    for(let i=0;i<style+3;i++){z.rotate(2*Math.PI/(style+3));z.fillRect(-2,-28,4,5)}
   }
   z.restore()
  }
 }
 z.restore()
}
