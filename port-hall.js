import * as T from 'three'
import {dressWarden} from './island-wardens.js'
import {wall} from './parkour.js'
import {glow} from './scene.js'
import {coasts} from './shoals.js'
import {vaultStone} from './vault-stone.js'

export function hallStone(d){
 const stone=vaultStone(coasts[d.i].element-1,d.hue,d.march?88:64)
 const masonry=stone.coat(new T.MeshStandardMaterial({vertexColors:true,roughness:.82}),true)
 return {stone,masonry}
}

// Keep only one room set in the scene, including its collision, lights,
// enemies and interaction points. The source GLBs remain in the loader cache.
export function buildHall({d,s,world,scene,realm,p,model,landmark,site,coast,source,gear,save,hud,low,monster,prepared}){
 const {i,cx,shrines,cells}=d,root=new T.Group(),walls=[],events=[],foes=[],seals=[]
 const {masonry,stone}=prepared??hallStone(d)
 const batches=new Map(),idols=[],dummy=new T.Object3D()
 root.position.set(cx,1.6,0);scene.add(root)
 function batch(name,x,y,z,a=0,size=1){
   if(!batches.has(name))batches.set(name,[])
   dummy.position.set(x,y,z);dummy.rotation.y=a;dummy.scale.setScalar(size);dummy.updateMatrix()
   batches.get(name).push(dummy.matrix.clone())
 }
 function add(o,x,y,z,k=1){
   o.position.set(x,y,z);o.scale.multiplyScalar(k);root.add(o);return o
 }
 function solid(x,z,w,h,top=16){
   walls.push(wall(cx+x,z,w,h,top))
   stone.occlude(x,z,w,h)
 }
 function place(part,x,z,label,j){
   const event=site(i,part,[cx+x,z],label,{j})
   events.push(event);return event
 }
 let warden
 function guard(j,x,z){
   if(s.fallen&1<<j)return
   const last=j===2
   const e=monster?monster([cx+x,z],last?'warden':'sentinel'):coast.spawn(coasts[i],[cx+x,z],last?'warden':'sentinel')
   const hp=monster?(last?570+31*i:150+10*i):last?390+34*i:112+11*i
   Object.assign(e,{hall:i,vault:i+(d.march?12:4),dungeon:true,guard:j,name:last?d.warden:d.wing[j]+' guard',hp,max:hp,captain:last})
   if(last&&source)warden=dressWarden({e,d,source,gear,save,hud,p,low})
   foes.push(e)
 }
 for(const [x,z] of cells){
   batch('Floor',x,0,z)
   batch('Floor',x,10,z)
   for(const [u,v] of [[0,1],[0,-1],[1,0],[-1,0]]){
     const a=x+6*u,b=z+6*v
     const next=cells.some(([m,n])=>m===x+12*u&&n===z+12*v)
     if(next&&(b!==-42||!a||v===1))continue
     solid(a,b,u?.54:6.05,v?.54:6.05)
     batch('Wall',a,0,b,Math.atan2(-u,-v))
   }
   if(!x&&z>=-36){
     batch('Portico',0,0,z-6)
     for(const side of [-1,1]){
       solid(side*3.62,z-6,.64,.57)
       add(glow(d.hue,3.4,.65),side*3.62,2.64,z-5.3)
       stone.light(side*3.62,z-5,5.3,.89)
     }
   }
 }
 for(const [j,[x,z]] of shrines.entries()){
   const dx=x-cx,sign=j?1:-1
   batch('Plinth',dx,0,z);solid(dx,z,.88,.88,3.35)
   const token=add(model('Jewel'+i),dx,2.85,z,1.21)
   const halo=add(glow(d.hue,4,.48),dx,2.85,z)
   stone.light(dx,z,7)
   const event=place('seal',dx,z,'Wake '+d.wing[j],j)
   seals.push({token,halo,event})
   guard(j,d.guards?d.guards[j][0]-cx:22*sign,z)
   const idol=add(landmark('idol',j),dx,0,z-3.95,.83)
   idols.push(idol)
   idol.rotation.y=-sign*.38;solid(dx,z-3.95,1.39,1.27,5.5)
 }
 const barrier=wall(cx,-42,6,.24,15)
 if(s.lit!==3)walls.push(barrier)
 const gate=add(model('Grate'),0,s.lit===3?10:0,-42)
 const boss=add(landmark('idol'),0,0,-74.4,1.56)
 solid(0,-74.4,2.8,2.71,9.6)
 add(glow(d.hue,4,.62),0,3.48,-72)
 for(const side of [-1,1])for(let j=0;j<3;j++){
   const x=side*12,z=-50-11*j
   batch('Plinth',x,0,z,0,1.45)
   batch('Crown'+i,x,2.24,z,0,.67)
   solid(x,z,1.7,1.7)
   stone.light(x,z,8)
   add(glow(d.hue,3,.6),x,2.4,z)
 }
 guard(2,0,-59)
 batch('Plinth',0,0,-69)
 solid(0,-69,.9,.9,3.4)
 const prize=add(model('Jewel'+i),0,3,-69,1.37)
 const beacon=add(glow(d.hue,4,.77),0,3,-69)
 const loot=place('loot',0,-69,'Take '+d.relic)
 place('exit',0,3.7,'Return to '+(d.march?'the pass':d.village))
 const shortcut=place('exit',4,-74,'Leave for '+(d.march?'the pass':d.village))
 shortcut.disabled=!s.taken
 const exit=add(glow(0xffd567,3.4,.89),4,1.8,-74)
 for(const [name,matrices] of batches){
   const o=new T.InstancedMesh(model(name).geometry,masonry,matrices.length)
   matrices.forEach((m,n)=>o.setMatrixAt(n,m))
   o.receiveShadow=true;root.add(o)
 }
 world.solids.push(...walls)
 // Paint local pools into the existing light mask. Adding scene lights
 // would force new shader variants for every player and creature material.
 stone.light(0,-68,13,.92)
 stone.light(0,-53,9,.72)
 let last=0
 function update(t){
   warden?.watch()
   stone.tick(t)
   const dt=Math.min(.1,t-last);last=t
   boss.visible=p.z< -30||s.lit===3
   boss.userData.detail(p.z< -53)
   for(const idol of idols){
     idol.visible=Math.abs(idol.position.z-p.z)<15||Math.abs(p.x-cx)>7
     if(idol.visible)idol.userData.turn?.(t)
     idol.userData.detail(Math.abs(p.x-cx-idol.position.x)<17)
   }
   if(s.lit===3&&gate.position.y<10){
     gate.position.y=Math.min(10,gate.position.y+dt*6)
     const index=world.solids.indexOf(barrier)
     if(index>=0&&gate.position.y>2.7)world.solids.splice(index,1)
   }
   seals.forEach(({token,halo,event},j)=>{
     const lit=s.lit&1<<j
     token.rotation.y=t*(lit?1:.26)
     halo.material.opacity=lit?.98:.39
     event.label=(lit?'Awake · ':d.march?'Solve ':'Wake ')+d.wing[j]
   })
   prize.visible=beacon.visible=!s.taken;prize.rotation.y=t
   prize.position.y=2.89+Math.sin(t*2)*.17
   loot.disabled=!!s.taken
   shortcut.disabled=!s.taken;exit.visible=!!s.taken
 }
 function dispose(){
   scene.remove(root)
   function drop(list,entries){for(const item of entries){const idx=list.indexOf(item);if(idx>=0)list.splice(idx,1)}}
   drop(world.solids,walls);drop(realm.sites,events);drop(realm.enemies,foes)
   for(const e of foes){scene.remove(e.o,e.ring);e.o.userData.release?.();e.o.traverse(o=>{if(o.isSprite)o.material.dispose()})}
   root.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.isSprite)o.material.dispose()})
   warden?.dispose()
   masonry.dispose();stone.dispose()
 }
 return {cx,update,dispose}
}
