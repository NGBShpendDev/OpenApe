import * as T from 'three'
import {glow,load} from './scene.js'
import {gearCatalog,maxForge} from './equipment.js'
import {preferences} from './ui.js'
import {sound} from './foley.js'

// Reuse a single pair of meshes and one set of materials for each rarity.
function beacon(model,item){
  const object=new T.Group(),stone=model.clone()
  const color=item.rarity.color,rare=item.tier>=2
  stone.traverse(o=>{
    if(!o.isMesh)return
    o.castShadow=false
    if(o.name==='Heart'){
      o.material=o.material.clone()
      o.material.color.set(color)
      o.material.emissive.set(color).multiplyScalar(.85)
    }
  })
  const ring=new T.Mesh(new T.RingGeometry(.46,.49,48),new T.MeshBasicMaterial({
    color,transparent:true,depthWrite:false,side:T.DoubleSide
  }))
  ring.rotation.x=-Math.PI/2
  ring.position.y=.11
  const halo=glow(color,rare?2.6:1.55,.8)
  halo.position.y=.94
  const shaft=glow(color,1,.8)
  shaft.scale.set(rare ? .65 : .34,rare?6:3,1)
  shaft.position.y=rare?1.9:1.14
  object.add(stone,ring,halo,shaft)
  return object
}

export function createLoot(scene,p,equipment,fx,hud,persist,handle,floor,onTake){
  const active=[],queue=[],models=new Map()
  const notice=document.createElement('button')
  notice.id='spoils'
  notice.hidden=true
  notice.setAttribute('aria-live','polite')
  document.getElementById('overlay').append(notice)
  const nearby=document.createElement('button')
  nearby.id='nearLoot'
  nearby.hidden=true
  nearby.onclick=()=>handle('Loot')
  document.getElementById('overlay').append(nearby)
  const markers=new Map()
  const marker=glow(0xffce79,.85,.85)
  let scan=0
  let model,shown=0
  load('armory/loot').then(root=>model=root).catch(()=>{model=new T.Group()})
  function spawn(e){
    const {coins,drops,boss,bonus}=equipment.spoils(e)
    equipment.rewards.kill(e,boss)
    if(bonus)hud.toast('Hunt complete · Bonus gear dropped')
    // Resolve simultaneous pickups in signature-first order.
    for(let i=drops.length-1;i>=0;i--){
      const origin=e.pos.clone()
      if(i)origin.x+=1.18
      active.push({item:gearCatalog[drops[i]],origin,age:0})
    }
    return coins
  }
  function receive(id){
    if(!equipment.pending.includes(id))return
    const reward=equipment.collect(id)
    if(!reward){hud.toast('Pack full · Collect later with Shift U');return}
    persist()
    onTake?.()
    queue.push(reward)
    const {item}=reward
    const rare=item.tier>=2
    if(!preferences.motion){
      const tint=new T.Color(item.rarity.color)
      fx.emit(p,tint,rare?1.55:.75,rare?22:8)
      if(rare)fx.seal(p,tint,3.3)
    }
    sound(rare?'relic':'take')
  }
  function announce({item,rank,overflow}){
    const locked=equipment.required(item.id)>equipment.level()
    const action=overflow?'Max forge · +1 camp ward':rank?'Reinforced +'+rank+' / '+maxForge:
      locked?'Stored · Requires level '+equipment.required(item.id):'Added to armory'
    notice.style.setProperty('--gem',item.rarity.color)
    notice.classList.toggle('valuable',item.tier>=2)
    notice.innerHTML=`<img alt="" src="art/armory/icon-${item.id}.webp"><span>
      <small>${item.rarity.name} · ${item.kind}</small>
      <strong>${item.name}</strong><span>${action}</span></span><kbd>U</kbd>`
    notice.hidden=false
    shown=item.tier>=2?5:3.7
    hud.inspectDrop(item.id)
    notice.onclick=()=>{
      hud.inspectDrop(item.id)
      handle('KeyU')
    }
  }
  // A kill saves the rolled ID. Leaving before the pickup reaches the hero
  // delivers the item on reload, even when its boss can no longer respawn.
  const recovered=[...equipment.pending]
  function tick(dt){
    scan-=dt
    if(scan<=0){
      scan=.4
      const piles=equipment.rewards.nearby(p,'hero',40)
      for(const [pile,o] of markers)if(!piles.includes(pile)){
        scene.remove(o)
        markers.delete(pile)
      }
      for(const pile of piles)if(!markers.has(pile)){
        const o=marker.clone()
        o.position.set(pile.x,floor(pile.x,pile.z)+.45,pile.z)
        markers.set(pile,o)
        scene.add(o)
      }
      const n=piles.filter(x=>Math.hypot(p.x-x.x,p.z-x.z)<=12).length
      nearby.hidden=!n
      if(n)nearby.textContent='Loot nearby · '+n+'  ·  Shift U'
    }
    if(recovered.length)for(const id of recovered.splice(0))receive(id)
    if(shown>0){
      shown-=dt
      if(shown<=0){
        notice.hidden=true
        hud.inspectDrop(null)
      }
    }
    if(shown<=0&&queue.length)announce(queue.shift())
    for(let i=active.length-1;i>=0;i--){
      const drop=active[i],{item,origin}=drop
      drop.age+=dt
      if(model&&!drop.object){
        if(!models.has(item.tier))models.set(item.tier,beacon(model,item))
        drop.object=models.get(item.tier).clone()
        scene.add(drop.object)
      }
      const age=drop.age,dist=p.distanceTo(origin)
      if(drop.pull==null&&age>.38&&(dist<3.5||age>3.25))drop.pull=age
      const u=drop.pull==null?0:Math.min(1,(age-drop.pull)/.48)
      if(u>=1||dist>85||preferences.motion&&drop.pull!=null){
        if(drop.object)scene.remove(drop.object)
        active.splice(i,1)
        receive(item.id)
        continue
      }
      if(!drop.object)continue
      const o=drop.object
      o.position.copy(origin)
      const [stone,ring,halo,shaft]=o.children
      stone.position.y=.94
      if(!preferences.motion){
        stone.position.y+=Math.sin(age*3.4)*.11
        stone.rotation.y=age*2.2
        ring.scale.setScalar(1+.1*Math.sin(age*4))
        o.scale.setScalar(Math.min(1,age*4)*(1-u*.55))
        if(u){
          ring.visible=shaft.visible=false
          o.position.lerp(p,u*u)
          o.position.y+=Math.sin(Math.PI*u)*1.6+.52*u
        }
      }
      halo.position.y=stone.position.y
    }
  }
  return {spawn,tick}
}
