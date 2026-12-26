import {regalia} from './art/world/regalia.js'
import {actor} from './court-cast.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {fit} from './scene.js'
import {Rig} from './art/hero/rig.js'

const roster={
  pyreking:['golem',0,true], rimewing:['heron',1,true],
  sporeheart:['serpent',2,true], eclipse:['gargoyle',3,true],
  ashknight:['brute',0],hellhound:['pyreloup',0],iceshard:['golem',1],
  frostclaw:['ghoul',1],bogfiend:['bloat',2],thorncaller:['cultist',2],
  dreadling:['imp',3],shadeguard:['archer',3]
}
const palettes=[
  [0xff5819,0xffd19b,0x422823,0xc6652e],
  [0x86ddff,0xebffff,0x283d51,0x93b7cb],
  [0xb4ef58,0xffe876,0x243927,0x93523b],
  [0xbe83ff,0xffeca1,0x211b27,0x9f7540]
]
const {sin,cos,PI,abs,min,max}=Math, tau=2*PI
const {smoothstep,damp}=T.MathUtils
const vec=(...p)=>new T.Vector3(...p)
const orb=new T.SphereGeometry(1,18,14)
function put(parent,g,m,x=0,y=0,z=0){
  const o=new T.Mesh(g,m)
  parent.add(o)
  o.position.set(x,y,z)
  o.castShadow=!m.isMeshBasicMaterial
  return o
}
function egg(parent,m,x,y,z,w,h,d){
  const o=put(parent,orb,m,x,y,z)
  o.scale.set(w,h,d);return o
}
function socket(root,name,x=0,y=0,z=0){
  const o=new T.Group()
  o.position.set(x,y,z)
  const bone=root.getObjectByName(name)
  if(!bone)throw Error('Missing monster joint '+name)
  bone.attach(o)
  return o
}
// Taper along the curve's parallel-transport frames. The ridges are actual
// silhouette geometry and remain visible with the sun behind the monster.
function tusk(parent,material,points,r,segments=7,ridges=0){
  const path=new T.CatmullRomCurve3(points.map(p=>vec(...p)))
  const n=max(6,points.length*4)
  const g=new T.TubeGeometry(path,n,r,segments)
  const p=g.attributes.position,tmp=vec(),center=vec()
  for(let j=0;j<=n;j++){
    const u=j/n
    path.getPointAt(u,center)
    const radius=(1-.995*u**1.35)*(1+ridges*cos(40*u))
    for(let i=0;i<=segments;i++){
      const k=j*(segments+1)+i
      tmp.fromBufferAttribute(p,k).sub(center).multiplyScalar(radius).add(center)
      p.setXYZ(k,tmp.x,tmp.y,tmp.z)
    }
  }
  g.computeVertexNormals()
  return put(parent,g,material)
}

// Batch rigid embellishments in each joint's local frame.
function batch(group){
  const mats=new Map()
  for(const child of group.children){
    if(!child.isMesh||child.children.length||child.userData.animate)continue
    if(!mats.has(child.material))mats.set(child.material,[])
    mats.get(child.material).push(child)
  }
  for(const [m,all] of mats){
    if(all.length<2)continue
    const geos=all.map(o=>{
      o.updateMatrix()
      const g=o.geometry.clone()
      if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
      return g.applyMatrix4(o.matrix)
    })
    const g=mergeGeometries(geos)
    if(g){ group.remove(...all);put(group,g,m) }
    for(const part of geos)part.dispose()
  }
}

