import * as T from 'three'
import {load,glow} from './scene.js'
import {height} from './world.js'
import {coasts} from './shoals.js'
import {districts} from './marches.js'
import {marches,stones,surveyed,survey,discoveries} from './outlands.js'

export function highRoad({scene,world,realm,uplands,p,save,talk,finish,close,hud,persist}){
 let asset,pending,retry=0
 const active=new Map(),visited=new Set()
 const colors=[0xb999ff,0x87f2ff,0x72c5ff,0xffbc52,0xace36d,0xff764f,0xcd94ff,0x70ffc7]
 function place(a){
   const o=asset.getObjectByName(a.kind).clone()
   const y=height(a.x,a.z),angle=-Math.PI*a.i/4
   o.position.set(a.x,y,a.z);o.rotation.y=angle;o.receiveShadow=true
   const light=glow(colors[a.i],5,.68)
   light.position.y=[4,7.56,3.45][a.j];o.add(light);scene.add(o)
   const obstacles=(a.j===1?[-3.4,3.4]:[0]).map(u=>({
     x:a.x+u*Math.cos(angle),z:a.z-u*Math.sin(angle),r:a.j===1?1.27:1.9,top:y+(a.j===1?7:5)
   }))
   world.solids.push(...obstacles)
   const site={...a,type:'story',kind:'waystone',range:5.5,label:(surveyed(save,a)?'Read ':'Survey ')+a.name+(a.j===1?' · '+districts[a.i].name:'')}
   realm.sites.push(site)
   active.set(a,{site,o,light,obstacles})
 }
 function remove(list,obj){const n=list.indexOf(obj);if(n>=0)list.splice(n,1)}
 function update(dt,t){
   const r=p.x*p.x+p.z*p.z
   if(!active.size&&(r<832**2||r>1680**2))return
   if(!asset){
     if(!pending&&t>=retry){
       pending=load('outlands').then(root=>{
         asset=root
         const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.52,metalness:.21})
         for(const o of root.children)o.material=paint
       }).catch(()=>{retry=t+15;hud.toast('High road markers unavailable · Retrying')}).finally(()=>pending=null)
     }
     return
   }
   for(const [a,b] of active){
     const d=(a.x-p.x)**2+(a.z-p.z)**2
     if(d>228**2){
       scene.remove(b.o);b.light.material.dispose()
       for(const item of b.obstacles)remove(world.solids,item)
       remove(realm.sites,b.site);active.delete(a)
     }else{
       b.o.castShadow=d<74**2
       b.light.material.opacity=(surveyed(save,a)?.29:.74)+.12*Math.sin(t*1.8+a.id)
     }
   }
   for(const a of stones){
     if(active.has(a)||(a.x-p.x)**2+(a.z-p.z)**2>208**2)continue
     place(a)
     if(a.j===0||visited.has(a.id))continue
     visited.add(a.id)
     const d=districts[a.i]
     uplands.spawn(d,d.nests[a.j-1],'wild')
   }
 }
 function interact(site){
   const m=marches[site.i],a=m.points[site.j],prize=survey(save,a)
   site.label='Read '+a.name+(a.j===1?' · '+districts[a.i].name:'')
   if(prize)persist()
   const next=m.points.find(b=>!surveyed(save,b))
   const message=[m.tale+' Meet '+districts[a.i].npc+' here in '+districts[a.i].village+'.','This arch leads to '+districts[a.i].name+'. The lantern stands on the outer headland.','From the headland you can see the old road curve back towards '+coasts[a.i].name+'.'][a.j]
   const choices=uplands.choices(a)
   if(next)choices.push(['Mark '+next.name,()=>{hud.setRoute([[next.x,next.z]]);finish('Next landmark marked')}])
   choices.push(['Open atlas',()=>{close();hud.open('KeyM')}],['Leave',close])
   talk(m.name+' · '+discoveries(save,m.points)+' / 3',a.name,[message,...a.j===0?['Fast travel unlocked · '+m.name]:[],...prize?[prize]:[]],choices)
 }
 return {update,interact}
}
