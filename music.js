'use strict'
// Scale degrees, one character per eighth note. The second phrase answers the first.
const soundtrack=(()=>{
 const major=[0,2,4,5,7,9,11],minor=[0,2,3,5,7,8,10]
 // title, bpm, tonic, scale, progression, melody, kick positions, bass positions
 const songs=[
  ['Menú · Cielo de azúcar',108,60,major,'05430534',
   '4-524-20 1-24-5-7 6-4-2134 5--42-1- 4-527-54 2-025-47 8-754-21 0---2-14','08a','0368be'],
  ['Espacio · Órbita azul',88,62,minor,'05360526',
   '7---4-2- --357--9 8-75--32 4---1--- 7-9-b-94 5--7-32- --426-84 1---4-6-','0a','08'],
  ['Océano · Marea de sol',112,65,major,'30453041',
   '--5-75-3 2-42--40 -161-4-2 0--25-7- -57-89-7 4-20-24- 6-14--76 5-321---','048c','269ae'],
  ['Selva · Lianas',116,57,minor,'03650364',
   '0-240-24 --53-753 6-41--46 5-325--- 7-427-42 3-575-3- 6--41-62 4-210-1-','06ac','0368ac'],
  ['Volcán · Magma',142,52,minor,'00560534',
   '7-747-94 7-274-20 5-757-85 6-861-46 7-9b7-94 5-837-53 7-575-32 4--6421-','048c','2367abef'],
  ['Neón · Avenida 88',124,59,minor,'53065304',
   '5--7-895 3-575-32 4-79--47 6-841--- 9-875-32 3--5-757 9-742-10 4-64--21','048ac','0268ae'],
  ['Sky Battle · Pulso final',134,62,minor,'06350456',
   '0-047-42 6-416-41 3-357-53 5-735-32 7-97b-94 4-647-64 8-759-75 6-841-46','0368ac','024689ce']
 ,['Luceros',120,62,major,'03450543','0-247-94 5-423-1- 2-457-98 9-754-2- 4-247-54 2-456-78 9-754-21 0---4-2-','048c','0268ae'],
 ['Boreal',92,57,minor,'50362430','7-9-4-20 1---3-5- 6-84-5-7 4---2-3- 9-b-7-42 5-3-10-- 2-4-6-43 0---4---','08','048c'],
 ['Kilovatio',144,55,minor,'06530346','0-704-70 6-956-42 575-8-75 3-535-43 0-207-24 353-757- 4-664-42 681-6421','048ac','02468ace'],
 ['Sakura',104,65,major,'30543140','2--4-57- 9-75-420 4-57--9- 754--2-- 2--4-57- 9-754-20 0-247-54 2--0----','08c','068e']
 ].map(([title,bpm,key,scale,bars,hook,kick,bass])=>({title,bpm,key,scale,bars,hook:hook.replaceAll(' ',''),kick,bass}))
 const hz=n=>440*2**((n-69)/12)
 function pitch(song,degree){
  return song.key+song.scale[(degree%7+7)%7]+12*Math.floor(degree/7)
 }
 function synth(ac,out){
  const noise=ac.createBuffer(1,Math.ceil(ac.sampleRate*.23),ac.sampleRate)
  const samples=noise.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  function note(bus,t,n,d,v,wave='triangle',attack=.006,slide=0){
   const o=ac.createOscillator(),g=ac.createGain()
   o.type=wave;o.frequency.setValueAtTime(hz(n),t)
   if(slide)o.frequency.exponentialRampToValueAtTime(hz(n+slide),t+d*.55)
   g.gain.setValueAtTime(0,t)
   g.gain.linearRampToValueAtTime(v,t+attack)
   g.gain.exponentialRampToValueAtTime(.0001,t+d)
   o.connect(g).connect(bus);o.start(t);o.stop(t+d+.005)
  }
  function drum(t,snare){
   const n=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain()
   n.buffer=noise;f.type='highpass';f.frequency.value=snare?1400:7100
   const d=snare?.15:.055
   g.gain.setValueAtTime(snare?.11:.056,t);g.gain.exponentialRampToValueAtTime(.0001,t+d)
   n.connect(f).connect(g).connect(out);n.start(t);n.stop(t+d)
  }
  function step(id,k,t,energy,mood=null){
   // Stage moods: 0 wind, 1 moon, 2 stars, 3 changing base, 4 turbo.
   if(mood===1)energy=0
   const s=songs[id],bar=Math.floor(k/16)%8,root=+s.bars[bar],i=k%16
   const speed=(energy===3?1.13:energy===2?1.07:1)*([1,.8,1,1,1.16][mood]||1)
   const u=15/(s.bpm*speed),pos=i.toString(16)
   const play=(degree,d,v,wave='triangle',delay=0,attack=.006)=>note(out,t+delay,pitch(s,degree),d,v,wave,attack)
   if(s.kick.includes(pos)){
    note(out,t,48,.26,.30,'sine',.003,-19)
    note(out,t,74,.038,.06,'triangle',.002,-24)
   }
   if((i===4||i===12)&&id!==1&&mood!==1)drum(t,true)
   if(mood!==1&&i%4===2||mood===4&&i%2===0||energy>=2&&i%2===0||energy===3)drum(t,false)
   if(s.bass.includes(pos))play(root-14+(i===14?4:0),u*3,.20,id===4?'triangle':'sine')
   if(i===0||i===8){
    for(const n of [0,2,4])play(root+n-7,u*10,.051,'triangle',0,u*.68)
   }
   if(id===1&&i%3===0)play(root+[0,4,7,9,7,4][i/3],u*6,.075,'sine')
   if(id===2&&i%4===2)for(const n of [0,2,4])play(root+n,.18,.044)
   if(id===3&&[3,6,9,11,14].includes(i))note(out,t,i%2?54:63,.15,.13,'sine',.002,-6)
   if((id===4||id===5||id===6)&&i%2===1)play(root+[0,2,4,7][Math.floor(i/2)%4]-7,u*1.6,.03,'sawtooth')
   if(i%2===0){
    const motif=s.hook[bar*8+i/2]
    if(motif!=='-'){
     const n=parseInt(motif,16),len=u*(s.hook[bar*8+i/2+1]==='-'?5:3)
     const timbre=['triangle','sine','sine','triangle','sawtooth','square','triangle','triangle','sine','triangle','sine'][id]
     play(n,len,id===4||id===5?.065:.115,timbre)
     play(n,len*.94,.028,'sine',3*u)
     if([2,3,6].includes(id))play(n+7,.12,.038,'sine')
    }
   }
   if(energy>=1&&i%4===3)play(root+4,u*2,.056,'triangle')
   if(energy>=2&&i%4===0)play(root-7,u*2,.046,'square')
   if(energy===3&&i%2===1)play(root+[7,9,11,9][(i>>1)%4],u*2,.054,'sine')
   if(mood===0&&i%2===0)play(root+[0,2,4,6,7,6,4,2][i/2],u*3,.034,'sine',0,u*.8)
   if(mood===1&&i%8===0)play(root+7+(i?4:0),u*7,.06,'sine',0,u*1.5)
   if(mood===2&&i%4===1)play(root+[14,18,16,21][i>>2],.16,.05,'sine')
   if(mood===3&&i%4===0)play(root-7+(i%8?4:0),u*2,.05,'square')
   if(mood===4&&i%4===2)play(root-7,u,.05,'sawtooth')
   return u
  }
  return {step,note}
 }
 let prefs={music:55,effects:75,mute:false,vibration:false}
 try{
  prefs.mute=localStorage.skySound==='off'
  Object.assign(prefs,JSON.parse(localStorage.skyMixer||'{}'))
 }catch{}
 let ac,master,fx,bus,engine,timer,active=-1,desired=0,preview=null
 let cursor=0,next=0,energy=0,feel=null,barTime=[],lastCue=-1
 function volume(){
  if(!ac)return
  const t=ac.currentTime
  master.gain.setTargetAtTime(prefs.mute||document.hidden?0:.85,t,.009)
  fx.gain.setTargetAtTime(prefs.effects/100,t,.012)
  if(bus)bus.gain.setTargetAtTime(prefs.music/100,t,.012)
 }
 function schedule(){
  if(active<0||document.hidden)return
  const t=ac.currentTime
  if(next<t)next=t+.01
  while(next<t+.115){
   if(cursor%16===0)barTime.push({time:next,root:+songs[active].bars[Math.floor(cursor/16)%8]})
   if(barTime.length>3)barTime.shift()
   next+=engine.step(active,cursor++,next,energy,preview===null?feel:null)
  }
 }
 function update(){
  if(!ac)return
  const id=prefs.mute||!prefs.music||document.hidden?-1:preview??desired
  volume()
  if(active===id)return
  if(bus){
   const old=bus
   old.gain.setTargetAtTime(0,ac.currentTime,.028)
   setTimeout(()=>old.disconnect(),250)
  }
  clearInterval(timer);active=id;bus=null;cursor=0;barTime=[]
  if(id<0)return
  bus=ac.createGain();bus.gain.value=0;bus.connect(master)
  engine=synth(ac,bus);volume()
  next=ac.currentTime+.025
  schedule();timer=setInterval(schedule,35)
 }
 function unlock(){
  const Audio=window.AudioContext||window.webkitAudioContext
  if(!Audio)return
  if(!ac){
   try{ac=new Audio()}catch{return}
   master=ac.createGain();master.gain.value=0
   const limiter=ac.createDynamicsCompressor()
   limiter.threshold.value=-9;limiter.ratio.value=5;limiter.knee.value=6
   master.connect(limiter).connect(ac.destination)
   fx=ac.createGain();fx.connect(master)
   engine=synth(ac,master)
   update()
  }
  if(ac.state!=='running')ac.resume().catch(()=>{})
 }
 function track(id){
  if(desired!==id){desired=id;energy=0;update()}
 }
 function intensity(run,urgent=false){
  energy=run.fire||urgent?3:run.combo>=3||run.hits>=18?2:run.combo>=2||run.hits>=8?1:0
 }
 function cue(type,run={}){
  if(document.hidden||prefs.mute)return
  const burst=type==='perfect'&&run.fire===600
  if(prefs.vibration&&navigator.vibrate&&['hit','perfect','save','win','record','fanfare'].includes(type))navigator.vibrate(type==='fanfare'?[36,55,65]:burst?[22,35,28]:type==='hit'?8:18)
  if(!ac||!prefs.effects)return
  const now=ac.currentTime
  if(now-lastCue<.035&&(type==='hit'||type==='perfect'))return
  lastCue=now
  const s=songs[active>=0?active:Math.max(0,desired)]
  const root=barTime.filter(b=>b.time<=now).at(-1)?.root??+s.bars[0]
  const at=(d,delay,v=.15,len=.34)=>engine.note(fx,now+delay,pitch(s,d),len,v)
  if(type==='fanfare'){
   ;[0,2,4,7,9,11,14].forEach((n,i)=>at(n,i*.085,.15,.36))
   ;[0,4,7,9,14].forEach(n=>at(n,.78,.115,1.05))
   ;[0,7,4].forEach((n,i)=>at(n,.52+i*.085,.11,.29))
  }else if(type==='milestone'){
   ;[4,7,11].forEach((n,i)=>at(root+n,.08+i*.075,.115,.32))
  }else if(type==='hit')at(root+[0,2,4][run.hits%3],0,.21)
  else if(type==='perfect'){
   const rise=Math.min(7,Math.max(0,(run.combo||1)-1))
   for(const n of [0,2,4])at(root+rise+n,0,.108,.41)
   at(root+rise+7,.048,.125)
   if(profile.skin>=4)at(root+[0,2,4,7,9][profile.skin%5],.115,.10,.26)
   if(burst){
    ;[0,2,4,7,9,11].forEach((n,i)=>at(root+n,i*.056,.135,.48))
    engine.note(fx,now,55,.52,.24,'sine',.005,-24)
   }
  }else{
   const tune={hero:[0,(profile.skin%5)+2,7+profile.skin%4],win:[0,2,4,7,4,9,11],lose:[4,3,1,-3],record:[0,4,7,9,11,9,14],start:[0,4,7],save:[-3,0,4],item:[4,7,9],tap:[4,7]}[type]
   tune?.forEach((n,i)=>at(n,i*(type==='lose'?.155:.095),.18,i===tune.length-1?.67:.3))
  }
 }
 function init(){
  const el=id=>document.getElementById(id),dialog=el('mixer'),pick=el('playlist')
  songs.forEach((s,i)=>pick.add(new Option(s.title,i)))
  const waves=el('waves').getAttribute('d')
  function refresh(){
   el('waves').setAttribute('d',prefs.mute||!(prefs.music||prefs.effects)?'M10 5l2 2 2-2 1 1-2 2 2 2-1 1-2-2-2 2-1-1 2-2-2-2z':waves)
   for(const k of ['music','effects']){
    el(k).value=prefs[k];el(k+'Value').textContent=prefs[k]+' %'
   }
   for(const k of ['mute','vibration']){
    el(k).setAttribute('aria-pressed',prefs[k])
    el(k).querySelector('b').textContent=prefs[k]?'Sí':'No'
   }
   el('vibration').disabled=!navigator.vibrate
   if(!navigator.vibrate)el('vibration').querySelector('b').textContent='No disponible'
   el('listen').textContent=preview===null?'▶ Escuchar':'■ Parar'
   try{localStorage.skyMixer=JSON.stringify(prefs)}catch{}
   update()
  }
  for(const k of ['music','effects']){
   el(k).oninput=e=>{prefs[k]=Number(e.target.value);prefs.mute=false;refresh()}
  }
  el('effects').onchange=()=>cue('tap')
  for(const k of ['mute','vibration'])el(k).onclick=()=>{
   prefs[k]=!prefs[k];refresh()
   if(k==='vibration')navigator.vibrate(prefs[k]&&!prefs.mute?25:0)
  }
  function listen(){
   preview=Number(pick.value);prefs.mute=false
   if(!prefs.music)prefs.music=45
   refresh()
  }
  pick.onchange=listen
  el('listen').onclick=()=>{if(preview===null)listen();else{preview=null;track(-1);refresh()}}
  el('audio').onclick=()=>{
   const playing=state==='play'
   if(playing)mode('pause')
   pick.value=String(playing?playSong():0)
   dialog.onclose=()=>{preview=null;track(playing?-1:0);refresh();if(playing){resume();if(document.hidden)pause()}}
   dialog.showModal()
  }
  refresh()
  for(const evt of ['pointerdown','touchend','keydown','click'])document.addEventListener(evt,unlock,{capture:true,passive:true})
  document.addEventListener('visibilitychange',update)
  window.addEventListener('pagehide',()=>{if(ac)ac.suspend().catch(()=>{})})
  window.addEventListener('pageshow',()=>{if(ac)unlock()})
 }
 function quickMute(){
  document.getElementById('mute').click()
  return prefs.mute
 }
 return {beat:()=>active<0||!ac?1:.7+.65*Math.cos(ac.currentTime*songs[active].bpm*Math.PI/30),track,intensity,mood:kind=>{feel=kind},cue,init,songs,synth,quickMute,muted:()=>prefs.mute}
})()
