// Every damaging shape is sampled in the same local coordinate frame used
// to paint the warning on the terrain. No hidden extension beyond the rim.
import {chant} from './resonance.js'
import {formation,major} from './battlecraft.js'
import {highRoadCast} from './high-road-arts.js'
import {signature,lead} from './encounters.js'
import * as T from 'three'
import {height} from './world.js'
import {glow} from './scene.js'

const {min,max,hypot,cos,sin,atan2,PI}=Math
const v=(...xyz)=>new T.Vector3(...xyz)
const level=(x,z)=>max(.06,height(x,z))+.10
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const hues=[0xff562b,0xff5416,0x52dcff,0xca58ff,0xff358c]
const castType={ashknight:1,hellhound:1,iceshard:2,frostclaw:2,bogfiend:3,thorncaller:3,dreadling:4,shadeguard:4}
const casters=new Set(['iceshard','thorncaller','dreadling','witch'])
export const ranged=e=>!!e.family||e.district!=null||e.form==='Ray'||e.form==='Moth'||(!!e.captain&&e.hall==null)||casters.has(e.id)||!!e.boss||!!e.seal
export const phaseOf=e=>e.boss&&e.hp<=e.max*.15?4:e.boss||e.captain?(e.hp<=e.max*.32?3:e.hp<=e.max*.66?2:1):e.seal&&e.hp<e.max*.5?2:1

