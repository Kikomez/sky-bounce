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
const origin='https://kikomez.github.io'
const page='<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sky Bounce · Ranking</title><style>body{background:#100747;color:white;font:18px system-ui;margin:8vh auto;width:min(88%,440px)}h1{color:#ffdc46}li{padding:10px;border-bottom:1px solid #5546aa}strong{float:right;color:#75ffff}p a{display:inline;padding:3px;font-size:14px}a{display:block;color:#281346;text-align:center;background:#ffdc46;padding:12px;border-radius:8px;font-weight:bold;text-decoration:none}</style><h1>Sky Bounce</h1><h2>Ranking mundial</h2>'
const week=d=>Math.floor((d+3)/7)
// The server replays each immutable input prefix. Only the server closes a round.
const roomTTL=15*60*1000
const freshSeries=()=>({id:crypto.randomUUID(),wins:[0,0],ready:[false,false],winner:null,round:0,start:0,log:[],tapes:['',''],points:[0,0],cheers:[null,null]})
function nextRound(s,now){
 s.round++
 if(s.chaos){s.attacks=[[],[]];s.processed=[0,0]}
 s.seed=crypto.getRandomValues(new Uint32Array(1))[0]
 s.start=now+(s.round===1?5000:8000)
 s.tapes=['',''];s.points=[0,0]
}
function replay(s,index){
 const r=battleRun(s,index)
 for(const c of atob(s.tapes[index]))advance(r,c.charCodeAt(0))
 return r
}
function settle(s,now){
 if(!s.start||s.winner!==null||now<s.start+30000)return
 const a=replay(s,0),b=replay(s,1)
 if(Math.min(a.tick,b.tick)<1800&&now<s.start+3500+30000)return
 const diff=a.points-b.points||a.perfects-b.perfects
 const win=diff===0?null:diff>0?0:1
 s.log.push({points:s.points,win})
 if(win!==null)s.wins[win]++
 if(s.wins.includes(2)){
  s.winner=s.wins.indexOf(2);s.ready=[false,false];s.finished=now
 }else nextRound(s,now)
}
// Leaving a started series loses it 2-0 or 2-1, whatever the current score.
function forfeit(s,loser,now){
 s.closed=true
 if(!s.round||s.winner!==null)return
 s.winner=1-loser;s.wins[s.winner]=2
 s.ready=[false,false];s.finished=now;s.forfeit=true
}
async function community({stmt,id,data,hero,now,json,validName}){
 const {op,alias,country='',target}=data
 const tag=id.slice(0,12).toUpperCase()
 if(!validName||typeof country!=='string'||!/^([A-Z]{2})?$/.test(country))return json({},400)
 const player=await playerId(data.key)
 const available=data.invisible?-1:data.busy?0:1
 // Only explicit edits replace an existing alias, never a delayed score or heartbeat.
 const edit=op==='rename'?',name=coalesce((SELECT alias FROM sky_names WHERE player=excluded.player),excluded.name),country=excluded.country':''
 await stmt('INSERT INTO pilots VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET seen=excluded.seen,available=excluded.available,hero=excluded.hero'+edit,id,player,tag,alias,country,hero,now,available).run()
 if(op==='rename')return json({tag})
 if(op==='pulse'){
  const invites=await stmt(`SELECT p.name,p.tag,f.room,f.until_ms-? AS remaining FROM friendships f JOIN pilots p ON p.id=f.host
   JOIN battle_rooms r ON r.code=f.room WHERE (a=? OR b=?) AND host<>? AND accepted=1 AND until_ms>?
   AND json_array_length(r.data,'$.players')=1 AND json_extract(r.data,'$.closed') IS NOT 1 LIMIT 1`,now,id,id,id,now).first()
  const pending=await stmt('SELECT count(*) AS n FROM friendships WHERE (a=? OR b=?) AND sender<>? AND accepted=0',id,id,id).first()
  return json({invite:invites||null,pending:pending.n})
 }
 if(op==='friends'){
  const rows=await stmt(`WITH matches AS (
   SELECT loser other,opponent name,finished,1 won,tally FROM battle_results WHERE winner=?1
   UNION ALL SELECT winner,champion,finished,0,tally FROM battle_results WHERE loser=?1
  ), rivals AS (SELECT other,name,max(finished) recent,sum(won) victories,count(*) games FROM matches GROUP BY other),
  links AS (SELECT CASE WHEN a=?1 THEN b ELSE a END other,accepted,sender=?1 outgoing,
   CASE WHEN a=?1 THEN star_a ELSE star_b END favorite FROM friendships WHERE a=?1 OR b=?1),
  people AS (SELECT other FROM rivals UNION SELECT other FROM links UNION SELECT ?1)
  SELECT upper(substr(t.other,1,12)) tag,coalesce(p.name,r.name) name,p.country,p.hero,p.id IS NOT NULL active,
   l.accepted,l.outgoing,l.favorite,r.recent,r.victories,r.games,
   CASE WHEN l.accepted THEN CASE WHEN p.available=-1 OR p.seen<?2 THEN 0 WHEN p.available=1 THEN 1 ELSE 2 END END presence,
   (SELECT count(*) FROM battle_results WHERE winner=t.other)*50 trophies,
   (SELECT max(points) FROM boards WHERE player=p.player AND mode=0 AND period='all') best
  FROM people t LEFT JOIN pilots p ON p.id=t.other LEFT JOIN rivals r ON r.other=t.other
  LEFT JOIN links l ON l.other=t.other ORDER BY l.favorite DESC,l.accepted DESC,r.recent DESC,p.name`,id,now-22000).all()
  return json({tag,rows:rows.results})
 }
 if(typeof target!=='string'||!/^[A-F0-9]{12}$/.test(target)||target===tag)return json({},400)
 const other=await stmt('SELECT id FROM pilots WHERE tag=?',target).first()
 if(!other)return json({},404)
 const [a,b]=[id,other.id].sort()
 const link=await stmt('SELECT * FROM friendships WHERE a=? AND b=?',a,b).first()
 if(op==='addFriend'){
  if(link)return json({},409)
  const count=await stmt('SELECT count(*) n FROM friendships WHERE sender=? AND accepted=0',id).first()
  if(count.n>=30)return json({},429)
  await stmt('INSERT OR IGNORE INTO friendships(a,b,sender) VALUES(?,?,?)',a,b,id).run()
  return json({ok:true})
 }
 if(!link)return json({},403)
 if(op==='removeFriend')await stmt('DELETE FROM friendships WHERE a=? AND b=?',a,b).run()
 else if(op==='acceptFriend'&&link.sender!==id)await stmt('UPDATE friendships SET accepted=1 WHERE a=? AND b=? AND sender<>?',a,b,id).run()
 else if(op==='favorite'&&link.accepted){
  const star=id===a?'star_a':'star_b'
  await stmt('UPDATE friendships SET '+star+'=? WHERE a=? AND b=?',data.star?1:0,a,b).run()
 }else if(op==='decline'&&link.host===other.id&&link.room===data.code){
  await stmt(`UPDATE battle_rooms SET rev=rev+1,data=json_set(data,'$.closed',json('true')) WHERE code=? AND json_extract(data,'$.reserved')=? AND json_array_length(data,'$.players')=1`,data.code,id).run()
 }else if(op==='rivalry'&&link.accepted){
  const games=await stmt('SELECT winner=? AS won,tally,finished FROM battle_results WHERE (winner=? AND loser=?) OR (winner=? AND loser=?) ORDER BY finished DESC,id DESC',id,a,b,b,a).all()
  const streak=[0,0]
  let last=-1,n=0
  for(const g of games.results){
   n=last===g.won?n+1:1;last=g.won;streak[last]=Math.max(streak[last],n)
  }
  return json({streak,games:games.results.slice(0,20)})
 }else return json({},403)
 return json({ok:true})
}
// Additive, transactional migration. Do not copy private keys into the registry.
const ready53=new WeakMap()
async function setup53(db){
 if(ready53.has(db))return ready53.get(db)
 const work=(async()=>{
  if(await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='sky_names'").bind().first())return
  // Prefer an explicit profile. Otherwise use the latest known score alias.
  // Reserve contested names for the earliest recorded player, never merge players.
  const {results}=await db.prepare(`WITH candidates AS (
   SELECT player,name AS alias,seen AS stamp,1 AS priority FROM pilots
   UNION ALL SELECT player,alias,achieved,0 FROM boards
   UNION ALL SELECT player,alias,achieved,0 FROM scores
   UNION ALL SELECT player,alias,published,0 FROM partidas
  ), choices AS (SELECT player,alias,min(stamp) OVER(PARTITION BY player) AS first_seen,
   row_number() OVER(PARTITION BY player ORDER BY priority DESC,stamp DESC,alias) AS pos FROM candidates)
   SELECT player,alias FROM choices WHERE pos=1 ORDER BY first_seen,player`).bind().all()
  const used=new Set(results.map(r=>r.alias.toLowerCase())),claimed=new Set()
  const seed=results.map(({player,alias})=>{
   const original=alias
   if(claimed.has(alias.toLowerCase())){
    do{alias=randomAlias()}while(used.has(alias.toLowerCase()))
    used.add(alias.toLowerCase())
   }
   claimed.add(alias.toLowerCase())
   return [player,alias,alias.toLowerCase(),original]
  })
  const queries=[
   'CREATE TABLE IF NOT EXISTS sky_names(player TEXT PRIMARY KEY, alias TEXT NOT NULL, folded TEXT UNIQUE NOT NULL, original TEXT)',
   'CREATE TABLE IF NOT EXISTS sky_holds(folded TEXT PRIMARY KEY, player TEXT NOT NULL, until_ms INTEGER NOT NULL)',
   'CREATE TABLE IF NOT EXISTS sky_devices(player TEXT NOT NULL, device TEXT NOT NULL, seen INTEGER NOT NULL, PRIMARY KEY(player,device))',
   'CREATE TABLE IF NOT EXISTS sky_times(player TEXT NOT NULL, run_id TEXT NOT NULL, played INTEGER, device TEXT, delayed INTEGER NOT NULL, PRIMARY KEY(player,run_id))'
  ].map(q=>db.prepare(q))
  if(seed.length)queries.push(db.prepare(`INSERT OR IGNORE INTO sky_names
   SELECT json_extract(value,'$[0]'),json_extract(value,'$[1]'),json_extract(value,'$[2]'),json_extract(value,'$[3]') FROM json_each(?)`).bind(JSON.stringify(seed)))
  // Only legacy collisions need a provisional display name in the friends list.
  if(seed.some(([,name,,old])=>name!==old))queries.push(db.prepare(`UPDATE pilots SET name=(SELECT alias FROM sky_names WHERE player=pilots.player)
   WHERE EXISTS(SELECT 1 FROM sky_names WHERE player=pilots.player AND original=pilots.name AND original<>alias)`))
  await db.batch(queries)
 })()
 ready53.set(db,work)
 try{await work}catch(e){ready53.delete(db);throw e}
}
function randomAlias(){return 'Sky'+crypto.randomUUID().replaceAll('-','').slice(0,9).toUpperCase()}
const ownName=(db,player)=>db.prepare('SELECT alias FROM sky_names WHERE player=?').bind(player).first()
const freeSQL='NOT EXISTS(SELECT 1 FROM sky_names WHERE folded=? AND player<>?) AND NOT EXISTS(SELECT 1 FROM sky_holds WHERE folded=? AND player<>? AND until_ms>?)'
const freeArgs=(alias,player)=>[alias.toLowerCase(),player,alias.toLowerCase(),player,Date.now()]
async function nameFor(db,player,alias,rename=false){
 const current=await ownName(db,player)
 if(current&&(!rename||current.alias===alias))return current.alias
 const q=(sql,...args)=>db.prepare(sql).bind(...args)
 const folded=alias.toLowerCase(),guard=freeArgs(alias,player)
 const writes=[]
 if(rename)writes.push(q(`INSERT OR REPLACE INTO sky_holds SELECT folded,player,? FROM sky_names WHERE player=? AND folded<>? AND ${freeSQL}`,Date.now()+30*86400000,player,folded,...guard))
 writes.push(q(`INSERT INTO sky_names(player,alias,folded) SELECT ?,?,? WHERE ${freeSQL} ON CONFLICT(player) DO ${rename?'UPDATE SET alias=excluded.alias,folded=excluded.folded':'NOTHING'}`,player,alias,folded,...guard))
 if(rename)writes.push(q('UPDATE pilots SET name=? WHERE player=? AND EXISTS(SELECT 1 FROM sky_names WHERE player=? AND alias=?)',alias,player,player,alias))
 await db.batch(writes)
 const stored=await ownName(db,player)
 if(rename)return stored?.alias===alias?alias:null
 // Old clients and offline scores must not lose a validated replay due to a name conflict.
 if(!stored)return nameFor(db,player,randomAlias())
 return stored.alias
}
async function deviceFor(player,device){
 return typeof device==='string'&&/^[a-f0-9]{32}$/.test(device)?playerId('device:'+player+':'+device):null
}
const seenDevice=(db,player,device,now)=>db.prepare('INSERT INTO sky_devices VALUES(?,?,?) ON CONFLICT(player,device) DO UPDATE SET seen=max(seen,excluded.seen)').bind(player,device,now)

async function battle(req,db,json){
 if(req.method!=='POST'||req.headers.get('Origin')!==origin)return json({},403)
 if(!req.headers.get('Content-Type')?.startsWith('application/json')||Number(req.headers.get('Content-Length'))>5000)return json({},400)
 const data=await req.json().catch(()=>null)
 if(!data||typeof data.key!=='string'||!/^[a-f0-9]{64}$/.test(data.key))return json({},400)
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('battle:'+data.key))
 const id=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
 const {op,code}=data
 let {alias}=data
 const hero=Number.isInteger(data.hero)&&data.hero>=0&&data.hero<20?data.hero:0
 const stmt=(sql,...args)=>db.prepare(sql).bind(...args)
 if(op==='style'){
  const {frame,epithet}=data
  if(!Number.isInteger(frame)||frame<0||frame>11||!Number.isInteger(epithet)||epithet<0||epithet>19)return json({},400)
  await stmt('INSERT INTO player_style VALUES(?,?,?) ON CONFLICT(player) DO UPDATE SET frame=excluded.frame,epithet=excluded.epithet',await playerId(data.key),frame,epithet).run()
  return json({ok:true})
 }
 if(op==='records'){
  const history=await stmt('SELECT coalesce((SELECT name FROM pilots WHERE id=winner),champion) champion,coalesce((SELECT name FROM pilots WHERE id=loser),opponent) opponent,finished,tally,winner=? AS won FROM battle_results WHERE winner=? OR loser=? ORDER BY finished DESC LIMIT 10',id,id,id).all()
  const top=await stmt('SELECT coalesce((SELECT name FROM pilots WHERE id=winner),champion) champion,count(*) AS wins,max(finished) AS recent FROM battle_results GROUP BY winner ORDER BY wins DESC,recent LIMIT 10').all()
  const monday=(dayOf()-(dayOf()+3)%7)*86400000
  const stats=await stmt('SELECT count(*) AS wins,count(CASE WHEN finished>=? THEN 1 END) AS weekly FROM battle_results WHERE winner=?',monday,id).first()
  return json({history:history.results,top:top.results,...stats,week:week(dayOf()),rules:47})
 }
 const validName=typeof alias==='string'&&/^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ0-9_-]{2,12}$/.test(alias)
 const now=Date.now()
 if(op==='profile'||op==='available'){
  const player=await playerId(data.key)
  if(op==='available'){
   if(!validName)return json({},400)
   const result=await stmt('SELECT '+freeSQL+' AS ok',...freeArgs(alias,player)).first()
   return json({available:!!result.ok})
  }
  const device=await deviceFor(player,data.device)
  if(!device)return json({},400)
  const owner=await ownName(db,player)
  if(!owner)return json({devices:[]})
  await seenDevice(db,player,device,now).run()
  const {results}=await stmt('SELECT substr(device,1,6) AS label,device=? AS current,seen FROM sky_devices WHERE player=? ORDER BY seen DESC LIMIT 10',device,player).all()
  return json({name:owner.alias,devices:results})
 }
 if(validName&&['friends','pulse','rename','addFriend','acceptFriend','removeFriend','favorite','decline','rivalry','create','join'].includes(op)){
  const player=await playerId(data.key)
  if(op==='rename'&&data.country!==undefined&&(typeof data.country!=='string'||!/^(?:[A-Z]{2})?$/.test(data.country)))return json({},400)
  const assigned=await nameFor(db,player,alias,op==='rename')
  if(!assigned)return json({error:'occupied'},409)
  data.alias=alias=assigned
  if(op==='rename'){
   const device=await deviceFor(player,data.device)
   if(device)await seenDevice(db,player,device,now).run()
  }
 }
 if(['friends','pulse','rename','addFriend','acceptFriend','removeFriend','favorite','decline','rivalry'].includes(op))return community({stmt,id,data,hero,now,json,validName})
 if(op==='create'){
  if(!validName)return json({},400)
  const room=Array.from(crypto.getRandomValues(new Uint8Array(7)),v=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[v%32]).join('')
  const s={...freshSeries(),chaos:data.chaos===true,players:[id],heroes:[hero],names:[alias],seen:[now,0]}
  const extra=[]
  if(data.target!==undefined){
   if(typeof data.target!=='string')return json({},400)
   const peer=await stmt('SELECT id FROM pilots WHERE tag=? AND seen>? AND available=1',data.target,now-22000).first()
   if(!peer||peer.id===id)return json({},409)
   const [a,b]=[id,peer.id].sort()
   const pair=await stmt('SELECT accepted FROM friendships WHERE a=? AND b=?',a,b).first()
   if(!pair?.accepted)return json({},403)
   s.reserved=peer.id;s.deadline=now+60000
   extra.push(stmt('UPDATE friendships SET host=?,room=?,until_ms=? WHERE a=? AND b=? AND accepted=1',id,room,s.deadline,a,b))
  }
  await db.batch([...extra,stmt('DELETE FROM battle_rooms WHERE expires<?',now),
   stmt('INSERT INTO battle_rooms VALUES(?,0,?,?)',room,now+roomTTL,JSON.stringify(s))])
  return json({code:room})
 }
 if(typeof code!=='string'||!/^[A-Z2-9]{7}$/.test(code))return json({},400)
 for(let tries=0;tries<6;tries++){
  const row=await stmt('SELECT rev,data FROM battle_rooms WHERE code=? AND expires>?',code,now).first()
  if(!row)return json({},404)
  const s=JSON.parse(row.data)
  if(s.reserved&&s.players.length===1&&now>s.deadline)s.closed=true
  let me=op==='watch'?-1:s.players.indexOf(id)
  if(op==='join'&&me<0){
   if(s.chaos&&data.chaosVersion!==1)return json({},426)
   if(s.reserved){
    if(s.reserved!==id)return json({},403)
    const [a,b]=[id,s.players[0]].sort()
    if(!await stmt('SELECT 1 FROM friendships WHERE a=? AND b=? AND accepted=1 AND room=? AND until_ms>?',a,b,code,now).first())return json({},409)
   }
   if(s.players.length===2||s.closed)return json({},409)
   if(!validName)return json({},400)
   s.players.push(id);s.names.push(alias);s.heroes??=[0];s.heroes.push(hero);me=1
  }
  if(me<0&&op!=='watch')return json({},403)
  const before=s.winner
  if(me>=0&&!s.closed){
   const away=now-s.seen[me]>20000
   s.seen[me]=now
   if(op==='leave'){
    // A round that is already decided counts before the exit does.
    settle(s,now);forfeit(s,me,now)
   }
   if(data.id===s.id&&data.round===s.round){
    if(Number.isInteger(data.emoji)&&data.emoji>=0&&data.emoji<16)s.cheers[me]=[data.emoji,now]
    if(data.ready&&s.players.length===2&&(!s.round||s.winner!==null)){
     s.ready[me]=true
     if(s.ready.every(Boolean)){
      if(s.winner!==null)Object.assign(s,freshSeries())
      nextRound(s,now)
     }
    }
    if(s.start&&s.winner===null&&data.inputs&&now>=s.start&&now<=s.start+33500){
     if(typeof data.inputs!=='string'||data.inputs.length>2400)return json({},400)
     let raw
     try{raw=atob(data.inputs)}catch{return json({},400)}
     if(raw.length>Math.floor((now-s.start)*.06)+18)return json({},400)
     const old=atob(s.tapes[me])
     if(raw.length>old.length&&raw.startsWith(old)){
      s.tapes[me]=data.inputs
      const r=replay(s,me)
      s.points[me]=r.points
      if(s.chaos){
       // Schedule from verified hits only. Never change an input already played.
       const inbox=s.attacks[1-me]
       for(const shot of r.shots.slice(s.processed[me])){
        const at=Math.max(Math.ceil((now-s.start)*.06)+150,shot.tick+150,(inbox.at(-1)?.at??-480)+480)
        if(at<1740)inbox.push({at,kind:shot.kind,side:(s.seed+inbox.length+me)%2})
       }
       s.processed[me]=r.shots.length
      }
     }
    }
   }
   if(!s.closed&&s.round&&s.winner===null&&now-s.seen[1-me]>20000){
    // If both lost the connection there is no fair winner.
    if(away)s.closed=true
    else forfeit(s,1-me,now)
   }
   if(!s.closed)settle(s,now)
   const change=stmt('UPDATE battle_rooms SET data=?,rev=rev+1,expires=? WHERE code=? AND rev=?',JSON.stringify(s),now+roomTTL,code,row.rev)
   let result
   if(before===null&&s.winner!==null){
    const w=s.winner
    const insert=stmt('INSERT OR IGNORE INTO battle_results SELECT ?,?,?,?,?,?,? FROM battle_rooms WHERE code=? AND rev=?',s.id,s.finished,s.players[w],s.players[1-w],s.names[w],s.names[1-w],s.wins[1-w],code,row.rev)
    result=(await db.batch([insert,change]))[1]
   }else result=await change.run()
   if(!result.meta.changes)continue
  }
  const {players,reserved,...view}=s
  return json({...view,forfeits:true,me,now:Date.now()})
 }
 return json({},503)
}

