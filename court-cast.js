import * as T from 'three'
import {fit,glow} from './scene.js'

let dial
// A shared gilt astrolabe behind the speaker and the returned warrior.
export function aureole(size,color){
 if(!dial){
  const c=document.createElement('canvas');c.width=c.height=768
  const g=c.getContext('2d')
  g.translate(384,384);g.strokeStyle=g.fillStyle='white'
  for(const [r,w] of [[220,1],[229,4],[248,1.5],[311,2],[318,1]]){
   g.lineWidth=w;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke()
  }
  for(let i=0;i<120;i++){
   g.rotate(Math.PI/60)
   g.fillRect(-1,232,2,i%5?7:15)
   if(i%5)continue
   g.beginPath();g.moveTo(0,250);g.quadraticCurveTo(16,278,40,309)
   g.quadraticCurveTo(16,303,0,265);g.quadraticCurveTo(-16,303,-40,309)
   g.quadraticCurveTo(-16,278,0,250);g.stroke()
   g.beginPath();g.moveTo(0,283);g.lineTo(6,297);g.lineTo(0,309);g.lineTo(-6,297);g.fill()
   if(i%15)continue
   g.beginPath();g.moveTo(0,316);g.lineTo(8,331);g.lineTo(0,378);g.lineTo(-8,331);g.fill()
  }
  dial=new T.CanvasTexture(c)
 }
 return new T.Mesh(new T.PlaneGeometry(size,size),new T.MeshBasicMaterial({map:dial,color,transparent:true,depthWrite:false,side:T.DoubleSide}))
}

// The same instanced foil flecks rise around Sage and rain down at Razz’s parade.
function foil(root,h,sage){
 const colors=sage?[0xffeba8,0x82ffef,0xffc079]:[0xff2760,0xffbf2f,0x32eaff,0xff6bda]
 const card=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false}),sage?32:60)
 const pose=new T.Object3D()
 for(let i=0;i<card.count;i++)card.setColorAt(i,new T.Color(colors[i%colors.length]))
 card.frustumCulled=false
 root.add(card)
 return (time,on)=>{
  card.visible=on
  if(!on)return
  for(let i=0;i<card.count;i++){
   const u=(i*.618+time*(sage?.17:.42))%1
   const a=i*2.4+time*.4,dist=h*(.17+.19*(i%7)/7)
   pose.position.set(Math.cos(a)*dist,h*(sage?.18+u*.9:1.14-u*.94),Math.sin(a)*dist)
   const size=h*(sage?.006:.012)*Math.sin(Math.PI*u)
   pose.scale.set(size,size*2,1)
   pose.rotation.set(a,time*3+i,a+u*6)
   pose.updateMatrix();card.setMatrixAt(i,pose.matrix)
  }
  card.instanceMatrix.needsUpdate=true
 }
}
export function actor(model,h,role,reduced=()=>false){
 const sage=role==='sage',final=role==='eclipse'
 const color=sage?0x66ffda:final?0xb669ff:0xff1461
 const root=fit(model,h),play=root.animate
 let pulse
 model.traverse(o=>{
  if(!o.isMesh)return
  const m=o.material=o.material.clone()
  if(m.name==='Pulse'){
   pulse=m;m.emissive.setHex(color)
   if(final)m.color.setHex(0x671bfa)
  }else if(m.name==='eyes'){
   m.emissive.setHex(color);m.emissiveIntensity=.22
  }else if(final){
   m.color.setHex(m.name==='Burnished'?0xb1abff:0xb79ce0)
  }
  m.envMapIntensity=1.5
 })
 const wheel=final?aureole(1.1*h,0xf5b9ff):null
 if(wheel){wheel.position.set(0,h*.69,-h*.17);root.add(wheel)}
 const sparks=[]
 for(const bone of sage?['Head']:['hand_l','hand_r','spine_05']){
  const point=glow(color,sage?.52:.64,.48)
  point.position.set(0,0,0)
  const joint=model.getObjectByName(bone)
  joint.add(point)
  if(sage){
   model.updateWorldMatrix(true,true)
   point.position.copy(joint.worldToLocal(model.localToWorld(new T.Vector3(0,2.06,.18))))
  }
  sparks.push(point)
 }
 root.reduced=reduced
 const scatter=foil(root,h,sage)
 let time=0
 root.animate=(name,dt,rate=1)=>{
  time+=dt
  const charge=name==='special'||name==='attack'||name==='bless'
  const energy=(charge?1.55:.42)+.13*Math.sin(time*(sage?3:7))
  scatter(time,!root.reduced()&&(sage||name==='special'||name==='taunt'||name==='death'))
  pulse.emissiveIntensity=energy
  for(const s of sparks)s.material.opacity=energy*.65
  if(wheel){
    const tell=charge&&!root.reduced()?root.tell||0:0
    wheel.visible=name!=='death'
    wheel.rotation.z=root.reduced()?0:time*.16+Math.PI*tell*tell
    wheel.scale.setScalar(1+.21*Math.sin(Math.PI*tell))
    wheel.material.opacity=charge?.93:.58
    pulse.emissiveIntensity+=3*tell
  }
  play(name,dt,rate)
 }
 root.animate('idle',0)
 return root
}
