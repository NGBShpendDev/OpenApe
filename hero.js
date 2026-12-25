import {regalia} from './art/world/regalia.js'
import {moonwood} from './art/hero/moonwood.js'
import {kingfisher,fur} from './art/hero/kingfisher.js'
import {orderByKey} from './tide.js'
import {loadKit,dressKit,kitPart} from './art/armory/tide.js'
import * as T from 'three'
import { Rig } from './art/hero/rig.js'
import { heroMotion } from './hero-motion.js'
import { loadout } from './art/armory/catalog.js'
import { forge,texture } from './art/armory/forge.js'
import {finish,refine} from './art/world/detail.js'
import { trimmings } from './art/armory/trimmings.js'
import { heronArmor } from './art/hero/heron.js'

const {sin, cos, PI, max, min, abs} = Math
const tau = 2*PI
const { damp, smoothstep } = T.MathUtils

function mesh(parent, geometry, material) {
  const m = new T.Mesh(geometry, material)
  m.castShadow = true
  parent.add(m)
  return m
}

// Loft the irregular brim and the folded point as one continuous piece of felt.
// Each section is radius, height, sideways bend, aft bend, wrinkle, edge tint.
function millinery(head,weave,plume) {
  const hat = new T.Group()
  hat.position.set(0,.237,.053)
  head.add(hat)
  hat.add(plume)
  let backStone
  const ink = 0x17161b, silk = 0x324041, gold = 0xbf9854, seam = 0x39251b
  const profile = [
    [.11,.002,0,0,.002,ink], [.25,-.006,0,0,.014,ink], [.36,.016,0,0,.040,silk],
    [.369,.018,0,0,.041,gold], [.37,.025,0,0,.041,gold], [.355,.027,0,0,.04,ink],
    [.29,.017,0,0,.023,silk], [.194,.019,0,0,.004,silk],
    [.185,.032,0,0,.004,gold], [.184,.046,0,0,.004,gold], [.182,.05,0,0,.004,seam],
    [.17,.096,.004,-.006,.005,seam], [.169,.099,.004,-.006,.005,gold], [.167,.11,.004,-.006,.005,gold],
    [.155,.113,.004,-.006,.005,ink], [.16,.137,.007,-.009,.012,silk],
    [.121,.166,.018,-.016,.01,ink], [.126,.18,.018,-.017,.013,silk],
    [.10,.243,.025,-.028,.007,silk], [.079,.31,.015,-.045,.005,ink],
    [.072,.334,.005,-.052,.012,silk], [.05,.39,-.046,-.08,.004,silk],
    [.026,.414,-.126,-.092,.003,ink], [.001,.389,-.181,-.10,0,gold]
  ]
  const geometry = new T.PlaneGeometry(1,1,48,profile.length-1)
  const pos = geometry.attributes.position, colors = []
  profile.forEach(([r,y,x,z,w,c],j)=>{
    for (let i=0;i<=48;i++) {
      const a=tau*i/48, ri=r*(1+.027*sin(a*3+.35*j))
      // Taper the lining down to the nape while keeping the eyes clear.
      const lining=j===0?.019*(1-cos(a)):0
      pos.setXYZ(j*49+i, x+ri*sin(a), y-lining+w*(sin(2*a+.2)+.45*cos(3*a)+.15*sin(7*a)), z+ri*cos(a))
      colors.push(...new T.Color(c).multiplyScalar(.94+.13*cos(6*a+j*.22)).toArray())
    }
  })
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors,3))
  geometry.computeVertexNormals()
  mesh(hat,geometry,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.8,map:weave,bumpMap:weave,bumpScale:.0013}))
  const jewel = new T.MeshStandardMaterial({color:0x6bffe6,emissive:0x1ec0ad,emissiveIntensity:.8})
  for(const side of [-1,1]) {
    const pin=mesh(hat,new T.OctahedronGeometry(.041),jewel)
    if(side===-1)backStone=pin
    pin.position.set(0,.075,.178*side)
    pin.scale.set(.73,1.23,.42)
  }
  // The coronation swaps the mage's hat for a spired, double-banded circlet.
  const crown = new T.Group()
  crown.position.copy(hat.position)
  head.add(crown)
  const metal = new T.MeshStandardMaterial({color:0xffc65a,emissive:0xb9570a,emissiveIntensity:.4,roughness:.3,metalness:.48,side:T.DoubleSide})
  const band = new T.CylinderGeometry(.177,.147,.137,64,3,true)
  for(let i=0;i<65;i++) {
    const p=band.attributes.position
    p.setY(i,.035+.116*(1-abs(i%8-4)/4))
  }
  band.computeVertexNormals()
  mesh(crown,band,metal).position.y=.055
  for(const y of [.003,.069]) {
    const rim=mesh(crown,new T.TorusGeometry(.15+.21*y,.011,7,48),metal)
    rim.rotation.x=PI/2
    rim.position.y=y
  }
  for(let i=0;i<8;i++) {
    const a=tau*i/8
    const stone=mesh(crown,new T.OctahedronGeometry(.026),jewel)
    stone.position.set(.161*sin(a),.038,.161*cos(a))
    stone.scale.y=1.35
  }
  const dye=geometry.attributes.color
  const original=dye.array.slice()
  const color=new T.Color()
  function tailor(item){
    plume.visible=item.id==='wanderer'
    backStone.visible=!plume.visible
    dye.array.set(original)
    jewel.color.setHex(item.id==='wanderer'?0x6bffe6:item.color)
    jewel.emissive.setHex(item.id==='wanderer'?0x1ec0ad:item.color)
    if(item.id!=='wanderer')profile.forEach(([,,,,,c],j)=>{
      color.setHex(c===silk?item.cloth:c===gold?item.metal:c)
      for(let i=0;i<=48;i++){
        const f=.94+.13*cos(6*tau*i/48+j*.22)
        dye.setXYZ(j*49+i,f*color.r,f*color.g,f*color.b)
      }
    })
    dye.needsUpdate=true
  }
  return {tailor,trim:trimmings(hat),dress(crowned,helmet){hat.visible=!helmet&&!crowned;crown.visible=!helmet&&!!crowned}}
}