async function playerId(key){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key))
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
}
// The recovery secret stays on the device. Only encrypted snapshots reach D1.
async function backup(req,db,json){
 if(req.method!=='POST'||req.headers.get('Origin')!==origin)return json({},403)
 if(!req.headers.get('Content-Type')?.startsWith('application/json')||Number(req.headers.get('Content-Length'))>26000)return json({},400)
 const {token,op,version,payload}=await req.json().catch(()=>null)||{}
 if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))return json({},403)
 const owner=await playerId('backup:'+token)
 if(op==='read'){
  const row=await db.prepare('SELECT version,updated,payload FROM progress_backups WHERE owner=?').bind(owner).first()
  return row?json(row):json({},404)
 }
 if(op!=='save'||!Number.isSafeInteger(version)||version<0||typeof payload!=='string'||!/^[a-zA-Z0-9+/=]{40,24576}$/.test(payload))return json({},400)
 const now=Date.now()
 const result=version===0?
  await db.prepare('INSERT OR IGNORE INTO progress_backups VALUES(?,1,?,?)').bind(owner,now,payload).run():
  await db.prepare('UPDATE progress_backups SET version=version+1,updated=?,payload=? WHERE owner=? AND version=?').bind(now,payload,owner,version).run()
 return result.meta.changes?json({version:version+1,updated:now}):json({},409)
}

