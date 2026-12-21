'use strict'
// Play back a local rival under the same rules. Only the human run is uploaded.
let cpuLevel=null
function duel(link=false,personal=false){
 if(link){
  cpuLevel=null
  modal('DUELO',(personal?'Supera tu propia marca':modes[selected===4?0:selected]+' · Supera la marca recibida.')+'<p><label>Objetivo <input type="number" id="goal" value="'+target+'" min="1" max="99999"></label></p>Comparte tu resultado para devolver el reto.',[['JUGAR',()=>{target=Math.max(1,Math.min(99999,parseInt($('goal').value)||target));start()}],['MODOS',choose]])
  return
 }
 rowsMenu('DUELO',[
  ['Jugar contra la CPU','Rival virtual · También sin conexión',cpuMenu],
  ['Mi propia meta','Elige la puntuación que quieres superar',()=>{target=scores[0]?.points||10;duelSeed=Math.floor(random()*4294967296);challenge=true;duel(true,true)}],
  ['Reto por enlace','Juega y comparte tu marca por WhatsApp',()=>{cpuLevel=null;challenge=false;panel.close();start()}]
 ],'Elige cómo quieres competir.')
}
function cpuMenu(){
 const best=Math.max(scores[0]?.points||0,get('skyScores',[])[0]?.points||0)
 rowsMenu('RIVAL CPU',[
  ['Brisa · Fácil','Una partida corta para practicar',()=>playCPU(0)],
  ['Nova · Adaptable',best?'Ajustado a tu récord de '+best+' pts':'Empieza suave y se adapta a tus marcas',()=>playCPU(1)],
  ['Titán · Experto','Rachas largas y golpes perfectos',()=>playCPU(2)]
 ],'Verás la repetición de la CPU. Supera su marca final con la misma semilla.',[['VOLVER',()=>duel()]])
 function playCPU(i){
  cpuLevel=i;challenge=true;panel.close();start()
 }
}
function cpuReplay(level,seed){
 const bot=createRun(4,seed,serverRules()),inputs=[]
 let rng=seed
 const next=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296)
 const best=Math.max(scores[0]?.points||0,get('skyScores',[])[0]?.points||0)
 const goal=Math.round([5,Math.min(150,Math.max(9,best*.94)),Math.max(65,Math.min(300,best*1.25))][level]*(.85+next()*.3))
 let aim=0,previous=-1
 while(!bot.over){
  const ball=bot.balls[0]
  if(bot.hits!==previous){
   previous=bot.hits
   aim=next()<[.24,.43,.72][level]?0:(next()<.5?1:-1)*.32
  }
  const done=bot.points>=goal||bot.tick>14000
  const p=done?(ball.x>.5?0:1):ball.x+aim*bot.width
  const input=Math.round(255*Math.max(0,Math.min(1,p)))
  inputs.push(input);advance(bot,input)
 }
 return {name:['Brisa','Nova','Titán'][level],inputs,model:createRun(4,seed,serverRules()),score:bot.points}
}
function drawCPU(cpu){
 const m=cpu.model,w=Math.min(A*.22,H*.135),h=w*.87,x=L+A-w-8,y=H*.126
 ctx.save();ctx.translate(x,y)
 ctx.fillStyle='#14093be8';ctx.fillRect(0,0,w,h)
 ctx.strokeStyle='#bd91ff';ctx.lineWidth=2;ctx.strokeRect(0,0,w,h)
 ctx.textAlign='center';ctx.font=Math.max(12,w*.195)+'px Pixel, monospace'
 ctx.fillStyle='#ffe962';ctx.fillText('CPU · '+m.points,w/2,h*.24)
 ctx.fillStyle='#69f8fc';ctx.fillRect((m.p-m.width/2)*w,.86*h,m.width*w,3)
 if(!m.over)sprite(ctx,m.balls[0].x*w,(.31+m.balls[0].y*.62)*h,w*.135,false,10,0)
 else ctx.fillText('FIN',w/2,h*.63)
 ctx.restore()
}
