import * as T from 'three'
import {glow} from './scene.js'
import {vaults,depthIndex,layout,discovery} from './depths.js'
import {trails,witness} from './pilgrimage.js'
import {wall} from './parkour.js'
import {vaultStone} from './vault-stone.js'

const tau=2*Math.PI,half=Math.PI/2
const {sin,cos}=Math
const simple=(color,emissive=0,emissiveIntensity=1)=>new T.MeshStandardMaterial({color,emissive,emissiveIntensity,roughness:.65})
const bronze=new T.MeshStandardMaterial({color:0xc48941,roughness:.37,metalness:.61})
const box=new T.BoxGeometry(),spire=new T.OctahedronGeometry(),rock=new T.DodecahedronGeometry(1,0)
const slate=simple(0x242334),gold=simple(0xf5af58,0xff9331,1.7)
const vector=(...a)=>new T.Vector3(...a)
function add(root,o,x=0,y=0,z=0){root.add(o);o.position.set(x,y,z);return o}
function torus(root,m,r,w,x,y,z){
 return add(root,new T.Mesh(new T.TorusGeometry(r,w,6,64),m),x,y,z)
}
// The GLB has separate glTF primitives for enamel, stone, brass and iron.
// Pool each material and geometry pair across the entire room set.
function instancer(parent){
 const rows=new Map(),proxy=new T.Object3D(),details=[]
 function place(key,x,y,z,yaw=0,w=1,h=w,d=w,tilt=0){
   proxy.position.set(x,y,z);proxy.scale.set(w,h,d)
   proxy.rotation.set(0,yaw,tilt,'YXZ');proxy.updateMatrix()
   if(!rows.has(key))rows.set(key,[])
   rows.get(key).push(proxy.matrix.clone())
 }
 function bake(trimDistant=false){
  for(const [obj,matrices] of rows){
   obj.traverse(o=>{
    if(!o.isMesh)return
    const batch=new T.InstancedMesh(o.geometry,o.material,matrices.length)
    matrices.forEach((m,i)=>batch.setMatrixAt(i,m))
    batch.receiveShadow=true
    // Cull individual high-detail props within the instanced draw. Keep
    // complete silhouettes for the wall, floor, gate and structural arches.
    if(trimDistant&&obj.name!=='Flagstone'&&matrices.length>8&&o.geometry.index?.count>600){
      batch.computeBoundingSphere()
      details.push({batch,matrices})
    }
    parent.add(batch)
   })
  }
 }
 let lastX=Infinity,lastZ=Infinity
 function cull(x,z){
   if((x-lastX)**2+(z-lastZ)**2<9)return
   lastX=x;lastZ=z
   for(const {batch,matrices} of details){
      let n=0
      for(const m of matrices){
        const dx=m.elements[12]-x,dz=m.elements[14]-z
        if(dx*dx+dz*dz<64**2)batch.setMatrixAt(n++,m)
      }
      batch.count=n
      batch.instanceMatrix.needsUpdate=true
   }
 }
 return {place,bake,cull}
}
function beacon(parent,material,x,y,z,r){
 const obj=add(parent,new T.Group(),x,y,z)
 torus(obj,bronze,r,.064,0,0,0)
 torus(obj,material,r*.9,.02,0,0,0)
 const spikes=instancer(obj),brass=new T.Mesh(spire,bronze),enamel=new T.Mesh(spire,material)
 for(let j=0;j<12;j++){
   const a=tau*j/12
   spikes.place(j%3?brass:enamel,sin(a)*r,cos(a)*r,0,0,.065*r,r*(j%3?.14:.28),.08*r,-a)
 }
 spikes.bake()
 return obj
}
function relic(parent,i,material){
 const group=add(parent,new T.Group(),0,3.3,-74)
 const core=add(group,new T.Mesh(i===1?new T.IcosahedronGeometry(.45,2):i===2?box:spire,material))
 if(i===0){core.scale.set(.35,.8,.34);core.rotation.z=.34}
 if(i===2){
   core.scale.set(.73,.95,.24);core.rotation.y=.1
   for(const side of [-1,1])add(group,new T.Mesh(box,bronze),0,0,side*.13).scale.set(.8,1,.058)
 }
 if(i===3)core.scale.set(.42,.61,.28)
 for(const side of [-1,1])torus(group,bronze,.79,.032,0,0,0).rotation.y=side*.67
 return group
}

