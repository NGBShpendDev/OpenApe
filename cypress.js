import {initSettlement,settle} from './settlement.js'
import {initConstruction} from './construction.js'
import {castle} from './castle.js'
import {projectMeshes,transform} from './castle-layout.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three'
import {Person} from './art/story/person.js'
import {wall} from './parkour.js'
import {glow} from './scene.js'
import {initHome,sections} from './homestead.js'

const stations=[
 ['Builder',-3.45,32.65,'Talk to Nell · House plans',2.6],
 ['Bed',-2.5,42.25,'Rest in bed',1.75],['Hearth',0,43.8,'Hearth · Rest or set return point',2.2],
 ['Kitchen',2.85,39.85,'Cook four meals · 2 fish',2],['Library',2.65,43.95,'Study a field guide',2],
 ['Banquet',-2.42,40,'Share supper · 1 meal',1.85],
 ['Roost',8,42.4,'Dragon den · Play or train',2.98],['Arcade',-8.45,42.5,'Play Lantern Echo',3.12],
 ['Garden',10,33.7,'Gather herbs',2.8],['Apiary',9.4,36.8,'Collect a honey ward',2.3],
 ['Orchard',-10.4,36.7,'Pick fruit',2.35],['Forge',-10,33.55,'Use the garden smithy',2.6],
 ['Fountain',-4,35.52,'Draw a river pearl',2.36],['Beacon',4,35.5,'Call your dragon · Ride',1.98]
]
const walls=['Cabin','Hall']
const {abs,min,max,sin,PI}=Math
const clamp=u=>min(1,max(0,u))
const ease=u=>u*u*(3-2*u)
const vec=(...a)=>new T.Vector3(...a)
export async function createEstate({scene,world,site,save,load,low}){
 const data=initHome(save)
 initConstruction(save)
 initSettlement(save)
 const [root,craft]=await Promise.all([load('home/cypress'),load('home/guild')])
 const frames=new T.Group()
 scene.add(frames);frames.visible=false
 for(let i=0;i<4;i++){
   const m=craft.getObjectByName('Scaffold').clone()
   m.castShadow=!low;m.receiveShadow=true;frames.add(m)
 }
 root.position.set(0,1.25,38);scene.add(root)
 const pieces=new Map()
 root.traverse(m=>{
   if(!m.isMesh)return
   pieces.set(m.name,m);m.geometry.computeBoundingBox();m.geometry.computeBoundingSphere()
   m.material.side=T.FrontSide;m.receiveShadow=true;m.castShadow=!low
 })
 // Use the original meshes for assembly and cutaways. Only the pennant moves
 // outside, so batch the other components once when the layout changes.
 let exterior
 function batch(){
   if(exterior){root.remove(exterior);exterior.geometry.dispose()}
   const geometry=mergeGeometries([...built].filter(k=>k!=='Pennant'&&!projectMeshes.has(k)).map(k=>pieces.get(k).geometry))
   geometry.deleteAttribute('uv')
   exterior=new T.Mesh(geometry,pieces.get('Board').material)
   exterior.receiveShadow=true;exterior.castShadow=!low;exterior.visible=false
   root.add(exterior)
 }
 const nell=new Person(await load('story/t_granny'),1.92)
 scene.add(nell.root);nell.root.position.set(-3.45,1.25,32.65)
 const marker=new T.Mesh(new T.OctahedronGeometry(.18),new T.MeshBasicMaterial({color:0xffdb7b}))
 scene.add(marker)
 const stops=stations.map(([key,x,z,label,range])=>site('estate',x,z,label,{key,range}))
 stops.find(s=>s.key==='Arcade').furniture='Billiards'
 for(let i=0;i<4;i++)stops.push(site('estate',0,0,'Play Lantern Echo',{key:'Arcade',furniture:'Machine'+i,range:1.8}))
 const keep=await castle({load,scene,world,low,stops,save,pieces,craft})
 const lamps=[]
 for(const [key,x,y,z,c,s] of [['Hearth',0,2.16,44,0xff9b34,2.7],['Beacon',4,6.5,35.5,0xffb745,5],['Forge',-10.87,2.7,32.95,0xff7932,1.8],['Fountain',-4,3.55,35.5,0x71faff,1.4]]){
   const lamp=glow(c,s);lamp.position.set(x,y,z);scene.add(lamp);lamps.push({key,lamp})
 }
 const ball=new T.Mesh(new T.IcosahedronGeometry(.2,1),new T.MeshStandardMaterial({color:0xffdc63,emissive:0xbc5316}))
 scene.add(ball);ball.visible=false
 const water=new T.BufferGeometry(),drops=new T.BufferAttribute(new Float32Array(3*64),3)
 water.setAttribute('position',drops)
 const spray=new T.Points(water,new T.PointsMaterial({color:0x89ecff,size:.084}))
 spray.position.set(-4,1.25,35.52);spray.frustumCulled=false;scene.add(spray)
 const flag=pieces.get('Pennant').geometry.attributes.position,restFlag=flag.array.slice()
 function animate(t,reduce){
   if(active('Pennant')&&!reduce){
     for(let i=0;i<flag.count;i++){
       const x=flag.getX(i)
       flag.setZ(i,restFlag[3*i+2]+.16*x*sin(3.8*t-2.9*x))
     }
     flag.needsUpdate=true
   }
   if(!spray.visible)return
   for(let i=0;i<drops.count;i++){
     const f=((reduce?0:t*1.44)+i/64)%1,a=i%8*PI/4
     const r=.13+1.02*f
     drops.setXYZ(i,r*sin(a),2.33+.74*f-2.56*f*f,r*Math.cos(a))
   }
   drops.needsUpdate=true
 }
 const canFly=[],motion=[],centre=vec(),size=vec(),eye=vec(),focus=vec(),target=vec()
 let tour=0
 let built,parts,job=null,view=0,insideView=0,drill=null
 const active=key=>key==='Builder'||built.has(key)||built.has(key+'Floor')
 function interior(p){
   if(keep.above||keep.here(p))return true
   if(!save.house||p.y>5.4)return false
   if(abs(p.x)<(save.house===1?4:5)&&p.z>37.84&&p.z<(save.house===1?45:47))return true
   return abs(p.x)<12&&p.z>39&&p.z<46&&active(p.x>0?'Roost':'Arcade')
 }
 function refresh(){
   built=sections(save.house,data)
   reset()
   for(const s of stops)s.disabled=!active(s.key)
   const a=world.solids
   for(let i=a.length-1;i>=0;i--)if(a[i].home)a.splice(i,1)
   canFly.length=0;keep.refresh();batch()
   for(const {o} of keep.wings.values())canFly.push({...wall(o.x,o.z,o.w/2+.12,o.d/2+.12,1.25+o.h,o.a),home:true})
   const solid=(x,z,w,d,h=3.9)=>a.push({...wall(x,z,w*.5,d*.5,h+1.25),home:true,cutaway:true})
   const roof=(x,z,w,d,h)=>canFly.push({...wall(x,z,w*.5,d*.5,h+1.25),home:true})
   solid(.94,33.7,1.92,.64,2)
   a.push({x:-3.45,z:32.65,r:.36,person:true,home:true,h:1.92})
   if(!save.house)return
   const w=save.house===1?4:5,end=save.house===1?45:47
   roof(0,(38+end)/2,w*2,end-38,[0,7.5,8.5,14.5][save.house])
   solid(0,end,2*w,.42)
   for(const s of [-1,1]){
     solid(s*(w+1.42)/2,38,w-1.42,.45)
     solid(s*w,39.5,.42,3.2)
     solid(s*w,(44+end)/2,.42,end-43.8)
     if(save.house===3)solid(s*4.68,38.15,1.9,1.9,10)
     if(active('Sanctum'))solid(s*5,46.6,2.45,2.45,13)
     if(active(s>0?'Roost':'Arcade')){
       roof(8.5*s,42.5,7,7,7.75)
       solid(12*s,42.5,.42,7)
       for(const z of [39,46])solid(8.5*s,z,7,.42)
     }
     if(active('Fence')){solid(13*s,39.4,.22,16.8,1.29);solid(8.1*s,31,9.8,.19,1.29)}
     if(active('GardenGate'))for(const z of [31,34.4])solid(2.35*s,z,.24,.24)
   }
 }
 function reset(){
   for(const {attr,base} of motion){attr.array.set(base);attr.needsUpdate=true}
   frames.visible=false;motion.length=0;job=null;parts=built
   for(const [name,m] of pieces)m.visible=built.has(name)
 }
 function start(work){
   job=work
   parts=sections(save.house+Number(!job.project),data,job.project?.id)
   const bounds=new T.Box3()
   let high=.01
   for(const name of parts)if(!built.has(name)){
     const g=pieces.get(name).geometry,attr=g.attributes.position,uv=g.attributes.uv
     bounds.union(g.boundingBox)
     for(let i=0;i<uv.count;i++)high=max(high,uv.getX(i))
     motion.push({attr,uv,base:attr.array.slice()})
   }
   bounds.getCenter(centre).add(root.position);bounds.getSize(size)
   const radius=max(2.6,size.length()*.79)
   // Indoor furniture is filmed with its roof removed.
   const room=job.project&&['Rooms','Decor','Legacy'].includes(job.project.tab)&&!['Crown','Sanctum','Lights','Chimes'].includes(job.project.id)
   eye.copy(centre).add(vec(radius*.38,radius*(room?.99:.52),-radius*1.53))
   if(job.project?.id==='Roost')eye.z=centre.z+radius*1.53
   job.indoor=room
   if(!room&&size.x>5&&size.y>3){
     frames.visible=true
     frames.position.set(centre.x,1.25,centre.z)
     frames.children.forEach((m,i)=>{
       m.position.set((i%2?1:-1)*(size.x*.5+.15),0,(i<2?-1:1)*size.z*.25)
       m.rotation.y=Math.PI/2
     })
   }
   for(const section of motion){
     const {uv}=section,delay=section.delay=new Float32Array(uv.count)
     for(let i=0;i<delay.length;i++)delay[i]=.58*uv.getX(i)/high+.14*uv.getY(i)
   }
   nell.play('point',1.45)
 }
 function assemble(u,fx){
   for(const {base,delay,attr} of motion){
     const a=attr.array
     for(let i=0,j=1;i<delay.length;i++,j+=3){
       const f=clamp((u-delay[i])*4)
       a[j]=f===0?-25:f===1?base[j]:base[j]-min(2.3,base[j]+.3)*(1-ease(f))+.12*sin(f*2*PI)
     }
     attr.needsUpdate=true
   }
   if(frames.visible)frames.scale.y=Math.max(.001,Math.min(1,u*7,(1-u)*8))*Math.min(2.6,size.y/3.8)
   const beat=Math.floor(u*11)
   if(job.beat!==beat){
     job.beat=beat
     target.copy(centre);target.y=1.45+size.y*u;target.x+=size.x*.36*sin(beat*4)
     fx.emit(target,beat%2?0xf0bb68:0xffedc7,min(3,size.x*.4+.4),9)
   }
 }
 function play(kind,p,finish){
   drill={kind,age:0,from:vec(p.x,2.44,p.z),finish,hit:0}
 }
 function pet(dt,p,dragon,fx,sound){
   const state=dragon.root.userData
   state.indoors=interior(p)
   state.homeGoal=null;ball.visible=false
   state.homeAim=null
   if(!drill)return
   if(!state.indoors||keep.above||p.x<4.7){drill=null;return}
   const {kind,from,finish}=drill
   drill.age+=dt
   const u=clamp(drill.age/4)
   ball.visible=true
   if(kind==='fetch'){
     const f=ease(clamp(u*2.6))-ease(clamp((u-.54)*2.18))
     ball.position.lerpVectors(from,target.set(10.72,1.59,41.29),f)
     ball.position.y+=u<.38?1.37*sin(u/.38*PI):.28*abs(sin((u-.38)*PI*5))
     target.copy(ball.position);target.x-=.63;target.z+=.56
   }else{
     const i=min(2,Math.floor(u*3)),f=clamp((u*3-i-.4)*2)
     const mark=keep.position('Target'+i),face=mark?.level===0&&mark.x>5&&mark.z>39?mark:null
     target.set(face?.x??(7.6+i*1.42),1.25+(face?.y||0)+1.71,face?.z??40.1)
     ball.position.copy(dragon.root.position);ball.position.y+=.98
     ball.position.lerp(target,f)
     if(f>0&&f<1)fx.emit(ball.position,0xffae42,.46,2)
     if(f===1&&drill.hit<=i){drill.hit++;fx.emit(target,0xffdb6b,1.1,17);sound('take')}
     state.homeAim=target.z
     target.z=41.84;target.x=max(6,min(11,target.x))
   }
   state.homeGoal=target
   if(u===1){ball.visible=false;drill=null;state.homeGoal=null;finish()}
 }
 function tick(dt,t,p,camera,look,aim,work,reduce,fx,pitch=.2,zoom=5.6){
   settle(save,keep.facilities)
   if(job!==work){reset();if(work)start(work)}
   const dx=p.x,dz=p.z-38,dist=dx*dx+dz*dz
   keep.town.tick(dt,p,keep.level,dist<42**2&&!keep.tower)
   root.visible=dist<(low?92:160)**2
   marker.visible=nell.root.visible=dist<37**2
   if(nell.root.visible){
     nell.face(p.x,p.z,.08);nell.update(dt)
     marker.position.set(-3.45,3.76+.11*sin(2*t),32.65)
     marker.rotation.y=t
   }
   for(const {key,lamp} of lamps){
     const row=keep.position(key)
     lamp.visible=!!row&&row.level===keep.level&&root.visible&&dist<52**2
     if(lamp.visible){
       const offset=key==='Forge'?[-.87,-.59]:key==='Hearth'?[0,-.48]:[0,0]
       const loc=transform(row,...offset)
       lamp.position.set(loc.x,keep.height()+row.y+({Forge:1.46,Hearth:.91,Fountain:2.32,Beacon:5.25})[key],loc.z)
     }
     if(lamp.visible)lamp.material.opacity=.72+.14*sin(t*6)
   }
   const spring=keep.position('Fountain')
   spray.visible=!!spring&&spring.level===keep.level&&dist<42**2
   if(spray.visible)spray.position.set(spring.x,keep.height()+spring.y,spring.z)
   if(!root.visible){insideView=view=tour=0;keep.visible(camera,false,false);return}
   animate(t,reduce);keep.animateStations(t,reduce)
   if(reduce)frames.visible=false
   const indoors=interior(p)
   if(job)assemble(reduce?1:job.age/job.duration,fx)
   insideView=T.MathUtils.damp(insideView,indoors?1:0,10,dt)
   if(tour>0){
     tour=max(0,tour-dt)
     const a=reduce?.27:.5*sin((tour-4)*.38)
     centre.set(0,save.house===3?6.4:3.35,39)
     eye.set(26*sin(a),save.house===3?17:14,39-26*Math.cos(a))
   }
   view=T.MathUtils.damp(view,tour>0||job&&!reduce?1:0,job?6:4,dt)
   focus.copy(look)
   if(insideView>.001){
     const high=keep.level>0,tilt=high?T.MathUtils.clamp(.47+pitch*.86,.28,1.35):.78
     const away=high?T.MathUtils.clamp(zoom*1.35,3.7,12.5):7.65
     const y=high?1.28:.87
     target.copy(p).addScaledVector(aim,-away*Math.cos(tilt));target.y+=y+away*sin(tilt)
     camera.position.lerp(target,insideView)
     target.copy(p);target.y+=y
     focus.lerp(target,insideView)
   }
   if(view>.001){camera.position.lerp(eye,view);focus.lerp(centre,view)}
   if(view>.001||insideView>.001)camera.lookAt(focus)
   const c=camera.position,open=!(keep.here(p)||keep.tower)&&(indoors||insideView>.38||job?.indoor&&!reduce)
   const behind=c.z>37.5&&c.z<47.5&&abs(c.x)<12.5&&c.y<7&&p.y<4
   const upstairs=keep.visible(c,open,true,p)
   exterior.visible=!open&&!job&&!behind
   for(const [name,m] of pieces)m.visible=(!exterior.visible||name==='Pennant')&&parts.has(name)&&(!projectMeshes.has(name)||!built.has(name))
   if(exterior.visible)return
   if(upstairs){
     for(const [name,m] of pieces)m.visible=built.has(name)&&/^(Hall(Front|East|West|Rear)|Roost(Front|Back|Floor)|Arcade(Front|Back|Floor)|Fence|GardenGate|Path|Board)$/.test(name)
     return
   }
   const hide=name=>{pieces.get(name).visible=false}
   if(open){
     for(const name of ['KeepRoof','Crown','Sanctum','Pennant','Lights','Chimes','GardenGate','Canopy','Banner'])hide(name)
     for(const prefix of walls){
       hide(prefix+'Roof')
       if(c.z<38.8)hide(prefix+'Front')
       if(c.z>(prefix==='Cabin'?44:46))hide(prefix+'Rear')
       if(c.x>3.7||focus.x>4)hide(prefix+'East')
       if(c.x< -3.7||focus.x< -4)hide(prefix+'West')
     }
     for(const prefix of ['Roost','Arcade']){
       hide(prefix+'Roof');hide(prefix+'Dome')
       if(c.z<39.8)hide(prefix+'Front')
       if(c.z>45.3||abs(c.x)>11.5)hide(prefix+'Back')
     }
   }else if(!job&&behind){
     // Looking out of a doorway from the courtyard.
     for(const name of parts)if(/Roof|Front|Back|Rear|East|West|Dome|Pennant|Crown/.test(name))hide(name)
   }
 }
 refresh()
 function editView(list,index,camera,style,expose){
   root.visible=true;exterior.visible=false
   for(const [name,m] of pieces)m.visible=built.has(name)&&!index&&(expose?!projectMeshes.has(name):/Floor$|^(Fence|Board|Path)$/.test(name))
   for(const {lamp} of lamps)lamp.visible=false
   spray.visible=marker.visible=false
   keep.editorView(list,index,camera,style,expose)
 }
 return {root,keep,editView,refresh,survey(){tour=8},stopSurvey(){tour=0},interior,tick,pet,play,canFly,get busy(){return !!drill}}
}