// A spell can cover several non-overlapping islands or intersecting lanes.
// Resolve the union once so crossing two boundaries cannot double hit.
function plan(e,target,velocity){
  const tier=e.phase||1,seq=e.turn||0
  const predict=velocity&&ranged(e)&&(tier>1||!e.boss&&!e.seal&&seq%2)
  const p=predict?lead(target,velocity,tier===3?.24:.16):target
  const d=distance(e.pos,p),yaw=atan2(p.x-e.pos.x,p.z-e.pos.z)
  const zones=[]
  const disc=(at,r,hole=0)=>zones.push({x:at.x,z:at.z,w:r,h:r,angle:0,hole:hole/r,box:false})
  const lane=(angle=yaw,w=1.8,range=d+3,origin=e.pos)=>{
    zones.push({x:origin.x+sin(angle)*range*.5,z:origin.z+cos(angle)*range*.5,w,h:range*.5,angle,hole:0,box:true})
  }
  const petals=(at,n,r,spread)=>{
    for(let i=0;i<n;i++){
      const a=yaw+i*2*PI/n
      disc({x:at.x+spread*sin(a),z:at.z+spread*cos(a)},r)
    }
  }
  let name='Rend',duration=.76,special=false,rush=false,element=e.boss||e.element||castType[e.id]||0
  const reach=e.h*.57+1.5
  const swipe=()=>disc(e.pos,reach+.65)
  const charge=()=>{
    lane(yaw,1.85)
    rush=true;duration=1;special=true
  }
  const fan=(n,width)=>{
    for(let i=-n;i<=n;i++)lane(yaw+i*.36,width,max(d+5,15))
  }
  if(e.family||e.boss&&tier===4)return {...chant(e,p,{disc,lane,petals,yaw,d}),zones,yaw,d}
  if(e.district!=null)return {...highRoadCast(e,p,{disc,lane,petals,yaw,d}),zones,yaw,d}
  if(e.beat||tier>1&&seq>0&&seq%4===0){
    return {...signature(e.captain?{...e,boss:element}:e,p,{disc,lane,petals,yaw,d}),zones,yaw,d}
  }
  if(major(e)&&seq%4===2)return {...formation(e,p,{disc,lane,petals,yaw,d}),zones,yaw,d}
  const step=seq%3
  if(e.hall!=null&&e.captain&&step===0){
    // Every island opens with its own tell. Reuse the live warning shapes
    // for the hit test so the gaps stay safe through every combat phase.
    special=true;duration=1.64
    const stripe=(a,offset,width)=>lane(a,width,22,{
      x:p.x-11*sin(a)+offset*cos(a),z:p.z-11*cos(a)-offset*sin(a)})
    switch(e.hall){
      case 0:name='Falling constellation';disc(p,2.2);petals(p,5,1.45,5.4);break
      case 1:name='Frozen loom';for(const n of [-5,0,5])stripe(yaw,n,1.17);break
      case 2:name='Anchor lock';stripe(yaw+.78,0,1.32);stripe(yaw-.78,0,1.32);break
      case 3:name='High noon';fan(2,.8);break
      case 4:name='Seed crown';petals(p,7,2.1,4);disc(p,8.5,6.7);break
      case 5:name='Boiler purge';for(const n of [-5,0,5])stripe(yaw+PI/2,n,1.4);break
      case 6:name='Returning echo';disc(p,1.6);disc(p,9,4.2);break
      case 7:name='Last watch';disc(e.pos,12,4.3);lane(yaw,1.24,13);break
    }
  }else if(e.form){
    special=true;duration=1.22
    if(e.form==='Ray'){
      if(step===1){name='Slipstream';disc(e.pos,max(9,d+3),4);duration=1.55}
      else if(step===2){name='Star net';disc(p,2.45);petals(p,4+tier,1.7,5.3)}
      else{name='Split wake';fan(tier,1.13)}
    }else if(e.form==='Moth'){
      name=step?'Wing dust':'Silken snare'
      if(step){disc(p,2.1);petals(p,3,1.8,4)}
      else{disc(p,6,2.75);lane(yaw,1.1)}
    }else if(e.form==='Crab'){
      if(step===2){name='Shell burst';disc(e.pos,5.1)}
      else{name='Pincer';lane(yaw,1.6,4.8);duration=.82}
    }else if(!step&&d>reach){name='Velvet rush';charge()}
    else{name='Antler sweep';swipe();duration=.88}
  }else if(e.captain){
    special=true;duration=1.34
    if(step===1){
      name='Undertow';disc(e.pos,max(10,d+2),3.9)
    }else if(element===1){
      name='Burning oars';fan(tier,1.18)
    }else if(element===2){
      name='Ice fishing';disc(p,2.5);petals(p,3+tier,1.4,5)
    }else if(element===3){
      name='Tangled wick';disc(p,6,2.6);lane(yaw,1.2)
    }else{
      name='Royal levy';disc(p,2.7)
      for(let i=0;i<tier;i++)lane(yaw+i*PI/tier,1.28,24,{x:p.x-12*sin(yaw+i*PI/tier),z:p.z-12*cos(yaw+i*PI/tier)})
    }
  }else if(e.boss){
    special=true
    if(e.boss===1){
      if(step===0){
        name='Cinder rain';duration=1.47;disc(p,3.5)
        if(tier>=2)petals(p,tier===3?5:3,2,6)
      }else if(step===1){
        name='Furnace rush';charge()
        if(tier===3)disc(e.pos,5)
      }else{
        name='Pyre eruption';duration=1.38
        disc(e.pos,max(7,d+1.25),d>6?4.1:0)
      }
    }else if(e.boss===2){
      if(step===0){
        name='Splinter gale';duration=1.32;fan(tier===3?2:1,1.3)
      }else if(step===1){
        name='Winter’s eye';duration=1.58
        disc(e.pos,max(12,d+1.65),3.5)
        if(tier>=2)disc(e.pos,1)
      }else{
        name='Icefall';duration=1.18;disc(p,2.9)
        if(tier>=2)petals(p,4,1.45,5.5)
      }
    }else if(e.boss===3){
      if(step===0){
        name='Venom bloom';duration=1.5;disc(p,2.7)
        petals(p,3+tier,1.95,5.6)
      }else if(step===1){
        name='Thorn lash';duration=1.15;lane(yaw,2.25)
        if(tier===3)lane(yaw+PI/2,1.3,16,{x:p.x-8*cos(yaw),z:p.z+8*sin(yaw)})
      }else{
        name='Sapping roots';duration=1.28;disc(p,3.45)
        if(tier>=2)disc(e.pos,4.8)
      }
    }else{
      if(step===0){
        name='Eclipse rift';duration=1.36
        for(let i=0;i<(tier===3?3:2);i++){
          const a=yaw+PI*i/(tier===3?3:2)
          lane(a,1.45,24,{x:p.x-12*sin(a),z:p.z-12*cos(a)})
        }
      }else if(step===1){
        name='Black sun';duration=1.65
        disc(e.pos,max(15,d+1.4),4.5)
        if(tier>=2)disc(e.pos,1.9)
      }else{
        name='Event horizon';duration=1.4;disc(p,3.4)
        if(tier>=2)petals(p,5,2,6.8)
        if(tier===3)disc(e.pos,4.1)
      }
    }
  }else if(e.seal===1){
    if(step===1&&d<reach){name='Root quake';swipe()}
    else{special=true;name='Briar fault';duration=1.25;fan(tier-1,2)}
  }else if(e.seal===2){
    special=true;name='Silt hex';duration=1.14;disc(p,3.45)
    if(tier===2)petals(p,3,1.6,5.8)
  }else if(e.seal===4){
    element=4
    if(step===1){name='Rocket rush';charge()}
    else if(d<reach){name='Power fist';swipe()}
    else{
      special=true;name='Bass drop';duration=1.26;disc(p,2.85)
      if(tier===2)petals(p,4,1.52,5)
    }
  }else if(casters.has(e.id)){
    special=true;duration=1.2
    name={iceshard:'Frostbite',thorncaller:'Barbed root',dreadling:'Nightfall'}[e.id]||'Ashen curse'
    if(seq%2===0)disc(p,2.8)
    else lane(yaw,1.65)
  }else if(['hellhound','frostclaw','shadeguard','ashknight'].includes(e.id)&&step===0&&d>reach){
    name='Wild charge';charge()
  }else swipe()
  return {name,zones,duration:duration*(1-(tier-1)*.068),element,special,rush,yaw,d}
}