function finishSkin(model,theme,energy){
  const tint=new T.Color(palettes[theme][0])
  const ember=theme===0
  model.traverse(o=>{
    if(!o.isMesh)return
    const m=o.material=o.material.clone()
    m.color.set([0xc29583,0xafd4ed,0x9cc487,0x9a89a2][theme])
    m.roughness=.79
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{aura:energy,tint:{value:tint}})
      s.fragmentShader='uniform vec3 tint; uniform vec3 aura;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        vec2 p=vMapUv*65.;
        p+=1.9*sin(p.yx*.56)+.22*sin(p*7.)+.56*sin(p.yx*2.4);
        float cracks=abs(sin(p.x)+sin(p.y)+.62*sin(p.x+p.y));
        float grain=dot(diffuseColor.rgb,vec3(.32,.59,.09));
        float rim=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
        float veins=(1.-smoothstep(.028,.17,cracks))*(.66+.31*sin(aura.x+p.y*.24));
        diffuseColor.rgb=mix(diffuseColor.rgb,grain*vec3(.74,.72,.64),.32);
        totalEmissiveRadiance=mix(totalEmissiveRadiance,tint*length(totalEmissiveRadiance),.89);
        totalEmissiveRadiance+=tint*(rim*.26+veins*${ember?'1.15':'.13'}+aura.z*.21)*aura.y;
      `)
    }
    m.customProgramCacheKey=()=>ember?'fissures':'marbling'
  })
}

function particles(parent,theme,boss){
  const n=boss?102:17, data=new Float32Array(n*3)
  const geo=new T.BufferGeometry()
  const pos=new T.BufferAttribute(data,3)
  geo.setAttribute('position',pos)
  const m=new T.PointsMaterial({size:boss ? .08 : .047,transparent:true,color:palettes[theme][0],depthWrite:false,blending:T.AdditiveBlending})
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float spark=length(gl_PointCoord-.5);
      diffuseColor.a*=exp(-18.*spark*spark);
      #include <opaque_fragment>
    `)
  }
  const obj=new T.Points(geo,m)
  obj.frustumCulled=false
  parent.add(obj)
  return (t,power,wind)=>{
    for(let j=0;j<n;j++){
      const phase=(t*(.24+.14*sin(5*j))+j*.618034)%1
      const r=(.4+.18*cos(3*j))*(1-.31*sin(phase*PI)*wind)
      const a=j*17+t*(.37+.65*wind)
      pos.setXYZ(j,sin(a)*r,theme===1?1.24-1.18*phase:phase*1.24,cos(a)*r)
    }
    pos.needsUpdate=true
    m.opacity=min(.95,.38*power)
    m.size=(boss ? .08 : .047)*(1+.73*wind)
  }
}

function humanoid(model){
  const rig=new Rig(model),pose=new Map(),euler=new T.Euler()
  function set(name,x=0,y=0,z=0){
    if(!pose.has(name))pose.set(name,new T.Quaternion())
    pose.get(name).setFromEuler(euler.set(x,y,z,'YXZ'))
  }
  return (t,phase,walk,wind,attack,hit,dead)=>{
    const sway=sin(phase)*walk
    set('Spine',.037*sin(2*t)-.27*wind+.39*attack-.23*hit+.5*dead,
      .14*sway+.31*wind-.48*attack,.09*hit)
    set('Head',-.029*sin(2*t)+.15*wind-.17*attack,.093*sin(1.62*t)-.08*sway)
    for(const side of ['Left','Right']){
      const s=side==='Left'?1:-1
      const front=s*sway,knee=max(0,s*cos(phase))*walk
      set(side+'UpLeg',-.52*front-.33*knee-.12*wind-.78*dead,0,s*.06*wind)
      set(side+'Leg',.67*knee+.26*wind+1.36*dead)
      set(side+'Foot',.43*front-.27*knee)
      const right=side==='Right'
      set(side+'Arm',.43*front-.095+sin(2*t+s)*.034-(right?2.46:1.72)*wind
        -(right?1.1:.53)*attack+.31*hit,-s*(.22*attack+.07*wind),s*(.043+.3*hit+.34*wind))
      set(side+'ForeArm',-.23-.14*walk-.53*wind-.19*attack)
    }
    rig.apply(pose)
  }
}

