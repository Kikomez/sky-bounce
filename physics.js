// Fixed 60 Hz simulation shared by the client and the leaderboard verifier.
const modes=['Clásico','Contrarreloj','Hardcore','Multibola','Duelo','Reto diario','Chaos']
const dayOf=()=>Math.floor(Date.now()/86400000)
const freshBall=(x=.5,vx=0)=>({x,y:.28,vx,vy:0,g:1.2})
// Coordinates use the same normalized field in all clients and in the verifier.
function battleRun(room,i){
 const r=createRun(1,room.seed)
 if(room.chaos){r.chaos=true;r.incoming=room.attacks[i]}
 return r
}
function spawnHazard(s,kind,at,side){
 s.hazard={kind,at,end:at+300,x:side?.72:.28,y:.302,armed:false,defense:0}
}
function chaosTick(s){
 const t=s.tick
 if(s.hazard&&t>=s.hazard.end)s.hazard=null
 if(s.mode===6){
  if(!s.hazard&&s.points>=10&&t>=s.nextHazard){
   const tier=s.points>=55?4:s.points>=30?3:2
   spawnHazard(s,s.cycle%tier,t+90,(s.seed+s.cycle)%2)
   s.cycle++;s.nextHazard=t+480
  }
 }else{
  for(const a of s.incoming)if(t===a.at-90)spawnHazard(s,a.kind,a.at,a.side)
  if(s.charge>=4&&t>=s.readyAt&&t<1610){
   const kind=s.counter??((s.seed+s.shots.length)%4)
   s.shots.push({kind,tick:t})
   s.charge=0;s.readyAt=t+480;s.counter=null;s.sent=t
  }
 }
}
function chaosContact(s,b,dt,event){
 const o=s.hazard
 if(!o||s.tick<o.at||b.y>.4)return
 const x=o.kind===3&&(b.x<.5)!==(o.x<.5)?1-o.x:o.x
 const dx=b.x-x,dy=b.y-o.y
 const d=dx*dx+dy*dy*3
 if(!o.armed){
  if(d>.013)o.armed=true
  return
 }
 if(o.kind===2){
  if(d>.055)return
  b.vx=Math.max(-.94,Math.min(.94,b.vx-dx*dt*16))
  if(d>.017)return
 }else if(d>.009)return
 const sign=dx>=0?1:-1
 if(o.kind===0){
  b.vx=sign*Math.min(.92,Math.abs(b.vx)+.18)
  b.vy=Math.min(.94,Math.abs(b.vy)*.8)
 }else if(o.kind===1)b.vx=-b.vx*.8
 else if(o.kind===3){b.x=1-x;b.vx*=.8}
 // Keep at least 0.4 seconds to react, even after a late-game teleport.
 b.g=Math.min(b.g,4.2)
 b.vy=Math.max(-.8,Math.min(.2,b.vy))
 s.bonus=true;s.hazard=null
 event('impact',b,0)
}
function chaosHit(s,b,perfect,event){
 if(s.mode===1)s.charge=Math.min(4,s.charge+(perfect?2:1))
 const o=s.hazard
 if(o){
  o.defense=perfect?o.defense+1:0
  if(o.defense===3){
   if(s.mode===1){s.counter=o.kind;s.charge=4}
   s.hazard=null;s.bonus=true;s.blocked=s.tick
  }
 }
 if(s.bonus){s.points+=3;s.bonus=false;s.reward=s.tick;event('bonus',b,3)}
}
// Alternating arcs, with a single recovery per game. Each landing is scheduled
// after all the others, so the player never has to catch two balls at once.
// Rules 44 add a third ball after 30 hits. Rules 43 keep two for older clients.
const thirdBallAt=30
function duoBall(number,x,phase,duration,velocity){
 return {number,x,y:.79-2.12*phase*(1-phase),phase,duration,vx:velocity,vy:phase-.5}
}
// Rules 47. A new flight always lands after the last scheduled ball.
// Adding, splitting or rescuing a ball never changes another ball's deadline.
const duoLeft=b=>Math.round((1-b.phase)*b.duration)
function nextDuo(s){return s.balls.reduce((a,b)=>duoLeft(a)<duoLeft(b)?a:b)}
function duoGap(s){
 const late=Math.min(1,Math.max(0,(s.hits-80)/400))
 return Math.round(68-23*Math.min(1,s.hits/80)-8*late)
}
function appendDuo(s,number,x=.5){
 const wait=Math.max(0,...s.balls.map(duoLeft))+duoGap(s)
 const b=duoBall(number,x,.5,2*wait,x>.5?-.14:.14)
 s.balls.push(b)
 return b
}
function duoPromotion(s){
 if(s.hits<20)return 2
 if(s.hits<75||s.perfects<18&&s.hits<115)return 3
 if(s.hits<150||s.perfects<45&&s.hits<220)return 4
 return 5
}
function endWave(s){
 const w=s.duoEvent
 if(w?.kind==='fusion'&&w.merged!=null){
  const host=s.balls.find(b=>b.number===w.id)
  appendDuo(s,w.merged,host?.x)
 }
 if(w?.kind==='rush')s.balls=s.balls.filter(b=>b.number!==3)
 s.duoEvent=null
}
function beginWave(s,kind,random,event){
 const id=nextDuo(s).number
 const w=s.duoEvent={kind,id,start:s.tick,end:s.tick+(kind==='double'?600:480)}
 if(kind==='rush')appendDuo(s,3)
 if(kind==='gold')w.end=s.tick+420
 if(kind==='target'){w.x=.23+.54*random();w.y=.38}
 if(kind==='rainbow')w.remaining=s.balls.map(b=>b.number)
 if(kind==='turbo'){
  // Warn for at least one full second before changing a horizontal velocity.
  w.id=s.balls.find(b=>duoLeft(b)>=65)?.number??id
 }
 s.nextWave=w.end+Math.max(150,300-Math.floor(s.hits/2))
 event('wave',w,0)
}
function frenzyTick(s,random,event){
 if(s.recover)return
 if(s.duoEvent&&s.tick>=s.duoEvent.end)endWave(s)
 if(s.duoEvent||s.hits<60||s.tick<s.nextWave)return
 if(!s.deck.length)s.deck=['fusion','turbo','target','rainbow','double','gold']
 let i=Math.floor(random()*s.deck.length)
 if(s.deck[i]===s.lastWave&&s.deck.length>1)i=(i+1)%s.deck.length
 s.lastWave=s.deck.splice(i,1)[0]
 beginWave(s,s.lastWave,random,event)
}
function frenzyHit(s,b,perfect,random,event){
 const w=s.duoEvent
 let gain=perfect?2:1
 if(w?.kind==='gold'&&w.id===b.number)gain*=3
 if(w?.kind==='double')gain*=2
 if(w?.kind==='rainbow'){
  w.remaining=w.remaining.filter(id=>id!==b.number)
  if(!w.remaining.length){gain+=8;w.end=s.tick+1;event('spectrum',b,8)}
 }
 if(w?.kind==='fusion'&&w.id===b.number&&w.merged==null){
  const other=s.balls.filter(v=>v!==b).reduce((a,v)=>duoLeft(a)>duoLeft(v)?a:v)
  w.merged=other.number
  s.balls.splice(s.balls.indexOf(other),1)
 }
 s.points+=gain;event(perfect?'perfect':'hit',b,gain)
 if(s.hits===10)beginWave(s,'gold',random,event)
 if(s.hits===30)beginWave(s,'rainbow',random,event)
 if(s.hits===45)beginWave(s,'rush',random,event)
 const n=duoPromotion(s)
 if(n>s.capacity){
  endWave(s)
  s.capacity=n
  appendDuo(s,n-1)
  s.nextWave=s.tick+240
  event('promote',b,n)
 }
}
function advanceDuo(s,input,event){
 const random=()=>((s.rng=(Math.imul(1664525,s.rng)+1013904223)>>>0)/4294967296)
 s.tick++
 const frenzy=s.rules>=47
 if(frenzy){
  if(!s.capacity){s.capacity=2;s.deck=[];s.nextWave=0}
  frenzyTick(s,random,event)
 }
 const level=Math.min(1,s.hits/64)
 s.width=.39-.095*level
 if(frenzy){
  const late=Math.min(1,Math.max(0,(s.hits-80)/520))
  s.width-=late*.075
 }
 s.p=Math.max(s.width/2,Math.min(1-s.width/2,input/255))
 for(const b of [...s.balls]){
  if(frenzy&&!s.balls.includes(b))continue
  const w=s.duoEvent
  if(w?.kind==='turbo'&&w.id===b.number&&s.tick-w.start===60)b.vx*=1.8
  b.phase=Math.min(1,b.phase+1/b.duration)
  b.x+=b.vx/60
  if(b.x<.035||b.x>.965){b.x=Math.min(.965,Math.max(.035,b.x));b.vx=-b.vx}
  b.y=.79-(b.arc||2.12)*b.phase*(1-b.phase);b.vy=b.phase-.5
  if(w?.kind==='target'&&!w.won&&(b.x-w.x)**2+((b.y-w.y)*1.6)**2<.0064){
   w.won=true;s.points+=10;event('bullseye',b,10)
  }
  if(b.phase<.99999)continue
  if(Math.abs(b.x-s.p)>s.width/2+.016){
   s.combo=0
   if(s.rescueUsed){s.over=true;return}
   s.rescueUsed=true;s.recover=2;s.lost=b.number
   s.balls.splice(s.balls.indexOf(b),1)
   if(frenzy&&w&&w.kind!=='rush')endWave(s)
   event('lost',b,0)
   continue
  }
  const offset=(b.x-s.p)/s.width,perfect=Math.abs(offset)<.16
  const others=s.balls.filter(v=>v!==b)
  const half=frenzy?duoGap(s):Math.round(68-26*level)
  b.phase=0;b.vy=-.5
  const wait=Math.max(0,...others.map(v=>Math.round((1-v.phase)*v.duration)))
  b.duration=others.length?wait+half:2*half
  b.vx=(Math.abs(offset)>.14?Math.sign(offset):random()<.5?-1:1)*(.13+.12*level+.055*random())
  if(frenzy){
   if(s.hits>=60){
    const variety=Math.min(1,(s.hits-60)/200)
    b.arc=2.12-random()*.58*variety
    b.duration+=Math.floor(random()*9*variety)
    b.vx*=1+variety*.36
   }
   if(w?.kind==='turbo'&&w.id===b.number&&s.tick-w.start>=60)b.vx*=1.8
  }
  if(s.recover){
   if(--s.recover===0){
    if(frenzy)appendDuo(s,s.lost)
    else s.balls.push(duoBall(s.lost,.5,.5,others.length?2*(b.duration+half):2*half,b.x>.5?.09:-.09))
    event('restored',b,0)
   }else event('recover',b,0)
   continue
  }
  s.hits++;s.combo=perfect?s.combo+1:0
  if(perfect)s.perfects++
  s.maxCombo=Math.max(s.maxCombo,s.combo)
  if(frenzy){frenzyHit(s,b,perfect,random,event);continue}
  const gain=perfect?2:1
  s.points+=gain;event(perfect?'perfect':'hit',b,gain)
  if(s.rules>=44&&!s.third&&s.hits>=thirdBallAt&&s.balls.length===2){
   s.third=true
   const extra=duoBall(2,.5,.5,2*(b.duration+half),b.x>.5?-.09:.09)
   s.balls.push(extra);event('third',extra,0)
  }
 }
 s.over=s.tick>=108000
}
// Rules 45 add stages to Classic, Duel and the daily challenge once the speed
// peaks: 0 wind, 1 moon, 2 stars, 3 changing base, 4 turbo. Clients and server
// must agree bit by bit, so use only basic arithmetic and Math.sqrt here.
const firstStageAt=36,starPoints=2
function nextStage(s,random){
 if(!s.queue.length){
  const order=[0,1,2,3,4]
  for(let i=4;i>0;i--){
   const j=Math.floor(random()*(i+1)),kind=order[i]
   order[i]=order[j];order[j]=kind
  }
  if(order[0]===s.stage?.kind)order.push(order.shift())
  s.queue=order;s.lap++
 }
 const kind=s.queue.shift()
 s.stage={kind,at:s.tick,end:s.hits+(kind===4?10:20),wind:random()<.5?-1:1,star:null,starAt:s.tick+30}
}
function stageTick(s,random){
 const stage=s.stage,phase=((s.tick-stage.at+60)%240)/120
 const target=stage.kind===3?1+.3*(1-2*Math.abs(phase-1)):1
 s.flex+=(target-s.flex)*.08
 if(stage.kind!==2)return
 if(stage.star&&s.hits>=stage.star.until){stage.star=null;stage.starAt=s.tick+20}
 if(!stage.star&&s.tick>=stage.starAt)stage.star={x:.12+random()*.76,y:.3+random()*.2,until:s.hits+3}
}
function stageFlight(s,b,dt,event){
 const stage=s.stage,star=stage.star
 if(stage.kind===0)b.vx=Math.max(-.98,Math.min(.98,b.vx+dt*stage.wind*(.5+.08*s.lap)))
 if(!star)return
 const dx=b.x-star.x,dy=b.y-star.y
 if(dx*dx+dy*dy*3>.005)return
 s.points+=starPoints;stage.star=null;stage.starAt=s.tick+30
 event('star',star,starPoints)
 goalStep(s,6,event,star)
}
// Rules 46 add goals in sets of three to the staged modes. Kinds: 0 perfects,
// 1 rebounds, 2 items, 3 perfects in a row, 4 fire, 5 stages, 6 stars.
const goalTrim=.006
const goalBonus=tier=>10*Math.min(5,tier)
const starsNear=s=>s.stage?.kind===2&&s.stage.end-s.hits>=12||s.queue[0]===2
function newGoals(s,random){
 const t=++s.tier,pool=[[0,Math.min(15,3+2*t)],[1,Math.min(35,10+5*t)],[2,Math.min(3,1+Math.floor(t/2))],[3,Math.min(8,2+t)]]
 if(t>1)pool.push([4,t>3?2:1])
 if(t>1&&s.stage)pool.push([5,t>3?2:1])
 if(t>1&&starsNear(s))pool.push([6,t>3?3:2])
 s.goals=[]
 while(s.goals.length<3){
  const [kind,need]=pool.splice(Math.floor(random()*pool.length),1)[0]
  s.goals.push({kind,need,have:0,done:false})
 }
}
function goalStep(s,kind,event,b,amount=1){
 const goal=s.goals?.find(g=>g.kind===kind&&!g.done)
 if(!goal)return
 goal.have=amount?goal.have+amount:0
 if(goal.have<goal.need)return
 goal.done=true
 event('goal',goal,0)
}
// Settle a complete set at the end of the tick, also when a star or an item
// completes it in mid-air.
function goalSettle(s,random,event,b){
 if(!s.goals.every(g=>g.done))return
 const reward=goalBonus(s.tier)
 s.points+=reward;s.offer=reward
 newGoals(s,random)
 event('tier',b,reward)
}
function goalHit(s,b,perfect,random,event){
 const dare=s.dare
 if(dare){
  dare.left--;if(perfect)dare.have++
  if(dare.have>=dare.need){s.dare=null;s.points+=dare.reward;event('dareWon',b,dare.reward)}
  else if(dare.have+dare.left<dare.need){s.dare=null;event('dareLost',b,0)}
 }
 goalStep(s,1,event,b)
 if(perfect)goalStep(s,0,event,b)
 goalStep(s,3,event,b,perfect?1:0)
 if(s.fire===600)goalStep(s,4,event,b)
}
// The golden capsule offers double or nothing. Letting it fall declines it.
function giftTick(s,dt,event){
 const gift=s.gift
 if(gift){
  gift.y+=dt*.41
  if(gift.y<.8)return
  s.gift=null
  if(Math.abs(s.p-gift.x)>=s.width/2+.03)return
  s.dare={need:5,left:10,have:0,reward:gift.reward}
  event('dare',gift,0)
  return
 }
 if(!s.offer||s.dare||s.power||s.stage?.kind===4)return
 // Leave room for the whole challenge before a possible turbo.
 const left=(s.stage?.end??firstStageAt)-s.hits
 if((!s.queue.length||s.queue[0]===4)&&left<14)return
 s.gift={x:s.p<.5?.75:.25,y:.2,reward:s.offer};s.offer=0
}
function createRun(mode,seed,rules=47){
 const duo=mode===3
 return {mode,seed,rules,stages:rules>=45&&(mode===0||mode===4||mode===5),stage:null,queue:[],lap:-1,flex:1,goals:null,tier:0,offer:0,gift:null,dare:null,chaos:mode===6,cycle:0,nextHazard:0,charge:0,readyAt:0,shots:[],rng:seed,tick:0,points:0,hits:0,perfects:0,combo:0,maxCombo:0,
  shield:false,fire:0,slow:0,magnet:0,wide:0,p:.5,width:duo?.39:.23,duo,balls:duo?[duoBall(0,.35,.5,136,.1),duoBall(1,.65,0,136,-.1)]:[freshBall()],over:false,power:null}
}
function advance(s,input,event=()=>{}){
 if(s.duo)return advanceDuo(s,input,event)
 const random=()=>((s.rng=(Math.imul(1664525,s.rng)+1013904223)>>>0)/4294967296)
 const hard=s.mode===2,timed=s.mode===1
 s.tick++
 if(s.chaos)chaosTick(s)
 const goals=s.stages&&s.rules>=46
 if(goals&&!s.goals)newGoals(s,random)
 for(const k of ['slow','magnet','wide','fire'])if(s[k])s[k]--
 const level=Math.min(1,s.hits/36)
 s.width=(hard?.17:.23)-.065*level
 if(s.stage){stageTick(s,random);s.width=(s.width-.006-.004*Math.min(5,s.lap))*s.flex}
 if(s.tier>1)s.width-=goalTrim
 if(s.wide)s.width+=.13
 s.p=Math.max(s.width/2,Math.min(1-s.width/2,input/255))
 const dt=(s.slow?.68:1)/60
 if(s.power){
  const u=s.power
  u.y+=dt*.41
  if(u.y>=.8){
   if(Math.abs(s.p-u.x)<s.width/2+.03){
    s[u.kind]=u.kind==='shield'?true:420
    event('item',u)
    if(goals)goalStep(s,2,event,u)
   }
   s.power=null
  }
 }
 if(goals)giftTick(s,dt,event)
 for(const b of [...s.balls]){
  const old=b.y
  b.vy+=dt*b.g;b.y+=dt*b.vy;b.x+=dt*b.vx
  if(s.chaos)chaosContact(s,b,dt,event)
  if(s.stage)stageFlight(s,b,dt,event)
  if(s.magnet&&b.vy>0&&b.y>.55)b.x+=(s.p-b.x)*.085
  if(b.x<.023||b.x>.977){b.x=Math.min(.977,Math.max(.023,b.x));b.vx=-b.vx}
  if(old<.79&&b.y>=.79){
   const offset=(b.x-s.p)/s.width
   const miss=Math.abs(b.x-s.p)>s.width/2+.016
   if(miss&&s.chaos){s.bonus=false;if(s.hazard)s.hazard.defense=0}
   if(miss&&!s.shield){s.combo=0;continue}
   if(miss){s.shield=false;s.combo=0;event('save',b);if(goals)goalStep(s,3,event,b,0)}
   else{
    const perfect=Math.abs(offset)<.16
    s.hits++;s.combo=perfect?s.combo+1:0
    if(perfect)s.perfects++
    s.maxCombo=Math.max(s.maxCombo,s.combo)
    if(!hard&&s.combo%5===3)s.shield=true
    if(s.combo&&s.combo%5===0)s.fire=600
    const gain=(perfect?2:1)*(s.fire?3:1)*(s.stage?.kind===4?2:1)
    s.points+=gain
    event(perfect?'perfect':'hit',b,gain)
    if(s.chaos)chaosHit(s,b,perfect,event)
    if(goals)goalHit(s,b,perfect,random,event)
    if(s.stages&&s.hits>=(s.stage?.end??firstStageAt)){
     const passed=s.stage
     nextStage(s,random);event('stage',b,0)
     if(goals){
      if(passed)goalStep(s,5,event,b)
      // Never leave a star goal waiting for a whole lap.
      const late=s.goals.find(g=>g.kind===6&&!g.done)
      if(late&&!starsNear(s)){late.kind=s.goals.some(g=>g.kind===0)?s.goals.some(g=>g.kind===1)?2:1:0;late.need=late.kind===2?1:5;late.have=0}
     }
    }
    if(!hard&&s.hits%6===4&&!s.power&&!s.gift){
     s.power={x:.15+random()*.7,y:.23,kind:['wide','slow','magnet','shield'][Math.floor(random()*4)]}
    }
   }
   b.y=.79;b.g=(hard?5:3.15)+level*5
   const kind=s.stage?.kind
   if(s.stage)b.g*=(kind===1?.6:kind===4?1.6:1)*(1+.06*Math.min(5,s.lap))
   b.vy=-Math.sqrt(2*b.g*((kind===1?.55:.51)+random()*.06))
   const dir=miss||Math.abs(offset)<.1?(Math.sign(b.vx)||(random()<.5?-1:1)):Math.sign(offset)
   b.vx=dir*((hard?.52:.31)+.35*level+.12*random()+Math.min(.2,Math.abs(offset)*.35))
   if(kind===1)b.vx*=.8
  }
  if(b.y>1.04){
   if(timed)Object.assign(b,freshBall())
   else s.balls.splice(s.balls.indexOf(b),1)
  }
 }
 if(goals)goalSettle(s,random,event,s.balls[0])
 s.over=!s.balls.length||(timed&&s.tick>=3600)||s.tick>=108000
}