function contains(z,p){
  const a=p.x-z.x,b=p.z-z.z
  const x=(a*cos(z.angle)-b*sin(z.angle))/z.w
  const y=(a*sin(z.angle)+b*cos(z.angle))/z.h
  if(z.box)return Math.abs(x)<=1&&Math.abs(y)<=1
  const r=x*x+y*y
  return r<=1&&r>=z.hole*z.hole
}

const warningVertex=`
 varying vec2 q;
 void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`
const warningFragment=`
 varying vec2 q;
 uniform vec3 tint;
 uniform float hole,progress,rect;
 void main(){
   float edge=mix(length(q),max(abs(q.x),abs(q.y)),rect);
   if(edge>1.||edge<hole)discard;
   float border=1.-smoothstep(.014,.035,1.-edge);
   if(hole>0.)border+=1.-smoothstep(.014,.035,edge-hole);
   float swept=mix((edge-hole)/(1.-hole),1.-.5*(q.y+1.),rect);
   float front=1.-smoothstep(.007,.028,abs(progress-swept));
   float theta=mix(atan(q.y,q.x)*24.,q.y*34.,rect);
   float etching=step(.53,cos(theta))*(1.-smoothstep(.009,.025,abs(.90-edge)));
   float signal=progress>.77?.5+.5*cos(progress*68.):0.;
   float light=border+.75*front+.6*etching;
   float frost=step(.82,tint.b)*step(.50,tint.g);
   vec3 ink=mix(tint*1.25,vec3(.009,.082,.76),frost);
   gl_FragColor=vec4(ink+vec3(.78*light+.2*signal),.16+.19*frost+.21*step(swept,progress)+.19*signal+light);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }
`
// Recycle projected grids only between attacks, never while a zone is live.
// Terrain coordinates and uniforms are refreshed for each new warning.
function warning(pool,zone,color){
  const {x,z,w,h,angle,hole,box}=zone
  const cols=min(74,Math.ceil(w*3)),rows=min(74,Math.ceil(h*3))
  const at=pool.findIndex(o=>o.geometry.parameters.widthSegments===cols&&o.geometry.parameters.heightSegments===rows)
  let mesh
  if(at>=0)mesh=pool.splice(at,1)[0]
  else{
    const g=new T.PlaneGeometry(2,2,cols,rows)
    mesh=new T.Mesh(g,new T.ShaderMaterial({
      uniforms:{tint:{value:new T.Color()},progress:{value:0},hole:{value:0},rect:{value:0}},
      vertexShader:warningVertex,fragmentShader:warningFragment,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true
    }))
    mesh.template=g.attributes.position.array.slice()
    mesh.recycle=pool
  }
  const uniforms=mesh.material.uniforms
  uniforms.tint.value.set(color);uniforms.progress.value=0
  uniforms.hole.value=hole;uniforms.rect.value=Number(box)
  const pos=mesh.geometry.attributes.position,a=cos(angle),s=sin(angle)
  for(let i=0;i<pos.count;i++){
    const u=mesh.template[i*3]*w,b=-mesh.template[i*3+1]*h
    const px=x+u*a+b*s,pz=z-u*s+b*a
    pos.setXYZ(i,px,level(px,pz),pz)
  }
  pos.needsUpdate=true
  mesh.geometry.computeBoundingSphere()
  return mesh
}