// Offsets in unit-height bind space, before the creature is scaled.
// Keep the upper edge clear of the eyes and the attack animation's jaw.
const bindBounds=new WeakMap()
const badges={
 pyreking:['Head',0,.998,.18,.307], rimewing:['head',0,.967,.071,.21],
 sporeheart:['head',-.315,1.039,.918,.42],
 ashknight:['Spine',0,.714,.167,.392],iceshard:['Spine',0,.692,.177,.407],
 shadeguard:['Spine',0,.706,.11,.285],frostclaw:['Head',0,.973,.179,.236],
 thorncaller:['Head',0,.978,.078,.215],dreadling:['Head',0,.973,.213,.268],
 bogfiend:['body',0,.69,.433,.432],hellhound:[null,0,.609,.333,.355]
}
export async function createMonster(id,h,load,insignia){
  if(id==='eclipse')return actor(await load('razz'),h,id)
  const [source,theme,boss=false]=roster[id]
  const animal=source==='pyreloup'
  const model=await load(animal||source==='serpent'?source:'monsters/'+source)
  const root=new T.Group(), body=fit(model,1,animal?-PI/2:0,bindBounds)
  root.add(body)
  const [color,hot,dark,metal]=palettes[theme]
  const energy={value:vec(0,boss?1:.41,0)}
  finishSkin(model,theme,energy)
  const procedural=!animal&&(!model.animations.some(a=>a.name==='idle')||id==='eclipse')
  const drive=procedural?humanoid(model):null
  const armor=new T.MeshStandardMaterial({color:dark,metalness:.39,roughness:.43,flatShading:true})
  const gilt=new T.MeshStandardMaterial({color:metal,metalness:.55,roughness:.35})
  const fire=new T.MeshStandardMaterial({color:dark,emissive:color,emissiveIntensity:1.1,roughness:.6})
  fire.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float fres=abs(dot(normal,normalize(vViewPosition)));
      totalEmissiveRadiance*=.23+.95*pow(1.-fres,1.65);
    `)
  }
  const light=new T.MeshBasicMaterial({color:hot,toneMapped:false})
  const art={model,armor,gilt,fire,light}
  let details
  if(id==='pyreking')details=caldera(art)
  else if(id==='rimewing')details=glacier(art)
  else if(id==='sporeheart')details=blight(art)
  else if(id==='eclipse')details=voidKing(art)
  else if(!boss)details=lesser(id,art)
  const [joint,x,y,z,k]=badges[id]
  const pin=joint?socket(model,joint,x,y,z):body
  const crest=regalia(insignia||await load('world/regalia')).mount(pin,
    joint==='Head'||joint==='head'?'Diadem':'Aegis',theme,joint?0:x,joint?0:y,joint?0:z,k)
  crest.o.rotation.x=-.21
  body.scale.setScalar(h)
  const motes=particles(body,theme,boss)
  let rage=0,t=0,phase=0,run=0,wind=0,strike=0,hit=0,dead=0
  root.enrage=ratio=>{rage=1-smoothstep(ratio,.15,.85)}
  root.animate=(anim,dt,rate=1)=>{
    t+=dt
    const walking=anim==='walk',dying=anim==='death'
    dead=damp(dead,dying?1:0,dying?5:17,dt)
    run=damp(run,walking?1:0,9,dt)
    phase+=dt*rate*(boss?3.9:6.25)
    wind=damp(wind,anim==='special'?1:0,anim==='special'?6:18,dt)
    strike=damp(strike,anim==='attack'?1:0,anim==='attack'?21:8,dt)
    hit=damp(hit,anim==='hit'?1:0,anim==='hit'?32:12,dt)
    if(drive)drive(t,phase,run,wind,strike,hit,dead)
    else if(body.animate){
      const flight=id==='rimewing'&&['walk','idle'].includes(anim)
      const clip=flight?'fly':anim==='special'&&!model.animations.some(clip=>clip.name==='special')?'attack':anim
      body.animate(clip,dt,rate)
    }
    const power=(boss?1:.4)*(1+.96*rage+.22*sin(3*t)+1.14*wind)
    energy.value.set(t,power,hit)
    crest.uniforms.radiance.value=(.83+power+wind*3)*(1-dead)
    fire.emissiveIntensity=power*1.35
    motes(t,power,wind)
    details?.(t,wind,strike,rage,run,phase)
    const sway=animal ? .036*sin(phase*2)*run : .01*sin(phase*2)*run
    const flight=id==='rimewing' ? .15+.064*sin(4.3*t)-.135*strike : 0
    const offset=id==='sporeheart'?-.79:0
    body.position.set(id==='sporeheart' ? .315*h : 0,h*(sway+flight*(1-dead)-dead*.19),h*(offset+.073*strike-.052*hit))
    body.rotation.x=(drive||animal?1.24*dead:0)+(animal?-.32*wind+.16*strike-.16*hit:0)
    body.rotation.z=animal ? .05*run*cos(phase) : 0
    // Choreograph the actual windup fraction, including chill and trial tempo.
    // The mesh moves inside its root so hit tests never follow a flourish.
    if(boss&&root.tell&&!dying){
      const u=root.tell
      const lift=sin(Math.PI*u),sweep=sin(Math.PI*2*u)
      if(id==='pyreking'){body.rotation.x-=.24*sweep;body.rotation.z+=.12*lift}
      if(id==='rimewing'){body.position.y+=h*.18*lift;body.rotation.z+=.26*sweep}
      if(id==='sporeheart'){body.rotation.z+=.16*sweep;body.position.z+=h*.13*lift}
      crest.uniforms.radiance.value+=3*lift
    }
  }
  root.animate('idle',0)
  return root
}

function lesser(id,{model,armor,gilt,fire,light}){
  if(id==='hellhound'){
    const material=model.getObjectByProperty('isMesh',true).material
    const base=material.onBeforeCompile
    const move={value:vec()}
    material.onBeforeCompile=shader=>{
      base(shader);shader.uniforms.gait=move
      shader.vertexShader='uniform vec3 gait;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float leg=1.-smoothstep(.04,.43,position.y);
        transformed.x+=gait.x*leg*sign(position.z);
        transformed.y+=max(0.,gait.y*sign(position.z))*leg;
      `)
    }
    material.customProgramCacheKey=()=> 'coaljaw'
    return (t,wind,strike,rage,run,phase)=>move.value.set(.19*run*sin(phase),.12*run*cos(phase),0)
  }
  if(id==='bogfiend'){
    const body=socket(model,'body')
    for(let j=0;j<14;j++){
      const a=j*tau/14
      egg(body,fire,.381*sin(a),.56+.10*cos(4*a),.38*cos(a),.048,.057,.047)
    }
    batch(body)
    return
  }
  const head=socket(model,'Head')
  for(const s of [-1,1]){
    const size=id==='iceshard' ? .26 : .13
    tusk(head,gilt,[[.058*s,.895,0],[.116*s,.963,.047],[.123*s,.977+size,-.05]],.031,7,.15)
    if(id==='ashknight'||id==='iceshard'||id==='shadeguard'){
      const shoulder=socket(model,s===1?'LeftArm':'RightArm')
      const x=id==='shadeguard' ? .155 : .225
      for(let j=0;j<4;j++)tusk(shoulder,j%2?armor:fire,
        [[x*s,.805,.06-.04*j],[(x+.066)*s,.884,.02-.04*j],[(x+.21-.022*j)*s,.96,-.036-.04*j]],.054,5)
      batch(shoulder)
    }
  }
  batch(head)
}