// The school crest replaces the moon on the starter mantle only.
function embroidery(school) {
  const key=school?.key??'wanderer'
  if(fabrics.has(key))return fabrics.get(key)
  const rgbOf=hex=>[hex>>16,(hex>>8)&255,hex&255]
  const metal=school?rgbOf(school.metal):[218,177,103]
  const stone=school?rgbOf(school.color):[107,214,198]
  const wingColor=school?rgbOf(school.cloth):[33,102,102]
  const bright=school?wingColor.map(c=>c*.78+10):[35,73,76]
  const dark=school?wingColor.map(c=>c*.57+8):[28,57,62]
  const n=512
  const data=new Uint8Array(n*n*4)
  for(let i=0;i<n*n;i++){
    const u=abs((i%n)/(n-1)-.5)*2,v=1-Math.floor(i/n)/(n-1)
    const border=min(1-u,(1-v)*3), diamond=u+abs(v-.37)*3
    const moon=Math.hypot(u,(v-.34)*3)
    const crescent=moon<.23 && Math.hypot(u,(v-.307)*3)>.206
    let crest=crescent,inset=false
    if(school){
      const y=(v-.37)*3,r=Math.hypot(u,y),a=Math.atan2(y,u)
      if(key==='vesper'){
        const eye=Math.hypot(u-.118,y+.016)
        crest=abs(eye-.093)<.02||abs(y+.046+.57*u)<.022&&u<.26||u*1.6+abs(y-.11)<.084
        inset=eye<.048
      }else if(key==='briar'){
        const petal=.171+.061*cos(a*6)
        crest=abs(r-petal)<.022||abs(r-.087)<.013
        inset=r<petal-.03
      }else{
        const ray=.18+.077*cos(a*4)+.052*cos(a*8)
        crest=r<ray&&r>.08||abs(r-.254)<.01
        inset=r<.066
      }
    }
    const thread=border<.032 || abs(border-.092)<.009 || abs(border-.144)<.022&&sin(u*74+v*224)>.14 ||
      abs(diamond-.44)<.019 || abs(diamond-.52)<.009 || crest ||
      u<.019 && v>.51 && v<.72 || u+3*abs(v-.74)<.066 ||
      abs(moon-.296)<.008 && sin(Math.atan2((v-.34)*3,u)*32)>0
    // Graduated feathers flank the crescent, echoed by dark jacquard.
    const row=(v-.27)*15+u*2.36
    const barb=abs(row-Math.round(row))
    const wing=row>=1&&row<6&&u>.18&&u<.81-.021*row*row&&diamond>.56
    const stitch=wing&&(barb<.077||u>.78-.021*row*row)
    const star=abs(u-.69)+abs(v-.787)*2
    const damask=cos(u*29)*cos(v*46)
    const fade=.93+.08*sin(2*i)+.06*sin(i*17.41)+.095*cos(v*PI)
    const rgb=thread||stitch||abs(star-.073)<.014?metal:
      border<.16?[24,26,27]:inset||star<.039?stone:wing?wingColor:
      damask>.3?bright:dark
    data[i*4]=min(255,rgb[0]*fade)
    data[i*4+1]=min(255,rgb[1]*fade)
    data[i*4+2]=min(255,rgb[2]*fade)
    data[i*4+3]=255
  }
  const map=new T.DataTexture(data,n,n)
  map.anisotropy=4
  fabrics.set(key,map)
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.colorSpace=T.SRGBColorSpace
  map.needsUpdate=true
  return map
}