export function createCombat(scene,fx,forms,reduced){
  const low=new URLSearchParams(location.search).get('low')==='1'
  const crests=['Forge','Forge','Rime','Briar','Umbra'].map(name=>forms.getObjectByName(name).geometry)
  const accents=[0xffc470,0xff8a25,0x92faff,0x9aff73,0xff53d5]
  const crest=(i)=>{
    const m=new T.MeshBasicMaterial({vertexColors:true,color:accents[i],side:T.DoubleSide,
      transparent:true,depthWrite:false,forceSinglePass:true,toneMapped:false})
    return new T.Mesh(crests[i],m)
  }
  function awaken(e){
    const i=e.boss||e.element||castType[e.id]||({1:3,2:4,4:2})[e.seal]
    const o=crest(i)
    o.position.copy(e.pos);o.position.y+=.24
    fx.emit(e.pos,accents[i],e.h*.91,low?10:25)
    effect(o,.85,u=>{
      o.rotation.set(-PI/2,0,reduced()?0:u*.56)
      o.scale.setScalar(e.h*(reduced()?.82:.28+1.1*(1-(1-u)**3)))
      o.material.opacity=1-u*u
    })
  }
  const transient=[],warnings=[],bursts=[]
  const shard=new T.OctahedronGeometry(1)
  const release=o=>{
    scene.remove(o)
    if(o.recycle&&o.recycle.length<(o.isInstancedMesh?8:24)){o.recycle.push(o);return}
    if(o.isInstancedMesh)o.dispose()
    o.material.dispose()
    if(o.geometry!==shard&&!o.isSprite&&!crests.includes(o.geometry))o.geometry.dispose()
  }
  function effect(o,duration,update){
    scene.add(o)
    transient.push({o,duration,update,age:0})
    update(0)
  }
  function lightning(from,to,color=0xb9faff){
    const path=[from],n=max(5,Math.ceil(from.distanceTo(to)*1.6))
    for(let j=1;j<n;j++){
      const p=from.clone().lerp(to,j/n)
      const r=.68*sin(j/n*PI)
      p.x+=r*(Math.random()-.5);p.y+=r*(Math.random()-.5);p.z+=r*(Math.random()-.5)
      path.push(p)
    }
    path.push(to)
    const curve=new T.CatmullRomCurve3(path,false,'chordal',.15)
    for(const radius of [.04,.14]){
      const o=new T.Mesh(new T.TubeGeometry(curve,n*2,radius,4,false),new T.MeshBasicMaterial({
        color:radius<.1?0xffffff:color,transparent:true,depthWrite:false,blending:T.AdditiveBlending
      }))
      effect(o,.34,u=>o.material.opacity=(radius<.1?1:.4)*(1-u)*(1+.5*sin(u*31)))
    }
  }
  // A whole ice eruption shares one geometry, one material and one draw.
  // Each splinter retains its own ground height, lifetime and orientation.
  const transform=new T.Object3D()
  const iceBatch=count=>new T.InstancedMesh(shard,new T.MeshStandardMaterial({
    emissiveIntensity:.47,metalness:.4,roughness:.15
  }),max(16,count))
  function shards(at,color,r=2.25,count=13){
    if(!count)return
    const n=bursts.findIndex(o=>o.instanceMatrix.count>=count)
    const batch=n<0?iceBatch(count):bursts.splice(n,1)[0]
    batch.recycle=bursts;batch.count=count
    batch.material.color.set(color);batch.material.emissive.set(color)
    batch.position.copy(at)
    const pieces=[]
    let duration=0,radius=0
    for(let j=0;j<count;j++){
      const a=j*2*PI/count,d=r*(.5+.5*Math.random())
      const x=d*sin(a),z=d*cos(a),y=level(at.x+x,at.z+z)-.04-at.y
      const h=1.1+Math.random()*1.45,life=.75+Math.random()*.44
      pieces.push({x,y,z,a,h,life})
      duration=max(duration,life);radius=max(radius,h+hypot(x,y,z))
    }
    batch.boundingSphere=new T.Sphere(v(),radius)
    effect(batch,duration,u=>{
      for(let i=0;i<count;i++){
        const {x,y,z,a,h,life}=pieces[i],f=u*duration/life
        transform.position.set(x,y,z);transform.rotation.set(.3*cos(a),a,.25)
        transform.scale.set(.23,h,.23).multiplyScalar(max(0,min(1,f*5,(1-f)*2.7)))
        transform.updateMatrix()
        batch.setMatrixAt(i,transform.matrix)
      }
      batch.instanceMatrix.needsUpdate=true
    })
  }
  function begin(e,p,selection){
    const a=e.attack=selection||plan(e,p)
    if(!a.beat||a.beat===1)e.turn=(e.turn||0)+1
    if(a.beat)e.beat=a.beat
    e.duration=e.wind=a.duration;e.special=a.special;e.telegraph=a.name
    e.o.rotation.y=a.yaw
    const color=hues[a.element]
    a.meshes=a.zones.map(z=>{
      const o=warning(warnings,z,color)
      scene.add(o);return o
    })
    const point=e.pos.clone();point.y+=e.h*.62
    fx.seal(point,color,min(e.h*1.35,6),v(sin(a.yaw),0,cos(a.yaw)))
    if(a.beat){
      const o=a.crest=crest(a.element)
      o.position.copy(point).addScaledVector(v(sin(a.yaw),0,cos(a.yaw)),-e.h*.33)
      o.position.y+=e.h*.16
      o.rotation.y=a.yaw;o.scale.setScalar(e.h*.42)
      scene.add(o)
    }
    if(a.element===1&&!a.zones[0].box&&!a.zones[0].hole){
      a.ember=glow(color,4)
      const {x,z}=a.zones[0]
      a.ember.position.set(x,level(x,z)+11,z)
      scene.add(a.ember)
    }
  }
  function cancel(e){
    if(e.attack){
      e.attack.meshes.forEach(release)
      if(e.attack.crest)release(e.attack.crest)
      if(e.attack.ember)release(e.attack.ember)
      e.attack=null
    }
    e.wind=0;e.telegraph=''
  }
  const threatened=(e,p)=>e.attack?.zones.some(z=>contains(z,p))??false
  function advance(e,dt){
    const a=e.attack
    e.wind=max(0,e.wind-dt)
    const u=1-e.wind/e.duration
    for(const mesh of a.meshes)mesh.material.uniforms.progress.value=u
    if(a.crest){
      const o=a.crest
      o.rotation.z=reduced()?0:(a.beat%2?1:-1)*u*u*.78
      o.scale.setScalar(e.h*(reduced()?.75:.42+.44*Math.sin(u*PI*.72)))
      o.material.opacity=.5+.5*u
    }
    if(a.ember){
      const {x,z}=a.zones[0]
      a.ember.position.y=level(x,z)+11*(1-u*u*u)
    }
    if(e.wind>0)return false
    const color=hues[a.element]
    for(const z of a.zones){
      const pos=v(z.x,level(z.x,z.z),z.z)
      if(z.box){
        const span=v(sin(z.angle)*z.h,0,cos(z.angle)*z.h)
        lightning(pos.clone().sub(span).add(v(0,1,0)),pos.clone().add(span).add(v(0,1,0)),color)
      }else if(z.hole){
        fx.seal(pos,color,z.w*2)
      }else if(a.element===4)lightning(pos.clone().add(v(0,13,0)),pos,color)
      if(a.beat&&!z.box&&!z.hole){
        const ring=crest(a.element)
        ring.position.copy(pos);ring.position.y+=.18
        ring.rotation.x=-PI/2
        effect(ring,.48,u=>{
          ring.scale.setScalar(z.w*(reduced()?.92:.5+.53*(1-(1-u)**3)))
          ring.material.opacity=1-u
        })
      }
      if((a.element===2||a.element===3)&&!z.hole)
        shards(pos,color,min(z.w,3),min(7,Math.ceil((low?7:16)/a.zones.length)))
      fx.emit(pos,color,min(z.w,6),a.zones.length>2?7:18)
    }
    return true
  }
  const marker=new T.Mesh(new T.RingGeometry(.77,1,4),new T.MeshBasicMaterial({
    color:0xffedb4,transparent:true,depthTest:false,depthWrite:false,toneMapped:false
  }))
  marker.renderOrder=40;scene.add(marker)
  function tick(dt,t,locked,camera){
    marker.visible=!!locked&&!locked.dead
    if(marker.visible){
      marker.position.copy(locked.pos);marker.position.y+=locked.h*.58
      marker.quaternion.copy(camera.quaternion)
      marker.scale.setScalar(marker.position.distanceTo(camera.position)*(.013+.001*sin(6*t)))
    }
    for(let i=transient.length-1;i>=0;i--){
      const a=transient[i]
      a.age+=dt
      if(a.age>=a.duration){release(a.o);transient.splice(i,1)}
      else a.update(a.age/a.duration)
    }
  }
  // Prime the same objects that will be checked out on the first attack.
  warnings.push(warning(warnings,{x:0,z:0,w:2,h:2,hole:0,angle:0,box:false},hues[0]))
  bursts.push(iceBatch(16))
  return {plan,awaken,begin,cancel,advance,threatened,tick,lightning,shards,
    samples:[warnings[0],bursts[0],crest(1)]}
}