// Vulkran wears broken basalt over an exposed furnace. Each gauntlet rides
// its own forearm, so the spill of magma stays aligned through the slam.
function caldera({model,armor,fire,light,gilt}){
  const breast=socket(model,'Spine'),head=socket(model,'Head')
  for(const s of [-1,1]){
    const arm=socket(model,s>0?'LeftArm':'RightArm')
    const fist=socket(model,s>0?'LeftForeArm':'RightForeArm')
    for(let j=0;j<6;j++){
      const x=s*(.136+.029*j),z=.115-.052*j
      const height=.28-.14*cos(1.36*j)
      const points=[[x,.826,z],[x*1.26,.961,z-.03],[s*(.31+.029*j),.89+height,z-.14]]
      tusk(arm,armor,points,.076,6,.12)
      tusk(arm,fire,points.map(([x,y,z])=>[x+s*.004,y-.01,z+.025]),.035,5)
      const a=j*PI/3
      const k=s*(.367+.085*sin(a)),f=.06+.086*cos(a)
      tusk(fist,armor,[[k,.36,f],[k+s*.057,.494,f+.03],[k+s*.149,.63+.07*cos(j*2),f+.04]],.05,6,.10)
      egg(fist,fire,k,.415,f,.036,.061,.037)
    }
    tusk(head,armor,[[s*.058,.907,.111],[s*.148,.976,.136],[s*.19,1.115,.12],[s*.152,1.23,.207]],.057,11,.14)
    tusk(head,fire,[[s*.071,.899,.134],[s*.146,.976,.165],[s*.177,1.093,.163],[s*.154,1.20,.199]],.018)
    egg(head,light,s*.031,.889,.204,.026,.009,.008).rotation.z=s*.28
    for(let j=0;j<4;j++){
      const y=.745-j*.058
      tusk(breast,j===0?gilt:armor,[[s*.193,y+.032,.081],[s*.126,y,.164],[s*.043,y-.049,.188]],.029,6)
    }
    batch(arm);batch(fist)
  }
  const core=put(breast,new T.IcosahedronGeometry(.071,1),fire,0,.692,.164)
  core.userData.animate=true
  egg(breast,light,0,.696,.222,.019,.045,.014)
  batch(head);batch(breast)
  return (t,wind,strike,rage)=>{
    core.rotation.y=t
    core.scale.setScalar(.89+.12*sin(t*5)+.37*wind+.13*rage)
  }
}