function fabric(){
  const n=256
  const pixels=new Uint8Array(n*n*4)
  for(let i=0;i<n*n;i++) {
    const x=i%n,y=Math.floor(i/n)
    const light=212+15*sin((x+y)*PI/2)+8*sin((x-y)*PI/4)+13*cos(i*1.713)+7*sin(x*.534+y*.33)
    pixels.set([light,light,light,255],i*4)
  }
  const tex=new T.DataTexture(pixels,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.repeat.set(2,2)
  tex.generateMipmaps=true
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.magFilter=T.LinearFilter
  tex.needsUpdate=true
  return tex
}
const fabrics=new Map()
function mantle(chest,weave,clasps,pins) {
  const drape = new T.PlaneGeometry(1,1,32,24)
  const cloth = new T.MeshStandardMaterial({map:embroidery(),side:T.DoubleSide, roughness:.87,bumpMap:weave,bumpScale:.0017})
  cloth.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      float brocade=smoothstep(.09,.38,diffuseColor.r-diffuseColor.b);
      metalnessFactor+=.41*brocade;
      roughnessFactor-=.43*brocade;
    `)
  }
  const cape=mesh(chest,drape,cloth)
  cape.frustumCulled=false
  const felt=new T.MeshStandardMaterial({color:0x334344,map:weave,bumpMap:weave,bumpScale:.003})
  const collar=mesh(chest,new T.TorusGeometry(.194,.071,12,48),felt)
  collar.rotation.x=1.31
  collar.scale.y=.76
  collar.position.y=.114
  const gold=new T.MeshStandardMaterial({color:0xc5995b,metalness:.45,roughness:.45})
  const trim=mesh(chest,new T.TorusGeometry(.248,.009,6,40),gold)
  trim.rotation.copy(collar.rotation)
  trim.scale.y=.79
  trim.position.y=.149
  const hood=mesh(chest,new T.TorusGeometry(.163,.053,12,40),felt)
  hood.rotation.x=1.74
  hood.position.set(0,.177,-.029)
  hood.scale.y=.88
  const chain=new T.InstancedMesh(new T.TorusGeometry(.019,.004,5,9),gold,13)
  const link=new T.Object3D()
  chest.add(chain,pins,clasps)
  const wings=clasps.getObjectByName('WingClasps')
  // The paired clasp is one Blender mesh. RGB stores the weights for
  // metal, enamel and gem. Leave the shared GLB geometry untouched.
  const mask=wings.geometry.attributes.color
  wings.geometry=wings.geometry.clone()
  const dye=new T.Float32BufferAttribute(new Float32Array(mask.count*3),3)
  wings.geometry.setAttribute('color',dye)
  wings.material=new T.MeshStandardMaterial({vertexColors:true,metalness:.48,roughness:.33})
  wings.castShadow=true
  for(const side of [-1,1]){
    for(let j=side>0?1:0;j<7;j++){
      link.position.set(.026*j*side,.018+.0021*j*j,-.218+.00048*j*j)
      link.rotation.x=j%2?.1:1.23
      link.updateMatrix()
      chain.setMatrixAt(6+j*side,link.matrix)
    }
  }
  let trail=0,style='wanderer'
  function tailor(item){
    style=item.key??item.id
    pins.visible=style==='wanderer'
    chain.visible=!pins.visible
    clasps.visible=!pins.visible
    if(clasps.visible){
      const enamel=new T.Color(item.cloth),metal=new T.Color(item.metal)
      const jewel=new T.Color(item.color).multiplyScalar(1.65),c=new T.Color(),tint=new T.Color()
      for(let i=0;i<mask.count;i++){
        c.copy(metal).multiplyScalar(mask.getX(i))
        c.add(tint.copy(enamel).multiplyScalar(mask.getY(i))).add(tint.copy(jewel).multiplyScalar(mask.getZ(i)))
        dye.setXYZ(i,c.r,c.g,c.b)
      }
      dye.needsUpdate=true
    }
    if(!item.key&&!fabrics.has(style)){
      const map=texture(new URL('./art/armory/'+style+'.webp',import.meta.url))
      map.colorSpace=T.SRGBColorSpace
      map.anisotropy=8
      fabrics.set(style,map)
    }
    cloth.map=item.key?embroidery(item):fabrics.get(style)
    felt.color.setHex(item.cloth)
    gold.color.setHex(style==='wanderer'?0xc5995b:item.metal)
  }
  function flutter(dt,t,run,ride,tuck,stride){
    trail=damp(trail,.37*run+.65*ride+.56*tuck,7,dt)
    const gather=smoothstep(tuck,.57,.98)
    const pos=drape.attributes.position
    for(let j=0;j<=24;j++) {
      const v=j/24, drag=v*v
      const swing=drag*(.055*sin(4*t-4*v)+.08*run*sin(stride-3*v))
      for(let i=0;i<=32;i++) {
        const u=i/16-1, edge=u*u
        const wave=sin(11*u+v*2+.5*sin(t*3-v*2))*.033+.008*sin(23*u-3*v+.4*sin(2*t))
        const x=u*(.235+.21*v)+swing
        const hem=style==='dusk'?.19*abs(u)+.068*abs(sin(PI*3*u)):style==='silk'?.123*cos(u*9)+.082:
          style==='snow'?.2*abs(u)+.05*abs(sin(10*u)):
          style==='ash'?.115*abs(sin(4*PI*u)):.038*abs(sin(43*u)*cos(15*u))
        const y=.127-v*(1.18-.10*edge)+drag*(.44*trail+.045*cos(10*u+t*3-5*v))+v**(style==='wanderer'?18:5)*hem
        const z=-.171+.094*edge*(1-v)-.31*v-trail*drag+wave*(.65+v)
        pos.setXYZ(j*33+i,x*(1-.27*gather),T.MathUtils.lerp(y,.127-.51*v,gather),
          T.MathUtils.lerp(z,-.156-.084*sin(v*PI)+wave*.5,gather))
      }
    }
    pos.needsUpdate=true
    drape.computeVertexNormals()
  }
  return {tailor,flutter}
}

function beacon(staff,art) {
  const tip = new T.Group()
  tip.position.set(-.027,1.105,0)
  staff.add(tip)
  // The original river stone is offset from the casting socket. Seat the
  // polished surface over it while keeping the spell origin on the shaft.
  const gem = mesh(tip,new T.SphereGeometry(.116,36,24),finish(new T.MeshStandardMaterial({
    color:0x139c99,metalness:.46,roughness:.21,emissive:0x12b9a9,emissiveIntensity:.58
  }),3.4,1.32,.94))
  gem.position.set(.047,.009,0)
  const halo=new T.DataTexture(new Uint8Array(64*64*4),64,64)
  for(let i=0;i<4096;i++){
    const r=Math.hypot((i%64)-31.5,Math.floor(i/64)-31.5)/32
    halo.image.data.set([255,255,255,255*max(0,1-r)**3],4*i)
  }
  halo.magFilter=T.LinearFilter
  halo.needsUpdate=true
  const glow=new T.Sprite(new T.SpriteMaterial({map:halo,color:0x43ffda,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}))
  tip.add(glow)
  const {o:ring,uniforms}=art.mount(tip,'Orrery',2)
  const {o:ferrule}=art.mount(staff,'QuillGuard',2,-.026,.569,0)
  const palette=[0x43ffda,0x72faff,0xff8537,0xc495ff,0x80ccff,0xffdc64]
  const tint=new T.Color()
  function focus(item){
    tip.position.y=item.focus
    ferrule.position.y=item.focus*.515
    ferrule.scale.setScalar(item.set?.74:.95)
    uniforms.enamel.value.setHex(item.color).multiplyScalar(.39)
    palette[0]=item.color
    gem.visible=item.id==='mire'
    ring.position.x=gem.visible?gem.position.x:0
  }
  return {tip,focus,flicker(t,cast,spell,tuck){
    const charge=smoothstep(cast,.34,.83)
    tint.setHex(palette[spell]??palette[0])
    glow.material.color.setHex(palette[0]).lerp(tint,charge)
    uniforms.fireglass.value.copy(glow.material.color)
    uniforms.radiance.value=1.4+charge*2.8
    ring.visible=gem.visible||charge>.05
    ring.rotation.set(.52*sin(1.6*t),t*1.4-.63,.2)
    gem.rotation.y=t*.36+charge*3.6
    glow.scale.setScalar(1.18+.13*sin(3.2*t)+1.57*charge+.54*tuck)
    glow.material.opacity=gem.visible?.8+.2*charge:.45+.55*charge
    ring.scale.setScalar(1+.77*charge+.2*tuck)
  }}
}

// A shallow convex shield forms just ahead of the open hand. Anti-aliased
// bands, radial script and a counter-rotating rose use one transparent draw.
function ward(body) {
  const material=new T.ShaderMaterial({
    uniforms:{strength:{value:0},phase:{value:0}},
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 q;
      void main(){
        q=position.xy;
        vec3 p=position;
        p.z=.18*(1.-dot(q,q));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec2 q;
      uniform float strength,phase;
      float stroke(float x,float w) {
        float a=max(.001,fwidth(x));
        return 1.-smoothstep(w,w+a,abs(x));
      }
      void main(){
        float r=length(q);
        float a=atan(q.y,q.x)+phase;
        float rays=stroke(sin(a*24.),.09)*step(.793,r)*step(r,.9);
        float band=stroke(r-.925,.012)+stroke(r-.782,.006)+stroke(r-.964,.004);
        float petal=.41+.27*cos(6.*a);
        float rose=stroke(r-petal,.006)+stroke(r-.66*petal,.004);
        float inner=stroke(r-.29,.007)+stroke(r-.701,.003);
        float pulse=.18*pow(r,3.)+.12*exp(-8.*r);
        vec3 color=mix(vec3(.28,.64,.72),vec3(1.,.81,.43),clamp(band+rose+rays,0.,1.));
        gl_FragColor=vec4(color,strength*(pulse+.87*band+.69*rays+.79*rose+.6*inner));
      }`
  })
  const disk=mesh(body,new T.CircleGeometry(1,112,0,tau),material)
  disk.castShadow=false
  return (t,weight)=>{
    disk.visible=weight>.001
    disk.position.set(.164,1.23,.79+.105*weight)
    disk.rotation.set(-.13,.12,.32)
    disk.scale.setScalar(.13+.84*Math.sqrt(weight))
    material.uniforms.strength.value=weight
    material.uniforms.phase.value=.4*t+1.16*(1-weight)
  }
}

