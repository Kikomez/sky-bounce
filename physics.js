// Fixed 60 Hz simulation shared by the client and the leaderboard verifier.
const modes=['Clásico','Contrarreloj','Hardcore','Multibola','Duelo','Reto diario']
const dayOf=()=>Math.floor(Date.now()/86400000)
const freshBall=(x=.5,vx=0)=>({x,y:.28,vx,vy:0,g:1.2})
function createRun(mode,seed){
 return {mode,seed,rng:seed,tick:0,points:0,hits:0,perfects:0,combo:0,maxCombo:0,
  shield:false,fire:0,slow:0,magnet:0,wide:0,p:.5,width:.23,balls:[freshBall()],over:false,power:null}
}
function advance(s,input,event=()=>{}){
 const random=()=>((s.rng=(Math.imul(1664525,s.rng)+1013904223)>>>0)/4294967296)
 const hard=s.mode===2,multi=s.mode===3,timed=s.mode===1
 s.tick++
 for(const k of ['slow','magnet','wide','fire'])if(s[k])s[k]--
 const level=Math.min(1,s.hits/36)
 s.width=(multi?.31:hard?.17:.23)-.065*level+(s.wide?.13:0)
 s.p=Math.max(s.width/2,Math.min(1-s.width/2,input/255))
 const dt=(s.slow?.68:1)/60
 if(s.power){
  const u=s.power
  u.y+=dt*.41
  if(u.y>=.8){
   if(Math.abs(s.p-u.x)<s.width/2+.03){
    s[u.kind]=u.kind==='shield'?true:420
    event('item',u)
   }
   s.power=null
  }
 }
 if(multi&&s.tick===150)s.balls.push(freshBall(.5,.12))
 for(const b of [...s.balls]){
  const old=b.y
  b.vy+=dt*b.g;b.y+=dt*b.vy;b.x+=dt*b.vx
  if(s.magnet&&b.vy>0&&b.y>.55)b.x+=(s.p-b.x)*.085
  if(b.x<.023||b.x>.977){b.x=Math.min(.977,Math.max(.023,b.x));b.vx=-b.vx}
  if(old<.79&&b.y>=.79){
   const offset=(b.x-s.p)/s.width
   const miss=Math.abs(b.x-s.p)>s.width/2+.016
   if(miss&&!s.shield){s.combo=0;continue}
   if(miss){s.shield=false;s.combo=0;event('save',b)}
   else{
    const perfect=Math.abs(offset)<.16
    s.hits++;s.combo=perfect?s.combo+1:0
    if(perfect)s.perfects++
    s.maxCombo=Math.max(s.maxCombo,s.combo)
    if(!hard&&s.combo%5===3)s.shield=true
    if(s.combo&&s.combo%5===0)s.fire=600
    const gain=(perfect?2:1)*(s.fire?3:1)
    s.points+=gain
    event(perfect?'perfect':'hit',b,gain)
    if(!hard&&s.hits%6===4&&!s.power){
     s.power={x:.15+random()*.7,y:.23,kind:['wide','slow','magnet','shield'][Math.floor(random()*4)]}
    }
   }
   b.y=.79;b.g=(hard?5:3.15)+level*5
   b.vy=-Math.sqrt(2*b.g*(.51+random()*.06))
   const dir=miss||Math.abs(offset)<.1?(Math.sign(b.vx)||(random()<.5?-1:1)):Math.sign(offset)
   b.vx=dir*((hard?.52:multi?.24:.31)+.35*level+.12*random()+Math.min(.2,Math.abs(offset)*.35))
  }
  if(b.y>1.04){
   if(timed)Object.assign(b,freshBall())
   else s.balls.splice(s.balls.indexOf(b),1)
  }
 }
 s.over=(!s.balls.length&&(!multi||s.tick>=150))||(timed&&s.tick>=3600)||s.tick>=108000
}
