// The Endless Mire. A solo survival run on the Drowned Ring, far outside the
// map. Its foes never enter a save, and only the best run and its reward do.
import * as T from 'three'
import {transact} from './wallet.js'
import {createBoard} from './run-board.js'
import {dialog} from './ui.js'
import {arena} from './drowned-ring.js'

export const boons={
  edge:{name:'Keen Edge',note:'Deal 15% more damage.'},
  hide:{name:'Bog Hide',note:'Take 12% less damage.'},
  leech:{name:'Mire Leech',note:'Each defeat restores 7 health.'},
  well:{name:'Deep Well',note:'Recover 5 more mana a second.'},
  haste:{name:'Quick Rites',note:'Spells recover 18% faster.'},
  storm:{name:'Storm Bell',note:'Each defeat shocks nearby foes for 45 damage.'},
  poise:{name:'Still Water',note:'Counter windows last half a second longer.'}
}
export const boonLimit=3
export const kinds=['dreadling','frostclaw','ashknight','bogfiend','iceshard','shadeguard','thorncaller','hellhound']
export const champions=['pyreking','rimewing','sporeheart']
const names={dreadling:'Dreadling',frostclaw:'Frostclaw',ashknight:'Ashknight',bogfiend:'Bogfiend',iceshard:'Iceshard',
  shadeguard:'Shadeguard',thorncaller:'Thorncaller',hellhound:'Hellhound',pyreking:'Drowned Pyre King',rimewing:'Drowned Rimewing',sporeheart:'Drowned Sporeheart'}
