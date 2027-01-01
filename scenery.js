'use strict'
// Keep the current landscape on screen until its replacement has decoded.
const quietSky=matchMedia('(prefers-reduced-motion: reduce)')
const skyLayers=document.getElementById('skyLayers')
let skyChange=0,visibleSky=0,incoming=null,queued=null,parallax=0
async function landscape(n){
 const change=++skyChange
 queued=null
 if(n===(incoming?.id??visibleSky))return
 const file=n?art[n]+(n===9?'.svg':'.webp'):matchMedia('(max-aspect-ratio:3/4)').matches?'portrait.webp':'sky.webp'
 const pic=new Image()
 pic.src=file
 try{await pic.decode()}catch{if(!pic.naturalWidth)return}
 if(change!==skyChange)return
 const layer=document.createElement('div')
 if(n)layer.style.backgroundImage='linear-gradient(#0b063333,#0b063333),url('+file+')'
 queued={id:n,layer}
}
// Both images inherit the same continuous drift. Keep only the newest pending
// request while a blend finishes, and drive the particles with the same mix.
function blendSky(t){
 if(!incoming&&queued){
  incoming=queued;queued=null
  incoming.start=t
  skyLayers.append(incoming.layer)
 }
 if(!incoming)return
 const f=quietSky.matches?1:Math.min(1,Math.max(0,(t-incoming.start)/1.1))
 incoming.mix=f*f*(3-2*f)
 incoming.layer.style.opacity=incoming.mix
 if(f===1){
  skyLayers.firstElementChild.remove()
  visibleSky=incoming.id
  incoming=null
 }
}
function cloudBank(c,x,y,u,tint){
 c.save();c.translate(x,y);c.scale(u,u)
 const g=c.createLinearGradient(0,-.46,0,.09)
 g.addColorStop(0,tint);g.addColorStop(1,'#9284ed00')
 c.fillStyle=g;c.beginPath();c.moveTo(-1,0)
 c.bezierCurveTo(-.92,-.17,-.76,-.22,-.58,-.2)
 c.bezierCurveTo(-.5,-.51,-.08,-.55,.09,-.24)
 c.bezierCurveTo(.26,-.32,.42,-.19,.47,-.13)
 c.bezierCurveTo(.6,-.16,.83,-.09,1,.04)
 c.lineTo(-1,.09);c.fill();c.restore()
}
function aurora(c,t,w,h,cosmos){
 for(let layer=0;layer<2;layer++){
  const g=c.createLinearGradient(0,0,0,h*.46)
  g.addColorStop(0,'#846fff00');g.addColorStop(.63,layer?'#9d75ff55':cosmos?'#ff8ebc66':'#5cffc985')
  g.addColorStop(1,'#78ddff00')
  c.fillStyle=g;c.beginPath()
  for(let i=0;i<=64;i++){
   const x=i/64,y=.28+layer*.048+.064*Math.sin(x*6+t*.43)+.029*Math.cos(x*13-t*.52+layer)
   c.lineTo(x*w,y*h)
  }
  c.lineTo(w,0);c.lineTo(0,0);c.fill()
 }
}
function shootingStar(c,t,w,h){
 const f=(t+3)%8
 if(f>1.3)return
 const x=w*(1.12-f),y=h*(.04+f*.23),dx=w*.24,dy=h*.055
 const g=c.createLinearGradient(x,y,x+dx,y-dy)
 g.addColorStop(0,'#fff');g.addColorStop(.15,'#8eefff');g.addColorStop(1,'#73bcff00')
 c.fillStyle=g;c.beginPath();c.moveTo(x,y-1.6);c.lineTo(x+dx,y-dy);c.lineTo(x,y+1.6);c.fill()
}
function lightning(c,t,w,h,hot){
 const f=t%14
 if(f>1.05)return
 const x=Math.floor(t/14)%2 ? .14 : .86
 c.save();c.globalAlpha*=Math.sin(f*3)*.74
 c.strokeStyle=hot?'#ffb48e':'#8de1ff';c.lineWidth=1.6
 c.beginPath()
 for(const [a,b] of [[0,0],[-.04,.08],[.012,.12],[-.02,.16],[.02,.16],[-.05,.29]])c.lineTo((x+a)*w,b*h)
 c.moveTo((x+.012)*w,.12*h);c.lineTo((x+.06)*w,.15*h);c.lineTo((x+.04)*w,.2*h)
 c.stroke();c.restore()
}
// Visual state stays outside the simulation and its replay data.
const skyGoals=[100,250,500,1000]
const skyColors=['#65ceff','#37ffdf','#bef64d','#ff733c','#fd57ed','#ffd76c','#86fff7','#ff95be','#af85ff','#ffc45c']
const skyMedals=['#61ffff','#ac92ff','#ff7fbc','#ffdb56']
let skyRun,lastSkyTime=0,skyTier=0,skyCelebration=-10,skyEnergy=0
function skyHalo(c,x,y,rx,ry,color,opacity){
 c.save();c.translate(x,y);c.scale(rx,ry)
 c.globalAlpha*=opacity
 const glow=c.createRadialGradient(0,0,0,0,0,1)
 glow.addColorStop(0,color);glow.addColorStop(.42,color+'77');glow.addColorStop(1,color+'00')
 c.fillStyle=glow;c.fillRect(-1,-1,2,2);c.restore()
}
function skySalute(c,t,w,h){
 const age=t-skyCelebration
 if(!skyTier||age>2.4)return
 const size=Math.min(w,h),hue=skyMedals[skyTier-1]
 c.save()
 for(let side of [-1,1])for(let wave=0;wave<(quality===2?1:skyTier);wave++){
  const f=(age-wave*.32-(side===1 ? .18:0))/1.18
  if(f<0||f>=1)continue
  const x=w/2+side*(w/2-size*(.08+.04*(wave%2))),y=h*(.24+wave*.107)
  const r=size*.147*(1-(1-f)**3)
  c.globalAlpha=Math.sin(Math.PI*f)**.7
  skyHalo(c,x,y,r*1.65,r*1.65,hue,.48)
  for(let i=0;i<16;i+=quality+1){
   const angle=i*Math.PI/8+wave,reach=i%2?r:r*.66
   const dx=Math.cos(angle)*reach,dy=Math.sin(angle)*reach
   const drop=size*.09*f*f
   c.strokeStyle=i%2?hue:'#fff5cc';c.lineWidth=1.6
   c.beginPath();c.moveTo(x+dx*(.6+.4*f),y+dy*(.6+.4*f)+drop*.85)
   c.lineTo(x+dx,y+dy+drop);c.stroke()
   star(x+dx,y+dy+drop,size*.0038,c.strokeStyle)
  }
 }
 c.restore()
}
function skyLighting(c,r,left,width,h){
 if(quietSky.matches||quality===2)return
 const y=h*.79
 for(const ball of r.balls){
  const x=left+width*ball.x,by=h*ball.y
  const color=r.fire?'#ff8b38':r.shield?'#5cfff7':'#ffe782'
  const radius=width*(r.duo ? .095:.15)
  skyHalo(c,x,by,radius,radius,color,r.fire ? .47:.31)
  const near=1-Math.abs(y-by)/(.24*h)
  if(near>0)skyHalo(c,x,y,width*.19,width*.038,color,near*.62)
 }
}
function scenery(c,t,w,h){
 const dt=Math.max(0,Math.min(.1,t-lastSkyTime))
 lastSkyTime=t
 if(skyRun!==run||state==='menu'){
  skyRun=run;skyTier=skyEnergy=0;skyCelebration=-10
 }
 if(state==='play'){
  while(run.points>=skyGoals[skyTier]){
   skyTier++;skyCelebration=t
  }
  skyEnergy+=(Math.min(1,run.points/1600+skyTier*.1)-skyEnergy)*(1-Math.exp(-dt*1.5))
 }
 if(quietSky.matches)return
 const tilt=state==='play'&&run?run.p-.5:0
 parallax+=(tilt-parallax)*(1-Math.exp(-dt*3))
 const strength=state==='menu' ? .94 : .62
 const mix=incoming?.mix||0
 skyEffects(c,t,w,h,visibleSky,strength*(1-mix))
 if(mix)skyEffects(c,t,w,h,incoming.id,strength*mix)
 if(state==='play')skySalute(c,t,w,h)
}
function skyEffects(c,t,w,h,n,alpha){
 const u=Math.min(w,h)
 c.save()
 c.globalAlpha=alpha
 if(quality<2){
  // The two horizons move more slowly than the foreground particles.
  const hue=skyColors[n],x=w*(.5+.39*Math.sin(t*.15+n))-parallax*u*.056
  skyHalo(c,x,h*.22,u*.67,u*.41,hue,.32+.44*skyEnergy)
  if(skyEnergy>.001)skyHalo(c,w-x,h*.71,u*.73,u*.28,hue,.64*skyEnergy)
  if(n===2||n===5||n===7||n===9){
   c.save();c.translate(x,-h*.04);c.rotate(.23*Math.sin(t*.18))
   const rays=c.createLinearGradient(0,0,0,h*.66)
   rays.addColorStop(0,hue+'66');rays.addColorStop(1,hue+'00')
   c.fillStyle=rays
   for(let i=-3;i<=3;i++){
    const dx=u*i*.15
    c.beginPath();c.moveTo(dx*.4,0);c.lineTo(dx,h*.66)
    c.lineTo(dx+u*(i%2 ? .08:.027),h*.66);c.lineTo(dx*.4+u*.012,0);c.fill()
   }
   c.restore()
  }
 }
 if(n===6||n===8)aurora(c,t,w,h,n===8)
 if(n===0||n===8){
  shootingStar(c,t,w,h)
  if(skyEnergy>.001&&quality===0){
   c.save();c.globalAlpha*=skyEnergy;c.translate(w*.26,h*.09)
   shootingStar(c,t+1.6,w*.75,h*.8);c.restore()
  }
 }
 if(n===3||n===4)lightning(c,t+2,w,h,n===3)
 if([0,5,6,9].includes(n)){
  for(let i=0;i<5;i++){
   const layer=i%2,r=u*(layer ? .38 : .23)
   const x=((i*.37+t*(layer ? .018 : .009))%1)*(w+2*r)-r-parallax*u*(layer ? .09 : .04)
   cloudBank(c,x,h*(.21+i*.125),r,n===9?'#fffad9a6':layer?'#dabaff78':'#84bdff70')
  }
 }
 if(n===1){
  const g=c.createLinearGradient(0,0,0,h*.65)
  g.addColorStop(0,'#61fff788');g.addColorStop(1,'#61fff700')
  c.fillStyle=g
  for(let i=0;i<4;i++){
   const x=w*(.3*i+.04*Math.sin(t*.42+i))
   c.beginPath();c.moveTo(x,0);c.lineTo(x+w*.05,0);c.lineTo(x-w*.1,h*.65);c.lineTo(x-w*.26,h*.65);c.fill()
  }
 }
 const tint=['','#adffff','#caff69','#ff9943','#f27aff','#ffe595','#e4ffff','#ffaabd','#ffbeff','#fff3bf'][n]
 if(n)for(let i=0;i<40;i+=quality+1){
  const density=i<24?1:Math.max(0,Math.min(1,skyEnergy*16-(i-24)))
  if(!density)break
  const [a,b,k]=stars[i],fall=n===4||n===6||n===7,depth=.4+k*.12
  const x=a*w+Math.sin(t*.64+i)*u*.046-parallax*u*.1*depth
  const y=((b+t*depth*(n===4 ? .31 : .054))%1)*(h+18)-9
  c.globalAlpha=alpha*density*(.58+.32*Math.sin(i+t*1.6))
  c.fillStyle=c.strokeStyle=tint
  const r=depth*Math.min(6,u*.011),py=fall?y:h-y
  if(n===1){
   c.lineWidth=1;c.beginPath();c.arc(x,py,r*1.6,0,Math.PI*2);c.stroke()
  }else if(n===4)c.fillRect(x,py,1,r*6)
  else if(n===2||n===7||n===3){
   c.beginPath();c.ellipse(x,py,r*1.5,r*.64,t+i,0,Math.PI*2);c.fill()
  }else star(x,py,r*.38,tint)
 }
 c.restore()
}