// A cascade of icy quills follows the heron's existing wing-tip skeleton.
function glacier({model,armor,gilt,fire,light}){
  const crest=socket(model,'head')
  const ice=new T.MeshStandardMaterial({color:0xb5eaff,metalness:.44,roughness:.18,emissive:0x376a93,emissiveIntensity:.62,flatShading:true})
  const fins=[]
  for(const s of [-1,1]){
    const wing=socket(model,s>0?'wingL':'wingR')
    const tip=socket(model,s>0?'tipL':'tipR')
    for(let i=0;i<17;i++){
      const a=i/16,x=.27+.175*a,y=.725-.008*i
      const endX=.905-.47*a*a,endY=.941-.683*a
      tusk(tip,i%3===0?fire:ice,[[s*x,y,-.027],[s*(.48+.051*a),y+.011,-.046],[s*endX,endY,-.16-.13*a]],.038-a*.009,4)
      tusk(tip,armor,[[s*x,y,-.015],[s*.46,y+.035,.007],[s*(endX-.049),endY-.01,-.124]],.027,5)
    }
    for(let i=0;i<7;i++){
      tusk(wing,i%2?gilt:ice,[[s*(.079+i*.026),.65+.012*i,.012],[s*(.115+i*.028),.75+.012*i,.012],[s*(.19+.036*i),.854+.026*i,-.026]],.024,5)
    }
    for(let i=0;i<4;i++)tusk(crest,i%2?ice:fire,
      [[.026*s,.93,.047],[s*(.083+i*.017),.977,.015],[s*(.128+i*.027),1.12-i*.059,-.11]],.019,5)
    for(let i=0;i<4;i++){
      const crystal=new T.Group()
      tip.add(crystal)
      crystal.position.set(s*(.57+.074*i),.69-.055*i,-.079)
      put(crystal,new T.OctahedronGeometry(.027),fire).scale.y=2.87
      fins.push({crystal,s,i,y:crystal.position.y})
    }
    batch(wing);batch(tip)
  }
  batch(crest)
  return (t,wind,strike,rage)=>{
    for(const {crystal,s,i,y} of fins){
      crystal.rotation.z=s*(.6+.48*cos(t*3+i)+wind)
      crystal.rotation.y=t*3
      crystal.position.y=y+.045*sin(3*t+i)-.22*strike
      crystal.scale.setScalar(.89+wind+.3*rage)
    }
  }
}

