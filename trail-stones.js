import * as T from 'three'
import {height} from './world.js'
import {distanceTo} from './parkour.js'
import {glow} from './scene.js'
import {territories} from './frontier.js'
import {trails,witness} from './pilgrimage.js'
import {preferences} from './ui.js'

// The same authored foundry, chime, canopy and astrolabe hang inside the matching vault.
export async function trailStones({scene,world,load,save,site},sites){
 const [kit,arch]=await Promise.all([load('ruins/Votives'),load('pilgrimage/wayside')])
 const posts=[],tau=Math.PI*2
 function landing([u,v]){
   let best,score=Infinity
   for(let j=0;j<720;j++){
     const r=Math.sqrt(j)*.74,x=u+r*Math.sin(j*2.4),z=v+r*Math.cos(j*2.4),h=height(x,z)
     if(h<.32||sites.some(o=>Math.hypot(o.x-x,o.z-z)<5)||world.solids.some(o=>distanceTo(o,x,z)<2.6))continue
     const slope=Math.max(...[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>Math.abs(h-height(x+a,z+b))))
     if(slope<.21)return [x,z]
     if(slope<score){score=slope;best=[x,z]}
   }
   return best||[u,v]
 }
 const ring=new T.TorusGeometry(1.17,.026,6,48)
 const grain=new T.OctahedronGeometry(.054)
 for(const [i,d] of trails.entries()){
   const state=witness(save,i),hue=territories[i].color
   const color=new T.MeshBasicMaterial({color:hue})
   const template=kit.getObjectByName(['Tocsin','Canticle','Canopy','Orrery'][i])
   template.traverse(o=>{
     if(!o.material)return
     o.material=o.material.clone()
     if(o.material.name==='Enamel'||o.material.name.startsWith('Wick')){
       o.material.emissive.setHex(hue);o.material.emissiveIntensity=1.65
     }
   })
   const bounds=new T.Box3().setFromObject(template,true)
   const scale=Math.min(2.49/(bounds.max.x-bounds.min.x),4.65/(bounds.max.y-bounds.min.y))
   for(const [j,point] of d.stops.entries()){
     const [x,z]=landing(point)
     const post=site('story',x,z,d.labels[j],{kind:'trace',district:i,j,range:3.65})
     const root=new T.Group(),model=template.clone(),stand=arch.clone()
     const disk=new T.Mesh(ring,color),light=glow(hue,2.3,.47)
     const motes=new T.InstancedMesh(grain,color,preferences.low?8:21)
     motes.frustumCulled=false
     disk.rotation.x=Math.PI/2;disk.position.y=.2
     model.position.y=5.2-bounds.max.y*scale;model.scale.setScalar(scale)
     light.position.y=model.position.y
     root.name=d.labels[j];root.position.set(x,height(x,z),z)
     root.add(model,stand,disk,light,motes);root.visible=false;scene.add(root)
     world.solids.push({x,z,r:1.75,h:5.6})
     posts.push({post,i,j,root,model,light,disk,motes,state})
   }
 }
 const point=new T.Object3D()
 return (t,p)=>{
   for(const {post,i,j,root,model,light,disk,motes,state} of posts){
     const distance=Math.hypot(post.x-p.x,post.z-p.z)
     root.visible=distance<(preferences.low?54:86)
     if(!root.visible)continue
     const done=state.marks&1<<j
     model.rotation.y=preferences.motion?0:.24*Math.sin(.81*t)
     light.material.opacity=(done?.8:.41)+(preferences.motion?0:.1*Math.sin(t*2))
     disk.position.y=done?5.25:.29
     motes.visible=!preferences.motion&&distance<31
     if(!motes.visible)continue
     for(let k=0;k<motes.count;k++){
       const phase=(k*.618+t*[.48,.21,.13,.08][i])%1
       const a=tau*k*.38+t*.38,r=1.56+.46*Math.sin(a*3)
       const y=[phase*4.8,4.2-phase*4,1.7+Math.sin(phase*tau),2.2+1.58*Math.sin(a)][i]
       point.position.set(r*Math.cos(a),y,r*Math.sin(a))
       point.scale.set(.72,i===0?2.4:1,.72).multiplyScalar(Math.sin(Math.PI*phase))
       point.updateMatrix();motes.setMatrixAt(k,point.matrix)
     }
     motes.instanceMatrix.needsUpdate=true
   }
 }
}
