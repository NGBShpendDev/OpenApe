import {formation,sortie,harvest,canHarvest} from './aerial.js'
import {cameraBlocked} from './parkour.js'
import {aerialFx} from './aerial-fx.js'
import {sound} from './foley.js'

// One active formation per mount. A target in overlapping circles gets the
// hit only once. Every ray must clear the terrain and nearby structures.
export function aerialCombat({chain,scene,camera,dragon,aim,p,fx,hud,enemies,blocked,damage,solids,floor,reduced,low}){
 const {id,tint,core}=dragon.element,move=sortie(id)
 const dark=id==='dark',ice=id==='ice'
 const draw=aerialFx(scene,dragon.element,low)
 const sample=p.clone(),impact=p.clone(),struck=new Set()
 let rays=[],walls=[],age=0,ready=0
 const ground=(x,z)=>Math.max(-.28,floor(x,z))
 function clear(from,to){
   const steps=Math.ceil(from.distanceTo(to)/.42)
   for(let i=1;i<=steps;i++){
     sample.lerpVectors(from,to,i/steps)
     if(sample.y<ground(sample.x,sample.z)||walls.some(a=>cameraBlocked(a,sample,floor)))return false
   }
   return true
 }
 function reset(){
   rays=[];walls=[];struck.clear()
   draw(rays,0,camera,true)
 }
 function start(t,primary){
   if(t<ready)return hud.toast(move.name+' ready in '+Math.ceil(ready-t)+'s')
   const targets=dark?harvest(enemies,p,primary,blocked):formation(id,p,aim,primary?.pos,ground)
   if(!targets.length)return hud.toast('Fly within 33 m of an enemy to harvest')
   if(primary&&!dark&&blocked(primary))return hud.toast(blocked(primary))
   walls=solids.filter(a=>!a.person&&Math.hypot(p.x-a.x,p.z-a.z)<80+a.r)
   age=0;struck.clear()
   rays=targets.map((goal,i)=>({
     from:p.clone(),to:dark?goal.pos.clone():p.clone().set(goal.x,goal.y,goal.z),
     e:dark?goal:null,delay:dark?.14+.09*i:goal.delay,lane:dark?i-1:goal.lane,
     show:false,done:false,u:0
   }))
   ready=t+move.cooldown
   sound('breath')
   return true
 }
 function hit(e,point){
   if(e.dead||e.dungeon||blocked(e)||struck.has(e))return
   if(!dark){
     if(Math.hypot(e.pos.x-point.x,e.pos.z-point.z)>move.radius||Math.abs(e.pos.y-point.y)>move.radius+e.h)return
     impact.copy(e.pos);impact.y+=e.h*.46
     if(!clear(point,impact))return
   }
   if(damage(e,8,1,{amount:move.power,label:move.name,color:core})){
     if(!struck.size){dragon.train(16);chain?.('volley')}
     struck.add(e)
   }
 }
 function tick(dt,t){
   if(!rays.length)return
   if(dragon.life.resting)return reset()
   age+=dt
   for(const ray of rays){
     const {from,to,e,lane}=ray,elapsed=age-ray.delay
     if(elapsed<0||ray.done)continue
     if(dark){
       if(!canHarvest(e,p,blocked)){ray.done=true;ray.show=false;continue}
       dragon.mouth(from)
       to.copy(e.pos);to.y+=e.h*.46
       // Reach out, then return along the tether with the captured soul.
       ray.u=Math.min(1,elapsed/.26,Math.max(0,1-(elapsed-.36)/.42))
       if(!ray.show||elapsed>=.26&&!ray.drained){
         if(!clear(from,to)){ray.done=true;ray.show=false;continue}
       }
       ray.show=true
       if(elapsed>=.26&&!ray.drained){
         ray.drained=true
         hit(e,to);fx.flash(to,tint,1.7)
       }
       if(elapsed>=.78){ray.done=true;ray.show=false;fx.flash(from,core,.9)}
       continue
     }
     if(!ray.show){
       if(ice&&lane)dragon.tip(Math.sign(lane),from)
       else dragon.mouth(from)
       ray.duration=Math.max(.22,from.distanceTo(to)/(ice?74:59))
       ray.show=true
       fx.flash(from,core,1.2)
     }
     const prev=ray.u
     ray.u=Math.min(1,elapsed/ray.duration)
     const steps=Math.ceil((ray.u-prev)*from.distanceTo(to)/.42)
     for(let j=1;j<=steps;j++){
       sample.lerpVectors(from,to,prev+(ray.u-prev)*j/steps)
       if(walls.some(a=>cameraBlocked(a,sample,floor))){
         fx.flash(sample,tint,1.7);ray.done=true;break
       }
       if(sample.y<=ground(sample.x,sample.z)||ray.u===1&&j===steps){
         to.copy(sample)
         dragon.impact(to,move.radius)
         fx.flash(to,tint,2)
         if(!lane)sound('impact')
         for(const enemy of enemies)hit(enemy,to)
         ray.done=true;break
       }
     }
     ray.show=!ray.done
   }
   if(rays.every(r=>r.done))return reset()
   draw(rays,t,camera,reduced())
 }
 return {start,reset,tick,cooldown:t=>Math.max(0,ready-t),get active(){return !!rays.length},
   get windup(){return rays.length?Math.min(1,age/.16,Math.max(0,(.91-age)/.28)):0}}
}