export default {async fetch(req,env){
 const url=new URL(req.url),path=url.pathname
 const headers={'Cache-Control':'no-store','Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'GET, POST, OPTIONS'}
 const json=(data,status=200)=>Response.json(data,{headers,status})
 const db=env.DB,day=dayOf()
 if(req.method!=='OPTIONS'&&path!=='/backup')await setup53(db)
 if(req.method==='OPTIONS')return new Response(null,{headers,status:204})
 if(path==='/backup')return backup(req,db,json)
 if(path==='/battle')return battle(req,db,json)
 const mode=Number(url.searchParams.get('mode')||0)
 if(!Number.isInteger(mode)||!modes[mode])return json({},400)
 const period=({today:'d'+day,week:'w'+week(day)})[url.searchParams.get('period')]||'all'
 // Historical Classic includes the original table without changing it.
 const legacy=mode===0&&period==='all'?
 " UNION ALL SELECT player,alias,points,achieved,'' AS country,0 AS avatar FROM scores":''
 const base='WITH entries AS (SELECT player,alias,points,achieved,country,avatar FROM boards WHERE mode=? AND period=?'+legacy+'), unique_best AS (SELECT *,row_number() OVER(PARTITION BY player ORDER BY points DESC,achieved) AS n FROM entries), ranked AS (SELECT *,row_number() OVER(ORDER BY points DESC,achieved,player) AS pos,lag(points) OVER(ORDER BY points DESC,achieved,player) AS rival FROM unique_best WHERE n=1) '
 const top=async()=> (await db.prepare(base+'SELECT coalesce(n.alias,p.name,r.alias) alias,r.points,coalesce(p.country,r.country) country,r.avatar,coalesce(c.frame,0) frame,coalesce(c.epithet,0) epithet FROM ranked r LEFT JOIN sky_names n ON n.player=r.player LEFT JOIN player_style c ON c.player=r.player LEFT JOIN pilots p ON p.player=r.player WHERE points>0 ORDER BY pos LIMIT 10').bind(mode,period).all()).results
 if(path==='/'&&req.method==='GET'){
  const rows=await top()
  return new Response(page+'<p>'+modes[mode]+' · <a href="?mode='+mode+'&period=today">Hoy</a> <a href="?mode='+mode+'&period=week">Semana</a> <a href="?mode='+mode+'">Histórico</a></p>'+(rows.length?'<ol>'+rows.map(s=>'<li>'+s.alias+'<strong>'+s.points+' pts</strong></li>').join('')+'</ol>':'<p>¡Consigue el primer puesto!</p>')+'<a href="'+origin+'/sky-bounce/">JUGAR</a>',{headers:{'Content-Type':'text/html;charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'"}})
 }
 if(path!=='/scores')return json({},404)
 if(url.searchParams.get('period')==='games'){
  if(req.method!=='POST'||req.headers.get('Origin')!==origin)return json({},403)
  if(!req.headers.get('Content-Type')?.startsWith('application/json')||Number(req.headers.get('Content-Length'))>256)return json({},400)
  const {key}=await req.json().catch(()=>null)||{}
  if(typeof key!=='string'||!/^[a-f0-9]{64}$/.test(key))return json({},403)
  const cursor=Number(url.searchParams.get('before')||Number.MAX_SAFE_INTEGER)
  if(!Number.isSafeInteger(cursor)||cursor<1)return json({},400)
  const {results}=await db.prepare('SELECT p.id,p.points,p.published,t.played,t.delayed,substr(t.device,1,6) AS device FROM partidas p LEFT JOIN sky_times t ON p.player=t.player AND p.run_id=t.run_id WHERE p.player=? AND p.mode=? AND p.id<? ORDER BY p.id DESC LIMIT 11').bind(await playerId(key),mode,cursor).all()
  return json({rows:results.slice(0,10),next:results.length>10?results[9].id:null})
 }
 if(req.method==='GET')return json({rows:await top()})
 if(req.method!=='POST'||req.headers.get('Origin')!==origin)return json({},403)
 if(!req.headers.get('Content-Type')?.startsWith('application/json')||Number(req.headers.get('Content-Length'))>150000)return json({},400)
 const {rules,alias,points,key,seed,inputs,country,avatar,playedAt,device,queued,runId=crypto.randomUUID()}=await req.json().catch(()=>null)||{}
 if(typeof runId!=='string'||!/^[0-9a-f-]{32,36}$/.test(runId)||typeof alias!=='string'||!/^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ0-9_-]{2,12}$/.test(alias)||
 typeof key!=='string'||!/^[a-f0-9]{64}$/.test(key)||typeof country!=='string'||!/^([A-Z]{2})?$/.test(country)||
 !Number.isInteger(avatar)||avatar<0||avatar>19||!Number.isInteger(seed)||seed<0||seed>4294967295||
 (mode===3&&![43,44,45,46,47].includes(rules))||(mode===5&&(seed>day||seed<19000))||typeof inputs!=='string'||inputs.length>144000||!Number.isSafeInteger(points)||points<0)return json({},400)
 let tape
 try{tape=atob(inputs)}catch{return json({},400)}
 const run=createRun(mode,seed,[44,45,46,47].includes(rules)?rules:43)
 for(let i=0;i<tape.length;i++){
  if(run.over)return json({},400)
  advance(run,tape.charCodeAt(i))
 }
 if(!run.over||run.points!==points)return json({},400)
 const player=await playerId(key)
 const now=Date.now()
 // One transaction keeps retries from adding a second result or changing its period.
 const assigned=await nameFor(db,player,alias)
 const installation=await deviceFor(player,device)
 const finished=Number.isSafeInteger(playedAt)&&playedAt>=Date.UTC(2025,0,1)&&playedAt<=now+120000?Math.min(playedAt,now):null
 const played=mode===5?seed:finished===null?null:Math.floor(finished/86400000)
 const periods=played===null?['all']:['all','d'+played,'w'+week(played)]
 const writes=periods.map(tag=>db.prepare(
  'INSERT INTO boards SELECT ?,?,?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM partidas WHERE player=? AND run_id=?) ON CONFLICT(mode,period,player) DO UPDATE SET alias=excluded.alias,points=excluded.points,achieved=excluded.achieved,country=excluded.country,avatar=excluded.avatar WHERE excluded.points>boards.points'
 ).bind(mode,tag,player,assigned,points,finished??now,country,avatar,player,runId))
 writes.push(db.prepare('INSERT OR IGNORE INTO sky_times SELECT ?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM partidas WHERE player=? AND run_id=?)').bind(player,runId,finished,installation,queued||finished===null||now-finished>60000?1:0,player,runId))
 if(installation)writes.push(seenDevice(db,player,installation,now))
 writes.push(db.prepare('INSERT OR IGNORE INTO partidas(player,run_id,mode,alias,avatar,country,points,published) VALUES(?,?,?,?,?,?,?,?)').bind(player,runId,mode,assigned,avatar,country,points,now))
 await db.batch(writes)
 // Compare this run against one best per other player. A lower run
 // would arrive behind existing ties. An actual best keeps its tie-break.
 const result=await db.prepare(base+`, mine AS (
   SELECT points,pos,rival FROM ranked WHERE player=?
 ), ahead AS (
   SELECT r.* FROM ranked r,mine m WHERE r.player<>? AND
    CASE WHEN m.points=? THEN r.pos<m.pos ELSE r.points>=? END
 ), nearest AS (SELECT * FROM ahead ORDER BY pos DESC LIMIT 1)
 SELECT m.*, (SELECT count(*)+1 FROM ahead) place,
   a.points target, coalesce(n.alias,p.name,a.alias) opponent
 FROM mine m LEFT JOIN nearest a ON 1
 LEFT JOIN sky_names n ON n.player=a.player LEFT JOIN pilots p ON p.player=a.player`)
 .bind(mode,period,player,player,points,points).first()
 const {place,target,opponent,...best}=result
 return json({best,comparison:points?{place,target,opponent}:null,alias:assigned})
}}