export async function buildVaults({scene,world,load,site,save}){
 const [under,abbey,votives]=await Promise.all([load('ruins/Underkeep'),load('ruins/Abbey'),load('ruins/Votives')])
 const kit={}
 abbey.traverse(o=>{if(o.isMesh&&o.userData.module)kit[o.userData.module]=o})
 const ticks=[]
 const tracker=add(scene,new T.PointLight(0xffcd85,9,9))
 const accent=add(scene,new T.PointLight(0xfbb95a,40,18))
 const keyLight=add(scene,new T.PointLight(0xf8b05f,48,16))
 tracker.visible=accent.visible=keyLight.visible=false
 for(const [i,d] of vaults.entries()){
   const state=discovery(save,i),{cx,cells,shrines,wing}=layout(i)
   const modules=under.clone(),tint=simple(d.hue,d.hue,1.95)
   const stone=vaultStone(i,d.hue)
   const icon=votives.getObjectByName(['Tocsin','Canticle','Canopy','Orrery'][i])
   const dark=stone.coat(simple(d.shade),true),pike=new T.Mesh(spire,tint),rough=new T.Mesh(rock,dark)
   const bronzeBox=new T.Mesh(box,bronze),trim=new T.Mesh(box,tint),masonry=new T.Mesh(box,slate)
   const surfaces=new Map()
   function paint(o){
     if(!o.isMesh)return
     const m=o.material
     if(m.name==='Enamel'){o.material=tint;return}
     if(m.name.startsWith('Wick'))return
     if(!surfaces.has(m))surfaces.set(m,stone.coat(m,m.name==='Basalt'))
     o.material=surfaces.get(m)
   }
   modules.traverse(paint);icon.traverse(paint)
   const asset=name=>modules.getObjectByName(name)
   const [gx,gz]=d.gate,exterior=add(scene,new T.Group(),gx,1.6,gz)
   const entry=instancer(exterior)
   entry.place(kit['Broken Arch'],0,-.14,0,0,.58)
   for(const side of [-1,1]){
     entry.place(kit['Pinnacle'],3.5*side,-.58,-.5,0,.49)
     entry.place(asset('Thurible'),side*1.84,2.64,.46,0,.52)
     add(exterior,glow(d.hue,2.9,.79),1.84*side,2.64,.56)
     world.solids.push({x:gx+side*2.5,z:gz,r:.69,h:5})
     for(let j=0;j<7;j++)entry.place(rough,side*(3.6+j*.42),.16,-1-j%2,.64*j,.94,2.82-.22*j,1.4,side*.21)
   }
   const face=add(exterior,new T.Mesh(new T.CircleGeometry(1,48),simple(0x050611)),0,1.73,-.15)
   face.scale.set(2.09,2.8,1)
   const outer=beacon(exterior,tint,0,1.9,.12,1.82)
   add(exterior,glow(d.hue,3.55,.65),0,1.89,.14)
   entry.bake()
   world.solids.push(wall(gx,gz-.14,2,.25,7))
   const entrance=site('story',gx,gz+.75,'Descend into '+d.name,{kind:'vaultDoor',vault:i})
   const root=add(scene,new T.Group(),cx,1.6,0),{place,bake,cull}=instancer(root)
   root.name=d.name;root.visible=false
   function hang(x,y,z,angle,k){
     place(icon,x,y,z,angle,k)
     const top=y+k*[2.92,3.65,2.26,3.46][i]
     place(bronzeBox,x,(12.2+top)/2,z,angle,.055,12.2-top,.055)
   }
   const solid=(x,z,w,l,top=17)=>{
     stone.occlude(x,z,w,l)
     world.solids.push(wall(cx+x,z,w,l,top))
   }
   const present=(x,z)=>cells.some(([u,v])=>u===x&&v===z)
   let seed=106+i*19
   const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
   const lamps=[]
   for(const [x,z] of cells){
     for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)place(asset('Flagstone'),x+4*j,0,z+4*k,half*Math.floor(rand()*4))
     place(masonry,x,12.67,z,0,12.1,1,12.1)
     // Separate the side aisles from the warden's chamber even where
     // adjacent floor cells share a grid edge.
     for(const [dx,dz] of [[0,1],[0,-1],[-1,0],[1,0]]){
       const u=x+6*dx,v=z+6*dz,angle=Math.atan2(-dx,-dz)
       const divider=v===-42&&x!==0&&dz!==0
       if(present(x+12*dx,z+12*dz)&&!divider)continue
       if(divider&&dz===1&&present(x,z+12))continue
       solid(u,v,dx?.56:6.14,dz?.56:6.14)
       place(masonry,u,5.9,v,angle,12.04,12.72,.92)
       for(const side of [-1,1]){
         place(asset('Reliquary'),u+side*3*dz-.08*dx,0,v-side*3*dx-.08*dz,angle)
         place(kit['Crumbled Wall'],u+side*3*dz,5.93,v-side*3*dx,angle,.76,1.19,.61)
       }
       place(kit['Fluted Pillar'],u-.56*dx,0,v-.56*dz,angle,.84,1.93,.84)
       stone.occlude(u-.56*dx,v-.56*dz,.63,.63)
       for(let j=0;j<6;j++){
         const l=rand()*10-5,q=.85+rand()*.65
         place(kit['Scree'],u+l*dz-q*dx,.08,v-l*dx-q*dz,rand()*tau,.29+rand()*.48)
       }
       for(let j=0;j<6;j++){
         const offset=rand()*10-5,k=rand(),px=u+offset*dz-dx,pz=v-offset*dx-dz
         if(i===0)place(rough,px,.09,pz,k*3,.26,1.2*k+.15,.35,k*.44)
         if(i===1)place(pike,px,11.85,pz,k*4,.12+k*.23,1.7+k*3,.27,k*.18)
         if(i===2&&j%2===0)place(rough,px,.21*k,pz,k*3,.24,.35*k,.47,k*.33)
         if(i===3)place(pike,px,6+k*4,pz,0,.05,k*.6,.05)
       }
       if(i===2&&Math.abs(u)>5&&Math.abs(v)%24===0&&dx!==0){
         // Smaller colonies overhang the masonry, never the aisle.
         place(icon,u-.98*dx,1.91+rand()*1.9,v-.98*dz,angle,.62,.93,.43)
         stone.light(u-1.4*dx,v-1.4*dz,3.8,.62)
       }
     }
     if(!x&&z>-43){
       for(const side of [-1,1]){
         place(bronzeBox,side*2,.005,z,0,.062,.032,12)
         place(trim,side*2.16,.007,z,0,.018,.024,12)
       }
     }
   }
   for(const z of [-6,-18,-30,-42,-54,-66]){
     place(kit['High Arch'],0,-.07,z,0,1.13,.9,.89)
     if(z===-18||z===-30){
       hang(0,6.59,z+1.25,0,.85)
     }
     for(const side of [-1,1]){
       const x=side*4.95
       solid(x,z,.9,.92)
       stone.light(side*3.86,z)
       place(asset('Thurible'),side*3.86,3.51,z,0,.93,1.45,.93)
       const l=add(root,glow(d.hue,4.2,.83),side*3.86,3.51,z+.28)
       lamps.push(l)
     }
   }
   for(const side of [-1,1]){
     const z=-12*d.branches[side<0?0:1]
     place(kit['High Arch'],side*17.8,0,z,half,1.11,.9,.88)
     hang(side*16.8,6.38,z,-side*half,.78)
     for(const k of [-1,1]){
       const u=side*12,v=z+k*4.48
       place(icon,u,3.35,v,k<0?0:Math.PI,.78)
       place(bronzeBox,u,3.35+.78*[2.88,3.59,2.28,3.4][i],v+k*.61,0,.11,.11,1.46)
       stone.light(u,z+k*3.94,5.1,.78)
     }
     for(const k of [-1,1])solid(side*17.8,z+k*5,.95,.96)
   }
   // The optional gallery opens south from one outer font, clear of the central gate.
   const x=wing.x-cx,archive=witness(save,i)
   const door=add(root,asset('Sungrate').clone(),x,archive.open?10:0,wing.door)
   const latch=wall(wing.x,wing.door,6,.32,16)
   if(!archive.open)world.solids.push(latch)
   place(kit['High Arch'],x,-.07,wing.door,0,1.13,.9,.89)
   for(const k of [-1,1]){
     solid(x+k*4.95,wing.door,.9,.92)
     place(asset('Thurible'),x+k*3.83,2.85,wing.z+.9,0,1.2)
     stone.light(x+k*3.83,wing.z+.9,6.5)
     hang(x+k*4.1,5.5,wing.z+2.6,Math.PI,.8)
   }
   const sigil=beacon(root,tint,x,3.15,wing.door-.54,1.46)
   const lock=site('story',wing.x,wing.door-1,'Unseal '+trails[i].hall,{kind:'archive',district:i,range:3})
   const guardian=site('story',wing.x,wing.z+1,'Read the guardian',{kind:'guardian',district:i,range:3.4})
   const shrine=add(root,new T.Group(),x,.06,wing.z+2.3)
   const halo=beacon(shrine,tint,0,2.36,2.09,2.8)
   solid(x,wing.z+2.3,1.61,1.58,5.4)
   stone.light(x,wing.z,6.4)
   for(const r of [2.3,2.45,3])torus(shrine,r===2.45?tint:bronze,r,.042,0,.04,0).rotation.x=half
   let requested=false,retryAt=0
   function showArchive(t,dt,p){
     const dist=Math.hypot(p.x-wing.x,p.z-wing.z)
     if(!requested&&t>=retryAt&&dist<30){
       requested=true
       load('pilgrimage/dragon').then(model=>{
         model.name='Gallery guardian '+i;model.rotation.y=Math.PI;shrine.add(model)
       }).catch(()=>{requested=false;retryAt=t+15})
     }
     lock.disabled=archive.open
     guardian.disabled=!archive.open
     guardian.label=archive.solved?'Follow the dragon passage':'Read the guardian'
     if(archive.open&&door.position.y<10){
       door.position.y=Math.min(10,door.position.y+dt*4.4)
       if(door.position.y>2.55){
         const j=world.solids.indexOf(latch)
         if(j>=0)world.solids.splice(j,1)
       }
     }
     door.visible=door.position.y<10
     sigil.visible=!archive.open&&dist<20
     shrine.visible=archive.open&&dist<27
     halo.rotation.z=t*.12
   }
   const grille=add(root,asset('Sungrate').clone(),0,.06,-42)
   const barrier=wall(cx,-42,6,.28,16)
   if(state.lit===3)grille.position.y=10
   else world.solids.push(barrier)
   const shrinesFX=[]
   for(const [index,[x,z]] of shrines.entries()){
     place(asset('Font'),x-cx,0,z)
     solid(x-cx,z,.95,.95,3.63)
     stone.light(x-cx,z,6.7)
     const disc=beacon(root,tint,x-cx,3.3,z,1.06)
     disc.rotation.y=half
     const signal=add(root,glow(d.hue,5,.3),x-cx,3.26,z)
     const label='Awaken '+d.wing[index]
     const event=site('story',x,z,label,{kind:'shrine',index,vault:i})
     shrinesFX.push({disc,signal,event,index})
   }
   const back=beacon(root,tint,0,5.73,-76.45,5.2)
   hang(0,6.68,-75.34,0,1.45)
   stone.light(0,-74,7)
   const prize=relic(root,i,tint)
   place(asset('Font'),0,0,-74)
   solid(0,-74,.94,.94,3.63)
   for(const side of [-1,1]){
     for(const z of [-50,-62,-74]){
       place(kit['Fluted Pillar'],side*12,0,z,0,1.66,2,1.66)
       solid(side*12,z,1.2,1.2)
       place(asset('Thurible'),side*10,4.7,z,0,1.3)
       stone.light(side*10,z,6.9)
       if(z!==-62)hang(side*13.55,5.35,z,-side*half,1.05)
     }
   }
   for(const r of [8.4,8.63,9.25]){
     const circle=torus(root,r===8.63?tint:bronze,r,.032,0,.04,-62)
     circle.rotation.x=half
   }
   for(let j=0;j<36;j++)place(bronzeBox,9*sin(j*tau/36),.028,-62+9*cos(j*tau/36),j*tau/36,.13,.062,.44)
   const exit=beacon(root,tint,0,2.11,4.44,1.86)
   add(root,glow(d.hue,3,.8),0,2.11,4.23)
   site('story',cx,3.7,'Return to '+d.village,{kind:'vaultExit',vault:i})
   const chest=site('story',cx,-74,'Take the '+d.relic,{kind:'treasure',vault:i})
   const leave=site('story',cx+4,-74,'Return to '+d.village,{kind:'vaultExit',vault:i,ready:Infinity})
   const passage=beacon(root,tint,4,1.85,-74,1.55)
   bake(true)
   ticks.push((t,p,active,dt)=>{
     root.visible=active===i
     exterior.visible=active<0&&Math.hypot(p.x-gx,p.z-gz)<73
     if(exterior.visible){
       outer.rotation.z=t*.15
       entrance.label=state.taken?'Revisit '+d.name:'Descend into '+d.name
     }
     if(!root.visible)return
     showArchive(t,dt,p)
     cull(p.x-cx,p.z)
     stone.tick(t)
     if(state.lit!==3&&grille.position.y>.06){
        grille.position.y=.06
        if(!world.solids.includes(barrier))world.solids.push(barrier)
     }
     if(state.lit===3&&grille.position.y<10){
        grille.position.y=Math.min(10,grille.position.y+dt*4)
        const k=world.solids.indexOf(barrier)
        if(k>=0&&grille.position.y>2.6)world.solids.splice(k,1)
     }
     back.rotation.z=.07*t;exit.rotation.z=.2*t
     chest.label=state.taken?'Inspect the empty font':'Take the '+d.relic
     passage.visible=!!state.taken;leave.ready=state.taken?0:Infinity
     prize.visible=!state.taken;prize.rotation.y=t;prize.position.y=3.3+.13*sin(t*2.5)
     for(const {disc,signal,event,index} of shrinesFX){
       const lit=!!(state.lit&(1<<index))
       disc.rotation.z=t*(lit?.78:.13)
       signal.material.opacity=lit?.96:.19
       event.label=(lit?'Awakened · ':'Awaken ')+d.wing[index]
     }
     for(const [j,l] of lamps.entries())l.material.opacity=.62+.13*sin(4.8*t+j)
     tracker.position.copy(p);tracker.position.y+=2.9
     const focus=Math.abs(p.x-cx)>10?shrines[p.x<cx?0:1]:[cx,Math.round((p.z+6)/12)*12-6]
     if(archive.open&&Math.hypot(p.x-wing.x,p.z-wing.z)<9)accent.position.set(wing.x,5.5,wing.z-1.5)
     else accent.position.set(focus[0],6.6,focus[1])
     accent.color.setHex(d.hue)
     keyLight.color.setHex(d.hue);keyLight.position.set(cx,5.8,p.z<-43?-72:-40)
   })
 }
 let prev=0
 return(t,p)=>{
    const active=depthIndex(p.x)
    tracker.visible=accent.visible=keyLight.visible=active>=0&&active<4
    for(const fn of ticks)fn(t,p,active,Math.min(.1,t-prev))
    prev=t
 }
}