const heights={dreadling:1.7,frostclaw:2,ashknight:2.6,bogfiend:2.2,iceshard:2.6,shadeguard:2.1,thorncaller:2.1,hellhound:1.6}
// Kinds join one wave at a time, so an early run is readable.
export function waveOf(n,random=Math.random){
  const champion=n%5===0?champions[(n/5-1)%3]:null
  const known=kinds.slice(0,Math.min(kinds.length,1+n))
  const foes=Array.from({length:champion?Math.min(4,1+Math.floor(n/5)):Math.min(12,2+Math.ceil(n*.8))},()=>known[Math.floor(random()*known.length)])
  if(champion)foes.unshift(champion)
  return {foes,champion,hp:Math.round(82*(1+.15*(n-1))),power:Math.min(1.9,.7+.045*n),tempo:Math.min(1.3,.94+.014*n),together:Math.min(5,2+Math.ceil(n/3))}
}
export function offerOf(taken,random=Math.random){
  const left=Object.keys(boons).filter(k=>(taken[k]||0)<boonLimit),out=[]
  while(left.length&&out.length<3)out.push(...left.splice(Math.floor(random()*left.length),1))
  return out
}
export const prizeOf=waves=>waves*9+Math.floor(waves/5)*40
// A damaged or missing record is replaced, never trusted.
export function recordRun(save,waves,score){
  const old=save.endless,number=n=>Number.isSafeInteger(n)&&n>0?n:0
  const row=save.endless={waves:number(old?.waves),score:number(old?.score),runs:number(old?.runs)+1}
  const best=score>row.score
  row.waves=Math.max(row.waves,waves);row.score=Math.max(row.score,score)
  return best
}
const {sin,cos,hypot,min,max,PI,random}=Math
export function createEndless(g){
  const {save,p,hud,fx,scene,load,enemies}=g
  const board=createBoard('mireBoard')
  let place=null,pool=null,run=null,loading=false
  async function prepare(){
    place=await arena(load);scene.add(place.root)
    const {createMonster}=await import('./monsters.js')
    const make=async(id,h,captain=false)=>{
      const o=await createMonster(id,h,load)
      const ring=enemies[0].ring.clone();ring.material=ring.material.clone();ring.visible=o.visible=false
      scene.add(o,ring)
      const e={id,name:names[id],x:arena.x,z:arena.z,h,o,ring,pos:o.position,hp:0,max:1,seal:0,boss:0,cd:1,wind:0,turn:0,phase:1,
        dead:Infinity,deathAge:2,endless:true,captain}
      enemies.push(e);return e
    }
    pool=await Promise.all([...kinds,...kinds.slice(0,4)].map(id=>make(id,heights[id])))
    pool.champions=await Promise.all(champions.map(id=>make(id,4.1,true)))
  }
  const alive=()=>run?run.live.filter(e=>!e.dead).length:0
  function clear(){
    for(const e of [...pool||[],...pool?.champions||[]]){g.reset(e);e.hp=0;e.dead=Infinity;e.deathAge=2;e.o.visible=e.ring.visible=false}
  }
  function stop(){
    if(!run)return
    run=null;clear();place.show(false);board.hide()
    document.body.classList.remove('onRun')
  }
  async function start(){
    if(run||loading||!g.ready())return hud.toast('Finish what you are doing and stand safely on foot first')
    loading=true
    try{if(!pool){hud.toast('The Drowned Ring rises…',2500);await prepare()}}
    catch(e){console.warn(e);return hud.toast('The Drowned Ring could not be loaded')}
    finally{loading=false}
    if(!g.ready())return hud.toast('Stand safely on foot, then try again')
    const back=[p.x,p.z]
    g.travel(arena.x,arena.z+9)
    run={back,wave:0,score:0,kills:0,rest:2.2,queue:[],live:[],taken:{},best:0,chain:0,chainUntil:0,time:0,done:0}
    place.show(true);document.body.classList.add('onRun')
    g.refresh();hud.reveal('The Endless Mire')
  }
  function next(){
    const w=waveOf(++run.wave);run.spec=w;run.queue=w.foes;run.live=[];run.spawnAt=0
    hud.reveal(w.champion?'Wave '+run.wave+' · '+names[w.champion]:'Wave '+run.wave)
    if(w.champion)g.sound('roar')
  }
  function spawn(){
    const i=run.queue.findIndex(id=>[...pool,...pool.champions].some(e=>e.id===id&&e.dead===Infinity&&e.deathAge>=1.4))
    // Every body of this kind is busy. Borrow another kind sooner than wait.
    const free=pool.find(e=>e.dead===Infinity&&e.deathAge>=1.4)
    const id=i<0?free?.id:run.queue[i]
    if(!id)return
    run.queue.splice(max(0,i),1)
    const e=[...pool,...pool.champions].find(e=>e.id===id&&e.dead===Infinity&&e.deathAge>=1.4)
    // Rise away from the player, inside the rim.
    const away=Math.atan2(p.x-arena.x,p.z-arena.z)+PI+(random()-.5)*2.3,w=run.spec
    e.x=arena.x+sin(away)*13;e.z=arena.z+cos(away)*13
    e.max=Math.round(w.hp*(e.captain?6.5:{ashknight:1.35,iceshard:1.35,dreadling:.75}[e.id]||1));e.power=w.power*(e.captain?1.25:1);e.tempo=w.tempo
    e.dead=0;e.deathAge=0;g.reset(e);e.cd=1.3+random();e.o.visible=true;e.angry=99
    run.live.push(e);fx.emit(e.pos,0x6bffc8,e.h,16)
  }
  function finish(won=false){
    const {wave,score,back,kills}=run,waves=won?wave:max(0,wave-1)
    const best=recordRun(save,waves,score),prize=prizeOf(waves)
    stop();g.travel(...back);g.refresh()
    if(prize)transact(save,prize,'Endless Mire · Wave '+waves)
    g.onEnd?.(waves);g.persist()
    hud.reveal(waves+(waves===1?' wave':' waves')+' survived')
    hud.toast(score.toLocaleString('en-US')+' points · '+kills+' defeated'+(best?' · New best run':'')+(prize?' · +'+prize+' Mudmarks':''),6000)
  }
  function choose(){
    const options=offerOf(run.taken),mine=run
    let picked=false
    const box=dialog('Wave '+run.wave+' cleared','<p>Choose one gift for the rest of this run. Close this to rest instead and recover 35% health.</p><div class="pauseList boonList">'+
      options.map(k=>`<button data-boon="${k}"><span>${boons[k].name}${run.taken[k]?' · '+(run.taken[k]+1):''}<small>${boons[k].note}</small></span></button>`).join('')+
      '<button data-leave><span>Leave with your reward<small>+'+prizeOf(run.wave)+' Mudmarks</small></span></button></div>',null,'The Endless Mire')
    box.addEventListener('close',()=>{if(run===mine&&!picked)g.heal(.35)},{once:true})
    for(const b of box.querySelectorAll('[data-boon]'))b.onclick=()=>{
      picked=true;run.taken[b.dataset.boon]=(run.taken[b.dataset.boon]||0)+1;g.heal(.12);box.close()
    }
    box.querySelector('[data-leave]').onclick=()=>{picked=true;box.close();finish(true)}
  }
  function offer(back){
    const best=save.endless,ready=g.ready()
    const box=dialog('The Endless Mire','<p>Hold the Drowned Ring against waves that never stop. Choose a gift after each wave. A champion comes every fifth. Your journey, health and gear are safe if you fall.</p>'+
      `<p><b>${best?.score?'Best run · Wave '+best.waves+' · '+best.score.toLocaleString('en-US')+' points':'No run yet'}</b></p>`+
      `<div class="pauseList"><button id="enterMire" ${ready?'':'disabled'}><span>Enter the ring${ready?'':'<small>Stand safely on foot in the open world first</small>'}</span></button></div>`,back)
    box.querySelector('#enterMire').onclick=()=>{box.close();start()}
  }
  const level=k=>run?.taken[k]||0
  return {
    offer,start,stop,get active(){return !!run},get state(){return run},
    retire(){if(run)finish()},
    defeat(){if(run)finish()},
    dealt:()=>1+.15*level('edge'),taken:()=>1-.12*level('hide'),window:()=>.5*level('poise'),
    hurt(){if(run)run.chain=0},
    // Returns true when the ring owns this foe, which skips world rewards.
    victory(e){
      if(!e.endless)return false
      e.dead=Infinity
      if(!run)return true
      run.kills++;run.chain=run.time<run.chainUntil?min(run.chain+1,9):1;run.chainUntil=run.time+5
      const points=Math.round((e.captain?600:100)*(1+.1*(run.wave-1))*(1+.1*(run.chain-1)));run.score+=points
      g.hit(e.pos,'+'+points+(run.chain>1?' · ×'+run.chain:''),'#ffe08f',e.h+.5)
      if(level('leech'))g.heal(0,7*level('leech'))
      if(level('storm'))run.shock={x:e.pos.x,z:e.pos.z,amount:45*level('storm')}
      return true
    },
    tick(dt){
      if(!run)return
      run.time+=dt
      const dx=p.x-arena.x,dz=p.z-arena.z,r=hypot(dx,dz)
      if(r>40)return stop()
      if(r>arena.limit){p.x=arena.x+dx*arena.limit/r;p.z=arena.z+dz*arena.limit/r}
      for(const e of run.live){
        if(e.dead)continue
        const x=e.pos.x-arena.x,z=e.pos.z-arena.z,d=hypot(x,z)
        if(d>arena.limit){e.pos.x=arena.x+x*arena.limit/d;e.pos.z=arena.z+z*arena.limit/d;if(e.rush)e.rush=null}
        e.angry=99
      }
      place.tick(run.time)
      if(level('well'))g.mana(5*level('well')*dt)
      if(level('haste'))g.cool(.18*level('haste')*dt)
      if(run.shock){
        const s=run.shock;run.shock=null
        for(const e of [...run.live])if(!e.dead&&hypot(e.pos.x-s.x,e.pos.z-s.z)<6)g.shock(e,s.amount)
        if(!run)return
      }
      const left=run.queue.length+alive()
      board.show(run.wave?'Wave '+run.wave:'Get ready',run.score.toLocaleString('en-US'),run.wave&&left?left+(left===1?' foe left':' foes left'):'')
      if(run.rest>0){
        if((run.rest-=dt)>0)return
        if(run.wave&&!run.offered){run.offered=true;run.rest=1.6;choose()}
        else{run.offered=false;next()}
        return
      }
      if(run.queue.length&&alive()<run.spec.together&&run.time>=run.spawnAt){spawn();run.spawnAt=run.time+.7}
      if(!left&&run.done<run.wave){run.done=run.wave;run.rest=1.1}
    }
  }
}