function blight({model,armor,fire,light}){
  const cap=new T.MeshStandardMaterial({color:0xa05439,roughness:.77,emissive:0x582c10,emissiveIntensity:.23})
  const stem=new T.MeshStandardMaterial({color:0x99895a,roughness:.78})
  const crown=socket(model,'head',-.315,.847,.811)
  const neck=socket(model,'neck2',-.315,.615,.80)
  const lashes=[]
  function mushroom(parent,x,y,z,r,angle){
    const cluster=new T.Group()
    cluster.position.set(x,y,z);cluster.rotation.z=angle
    const geo=new T.LatheGeometry([[0,.55],[.41,.51],[.72,.39],[.96,.15],[1,0],[.88,-.09],[.094,-.05],[0,-.02]].map(([x,y])=>new T.Vector2(x,y)),17)
    put(cluster,geo,cap)
    egg(cluster,fire,0,-.05,0,.935,.105,.935)
    egg(cluster,stem,0,-.34,0,.128,.42,.128)
    for(let i=0;i<8;i++){
      const a=tau*i/8,k=.53+.13*sin(i*2)
      egg(cluster,light,k*cos(a),.53-.32*k,k*sin(a),.091,.058,.095)
    }
    cluster.scale.setScalar(r)
    cluster.updateMatrix()
    for(const m of [...cluster.children]){
      m.updateMatrix();m.applyMatrix4(cluster.matrix)
      parent.add(m)
    }
  }
  mushroom(crown,0,.174,-.041,.221,.06)
  for(const s of [-1,1]){
    for(let j=0;j<6;j++){
      const x=s*(.176+.045*sin(j*2))
      mushroom(crown,x,.13-j*.052,-.026+.039*cos(j),.12-.009*j,-s*(.38+j*.16))
      egg(crown,fire,s*(.11+.02*sin(j)),.047-.034*j,.074,.022,.021,.028)
    }
    for(let j=0;j<5;j++){
      const root=new T.Group();neck.add(root)
      root.position.set(.135*s,.037-j*.067,.014)
      const a=j*.54
      const points=[[0,0,0],[.195*s,.10*cos(a),-.046],[.344*s,.21*cos(a),.096],[.365*s,.30*cos(a)+.083,.235],[.304*s,.31*cos(a)+.123,.321]]
      tusk(root,armor,points,.039,9,.091)
      tusk(root,fire,points.map(([x,y,z])=>[x,y+.021,z]),.012,5)
      egg(root,fire,...points[3],.029,.034,.027)
      batch(root)
      lashes.push({root,j,s})
    }
  }
  batch(crown)
  return (t,wind,strike,rage)=>{
    for(const {root,j,s} of lashes){
      root.rotation.y=s*(.33*sin(t*2.1+j)+.76*wind-1.03*strike)
      root.rotation.z=s*(.21*sin(t*2.61+j)+.38*wind+.17*rage)
      root.rotation.x=.18*cos(t+j)
    }
  }
}

