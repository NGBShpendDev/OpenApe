import {regalia} from './art/world/regalia.js'
import {moonwood} from './art/hero/moonwood.js'
import {kingfisher,fur} from './art/hero/kingfisher.js'
import {orderByKey} from './tide.js'
import {loadKit,dressKit,kitPart} from './art/armory/tide.js'
import * as T from 'three'
import { Rig } from './art/hero/rig.js'
import { heroMotion } from './hero-motion.js'
import { loadout } from './art/armory/catalog.js'
import { forge } from './art/armory/forge.js'
import {finish,refine} from './art/world/detail.js'
import { cuts } from './wardrobe.js'
import { wizardWear } from './art/hero/wizards.js'
import { vesture } from './art/hero/robes.js'

const {sin, PI, max} = Math
const tau = 2*PI
const { smoothstep } = T.MathUtils

function mesh(parent, geometry, material) {
  const m = new T.Mesh(geometry, material)
  m.castShadow = true
  parent.add(m)
  return m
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
export async function createHero(load,gear,ranks,look) {
  const [model,stave,robes,accessories,kit,plumes,fittings,saddle,insignia] = await Promise.all([load('hero/ape'),load('hero/staff'),load('hero/robes'),load('hero/wizards'),loadKit(load),load('hero/kingfisher'),load('hero/moonwood'),load('hero/reedbound'),load('world/regalia')])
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
    if(o.name==='BAYC_Fur_Cheetah_GEO')o.material.onBeforeCompile=fur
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
  let helmet,robeId
  model.getObjectByName('BAYC_Clothes_BikerVest_GEO').visible=false
  const decorations=kingfisher(plumes)
  const accessoriesKit=wizardWear(accessories,model,rig,socket,decorations.plume)
  socket('spine_05').add(decorations.pins)
  const robe=vesture(robes,rig,model,decorations.pins)
  model.getObjectByName('BAYC_FlipFlop_Gray_GEO').visible=false
  const {tip,flicker,focus}=beacon(staff,art)
  const animate=heroMotion(rig,root,body,staff,robe.flutter,flicker,ward(body))
  let active=stave,previous,orbits=[]
  function equip(data,levels=ranks,style=look){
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
    const armor=orderByKey[data?.chest?.split('-')[0]]
    robeId=armor?data.chest:outfit.id
    const cut=cuts[style?.robe]
    const inner=cut?.id?cut:outfit
    const outer=cut?.id?null:cut||armor
    robe.dress(inner,outer,style?.color)
    robe.rank(levels?.[robeId]||0)
    accessoriesKit.dress(data,levels,style)
    previous=next
  }
  function update(dt,t,state) {
    if(ranks)robe.rank(ranks[robeId]||0)
    saddle.visible=!!state.dragonFlight
    accessoriesKit.update(state.crowned)
    const reduced=globalThis.document?.body?.classList.contains('reduced')
    armorKit.animate(reduced?0:t)
    decorations.update(dt,t,state,reduced)
    earring(dt,t,state,helmet,reduced)
    for(const pivot of orbits)pivot.rotation.z=t*pivot.userData.orbit
    return animate(dt,t,state)
  }
  equip(gear)
  update(0,0,{})
  return {root,tip,staff,update,equip,robe:robe.mesh,accessory:accessoriesKit.detail}
}
