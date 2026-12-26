import {routine} from './undertow.js'
import {surfaceLimit} from './biomes.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {Person} from './art/story/person.js'
import {residents} from './art/story/residents.js'
import {territories} from './frontier.js'
import {glow} from './scene.js'
import {height} from './world.js'

const {sin,cos,PI,hypot,abs,min,max,atan2}=Math
const {damp,smoothstep,lerp}=T.MathUtils
const v=(...a)=>new T.Vector3(...a)
const box=new T.BoxGeometry(1,1,1)
const rod=new T.CylinderGeometry(.5,.5,1,12)
const ring=new T.TorusGeometry(.5,.044,6,20)
const knob=new T.SphereGeometry(.5,12,10)
const standard=(color,metalness=0,roughness=.76)=>new T.MeshStandardMaterial({color,metalness,roughness})
const bronze=standard(0xad7c48,.58,.38),iron=standard(0x403c37,.54,.48)
const oak=standard(0x77472c),hide=standard(0x492a1d), vellum=standard(0xc9b389)
const fire=new T.MeshStandardMaterial({color:0xffb244,emissive:0xff7924,emissiveIntensity:2.1})
const greens=standard(0x527247)
const sparkMat=new T.MeshBasicMaterial({color:0xffb950,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
const mistMat=new T.MeshBasicMaterial({color:0xc4ded9,opacity:.083,transparent:true,depthWrite:false})
const fleck=new T.OctahedronGeometry(1)
function part(g,shape,m,x,y,z,w,h,d){
  const o=new T.Mesh(shape,m)
  o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;g.add(o)
  return o
}

// Static parts share one draw call per finish at each workstation.
function pack(group){
  const buckets=new Map()
  for(const child of [...group.children]){
    const mat=child.material
    if(!buckets.has(mat))buckets.set(mat,[])
    child.updateMatrix()
    buckets.get(mat).push(child.geometry.clone().applyMatrix4(child.matrix))
    group.remove(child)
  }
  for(const [mat,parts] of buckets){
    const merged=mergeGeometries(parts)
    part(group,merged,mat,0,0,0,1,1,1)
    for(const item of parts)item.dispose()
  }
}

function lamp(group,x,y,z,r=.22){
  part(group,rod,fire,x,y,z,r*.63,r,r*.63)
  part(group,rod,bronze,x,y+r*.54,z,r*.86,r*.16,r*.86)
  part(group,rod,bronze,x,y-r*.54,z,r*.86,r*.16,r*.86)
  part(group,ring,bronze,x,y+r*.78,z,r*.44,r*.44,r*.44)
  part(group,rod,bronze,x,y-r*.69,z,r*.31,r*.14,r*.31)
  part(group,knob,bronze,x,y-r*.81,z,r*.18,r*.23,r*.18)
  for(const a of [-1,1])part(group,rod,bronze,x,y+a*r*.32,z,r*.71,r*.04,r*.71)
  for(const a of [-1,1])for(const b of [-1,1])
    part(group,rod,iron,x+a*.24*r,y,z+b*.24*r,r*.061,r,r*.061)
}

// A single dynamic instance batch at each hot station. The smith's sparks
// start on the impact frame, while the kettle steams between visitors.
function stationEffects(group,job,y){
  const smith=job==='forge',steam=job==='brew'
  if(!smith&&!steam&&job!=='timber')return
  const count=steam?7:smith?17:8
  const mesh=new T.InstancedMesh(steam?knob:fleck,steam?mistMat:smith?sparkMat:oak,count)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const o=new T.Object3D()
  mesh.frustumCulled=false
  group.add(mesh)
  return (t,age)=>{
    const life=smith?.38:.28
    mesh.visible=steam||age<life
    if(!mesh.visible)return
    for(let i=0;i<count;i++){
      const a=i*2.4,b=sin(71.1*i)
      if(steam){
        const u=(t*.71+i/count)%1,w=.14*sin(u*PI)
        o.scale.set(w,w*1.35,w)
        o.position.set(-.186+.081*cos(a+t)+u*u*.093,y+.235+u*.46,-.069+.074*sin(a+t))
      }else{
        const r=age*(.74+.4*b),jump=smith?2+.49*b:1.48+.38*b
        const w=(smith?.008:.017)*(1-age/life)
        o.position.set(-.21+r*cos(a),y+(smith?.29:.11)+age*(jump-4.95*age),(smith?-.11:-.19)+r*sin(a))
        o.rotation.set(a+age*3,0,a+age*6)
        o.scale.set(w,w*(smith?5:2.4),w)
      }
      o.updateMatrix()
      mesh.setMatrixAt(i,o.matrix)
    }
    mesh.instanceMatrix.needsUpdate=true
  }
}

function bench(job,y,region,timber){
  const group=new T.Group()
  lamp(group,.574,y+.146,.16)
  if(job==='timber'){
    for(let j=0;j<3;j++)part(group,box,hide,.03,y+.044+j*.054,.15-j*.043,1.19,.056,.115).rotation.y=-.06+j*.07
    part(group,box,oak,-.18,y+.043,-.19,.98,.087,.198)
    for(let j=0;j<6;j++)part(group,rod,iron,-.58+j*.15,y+.095,-.19,.024,.029,.024)
  }else if(job==='forge'){
    part(group,box,iron,-.21,y+.039,-.056,.47,.074,.356)
    part(group,box,iron,-.21,y+.13,-.056,.297,.14,.246)
    part(group,box,iron,-.21,y+.21,-.056,.51,.071,.312)
    part(group,box,fire,-.21,y+.27,-.108,.342,.046,.081)
    for(let j=0;j<4;j++)part(group,rod,bronze,.23,y+.028+j*.039,.043,.232,.043,.232)
  }else if(job==='brew'){
    const liquid=region===3?fire:standard(0x709ca5,.16,.43)
    for(let j=0;j<3;j++){
      const x=.18+j*.14
      part(group,rod,vellum,x,y+.087,-.14,.078,.175,.078)
      part(group,rod,fire,x,y+.192,-.14,.016,.044,.016)
    }
    part(group,knob,iron,-.186,y+.096,-.1,.49,.35,.49)
    part(group,rod,liquid,-.186,y+.225,-.1,.34,.037,.34)
    part(group,ring,bronze,-.186,y+.235,-.1,.37,.37,.37).rotation.x=PI/2
  }else if(job==='herbs'){
    for(let j=0;j<4;j++){
      const x=.37-j*.251,z=j%2?.053:-.155
      part(group,rod,oak,x,y+.086,z,.213,.176,.213)
      part(group,rod,hide,x,y+.164,z,.236,.045,.236)
      for(let k=-2;k<=2;k++){
        const stem=part(group,knob,greens,x+k*.046,y+.243,z,.053,.224,.064)
        stem.rotation.z=-.43*k
      }
      part(group,knob,fire,x,y+.35,z,.059,.071,.059)
    }
  }else{
    for(let i=0;i<4;i++){
      const a=.13*i,h=y+.04+i*.073
      part(group,box,vellum,.42,h,-.073,.32,.051,.342).rotation.y=a
      for(const s of [-1,1])part(group,box,i%2?hide:oak,.42,h+s*.03,-.073,.34,.009,.366).rotation.y=a
      part(group,box,hide,.42+.16*cos(a),h,-.073-.16*sin(a),.024,.069,.366).rotation.y=a
    }
    part(group,box,vellum,-.23,y+.008,-.069,.54,.013,.47)
    for(let j=0;j<8;j++)part(group,box,hide,-.258,y+.015,-.219+.036*j,.31+.06*sin(12*j),.004,.004)
    part(group,rod,ink,.1,y+.062,.114,.11,.125,.11)
  }
  pack(group)
  const base=timber.clone()
  base.scale.y=y/.75
  group.add(base)
  return group
}
const ink=standard(0x251922)
function equipment(job){
  const tool=new T.Group()
  if(job==='watch')lamp(tool,0,-.255,.04,.26)
  else if(job==='forge'||job==='timber'){
    part(tool,rod,oak,0,.128,0,.042,.45,.042)
    for(let j=0;j<6;j++)part(tool,rod,hide,0,-.083+.029*j,0,.048,.024,.048)
    part(tool,box,job==='forge'?iron:hide,0,.29,0,.145,.131,.217)
    part(tool,box,bronze,0,.29,0,.153,.137,.039)
    for(const sign of [-1,1]){
      part(tool,box,iron,0,.29,.111*sign,.125,.114,.023)
      part(tool,rod,bronze,sign*.077,.29,0,.026,.012,.026).rotation.z=PI/2
    }
  }else if(job==='scribe'){
    part(tool,rod,bronze,0,.068,0,.016,.32,.016)
    part(tool,knob,vellum,0,.204,0,.074,.237,.015)
    for(let i=0;i<5;i++)part(tool,box,bronze,0,.139+i*.027,0,.057,.004,.018).rotation.z=.34
  }else{
    part(tool,rod,oak,0,-.027,0,.032,.383,.032)
    part(tool,knob,job==='herbs'?bronze:hide,0,-.193,0,.078,.096,.037)
  }
  pack(tool)
  return tool
}

// Keep each hand on its implement, even though these five rigs have very
// different shoulder widths, wrist axes and upper arm lengths.
function rightArm(person){
  const {upperarm_r:arm,lowerarm_r:fore,hand_r:hand}=person.rig.bones
  const point=v(),a=v(),b=v(),p=v(),elbow=v(),dir=v(),pole=v()
  const from=v(),to=v(),rotate=new T.Quaternion(),basis=new T.Quaternion()
  const upper=arm.getWorldPosition(a).distanceTo(fore.getWorldPosition(b))
  const lower=b.distanceTo(hand.getWorldPosition(p))
  function align(joint,end,target){
    joint.getWorldPosition(point)
    end.getWorldPosition(from).sub(point).normalize()
    to.subVectors(target,point).normalize()
    rotate.setFromUnitVectors(from,to)
    joint.parent.getWorldQuaternion(basis)
    rotate.multiply(basis)
    joint.quaternion.premultiply(basis.invert().multiply(rotate))
  }
  return (target,weight)=>{
    arm.getWorldPosition(a)
    hand.getWorldPosition(p).lerp(target,weight)
    dir.subVectors(p,a)
    const d=T.MathUtils.clamp(dir.length(),abs(upper-lower)+.001,upper+lower-.002)
    dir.normalize()
    p.copy(a).addScaledVector(dir,d)
    const along=(upper*upper+d*d-lower*lower)/(2*d)
    pole.set(-.71,-1,-.4).applyQuaternion(person.root.quaternion)
    pole.addScaledVector(dir,-pole.dot(dir)).normalize()
    elbow.copy(a).addScaledVector(dir,along).addScaledVector(pole,Math.sqrt(max(0,upper*upper-along*along)))
    align(arm,fore,elbow);align(fore,hand,p)
  }
}

function outfit(model,region,index,lightAnchor){
  const palette=[
    [0x91432a,0xe19a43,0x5c2925],[0x46677c,0x547e89,0x2c4056],
    [0x548975,0x885594,0x2d5340],[0x643950,0x494469,0x3a3347]
  ]
  const dye=new T.Color(palette[region][index])
  model.traverse(m=>{
    if(!m.isMesh)return
    m.material=m.material.clone()
    m.material.onBeforeCompile=shader=>{
      shader.uniforms.dye={value:dye}
      shader.uniforms.lampWorld={value:lightAnchor}
      shader.fragmentShader='uniform vec3 dye, lampWorld;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec3 c=diffuseColor.rgb;
        float l=dot(c,vec3(.26,.65,.09));
        float chroma=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
        float fabric=smoothstep(.028,.151,chroma)*(1.-smoothstep(.38,.68,l));
        diffuseColor.rgb=mix(c,dye*(l*5.2+.03),.56*fabric);
      `).replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        vec3 lamp=(viewMatrix*vec4(lampWorld,1.)).xyz+vViewPosition;
        float falloff=1.-smoothstep(.11,1.17,length(lamp));
        float facingLamp=max(0.,dot(normal,lamp)/max(.03,length(lamp)));
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.7,.55,.11)*falloff*falloff*(.22+facingLamp);
      `)
    }
  })
}

function inhabitant(person,tool,actor,boardHeight,seed,effects){
  const {root,rig}=person
  const pose=new Map(),angles=new T.Euler(),target=v()
  const arm=rightArm(person)
  const shoulder=rig.bones.upperarm_r.getWorldPosition(v())
  const strideLength=rig.bones.thigh_l.getWorldPosition(v()).distanceTo(rig.bones.foot_l.getWorldPosition(v()))
  const {job}=actor,patrol=job==='watch',hammer=job==='forge'||job==='timber'
  const writing=job==='scribe',brew=job==='brew',smith=job==='forge'
  const sleeves=['r','l']
  let phase=seed,attention=0,work=0,greeting=0,nearby=false
  let headTurn=0,gather=0,plant=0,lastYaw=0,lean=0,age=1
  let clock=seed,hammerUp=false,swing=0,swingSpeed=0
  function turn(bone,x=0,y=0,z=0,order='XYZ'){
    if(!pose.has(bone))pose.set(bone,new T.Quaternion())
    pose.get(bone).setFromEuler(angles.set(x,y,z,order))
  }
  return (t,dt,pace,facing,working,collect,visitor,visitorPitch,activity)=>{
    if(visitor&&!nearby)greeting=1.44
    nearby=visitor
    greeting=max(0,greeting-dt)
    attention=damp(attention,visitor?1:0,7,dt)
    work=damp(work,working?1:0,12,dt)
    gather=damp(gather,collect,9,dt)
    headTurn=damp(headTurn,T.MathUtils.clamp(facing,-.76,.76),10,dt)
    const yaw=atan2(sin(root.rotation.y-lastYaw),cos(root.rotation.y-lastYaw))
    lastYaw=root.rotation.y
    lean=damp(lean,T.MathUtils.clamp(yaw/max(dt,.001),-2,2),8,dt)
    const wave=sin(PI*greeting/1.44)
    const stride=min(1,pace/.92)
    // Turn in small steps instead of rotating about two planted ankles.
    plant=damp(plant,min(1,abs(lean)*.61)*(1-stride),13,dt)
    phase+=PI*dt*(pace/(strideLength*.79)+plant*2.6)
    const breath=sin((1.72+.14*cos(seed))*t+seed)
    const sway=sin(phase)*stride
    // The first of each three beats is a slower, heavier strike.
    clock+=dt*(smith?1.08:.87)*(1-.15*cos(clock*2*PI/3))
    const beat=clock%1
    const strike=smoothstep(beat,.245,.47)*(1-smoothstep(beat,.52,.98))
    age+=dt
    if(hammerUp&&beat>=.47&&work>.86)age=0
    hammerUp=beat<.47
    effects?.(t,age)
    const arc=sin(2*PI*beat)
    const bow=work*(hammer?.103+.171*strike:.258+.023*arc)+.32*gather
    const settle=hammer?work*strike*.092:0
    const chat=attention*(1-wave)*(.5+.5*sin(3.6*t+seed))**4
    const nod=wave*sin(PI*greeting*1.85)
    turn('pelvis',0,-.077*sway,-.028*cos(phase)*stride+.014*breath)
    turn('spine_01',bow+.058*stride,.138*sway+.067*work*arc,-.029*lean)
    turn('spine_03',.024*breath+.049*nod,-.12*wave+.19*headTurn,.044*wave)
    turn('neck_01',-.05*stride+.064*nod,.12*headTurn)
    turn('head',.17*work+.135*gather+.082*chat+visitorPitch*attention,
      .14*cos(.94*t+seed)*(1-attention)+.56*headTurn+.066*wave,.038*breath-.045*chat)
    person.pivot.position.x=(.025*cos(phase)*stride+.012*breath-.031*work)/root.scale.x
    for(const side of sleeves){
      const left=side==='l',s=left?1:-1
      // Linear support travel and a rounded, shorter airborne return.
      const u=(phase/(2*PI)+(left?.75:.25))%1
      const flight=smoothstep(u,.52,1)
      const step=stride*(u<.52?.42-.84*u/.52:-.42+.84*flight)
      const lift=u>.52?sin((u-.52)*PI/.48):0
      const knee=(stride*.75+plant*.57)*lift**2
      const toe=stride*(.26*lift*(1-flight)-.15*(smoothstep(flight,.62,1)+1-smoothstep(u,0,.11))+.088*smoothstep(u,.42,.525)*(1-flight))
      const crouch=.064+settle+.17*gather
      turn('thigh_'+side,-step-.54*knee-crouch,0,s*(.025-.049*stride))
      turn('calf_'+side,2*crouch+knee)
      turn('foot_'+side,step-.46*knee-crouch+toe)
      turn('ball_'+side,-.54*toe)
      const hello=left?wave:0
      const gesture=left?chat:0
      const spread=1.25-person.anim.droop-.062*work-(patrol?.76:1.12)*hello-.14*gesture
      turn('upperarm_'+side,s*.325*sway-.097-.27*work-.42*gather-.53*hello-.28*gesture,0,-s*spread)
      turn('lowerarm_'+side,-.24-.32*work-.27*gather-.56*hello-.63*gesture,-s*.17,-s*hello*(.53+.34*sin(t*15)))
      turn('hand_'+side,.06+.26*gesture,0,.27*hello*sin(t*16))
    }
    // Deliberately leave the lantern arm free on watch.
    if(!visitor&&stride<.12){
      if(activity==='Sleeping'){
        turn('spine_03',.29);turn('head',.4,.03,.23)
        turn('lowerarm_l',-1.42);turn('upperarm_l',-.54,0,-.62)
      }else if(activity==='Eating'){
        const sip=.5+.5*sin(t*2.6+seed)
        turn('head',.17-.18*sip);turn('upperarm_l',-.53-.31*sip,0,-.55)
        turn('lowerarm_l',-1.22-.79*sip,-.4,-.18)
      }else if(activity==='Celebrating'||activity==='Socialising'){
        turn('upperarm_l',-.6+.38*breath,0,activity==='Celebrating'?.45:-.97)
        turn('lowerarm_l',-.97-.41*arc);turn('head',.07*arc,.14,.12)
      }
    }
    rig.apply(pose)
    // Ground reference comes from the source trainer's actual soles.
    person.pivot.position.y=0
    root.updateMatrixWorld(true)
    let sole=Infinity
    for(const {mesh,i} of person.soles){
      const pt=mesh.getVertexPosition(i,person.probe).applyMatrix4(mesh.matrixWorld)
      sole=min(sole,pt.y)
    }
    if(Number.isFinite(sole))person.pivot.position.y=(root.position.y-sole-.004)/root.scale.y
    root.updateMatrixWorld(true)
    const stroke=work*(hammer?lerp(.24,1.66,strike):writing?-.41+.096*arc:brew?-.44+.19*arc:-.43)
    if(work>.001||patrol){
      if(hammer){
        target.set(-.225-.125*(1-strike),boardHeight+(smith?.494:.31)+.172*(1-strike),
          (smith?.257:.177)-.054*(1-strike))
      }else if(writing)target.set(-.287+.085*sin(4.5*t),boardHeight+.164+.015*sin(26*t),.412+.023*arc)
      else if(brew)target.set(-.224+.066*arc,boardHeight+.443,.414+.052*cos(2*PI*beat))
      else target.set(-.163+.078*sin(t*1.8),boardHeight+.416+.041*arc,.428)
      if(patrol)target.set(shoulder.x-.132,shoulder.y-.259+.123*wave,.279+.094*sway)
      target.applyQuaternion(root.quaternion).add(root.position)
      arm(target,patrol?.89:work)
    }
    rig.bones.hand_r.getWorldPosition(tool.position)
    // A carried lantern lags the wrist and settles under gravity on stops.
    swingSpeed+=(.159*sway-swing)*67*dt
    swingSpeed*=Math.exp(-4.7*dt)
    swing+=swingSpeed*dt
    tool.rotation.set(patrol?swing:stroke+.47*(1-work),root.rotation.y,
      patrol?.052*breath+.08*lean:writing?work*.41:.13*arc*work,'YXZ')
    target.set(0,-.054,.065).applyQuaternion(root.quaternion)
    tool.position.add(target)
  }
}

export async function buildVillagers({scene,world,load,site,save}){
  const updates=[]
  const timber=await load('story/bench')
  const grain=new T.TextureLoader().load(new URL('./art/world/det_planks.jpg',import.meta.url).href)
  grain.wrapS=grain.wrapT=T.RepeatWrapping
  grain.colorSpace=T.SRGBColorSpace
  timber.traverse(o=>{
    if(!o.isMesh)return
    o.castShadow=o.receiveShadow=true
    if(o.material.name.includes('cypress')||o.material.name.includes('oak')){
      o.material.map=grain
      o.material.color.multiplyScalar(2.4)
    }
  })
  // Let the main loader cache all five existing character templates.
  await Promise.all(territories.flatMap((r,region)=>residents[region].map(async(row,index)=>{
    const [name,role,id,job,h,opening,tip,after]=row
    const actor={name,role,job,region,shift:index,get lines(){
      const restored=region===3?!!save.story?.ending:!!(save.story?.complete&(1<<region))
      const lines=restored?[opening,after]:[opening,tip]
      if(job==='watch'){
       if(save.bosses&1<<region)lines.push(r.boss+' is gone. Rest by my lantern to recover 5 extra mana each second.')
       else if(save.runners?.total)lines.push('We saw the little tracks on the road. A freed runner always brings its friends home.')
       else lines.push('Some patrols are snaring reed runners. Break their ranks before they take the little ones away.')
      }else if(scene.userData.rain>.45)lines.push('Hear the rain on the roof? A good time to slip past a patrol.')
      else if(scene.userData.night>.58)lines.push('Keep to the shadows. Even the scouts see less after sundown.')
      return lines
    }}
    const model=await load('story/t_'+id)
    const lightAnchor=v()
    outfit(model,region,index,lightAnchor)
    const person=new Person(model,h),o=person.root
    const tool=equipment(job),patrol=job==='watch'
    const seed=region*2.18+index*3.708
    const side=index===0?-1:index===1?1:region%2===0?1:-1
    const origin=atan2(r.x,r.z)
    const place=(x,z)=>v((180+z)*r.x+x*r.z,0,(180+z)*r.z-x*r.x)
    const desk=place(side*10,1.8)
    const station=patrol?place(side*5.75,-4.1):place(side*10,1.09)
    const supply=patrol?place(side*5.75,-10.8):place(side*14.34,-.42)
    const boardHeight=job==='forge'?.69:job==='herbs'?.675:.773
    const table=patrol?null:bench(job,boardHeight,region,timber)
    const animate=inhabitant(person,tool,actor,boardHeight,seed,table&&stationEffects(table,job,boardHeight))
    if(table){
      table.position.copy(desk);table.rotation.y=origin
      table.position.y=height(desk.x,desk.z)
      if(job==='forge')lightAnchor.set(-.21,boardHeight+.29,-.11)
      else lightAnchor.set(.574,boardHeight+.146,.16)
      lightAnchor.applyQuaternion(table.quaternion).add(table.position)
      scene.add(table)
      for(const offset of [-.45,.45]){
        const {x,z}=place(side*10+offset,1.8)
        world.solids.push({x,z,r:.369,h:boardHeight+.26})
      }
    }
    const collider={x:station.x,z:station.z,r:.29,h,person:true}
    world.solids.push(collider)
    o.name='Resident · '+name
    tool.name='Implement · '+name
    scene.add(o,tool)
    o.rotation.y=origin
    o.position.copy(station)
    o.position.y=height(station.x,station.z)
    const event=site('story',station.x,station.z,'Talk to '+name,{kind:'villager',actor,range:2.94})
    const aura=patrol?glow(0xffbb5c,1.35,.5):null
    Object.defineProperty(event,'speaker',{value:{person,name,props:[tool,aura]}})
    if(aura)scene.add(aura)
    const mess=place(side*(patrol?5.3:7.7),patrol?-6:-.3)
    // Meet along the open lane. Approach each actual stall from the road
    // instead of cutting between it and the back of a lodge.
    const square=place((index-1)*1.85,patrol?-4.5:-3.2)
    const shopSide=region===3?-1:1,shopZ=[8.6,-7.6,-8.6,-7.7][region]
    const market=place(shopSide*(region===2?8.7:7.6),shopZ+(index-1)*1.3)
    const corner=place(shopSide*7.4,-1.3)
    const queue=[]
    const shopping=a=>a==='Shopping'||a==='Market day'
    const trail=v()
    let previous='',away=false
    actor.activity='Working'
    let dest=station,waiting=patrol?.01:index===0?7+region*.67:2+region*.68,speed=0,visit=false
    updates.push((t,p,dt)=>{
      const hired=save.undertow?.partner===name
      if(hired&&scene.userData.bellTheatre){
        o.visible=tool.visible=false
        if(aura)aura.visible=false
        return
      }
      const following=hired&&p.x<surfaceLimit&&!scene.userData.crewAway
      if(away!==following){
        away=following;previous='';speed=0;visit=false;queue.length=0
        if(!away)o.position.copy(station)
        collider.r=away?0:.29
      }
      if(away&&hypot(p.x-o.position.x,p.z-o.position.z)>14)o.position.set(p.x-1.8,p.y,p.z+1.3)
      event.x=collider.x=o.position.x;event.z=collider.z=o.position.z
      // Travelling companions never form a wall across a bridge.
      if(away)collider.x=1e6
      const dist=hypot(p.x-o.position.x,p.z-o.position.z)
      if(table)table.visible=dist<55
      o.visible=tool.visible=dist<49
      if(aura)aura.visible=o.visible
      const {night=0,rain=0}=scene.userData
      const activity=actor.activity=away?'In company':routine(save,region,index,rain)
      const shelter=activity==='Sheltering'||activity==='Sleeping'
      const route=activity==='Travelling'||patrol&&['Night watch','Storm patrol','Working'].includes(activity)
      if(away){
        const delta=dist>2.2?(dist-2.2)/dist:0
        trail.copy(o.position).lerp(p,delta);dest=trail
        visit=dist<=2.25;waiting=visit?1:0
      }else{
        if(previous!==activity){
          const target=activity==='Eating'?mess:shopping(activity)?market:route?supply:
           ['Socialising','Celebrating','Vigil'].includes(activity)?square:station
          queue.length=0
          if(shopping(activity)!==shopping(previous))queue.push(corner)
          queue.push(target)
          dest=queue.shift()
          if(!o.visible&&!away){
            dest=target;queue.length=0
            o.position.copy(dest);o.position.y=height(dest.x,dest.z)
            event.x=collider.x=dest.x;event.z=collider.z=dest.z
          }
          waiting=0
        }
        visit=dist<(visit?3.28:2.94)
        if(!visit&&waiting>0&&route){
          waiting-=dt
          if(waiting<=0)dest=dest===station?supply:station
        }
      }
      previous=activity
      if(!o.visible)return
      const dx=dest.x-o.position.x,dz=dest.z-o.position.z,d=hypot(dx,dz)
      const walking=waiting<=0&&!visit
      const face=visit?atan2(p.x-o.position.x,p.z-o.position.z):walking?atan2(dx,dz):
        dest===market?origin+shopSide*PI/2:dest===square?origin+(index===1?PI:index===0?1.05:-1.05):dest===mess?origin-side*PI/2:patrol?origin+(dest===supply?PI:0):dest===station?origin:origin+side*PI/2
      const angle=atan2(sin(face-o.rotation.y),cos(face-o.rotation.y))
      o.rotation.y+=T.MathUtils.clamp(angle*(1-Math.exp(-6*dt)),-4.1*dt,4.1*dt)
      const aim=walking?min((away?9:patrol?1.62+night*.53:shelter?1.46:1.04),d*4)*max(0,cos(angle)):0
      speed=damp(speed,aim,11,dt)
      if(walking&&d<.022){
        if(queue.length){dest=queue.shift();speed=0;return}
        waiting=patrol?1.5+abs(sin(seed+t))*2:dest===station?10+region:2.5
      }
      if(d>.001&&speed>.001){
        const step=min(speed*dt,d)
        o.position.x+=dx*step/d;o.position.z+=dz*step/d
      }
      o.position.y=height(o.position.x,o.position.z)
      event.x=o.position.x;collider.x=away?1e6:event.x
      event.z=collider.z=o.position.z
      if(!patrol)event.label='Talk to '+name+' · '+activity
      const aligned=!shelter&&!patrol&&!visit&&waiting>0&&abs(angle)<.39
      const pitch=atan2(o.position.y+h*.82-(p.y+1.64),max(.8,dist))
      animate(t,dt,speed,angle,aligned&&dest===station&&activity==='Working',aligned&&(dest===supply||dest===market)?.55+.22*sin(t*3):0,visit&&!away,T.MathUtils.clamp(pitch,-.36,.32),activity)
      if(patrol){
        lightAnchor.set(0,-.255,.04).applyQuaternion(tool.quaternion).add(tool.position)
        const safe=!away&&!!(save.bosses&1<<region)
        aura.position.copy(lightAnchor)
        aura.material.color.setHex(safe?0x68ffdf:0xffae52)
        aura.material.opacity=(safe?.49:.12)+night*.23
        if(safe&&dist<7)scene.userData.haven=true
        event.label=safe?'Talk to '+name+' · Mana sanctuary':'Talk to '+name+' · '+activity
      }
    })
  })))
  let last
  return function tick(t,p){
    if(!p)return
    const dt=last==null?.016:max(0,min(.1,t-last));last=t
    scene.userData.haven=false
    for(const update of updates)update(t,p,dt)
  }
}
