import {climate,compositor} from './climate.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), assets=new Map()
export async function load(id){
  if(!assets.has(id)) assets.set(id,loader.loadAsync('./art/'+id+'.glb').catch(err=>{assets.delete(id);throw err}))
  const gltf=await assets.get(id), root=clone(gltf.scene)
  root.animations=gltf.animations
  return root
}
export function fit(mesh,h,yaw=0){
  mesh.rotation.y+=yaw
  mesh.updateMatrixWorld(true)
  const b=new T.Box3().setFromObject(mesh,true), m=b.getCenter(new T.Vector3())
  const root=new T.Group(),wrap=new T.Group()
  mesh.position.sub(new T.Vector3(m.x,b.min.y,m.z))
  mesh.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;if(o.isSkinnedMesh)o.frustumCulled=false}})
  root.add(wrap);wrap.add(mesh);wrap.scale.setScalar(h/(b.max.y-b.min.y))
  if(mesh.animations.length){
    const mix=new T.AnimationMixer(mesh),actions={}
    for(const clip of mesh.animations)actions[clip.name]=mix.clipAction(clip)
    // Interruptible transitions start at the current normalized weights,
    // even when a hit arrives halfway through a walk-to-attack blend.
    let current,age=0,duration=0
    const playing=new Map()
    root.animate=(name,dt,rate=1)=>{
      const act=actions[name]||actions.idle
      if(act!==current){
        for(const prev of playing.keys())playing.set(prev,prev.weight)
        const from=playing.get(act)??0
        act.reset().setEffectiveWeight(from).play()
        playing.set(act,from)
        if(['death','attack','special'].includes(name)){act.loop=T.LoopOnce;act.clampWhenFinished=true}
        duration=!current?0:name==='hit'?.038:name==='death'?.085:current===actions.hit?.12:.18
        age=0;current=act
      }
      age+=dt
      const u=duration?T.MathUtils.smoothstep(age,0,duration):1
      for(const [clip,start] of playing){
        if(u===1&&clip!==act){clip.stop();playing.delete(clip)}
        else clip.setEffectiveWeight(T.MathUtils.lerp(start,clip===act?1:0,u))
      }
      act.timeScale=rate;mix.update(dt)
    }
  }
  return root
}
const v=(...a)=>new T.Vector3(...a)
export function atmosphere(canvas,height){
 const low=new URLSearchParams(location.search).get('low')==='1'
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.085,1100)
 const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.91
 function resize(){
   renderer.setPixelRatio(Math.min(devicePixelRatio,low?1:1.5,Math.sqrt((low?1100000:2300000)/(innerWidth*innerHeight))))
   renderer.setSize(innerWidth,innerHeight,false)
   camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 }
 resize();addEventListener('resize',resize)
 scene.fog=new T.FogExp2(0x87928e,.0096)
 scene.background=new T.Color(0xfbe9bc)
 const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
 scene.environment=pmrem.fromScene(room,.06).texture;scene.environmentIntensity=.27
 room.dispose();pmrem.dispose()
 const sun=new T.DirectionalLight(0xffcb85,4.35)
 sun.castShadow=true;sun.shadow.mapSize.setScalar(low?1024:2048)
 Object.assign(sun.shadow.camera,{left:-24,right:24,bottom:-24,top:24,near:1,far:110})
 sun.shadow.bias=-.00028;sun.shadow.normalBias=.026;sun.shadow.radius=2
 scene.add(sun,sun.target)
 const rim=new T.PointLight(0x87e7ff,3.8,4.8);scene.add(rim)
 const rimOffset=v(),dayRim=rim.color.clone(),emberRim=new T.Color(0xffc68c)
 const twilightRim=new T.Color(0xffcb87),moonRim=new T.Color(0x95bcff),right=v(),back=v()
 let hatch=0
 function lightHatch(f){
   hatch=f
   rim.color.copy(dayRim).lerp(emberRim,f)
   rim.intensity=3.8+f*4.7
   rimOffset.set(1.2-.82*f,2.4-1.01*f,.62*f)
 }
 lightHatch(0)
 const dir=v(-.184,.276,-1).normalize(),skyTex=new T.TextureLoader().load('art/sky2.jpg')
 skyTex.colorSpace=T.SRGBColorSpace;skyTex.wrapS=T.RepeatWrapping
 const weather=climate(scene,sun,dir,skyTex,low,height),render=compositor(renderer,scene,camera,dir,low,sun)
 const lights=new T.BufferGeometry(),coords=Float32Array.from({length:900},()=>Math.random()-.5)
 lights.setAttribute('position',new T.BufferAttribute(coords,3))
 const dust=new T.Points(lights,new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  uniforms:{t:{value:0},centre:{value:v()},gust:{value:0}},vertexShader:`uniform float t,gust;uniform vec3 centre;varying float a;void main(){
   vec3 q=position*vec3(40.,7.,40.);q.x+=sin(t*.42+q.z);q.y+=sin(q.x+t*.55)*.52;
   q.xz+=vec2(.22,.07)*gust;
   vec3 cell=vec3(40.,7.,40.);
   q=mod(q-centre+.5*cell,cell)-.5*cell;
   vec4 mv=modelViewMatrix*vec4(q,1.);
   a=(.5+.5*sin(t*1.7+position.x*432.))*smoothstep(0.,4.,-mv.z);
   a*=1.-smoothstep(.36,.5,max(abs(q.y)/7.,length(q.xz)/40.));
   gl_Position=projectionMatrix*mv;gl_PointSize=clamp(88./-mv.z,2.,27.);
  }`,fragmentShader:`varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.87,.37,a*(.65*exp(-9.*r)+.95*(1.-smoothstep(.03,.13,r))));}`}))
 dust.frustumCulled=false;scene.add(dust)
 let drift=0,lastDustTime=0
 function draw(t,p){
   dust.visible=scene.userData.rain<.18
   dust.position.copy(p);dust.position.y+=2;dust.material.uniforms.t.value=t
   dust.material.uniforms.centre.value.copy(dust.position)
   // Integrate wind so a change of forecast never teleports the motes.
   drift+=(t-lastDustTime)*(1+(scene.userData.wind||0));lastDustTime=t
   dust.material.uniforms.gust.value=drift
   // Reuse the hatch light as a soft key for dark cloth. Follow the
   // camera azimuth so orbiting between sun and shade keeps the edge lit.
   const {night=0,twilight=0,underground}=scene.userData
   const glow=1-T.MathUtils.smoothstep(Math.max(Math.abs(p.x)*1.8,Math.abs(p.z-180)),11,24)
   const amber=Math.max(.74*twilight,glow)
   right.set(1,0,0).applyQuaternion(camera.quaternion);right.y=0;right.normalize()
   back.set(-right.z,0,right.x)
   rim.color.copy(dayRim).lerp(moonRim,night).lerp(twilightRim,amber).lerp(emberRim,hatch)
   rim.intensity=T.MathUtils.lerp(4.25+3.6*night+2.5*glow+(underground?1.5:0),8.5,hatch)
   right.multiplyScalar(1.41).addScaledVector(back,.72);right.y=2.64
   rim.position.copy(right).lerp(rimOffset,hatch).add(p)
   sun.target.position.copy(p);sun.position.copy(p).addScaledVector(dir,53)
   rim.position.y+=2.2*T.MathUtils.smoothstep(scene.userData.flightHeight||0,0,3)
   render()
 }
 return {scene,camera,renderer,draw,lightHatch,weather:(p,t,front,reduced)=>weather(p,t,camera,front,reduced)}
}
const tex=document.createElement('canvas');tex.width=tex.height=128
const ctx=tex.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
for(const [a,b] of [[0,1],[.07,.93],[.16,.53],[.37,.17],[.7,.05],[1,0]])g.addColorStop(a,'rgba(255,255,255,'+b+')')
ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
const glowMap=new T.CanvasTexture(tex)
export function glow(c,s,a=1){
 const o=new T.Sprite(new T.SpriteMaterial({map:glowMap,color:c,depthWrite:false,transparent:true,blending:T.AdditiveBlending,opacity:a}))
 o.scale.setScalar(s);return o
}
// A rotating inscription, drawn once into a transparent texture.
function sigil(){
 const surface=document.createElement('canvas');surface.width=surface.height=512
 const pen=surface.getContext('2d')
 pen.translate(256,256);pen.strokeStyle='#fff';pen.lineWidth=2.5;pen.lineJoin='round'
 for(const r of [127,146,200,220,232]){
   pen.beginPath();pen.arc(0,0,r,0,Math.PI*2);pen.stroke()
 }
 for(let i=0;i<24;i++){
   pen.rotate(Math.PI/12)
   pen.beginPath()
   pen.moveTo(-8,-157);pen.lineTo(8,-184);pen.lineTo(8,-163);pen.lineTo(i%3?0:-8,-179)
   pen.moveTo(0,-205);pen.lineTo(-6,-215);pen.lineTo(0,-225);pen.lineTo(6,-215);pen.closePath()
   if(i%4===0){pen.moveTo(-12,-119);pen.lineTo(0,-63);pen.lineTo(12,-119)}
   pen.stroke()
 }
 return new T.CanvasTexture(surface)
}
export function effects(scene){
 const runes=sigil(),glyph=new T.PlaneGeometry(1,1)
 const flare=new T.PointLight(0xffffff,0,8);scene.add(flare)
 function seal(at,color,size,normal,follow){
  const o=new T.Mesh(glyph,new T.MeshBasicMaterial({map:runes,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}))
  o.position.copy(at)
  if(normal)o.quaternion.setFromUnitVectors(v(0,0,1),normal)
  else{o.rotation.x=-Math.PI*.5;o.position.y+=.22}
  scene.add(o)
  active.push({o,age:0,d:.74,run:u=>{
    if(follow)follow(o.position)
    o.scale.setScalar(size*(.25+Math.sin(Math.min(u*3,1.57))*.8));o.material.opacity=Math.min(1,2-2*u);o.rotation.z=u*1.62}})
 }
 const active=[],circle=new T.RingGeometry(.957,1,80),spark=new T.OctahedronGeometry(1)
 function flash(at,col,size){
   flare.color.set(col);flare.intensity=Math.min(70,size*15);flare.position.copy(at);flare.position.y+=.45
 }
 function emit(at,col,size,n=18){
  if(n>=14){
    flash(at,col,size)
    if(n>=30)seal(at,col,size*1.7)
    const o=glow(col,size*2)
    o.position.copy(at);scene.add(o)
    active.push({o,age:0,d:.43,run:u=>{o.scale.setScalar(size*(1+2*u));o.material.opacity=1-u}})
  }
  const ring=new T.Mesh(circle,new T.MeshBasicMaterial({color:col,transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false}))
  ring.rotation.x=-Math.PI/2;ring.position.copy(at);ring.position.y+=.06;scene.add(ring)
  active.push({o:ring,age:0,d:.56,run:u=>{ring.scale.setScalar(size*Math.sqrt(u));ring.material.opacity=1-u}})
  for(let i=0;i<n;i++){
    const o=new T.Mesh(spark,new T.MeshBasicMaterial({color:col,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
    o.position.copy(at);scene.add(o)
    const dir=v(Math.random()-.5,Math.random(),Math.random()-.5).normalize()
    o.quaternion.setFromUnitVectors(v(0,1,0),dir)
    const origin=at.clone(),r=size*(.4+Math.random()*.8)
    active.push({o,age:0,d:.3+Math.random()*.55,run:u=>{
      o.scale.set(.04,.18,.04).multiplyScalar(1-u)
      o.position.copy(origin).addScaledVector(dir,r*(2-u)*u);o.position.y-=1.35*u*u
    }})
  }
 }
 function tick(dt){
  flare.intensity*=Math.exp(-dt*10)
  for(let i=active.length-1;i>=0;i--){
    const a=active[i];a.age+=dt
    if(a.age>=a.d){scene.remove(a.o);a.o.material.dispose();active.splice(i,1)}
    else a.run(a.age/a.d)
  }
 }
 return {emit,tick,seal,flash}
}
