import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {Person} from './art/story/person.js'
import {height} from './world.js'
import {wrecks,territories,bells,newBosses} from './frontier.js'
import {glow} from './scene.js'
import {corona} from './art/world/corona.js'
import {finish} from './art/world/detail.js'
const {sin,cos,PI}=Math,tau=PI*2,V=(...args)=>new T.Vector3(...args)
const lit=(color,power=1)=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:power,roughness:.46})
const alloy=new T.MeshStandardMaterial({color:0x95734a,metalness:.72,roughness:.46})
const iron=new T.MeshStandardMaterial({color:0x282427,metalness:.67,roughness:.55})
const coals=lit(0xff4712,2.4),gold=lit(0xffbf55,1.7)
const box=new T.BoxGeometry(),orb=new T.IcosahedronGeometry(1,2),gem=new T.OctahedronGeometry(1)
function add(parent,item,x=0,y=0,z=0){
 parent.add(item);item.position.set(x,y,z);return item
}
function mesh(parent,g,m,x,y,z,sx=1,sy=sx,sz=sx){
 const o=add(parent,new T.Mesh(g,m),x,y,z);o.scale.set(sx,sy,sz)
 o.castShadow=o.receiveShadow=!m.emissive?.getHex();return o
}
function wheel(parent,m,r,t,x,y,z){
 return mesh(parent,new T.TorusGeometry(r,t,8,80),m,x,y,z)
}
// Collapse rigid details, keeping moving pieces and the instanced kit separate.
function batch(parent){
 const map=new Map()
 for(const o of [...parent.children]){
   if(!o.isMesh||o.userData.moving)continue
   o.updateMatrix()
   const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
   g.applyMatrix4(o.matrix)
   if(!map.has(o.material))map.set(o.material,[])
   map.get(o.material).push(g);parent.remove(o)
 }
 for(const [mat,geos] of map){
   const merged=mergeGeometries(geos)
   if(merged)mesh(parent,merged,mat,0,0,0)
   for(const g of geos)g.dispose()
 }
}
function pendulum(parent,metal){
 const cup=new T.LatheGeometry([[0,.67],[.17,.64],[.36,.5],[.46,.11],[.51,-.18],[.7,-.34],[.7,-.43],[.6,-.45],[.42,-.31],[.35,.17],[0,.48]].map(p=>new T.Vector2(...p)),36)
 mesh(parent,cup,metal,0,0,0)
 mesh(parent,orb,alloy,0,-.39,0,.13)
 wheel(parent,alloy,.5,.027,0,-.18,0).rotation.x=PI*.5
 wheel(parent,alloy,.2,.049,0,.75,0)
}
export async function decorate({world,scene,site,load,save,heraldry}){
 if(new URLSearchParams(globalThis.location?.search).get('low')!=='1'){
   finish(alloy,1.5,1.12,.26)
   finish(iron,1.3,1.26)
 }
 const abbey=await load('ruins/Abbey'),kit={},groups=[],events=[]
 abbey.traverse(o=>{if(o.isMesh)kit[o.userData.module]=o})
 const stone=kit['High Arch'].material.clone()
 stone.color.setHex(0x857770)
 const basalt=stone.clone();basalt.color.setHex(0x51444a)
 const crystal=stone.clone();crystal.color.setHex(0x97bcd6)
 const ice=new T.MeshPhysicalMaterial({color:0x93ebff,roughness:.27,metalness:.39,emissive:0x1b6a92,emissiveIntensity:.48,flatShading:true})
 const darkwood=new T.MeshStandardMaterial({color:0x352744,roughness:.93,flatShading:true})
 const petal=lit(0xb499ff,.64),leaf=lit(0x3adeba,.64)
 let seed=323
 const rng=()=>((seed=1664525*seed+1013904223>>>0)/4294967296)
 const spawn=(x,z,d=100,y=height(x,z))=>{
    const g=add(scene,new T.Group(),x,y,z);groups.push([g,d*d]);return g
 }
 function ruin(g,name,x,y,z,k=1,material=stone){
   const item=kit[name]
   const m=material.clone()
   m.map=item.material.map;m.normalMap=item.material.normalMap;m.roughnessMap=item.material.roughnessMap
   const o=mesh(g,item.geometry,m,x,y,z,k);o.userData.moving=true;return o
 }
 function marker(root,y){
   const o=add(root,new T.Group(),0,y)
   mesh(o,gem,gold,0,0,0,.067,.18,.067)
   const halo=add(o,glow(0xffb532,1.62,.9))
   events.push([root,t=>{o.position.y=y+.083*Math.sin(t*2);o.rotation.y=t;halo.material.opacity=.73+.2*Math.cos(3*t)}])
   return o
 }
 function track(root,fn){events.push([root,fn])}
 function archway(g,m,tint){
   for(const s of [-1,1]){
     mesh(g,new T.CylinderGeometry(.17,.3,4,8),m,s*1.7,2,0)
     mesh(g,gem,alloy,s*1.7,4,0,.32,.88,.32)
     mesh(g,gem,tint,s*1.7,4.57,0,.2,.54,.2)
     for(let i=0;i<5;i++)mesh(g,box,alloy,s*1.7,.2+i*.15,0,1-i*.11,.15,1-i*.11)
   }
   wheel(g,m,1.71,.15,0,3.33,0);wheel(g,tint,1.53,.029,0,3.33,0)
   const bell=add(g,new T.Group(),0,4.05)
   pendulum(bell,alloy);bell.scale.setScalar(.83);batch(bell)
   track(g,t=>bell.rotation.z=.09*sin(t*1.45))
   batch(g)
 }
 // Reuse the SwampMon actors with model-space arm, neck, breathing and greeting poses.
 await Promise.all([...territories,{npc:'Ivo',model:'t_dabney',color:0xffcd72},{npc:'Maela',model:'t_granny'}].map(async(r,i)=>{
   const x=i===5?-4.45:i===4?4.5:r.x*180,z=i===5?13.15:i===4?15.8:r.z*180
   const g=spawn(x,z,54)
   const person=new Person(await load('story/'+r.model),i===2?1.67:2.02)
   g.add(person.root)
   let greeted=false
   track(g,(t,p,dt)=>{
      const d=Math.hypot(p.x-x,p.z-z)
      if(d<10)person.face(p.x-x,p.z-z,.12)
      if(d<6&&!greeted){person.play('point',1.26);greeted=true}
      if(d>12)greeted=false
      person.update(dt)
   })
   if(i===5){
     const coin=add(g,new T.Group(),0,2.52,0)
     wheel(coin,gold,.21,.022,0,0,0)
     mesh(coin,gem,gold,0,0,0,.083,.151,.083)
     add(coin,glow(0xffc362,1.5,.6))
     track(g,(t,p)=>{coin.rotation.y=Math.atan2(p.x-x,p.z-z)})
     site('merchant',x,z,'Trade with Maela · River Guild',{range:2.8,region:0})
   }else{
     const gem=marker(g,2.65)
     const post=site('story',x,z,'Speak with '+r.npc,{kind:i===4?'guide':'keeper',number:i})
     Object.defineProperty(post,'speaker',{value:{person,name:r.npc,props:[gem]}})
   }
   world.solids.push({x,z,r:.32,h:1.9,person:true})
   if(i<4){
     const gate=spawn(x+r.x*3,z+r.z*3,99)
     gate.rotation.y=Math.atan2(r.x,r.z)
     archway(gate,i===1?crystal:basalt,lit(r.color,1.6))
     for(const s of [-1,1])world.solids.push({x:gate.position.x+s*r.z*1.7,z:gate.position.z-s*r.x*1.7,r:.38,h:4})
   }
 }))
 for(const [i,[name,x,z]] of bells.entries()){
    const g=spawn(x,z,75),bell=add(g,new T.Group(),0,1.9)
    pendulum(bell,alloy);batch(bell)
    ruin(g,'Stepped Plinth',0,-.15,0,.57,crystal)
    const n=[0x80ffcc,0xffdfae,0x6fc4ff][i]
    wheel(g,lit(n),1.17,.045,0,2,0);g.rotation.y=PI*.5
    add(g,glow(n,3,.6),0,2,0)
    marker(g,3.52)
    track(g,t=>{bell.rotation.z=(save.story?.chimes>[1,2,0][i]?.38:.08)*sin(t*2.6+i)})
    site('story',x,z,'Ring the '+name+' bell',{kind:'chime',number:i})
    world.solids.push({x,z,r:.75,h:2.9})
 }
 for(const [kind,label,x,z,color] of [
   ['kiln','Mend the foundry bell',-220,0,0xff8434],['cradle','Light the cradle',0,220,0x6bffb0],['altar','Approach the sun altar',0,-220,0xc392ff]
 ]){
    const g=spawn(x,z,99),m=lit(color,2)
    ruin(g,'Stepped Plinth',0,-.36,0,.89)
    const o=add(g,new T.Group(),0,2.36)
    if(kind==='kiln')pendulum(o,alloy)
    else {
      mesh(o,gem,m,0,0,0,.34,.71,.34)
      for(let j=0;j<2;j++)wheel(o,alloy,.95+j*.16,.055,0,0,0).rotation.y=j*1.58
    }
    batch(o);add(g,glow(color,4),0,2.36,0)
    marker(g,4)
    track(g,t=>{o.position.y=2.33+.14*sin(t*2);o.rotation.y=t*.53})
    world.solids.push({x,z,r:1.12,h:2.8})
    site('story',x,z,label,{kind})
 }
 for(const [i,[name,x,z]] of wrecks.entries()){
   const g=spawn(x,z,138)
   const flare=add(g,new T.Group())
   mesh(flare,new T.CylinderGeometry(.02,.15,17,10),new T.MeshBasicMaterial({
     color:0xffce64,transparent:true,opacity:.41,depthWrite:false,blending:T.AdditiveBlending
   }),0,9.7,0)
   mesh(flare,gem,gold,0,4.25,0,.2,.56,.2)
   add(flare,glow(0xffb532,4),0,4.25,0)
   const dial=wheel(flare,gold,.65,.03,0,4.25,0)
   const note='Read the log of '+name
   site('story',x,z,note,{kind:'wreck',number:i,range:3.8})
   track(g,t=>{flare.visible=!(save.story?.pages&(1<<i));dial.rotation.y=t;flare.position.y=.2*sin(2*t)})
 }
 // A light-seeking silk moth accompanies the player when all four logs have
 // been returned. Its flight lags turns and snaps across instant travel.
 const moth=add(scene,new T.Group()),wings=[],wing=lit(0xffb349,1.8)
 wing.side=T.DoubleSide
 const contour=new T.Shape()
 contour.moveTo(0,0);contour.bezierCurveTo(.055,.12,.15,.11,.22,.13)
 contour.bezierCurveTo(.183,.036,.17,-.037,.087,-.03)
 contour.quadraticCurveTo(.066,-.15,.016,-.118);contour.lineTo(0,0)
 const foil=new T.ShapeGeometry(contour,7)
 mesh(moth,orb,alloy,0,0,0,.019,.022,.079)
 for(const sign of [-1,1]){
   const pivot=add(moth,new T.Group())
   pivot.scale.x=sign
   mesh(pivot,foil,wing,0,0,0).rotation.x=-PI/2
   mesh(pivot,orb,iron,.139,.008,-.047,.027,.008,.026)
   mesh(pivot,orb,gold,.139,.012,-.047,.013,.008,.013)
   wings.push(pivot)
 }
 add(moth,glow(0xffb532,.9,.56))
 const goal=V()
 function follow(t,p,dt){
   moth.visible=!!save.story?.moth
   if(!moth.visible)return
   const a=t*.85+.6*sin(t*.7)
   goal.set(p.x+1.29*cos(a),p.y+1.99+.22*sin(2.8*t),p.z+.96*sin(a))
   goal.y=Math.max(goal.y,height(goal.x,goal.z)+.56)
   if(moth.position.distanceToSquared(goal)>36)moth.position.copy(goal)
   moth.lookAt(goal);moth.position.lerp(goal,1-Math.exp(-dt*5))
   wings.forEach((o,i)=>o.rotation.z=(i?1:-1)*(.39+.86*sin(38*t)))
 }
 // The four sanctums face their approaches. Their silhouettes remain visible
 // from the bell passages even when the path winds out of sight.
 territories.forEach((r,i)=>{
   const [,,x,z]=newBosses[i],g=spawn(x,z,192)
   g.rotation.y=Math.atan2(-r.x,-r.z)
   const color=lit(r.color,1.8)
   const base=i===1?crystal:i===0?basalt:stone
   // Set the twin watchfires outside the combat circle. The same crest
   // glows on the way in and goes quiet when its sovereign falls.
   const power=heraldry.pair(g,i,7.7,18.82,1.88)
   const watch=[]
   for(const s of [-1,1]){
     const xx=s*7.7,zz=18.82
     world.solids.push({x:x-xx*r.z-zz*r.x,z:z-zz*r.z+xx*r.x,h:g.position.y+7.8,r:1.13})
     watch.push(add(g,glow(r.color,5),xx,5.52,zz))
   }
   track(g,t=>{
     const lit=!(save.bosses&(1<<i))
     power.value=lit?2.2+.56*cos(t*1.82):.12
     for(const halo of watch)halo.material.opacity=lit?.31*power.value:0
   })
   for(let j=0;j<12;j++){
      const a=j*tau/12
      if(j<2||j===11)continue
      const xx=21*sin(a),zz=21*cos(a)
      ruin(g,j%3?'Fluted Pillar':'Pinnacle',xx,-1.1,zz,.87+rng()*.42,base).rotation.z=.13*(rng()-.5)
      world.solids.push({x:x-xx*r.z-zz*r.x,z:z-zz*r.z+xx*r.x,h:7,r:1})
      add(g,glow(r.color,4,.68),xx,4.6,zz)
   }
   const rings=add(g,new T.Group(),0,.115,0)
   rings.rotation.x=-PI*.5
   for(const rad of [17.85,18,19.2])wheel(rings,color,rad,.035,0,0,0)
   for(let j=0;j<96;j++){
     const a=j*tau/96
     const o=mesh(rings,gem,color,sin(a)*18.66,cos(a)*18.66,0,.075,j%4?.24:.6,.06)
     o.rotation.z=-a
   }
   batch(rings)
   track(g,t=>{rings.rotation.z=.012*t;color.emissiveIntensity=save.bosses&(1<<i)?.08:1.6+.65*cos(t*1.82)})
   const top=add(g,new T.Group(),0,0,-27)
   if(i===0){
     const mill=add(top,new T.Group(),0,15,0)
     for(let j=0;j<24;j++){
       const a=tau*j/24
       const tooth=mesh(mill,box,iron,sin(a)*12,cos(a)*12,0,1.62,2.5,2.3);tooth.rotation.z=-a
       if(j%3===0)mesh(mill,box,alloy,0,0,0,.63,23,1).rotation.z=a*.5
     }
     for(const [rad,thick,m] of [[11,1.27,iron],[11,.16,coals],[10.2,.22,alloy],[6,.35,alloy],[5.5,.11,coals],[2,.78,iron]])wheel(mill,m,rad,thick,0,0,m===iron?0:1.25)
     batch(mill);track(g,t=>mill.rotation.z=t*.051)
     for(const s of [-1,1]){
       ruin(top,'Keep Drum',s*16,-4,-6,1.85,basalt)
       for(let j=0;j<4;j++){
         const h=23+rng()*11
         mesh(top,new T.CylinderGeometry(1.3,2,h,10),iron,s*(13+j*2.4),h*.5-1,-6)
         mesh(top,new T.CylinderGeometry(1.4,1.4,.5,10),coals,s*(13+j*2.4),h-1.3,-6)
         add(top,glow(0xff4917,13,1),s*(13+j*2.4),h,-6)
       }
     }
   }else if(i===1){
     for(let j=-3;j<=3;j++){
       const h=4.3-Math.abs(j)*.73
       ruin(top,'Pinnacle',j*5,0,-9,h,crystal).rotation.z=-j*.077
     }
     for(let j=0;j<50;j++){
       const x=(rng()-.5)*55,y=8+rng()*28
       const o=mesh(top,gem,ice,x,y*.22,rng()*8,1+rng()*2,y*.69,2)
       o.rotation.z=-x*.021+rng()*.13
     }
     for(const rad of [5,6,7.6])wheel(top,color,rad,.12,0,22,5)
     add(top,glow(0x76ddff,28),0,22,5)
   }else if(i===2){
     // Twisting trunks climb into an immense floating canopy.
     for(let j=0;j<19;j++){
       const a=j*tau/19
       const path=new T.CatmullRomCurve3([V(cos(a)*18,-4,sin(a)*11),V(cos(a)*4,10,sin(a)*4),V(cos(a+1.4)*5,19,sin(a+1.4)*5),V(cos(a)*15,26+rng()*6,sin(a)*9),V(cos(a)*25,32+rng()*9,sin(a)*14)])
       mesh(top,new T.TubeGeometry(path,26,1.23,8),darkwood,0,0,0)
       mesh(top,new T.TubeGeometry(path,26,.12,6),j%2?petal:leaf,0,.58,1.05)
       for(let k=0;k<5;k++){
          const t=path.getPoint(.7+rng()*.3),w=1.4+rng()*5
          const m=k===0?leaf:j%3?petal:darkwood
          mesh(top,orb,m,t.x+rng()*4,t.y+1,t.z,w,w*.35,w*.74)
          mesh(top,gem,leaf,t.x,t.y-2-rng()*5,t.z,.13,1+rng()*2,.13)
       }
     }
     const heart=mesh(top,gem,leaf,0,23,6,3,7,3)
     heart.userData.moving=true;track(g,t=>heart.rotation.y=t*.34)
     add(top,glow(0x62ffe3,32),0,22,7)
   }else{
     const eclipse=add(top,new T.Group(),0,28,-4)
     mesh(eclipse,orb,new T.MeshBasicMaterial({color:0x0e0616}),0,0,-.6,10.9,10.9,.8)
     for(const [rad,t,m] of [[11.1,.48,gold],[12,.12,color],[13.7,.28,alloy],[14.4,.09,gold]])wheel(eclipse,m,rad,t,0,0,0)
     for(let j=0;j<36;j++){
       const a=j*tau/36
       mesh(eclipse,gem,j%3?alloy:gold,15*sin(a),15*cos(a),0,.35,j%3?1.6:4,.5).rotation.z=-a
     }
     batch(eclipse);track(g,corona(eclipse,scene,save))
     for(const s of [-1,1]){
        ruin(top,'Broken Arch',s*23,-6,2,3.4,basalt).rotation.z=s*.24
        ruin(top,'Keep Drum',s*21,-6,-6,1.84,basalt)
        ruin(top,'Crowned Spire',s*21,16,-6,1.84,basalt)
     }
   }
   batch(top)
 })
 let last=0
 return (t,p)=>{
    const dt=Math.min(.065,t-last);last=t
    follow(t,p,dt)
    for(const [g,limit] of groups)g.visible=g.position.distanceToSquared(p)<limit
    for(const [g,fn] of events)if(g.visible)fn(t,p,dt)
 }
}
