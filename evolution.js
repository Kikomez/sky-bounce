'use strict'
const forms=['Normal','Épico','Legendario','Mítico','Celestial','Divino']
const milestones=[0,100,400,1500,5000,15000]
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
const motifs=Array.from('✹❄♥✦✧❀◆♫✶☁⚡✸❅✿✷★✣♛✵✴')
const formColor=['','#72ffff','#ffdb52','#ff83d8','#a7bfff','#fff6bd']
const prestige=hits=>Math.max(0,Math.floor((hits-15000)/5000))
function mastery(id){
 const level=profile.evolution[id]||0
 const hits=profile.mastery?.[id]||0
 const next=level<5?milestones[level+1]:0
 return {level,hits,next}
}
function earnHits(id,count){
 const old=mastery(id)
 profile.mastery??={}
 const total=profile.mastery[id]=old.hits+count
 const level=Math.max(old.level,milestones.filter(n=>total>=n).length-1)
 if(level===old.level)return false
 profile.evolution[id]=level
 return true
}
function progressCard(id,unlocked=false){
 const {level,hits,next}=mastery(id)
 const title=(unlocked?'¡EVOLUCIÓN! · ':'')+names[id]+' · '+forms[level]
 return '<div class="mastery'+(unlocked?' unlocked':'')+'" style="--shine:'+(formColor[level]||signature(id))+'"><strong>'+title+'</strong>'+
 (next?'<progress aria-label="Rebotes para '+forms[level+1]+'" value="'+hits+'" max="'+next+'"></progress><small>'+hits+' / '+next+' rebotes · '+forms[level+1]+'</small>':
 '<small>★ '+hits+' rebotes · Prestigio '+prestige(hits)+' ★<br>'+ (5000-(hits-15000)%5000)+' para la próxima estrella</small>')+'</div>'
}
// Visual events are local to the rendered run. Replays use only the input tape.
function contact(r,b,id,perfect){
 const edge=Math.abs(b.x-r.p)>=r.width*.45
 b.contact=r.tick
 r.wave={tick:r.tick,x:b.x,id,perfect,edge}
 if(edge&&r.mode===0&&!r.dueling&&!r.cpu&&!reducedMotion.matches&&r.tick>=(r.nextCloseup||0)){
  r.closeup=r.tick+6;r.nextCloseup=r.tick+300
 }
}
function drawContact(c,r,left,y,w,d){
 const wave=r.wave
 if(!wave||reducedMotion.matches)return
 const f=(r.tick-wave.tick)/22
 if(f<0||f>=1)return
 const half=r.width*w/2,center=left+r.p*w
 const x=left+wave.x*w,origin=Math.max(center-half,Math.min(center+half,x))
 const color=signature(wave.id)
 c.save()
 c.lineCap='round';c.globalAlpha=1-f
 for(const side of [-1,1]){
  const end=center+side*half
  const to=origin+(end-origin)*Math.min(1,f*1.65)
  const from=origin+(end-origin)*Math.max(0,(f-.24)/.76)
  c.beginPath();c.moveTo(from,y+1);c.lineTo(to,y+1)
  c.strokeStyle=wave.perfect?'#ffe860':color;c.lineWidth=d*.27;c.stroke()
  c.strokeStyle='#fff';c.lineWidth=d*.11;c.stroke()
 }
 const n=wave.perfect?9:6
 for(let i=0;i<n;i++){
  const a=(i+.5)*Math.PI/n,dist=d*(1.9+(i%3)*.65)*f
  stamp(c,i%2?'✦':motifs[wave.id],x+Math.cos(a)*dist,y-Math.sin(a)*dist+d*f*f*.8,d*(.63-.23*f),i%2?'white':color)
 }
 c.restore()
}
function evolvedTrail(c,b,id,x,y,w,h,d){
 const level=profile.evolution[id],trail=b.trail
 if(!level||!trail||reducedMotion.matches)return
 c.save()
 for(let i=1;i<trail.length;i+=3){
  const u=trail[i],side=i%2?1:-1
  c.globalAlpha=.22+i*.045
  stamp(c,level>=4?motifs[id]:level>=2?'✦':'◆',x+u.x*w+side*d*.56,y+u.y*h,d*(.2+i*.024),level>=3?heroTint(id):formColor[level])
 }
 c.restore()
}
function movingHero(c,r,b,x,y,d,id,level,gesture){
 const age=r.tick-b.contact
 const squash=!reducedMotion.matches&&age>=0&&age<8 ? .28*Math.pow(1-age/8,2):0
 c.save();c.translate(x,y+d*squash*.5);if(!reducedMotion.matches)c.rotate(Math.atan(b.vx||0)*.32);c.scale(1+squash*.78,1-squash)
 if(gesture)c.rotate(gesture.tilt+gesture.rotation)
 sprite(c,0,0,d,b.vy<0||b.y>.7,id,level,undefined,undefined,gesture)
 c.restore()
}
function halo(c,x,y,d,level){
 const color=formColor[level],time=reducedMotion.matches?0:artTime()
 c.save();c.translate(x,y)
 c.shadowColor=color;c.shadowBlur=d*.22
 c.strokeStyle=color;c.lineWidth=Math.max(1,d*.036)
 c.rotate(time*(level>=2?1.6:-1))
 const n=level>=2?5:3
 for(let i=0;i<n;i++){
  c.rotate(2*Math.PI/n)
  c.beginPath();c.arc(0,0,d*.57,.12,2*Math.PI/n-.12);c.stroke()
  c.fillStyle=i%2?'white':color
  c.beginPath();c.arc(d*.57,0,d*.052,0,2*Math.PI);c.fill()
 }
 c.restore()
}