const weapons=new Map()
export async function createHero(load,gear) {
  const [model,stave,clasps,armor,kit,plumes,fittings,saddle,insignia] = await Promise.all([load('hero/ape'),load('hero/staff'),load('armory/clasps'),load('hero/heron'),loadKit(load),load('hero/kingfisher'),load('hero/moonwood'),load('hero/reedbound'),load('world/regalia')])
  const art=regalia(insignia)
  const root=new T.Group(), body=new T.Group(), staff=new T.Group()
  root.add(body,saddle)
  saddle.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
  body.add(model,staff)
  staff.add(stave)
  stave.position.x-=.026
  stave.position.y+=.052
  model.getObjectByName('BAYC_Hat_FishermansHat_GEO').visible=false
  model.traverse(o=>{
    if(!o.isMesh)return
    o.castShadow=true
    o.frustumCulled=false
    o.material=o.material.clone()
    o.material.roughness=.76
    o.material.metalness=.04
    if(o.name==='BAYC_Head_Cheetah_GEO')o.material.onBeforeCompile=fur
    if(o.name==='BAYC_Fur_Cheetah_GEO'){
      // Fit the original bare toes inside the wizard's leather lasts.
      o.material.onBeforeCompile=shader=>{
        fur(shader)
        shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          float toe=(1.-smoothstep(.073,.145,position.y))*smoothstep(.022,.135,position.z);
          transformed.x=mix(position.x,sign(position.x)*.132,toe*.34);
          transformed.z-=toe*.021;
          transformed.y+=toe*.015;
        `)
      }
    }
  })
  stave.traverse(o=>{
    if(!o.isMesh)return
    o.castShadow=true
    o.material=o.material.clone()
    o.material.color.multiply(new T.Color(0xbfa68f))
    o.material.emissiveIntensity=.68
    o.material.map.anisotropy=4
    finish(o.material,3.2,1.18,.58)
    if(new URLSearchParams(globalThis.location?.search).get('low')!=='1')o.geometry=refine(o.geometry)
  })
  const rig=new Rig(model)
  function socket(name) {
    const mount=new T.Group()
    rig.bones[name].add(mount)
    mount.quaternion.copy(rig.restWorld.get(rig.bones[name])).invert()
    return mount
  }
  const earring=moonwood(fittings,model,socket('head'),stave)
  const armorKit=dressKit(kit,socket)
  let helmet,lastChest
  const weave=fabric()
  const enamel=heronArmor(armor,socket,weave)
  const decorations=kingfisher(plumes)
  const hat=millinery(socket('head'),weave,decorations.plume)
  const cloak=mantle(socket('spine_05'),weave,clasps,decorations.pins)
  // The feet and forearm bracers move with the original flexion controls.
  const leather=new T.MeshStandardMaterial({color:0x4f362b,map:weave,roughness:.66})
  const brass=new T.MeshStandardMaterial({color:0xb88d53,metalness:.53,roughness:.46})
  model.getObjectByName('BAYC_FlipFlop_Gray_GEO').visible=false
  const footwear=[],bracers=[]
  for(const side of ['l','r']){
    const s=side==='l'?1:-1
    const wrist=socket('lowerarm_'+side)
    const cuff=mesh(wrist,new T.CylinderGeometry(.061,.071,.154,14),leather)
    cuff.position.set(.174*s,0,.016)
    cuff.rotation.z=-s*1.57
    hat.trim.bind(cuff,'cuff')
    for(const y of [-.064,.064]){
      const edge=mesh(cuff,new T.CylinderGeometry(.069-y*.067,.069-y*.067,.017,16),brass)
      edge.position.y=y
    }
    const jewel=art.mount(cuff,'Aegis',1,0,0,.062,.142)
    jewel.o.rotation.z=s*1.57
    bracers.push(wrist)
    const ankle=socket('foot_'+side)
    footwear.push(ankle)
    const last=new T.SphereGeometry(1,24,16)
    const verts=last.attributes.position
    for(let i=0;i<verts.count;i++){
      const y=verts.getY(i),z=verts.getZ(i)
      verts.setY(i,Math.max(-.7,y*(z>.1?.76:1)-.11*z))
    }
    last.computeVertexNormals()
    const boot=mesh(ankle,last,leather)
    boot.scale.set(.117,.093,.211)
    boot.position.set(.023*s,-.028,.111)
    boot.rotation.y=.115*s
    const sole=mesh(ankle,new T.CylinderGeometry(.108,.101,.035,18),new T.MeshStandardMaterial({color:0x261d1b,roughness:.96}))
    sole.scale.z=1.86;sole.position.set(.024*s,-.094,.115);sole.rotation.y=.115*s
    const shaft=mesh(ankle,new T.CylinderGeometry(.083,.091,.24,14),leather)
    shaft.position.set(.007*s,.064,.027)
    hat.trim.bind(shaft,'cuff',1.24,.028)
    const buckle=mesh(shaft,new T.CylinderGeometry(.087,.087,.022,14),brass)
    buckle.position.y=.1
  }
  const {tip,flicker,focus}=beacon(staff,art)
  const animate=heroMotion(rig,root,body,staff,cloak.flutter,flicker,ward(body))
  let active=stave,previous,orbits=[]
  function equip(data){
    helmet=armorKit.dress(data)
    const next=loadout(data)
    const {weapon,outfit}=next
    if(previous?.weapon!==weapon){
      staff.remove(active)
      if(weapon.id==='mire')active=stave
      else{
        if(!weapons.has(weapon.id))weapons.set(weapon.id,weapon.set?kitPart(kit,weapon.id):forge(weapon))
        active=weapons.get(weapon.id).clone()
        active.position.x=-.026
      }
      staff.add(active)
      orbits=active.children.filter(o=>o.userData.orbit)
      focus(weapon)
      flicker(0,0,0,0)
    }
    if(previous?.outfit!==outfit){
      hat.tailor(outfit)
      hat.trim.dress(outfit)
      brass.color.setHex(outfit.metal)
      leather.color.setHex(outfit.id==='wanderer'?0x4f362b:outfit.cloth)
      if(outfit.id!=='wanderer')leather.color.multiplyScalar(.34)
    }
    if(previous?.outfit!==outfit||lastChest!==data?.chest){
      lastChest=data?.chest
      const armor=lastChest&&orderByKey[lastChest.split('-')[0]]
      enamel(armor||outfit)
      cloak.tailor(outfit.id==='wanderer'&&armor?.magic?armor:outfit)
    }
    for(const foot of footwear)foot.visible=!data?.boots
    for(const arm of bracers)arm.visible=!data?.gloves
    previous=next
  }
  function update(dt,t,state) {
    saddle.visible=!!state.dragonFlight
    hat.dress(state.crowned,helmet)
    const reduced=globalThis.document?.body?.classList.contains('reduced')
    armorKit.animate(reduced?0:t)
    decorations.update(dt,t,state,reduced)
    earring(dt,t,state,helmet,reduced)
    for(const pivot of orbits)pivot.rotation.z=t*pivot.userData.orbit
    return animate(dt,t,state)
  }
  equip(gear)
  update(0,0,{})
  return {root,tip,staff,update,equip}
}
