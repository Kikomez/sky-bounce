'use strict'
const duoColors=['#60ffff','#ff88e7','#acff58','#ff974c','#c9a1ff']
const waveNames={gold:'Dorada ×3',rush:'Ráfaga de cuatro',fusion:'Fusión',turbo:'Turbo',target:'Diana +10',rainbow:'Arcoíris +8',double:'Frenesí ×2'}
function frenzyEffect(type,b,gain,r){
 if(!r.duo||r.rules<47)return false
 if(type==='wave')notify(r,waveNames[b.kind],50)
 else if(type==='promote')notify(r,'¡'+gain+' pelotas!',72)
 else if(type==='bullseye'||type==='spectrum')notify(r,(type==='bullseye'?'¡Diana!':'¡Arcoíris!')+' +'+gain,56)
 else return false
 soundtrack.cue(type==='promote'?'win':'milestone',r)
 return true
}
function frenzyGoals(r){
 const n=r.capacity||2,parts=[r.hits+' rebotes',r.perfects+' perfectos']
 if(n<3)parts.push(r.hits<10?'Dorada · 10':'3 bolas · 20')
 else if(n===3&&r.hits<45)parts.push(r.hits<30?'Arcoíris · 30':'Ráfaga · 45')
 else if(n<5){
  const [hits,perfects,limit]=n===3?[75,18,115]:[150,45,220]
  parts[0]=r.hits+'/'+(r.hits<hits?hits:limit)+' reb.'
  parts[1]=r.perfects+'/'+perfects+' perf.'
  parts.push((r.hits<hits?'Ambos':'Uno')+' → '+(n+1)+' bolas')
 }else parts.push('★ '+r.maxCombo+' seguidos')
 const box=$('goals'),key=parts.join('|')
 if(box.dataset.key===key)return
 box.dataset.key=key
 box.replaceChildren(...parts.map(text=>{
  const el=document.createElement('span');el.textContent=text;return el
 }))
}
function frenzyNote(r){
 const w=r.duoEvent
 if(!w)return r.balls.length+' pelotas · '+(r.rescueUsed?'Sin rescate':'1 rescate')
 const left=Math.ceil((w.end-r.tick)/60)
 if(w.kind==='turbo'&&r.tick-w.start<60)return '¡Turbo en 1 s!'
 if(w.kind==='target'&&w.won)return '¡Diana conseguida!'
 if(w.kind==='rainbow')return 'Arcoíris · Faltan '+w.remaining.length
 return waveNames[w.kind]+' · '+left+' s'
}
function drawTarget(c,r){
 const w=r.duoEvent
 if(w?.kind!=='target'||w.won)return
 c.save();c.translate(L+w.x*A,w.y*H);c.scale(A*.06,H*.0375)
 for(let i=4;i>0;i--){
  c.fillStyle=i%2?'#ff426a':'#fff8dd'
  c.beginPath();c.arc(0,0,i/4,0,Math.PI*2);c.fill()
 }
 c.restore()
}
function duoRing(c,r,b){
 const w=r.duoEvent,marked=w?.id===b.number
 const gold=marked&&w.kind==='gold',turbo=marked&&w.kind==='turbo'
 const giant=marked&&w.kind==='fusion'&&w.merged!=null
 const next=nextDuo(r)===b
 const color=gold?'#ffe849':turbo?'#ff5738':duoColors[b.number]
 const size=A*(giant ? .082 : .046),radius=size*.5+A*.008
 c.save();c.translate(L+b.x*A,b.y*H)
 c.strokeStyle=color;c.lineWidth=next?3:1.6
 c.beginPath();c.arc(0,0,radius,0,2*Math.PI);c.stroke()
 if(next){
  c.fillStyle='white';c.beginPath();c.moveTo(-6,radius+4);c.lineTo(6,radius+4);c.lineTo(0,radius+10);c.fill()
 }
 // Outline the mark itself so the sky stays visible around it.
 c.translate(0,-radius-12)
 c.lineJoin='round';c.strokeStyle='#251448';c.lineWidth=3
 if(turbo){
  c.beginPath()
  c.moveTo(-1,-9);c.lineTo(6,-9);c.lineTo(1,-2);c.lineTo(6,-2)
  c.lineTo(-4,10);c.lineTo(-1,2);c.lineTo(-6,2);c.closePath()
  c.stroke();c.fillStyle='#ffea50';c.fill()
 }else{
  const symbol=gold?'×3':w?.remaining?.includes(b.number)?'★':giant?'◆':''
  if(symbol){
   c.font='bold '+Math.min(20,Math.max(14,A*.036))+'px Pixel,monospace'
   c.textAlign='center';c.textBaseline='middle'
   c.strokeText(symbol,0,0);c.fillStyle=color;c.fillText(symbol,0,0)
  }
 }
 c.restore()
 return size
}
