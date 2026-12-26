import * as T from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {glow} from './scene.js'
import {finish} from './art/world/detail.js'

export const species=['owl','fox','kraken','scarab','grove','bat','kraken','owl']
export const villager=(i,j)=>(i+j+(i>>2))%2?'raven':'otter'
const {sin,cos}=Math
const {smoothstep:ease,damp}=T.MathUtils
const dyes=[0x986bbd,0x4c94ca,0x2fa895,0xd39433,0x75943a,0xb44729,0x67509e,0x25846a]
const coats=[0xa18c7b,0xf5ecd8,0x746458,0xe7a55d,0x875329,0xd68b56,0xb8a49c,0x9f6245]
const tints=[0xe7ccff,0xb8ecff,0x97fff3,0xffce85,0xd5ffa1,0xff916e,0xe79bff,0xccff92]

// Keep leather, faces and beaks in the original albedo. Dye woven areas
// using a chroma mask and preserve their folds with the original luminance.
function surface(mesh,i,cloth=0){
 const mat=mesh.material=finish(mesh.material.clone(),3.1,.32,.36)
 mat.side=T.FrontSide
 const relief=mat.onBeforeCompile
 mat.customProgramCacheKey=()=>'high-road-hide'
 mat.onBeforeCompile=shader=>{
   relief(shader)
   shader.uniforms.thread={value:new T.Color(dyes[i])}
   shader.uniforms.fabric={value:cloth}
   shader.uniforms.coat={value:new T.Color(coats[i])}
   shader.fragmentShader='uniform vec3 thread,coat; uniform float fabric;\n'+shader.fragmentShader
    .replace('#include <map_fragment>',`
      #include <map_fragment>
      vec3 albedo=diffuseColor.rgb;
      if(fabric>0.){
        float fur=smoothstep(.778,.88,localPoint.y);
        albedo*=mix(vec3(1.),coat*1.22+.32,fur);
      }else if(fabric<0.){
        // Preserve the natural sheen of each feather over a different undertone.
        float plume=smoothstep(.784,.881,localPoint.y);
        albedo+=plume*thread*(.045+albedo.g*.69);
      }
      float mask=fabric>0.?min(albedo.g,albedo.b)-albedo.r:albedo.r-max(albedo.g,albedo.b)*1.52;
      float dyeMix=smoothstep(.004,.045,mask)*abs(fabric);
      diffuseColor.rgb=mix(albedo,thread*max(max(albedo.r,albedo.g),albedo.b)*2.55,dyeMix);
    `)
    .replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float grazing=1.-saturate(dot(normal,normalize(vViewPosition)));
      totalEmissiveRadiance+=thread*pow(grazing,3.)*.095;
    `)
 }
 mesh.receiveShadow=true
 return mat
}
export function tailor(source,i,j,low){
 const n=villager(i,j),mesh=source.getObjectByName(n)
 if(!mesh)return
 const far=source.getObjectByName('Simple'+n)
 far.removeFromParent()
 // Use the small mesh for bind measurements and keep those sole vertex
 // indices stable even while its more detailed sibling is visible.
 const detail=mesh.geometry
 mesh.geometry=far.geometry
 const otter=n==='otter'
 const mat=surface(mesh,i,(otter?1:-1)*(j?.55:.94))
 mat.emissiveMap=mat.map;mat.emissive.setHex(0xffebcf);mat.emissiveIntensity=.23
 const h=(otter?1.82:1.99)+[.05,-.12,.03,.11,-.08,.14,-.02,.08][i]-(j?.07:0)
 function fitLOD(){
   far.geometry=detail
   far.material=mat;far.frustumCulled=false
   far.receiveShadow=true;far.castShadow=!low
   mesh.castShadow=far.visible=false
   mesh.parent.add(far)
   return distance=>{
     far.visible=distance<(low?3.7:9)
     mesh.visible=!far.visible
   }
 }
 return {height:h,fitLOD,tool:j?[8,9,0,8,2,3,6,4][i]:i,fit:otter?[-.015,j?.99:1.002,.66,1.11]:[-.021,j?.995:1.007,.56,1.06]}
}

// The pivots of head pieces are relative to the neck joint. Mechanical
// backplates use the full body frame so a glance never swings a whole dial.
const crests=[
 ['Core',.615,-.124],['Core',.67,.046],['Head',.416,-.166],['Core',.532,-.173],
 ['Head',.442,-.024],['Core',.685,.042],['Head',.285,-.175],['Head',.179,.019]
]
const spans=[1,.99,1.23,1,1.21,1,1.01,.89]
const cadence=[4.8,6.1,2.5,12,2.1,4.3,1.76,3.48]
const sides=[['L',1],['R',-1]]
export function embody(e,d,assets,mesh,p,low){
 const {i}=d,[master,metal]=assets,n=species[i],royal=e.rank==='warden'
 const root=e.o,rig=clone(master),skin=rig.getObjectByName(n),far=rig.getObjectByName('Simple'+n)
 const detail=skin.geometry,bones=Object.fromEntries(skin.skeleton.bones.map(b=>[b.name,b]))
 far.removeFromParent()
 skin.geometry=far.geometry;skin.frustumCulled=false
 const mat=surface(skin,i)
 mat.color.setHex(tints[i])
 if(i===7)mat.color.setRGB(1.24,1.6,.51)
 if(i===6)mat.color.setRGB(1.78,.65,1.47)
 mat.emissiveMap=mat.map;mat.emissive.setHex(tints[i])
 const pivot=new T.Group()
 root.add(pivot);pivot.add(rig)
 const size=royal?2.46:e.rank==='sentinel'?2.16:1.96
 rig.scale.set(size*spans[i],size,size)
 let crest,flare
 if(metal&&(royal||i===6||i===7)){
   const [joint,y,z]=crests[i]
   crest=mesh(metal,'Crest'+i)
   crest.position.set(0,y,z);bones[joint].add(crest)
   if(!royal)crest.scale.setScalar(i===7?.63:.94)
 }
 if(royal){
   flare=glow(d.hue,1.46,.37)
   bones.Core.add(flare);flare.position.set(0,.61,-.24)
 }
 root.userData.release=()=>{skin.skeleton.dispose();mat.dispose()}
 let gesture=0,t=e.x*.44,charge=0,strike=0,move=0,hurt=0,dead=0
 root.animate=(action,dt,speed=1)=>{
   const r=e.pos.distanceToSquared(p)
   skin.geometry=r<(low?8:23)**2?detail:far.geometry
   skin.castShadow=!low&&r<21**2
   if(crest)crest.visible=r<34**2
   t+=dt*(action==='hit'?speed:1)
   const phase=(e.phase-1)*.5,u=e.attack?1-e.wind/e.duration:0
   if(e.attack)gesture=e.attack.gesture
   charge=damp(charge,ease(u,.01,.58)-ease(u,.74,.98),16,dt)
   strike=damp(strike,ease(u,.74,1),23,dt)
   hurt=damp(hurt,+(action==='hit'),15,dt)
   move=damp(move,+(action==='walk'),9,dt)
   dead=action==='death'?dead+dt:0
   const fall=ease(dead,0,1.29),breath=sin(t*2.82),swing=sin(t*1.84)
   const cycle=t*cadence[i],flap=sin(cycle),lash=strike-charge*.59
   const twist=(e.turn%2?1:-1)*(e.attack?.low ? .48 : .21)
   mat.emissiveIntensity=(i===1?.05:i===5?.74:.43)+charge*(i===1?.25:.74)+phase*.29+hurt*.52
   if(flare)flare.material.opacity=.27+charge*.65+.09*breath
   if(i===0&&crest)crest.rotation.z=t*.31+charge*.9
   const lift=(i===7?.57:i===5?.26:.41)+breath*.092+.055*flap
   pivot.position.set(0,lift+(i===7?.81:.36)*charge-.22*strike-.72*fall,.41*strike-.14*charge)
   pivot.rotation.set(.09*move+.23*lash-.28*hurt,(i===6?.29:.052)*swing+twist*charge,
     .067*swing+fall*1.64+(i===1||i===3?twist*charge:0))
   pivot.scale.setScalar(1-.98*ease(dead,.66,1.35))
   bones.Head.rotation.set(.055*breath+.31*lash,(e.chasing?.063:i===0?.57:.24)*sin(t*1.6),.11*swing)
   if(bones.Tail)bones.Tail.rotation.set(.09*breath+.24*charge,(i===1?.52:.16)*sin(t*3.36),.13*swing)
   // Differentiate the second wild cast and each stage of a guardian's
   // combination. Keep the telegraph and contact point on the combat clock.
   const flourish=gesture===4?1.28:gesture===3?-.92:gesture===1?-.62:.53
   const pose=charge*flourish,release=strike*flourish
   switch(i){
     case 0: // Cock the head like a minute hand. Snap back on the chime.
       bones.Head.rotation.z+=.54*pose-.36*release
       pivot.rotation.z+=.22*pose
       break
     case 1:
       bones.Tail.rotation.y+=.82*pose
       pivot.position.x+=.38*pose
       pivot.rotation.z-=.36*pose
       break
     case 2:
       pivot.rotation.x+=.28*pose
       pivot.rotation.y+=.4*release
       break
     case 3:
       bones.Head.rotation.x-=.24*pose
       pivot.rotation.z+=.38*pose
       if(crest)crest.rotation.z=.32*pose-.27*release
       break
     case 4:
       bones.Head.rotation.y+=.49*pose
       pivot.position.y+=.23*pose
       break
     case 5:
       pivot.rotation.y+=.42*pose-.27*release
       break
     case 6:
       pivot.rotation.z+=.43*pose-.36*release
       break
     case 7:
       pivot.rotation.x+=.42*release
       pivot.position.z+=.42*release
       break
   }
   for(const [k,s] of sides){
     const arm=bones['Arm'+k],tip=bones['Tip'+k],claw=bones['Claw'+k]
     if(n==='kraken'){
       const wave=cycle+s*(i===6?.2:1.3)
       arm.rotation.set(.26*sin(wave)+.75*lash+s*.31*pose,0,s*(.23*cos(wave)+charge*.49))
       tip.rotation.set(.4*sin(wave-1)+.48*strike,0,s*.37*cos(wave-1))
       claw.rotation.set(.28*sin(wave+2)+.94*strike,0,s*.25*charge)
     }else if(n==='grove'){
       arm.rotation.set(.17*flap,-s*(.26+.53*strike),s*(.24*flap+.66*charge))
       tip.rotation.z=s*(.21*sin(cycle-1)+.32*charge)+pose*.51
       claw.rotation.set(.13*sin(cycle+s),0,s*(.085*breath+.24*charge))
     }else{
       const amplitude=i===3?.21:i===7?.46:.34
       arm.rotation.set(.07*swing,s*(.22+.09*flap-.55*strike),s*(amplitude*flap-.41*lash-.32*fall))
       tip.rotation.z=s*(.26*sin(cycle-.88)+.21*charge)
       claw.rotation.set(-.13+.18*sin(cycle+s)-.55*lash,-s*strike*.39,s*.28*charge)
       if(n==='bat'){
         bones['Knee'+k].rotation.x=.23*s*move*flap-.26*charge
         claw.rotation.x+=s*(.49*pose-.62*release)
       }else if(i===3)arm.rotation.y+=s*.37*pose
       else tip.rotation.z+=.31*pose
     }
   }
 }
 root.animate('idle',0)
}