// A bone mask over the gargoyle's own head, flanked by the crown's two
// curved blades. Its backplate carries the eclipse independently of the neck.
function voidKing({model,armor,gilt,fire,light}){
  const head=socket(model,'Head',0,.883,.148)
  const torso=socket(model,'Spine')
  const bone=new T.MeshStandardMaterial({color:0xbfa988,roughness:.65,metalness:.13})
  const voidMat=new T.MeshBasicMaterial({color:0x080610})
  const black=new T.MeshStandardMaterial({color:0x1c1620,roughness:.57,metalness:.44})
  const skull=new T.SphereGeometry(1,34,27)
  const p=skull.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const eye=Math.hypot(abs(x)-.44,(y-.17)*1.13)
    const carve=(1-smoothstep(eye,.13,.4))*max(0,z)
    p.setXYZ(i,x*(.66+.34*smoothstep(y,-.74,-.19)),y,z-.45*carve+.062*sin(12*y)*sin(5*x))
  }
  skull.computeVertexNormals()
  put(head,skull,bone).scale.set(.082,.104,.089)
  egg(head,voidMat,0,-.068,.059,.052,.029,.023)
  egg(head,voidMat,0,-.022,.083,.013,.022,.012)
  for(const s of [-1,1]){
    egg(head,voidMat,.034*s,.012,.076,.037,.029,.022).rotation.z=s*.32
    egg(head,fire,.034*s,.01,.096,.014,.009,.006)
    egg(head,light,.034*s,.011,.102,.004,.012,.003)
    tusk(head,bone,[[.006*s,.024,.092],[.041*s,.037,.085],[.079*s,.048,.061]],.012)
    tusk(head,bone,[[.06*s,-.014,.065],[.057*s,-.043,.08],[.044*s,-.082,.069]],.018)
    for(let j=0;j<4;j++){
      tusk(head,bone,[[s*(j+.5)*.01,-.046,.084],[s*(j+.5)*.011,-.069,.084],[s*(j+.5)*.012,j===3?-.103:-.081,.081]],.007)
    }
    tusk(head,black,[[s*.069,.004,.032],[s*.155,.116,-.013],[s*.184,.23,-.023],[s*.129,.326,.046]],.037,10,.109)
    tusk(head,gilt,[[s*.077,.004,.063],[s*.155,.113,.023],[s*.185,.215,.021],[s*.14,.315,.038]],.011)
    for(let j=0;j<4;j++){
      const x=.013+.021*j
      tusk(head,gilt,[[x*s,.061,.064],[x*s*1.17,.115,.057],[x*s*1.5,.256-.036*j,.036]],.018,4)
      egg(head,fire,x*s,.077,.077,.005,.012,.006)
    }
    const pauldron=socket(model,s===1?'LeftArm':'RightArm')
    for(let j=0;j<5;j++){
      const y=.797-.022*j
      egg(pauldron,j%2?gilt:armor,s*.171,y,.036,.109-.007*j,.048,.115)
      tusk(pauldron,j%2?gilt:armor,[[.172*s,.822,.11-.032*j],[.24*s,.891,.082-.032*j],[(.29+.044*j)*s,1.04-.04*j,.031-.056*j]],.033,5)
    }
    for(let j=0;j<6;j++)tusk(torso,j===0?gilt:black,
      [[s*.135,.761-.04*j,.09],[s*.07,.746-.041*j,.168],[0,.667-.034*j,.187]],.025,5)
    batch(pauldron)
  }
  egg(torso,fire,0,.695,.177,.028,.058,.023)
  const wheel=new T.Group()
  torso.add(wheel);wheel.position.set(0,.88,-.21)
  put(wheel,new T.CircleGeometry(.318,96),voidMat)
  put(wheel,new T.TorusGeometry(.321,.008,9,96),light)
  put(wheel,new T.TorusGeometry(.358,.004,6,96),gilt)
  for(let i=0;i<44;i++){
    const a=i*tau/44
    const r=i%4===0 ? .527 : i%2===0 ? .433 : .384
    tusk(wheel,i%4===0?gilt:fire,[[.321*cos(a),.321*sin(a),0],[.369*cos(a),.369*sin(a),0],[r*cos(a+.047),r*sin(a+.047),0]],.009,4)
  }
  const sword=socket(model,'RightHand',-.272,.437,.098)
  put(sword,new T.CylinderGeometry(.013,.014,.86,9),gilt)
  egg(sword,armor,0,.332,0,.051,.066,.038)
  for(const s of [-1,1]){
    tusk(sword,armor,[[0,.375,0],[.119*s,.411,0],[.215*s,.346,0],[.245*s,.137,0]],.055,5)
    tusk(sword,fire,[[0,.333,0],[.103*s,.371,0],[.195*s,.313,0],[.244*s,.137,0]],.013,5)
  }
  const rest=sword.quaternion.clone()
  const tilt=new T.Quaternion(),axis=vec(0,0,1)
  batch(head);batch(torso);batch(wheel);batch(sword)
  // Split the fallen king's cloak into strips so that his wings and the
  // silhouette of the black sun stay visible when the fabric lifts.
  const strips=12, rows=15, columns=4
  const cloth=new T.PlaneGeometry(1,1,columns,rows)
  const shroud=mergeGeometries(Array.from({length:strips},()=>cloth))
  const positions=shroud.attributes.position
  const tint=new T.Float32BufferAttribute(new Float32Array(positions.count*3),3)
  shroud.setAttribute('color',tint)
  for(let i=0;i<tint.count;i++){
    const j=i%(columns+1),k=Math.floor(i/(columns+1))%(rows+1)
    const color=j===0||j===columns||k===rows-1?0x997444:k<3?0x351931:0x251422
    const c=new T.Color(color)
    tint.setXYZ(i,c.r,c.g,c.b)
  }
  const robe=put(torso,shroud,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.88}))
  robe.frustumCulled=false
  return (t,wind,strike,rage)=>{
    wheel.rotation.z=.11*t+.33*wind
    wheel.scale.setScalar(1+.027*cos(2*t)+.26*wind+.19*rage)
    sword.quaternion.copy(rest).multiply(tilt.setFromAxisAngle(axis,.19+.23*wind-.44*strike))
    let i=0
    for(let n=0;n<strips;n++){
      const a=2*(n+.5)/strips-1
      for(let j=0;j<=rows;j++){
        const u=j/rows,drag=u*u
        const wave=sin(3.34*t-5*u+a*7)
        for(let k=0;k<=columns;k++){
          const q=k/columns-.5
          const x=(a+q*.2)*(.186+.268*u+.26*wind*drag)+.046*drag*wave
          const y=.756-u*(.69-.14*abs(a))+drag*(.048*cos(7*n)+.04*wave+.14*wind+.027*sin(k*7+n))
          const z=-.082-u*(.319+.22*wind+.15*rage)+.077*wave*drag+.04*q*q
          positions.setXYZ(i++,x,y,z)
        }
      }
    }
    positions.needsUpdate=true
    shroud.computeVertexNormals()
  }
}
