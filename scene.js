import {packed} from './art/stream/index.js'
import {climate,compositor} from './climate.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {createPacer,handheld,textureLimit,compact,compactLoader} from './device.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), assets=new Map()
if(handheld){
  loader.register(compact(textureLimit))
  compactLoader(T,1024)
}
export function preload(id){
  if(!assets.has(id)){
    const file=packed.has(id)?'stream/'+id.replaceAll('/','-'):id
    // Keep shared geometry and clips. The GLTF parser also retains the
    // downloaded buffers, decoder caches and metadata for the entire file.
    assets.set(id,loader.loadAsync('./art/'+file+'.glb')
      .then(({scene,animations})=>({scene,animations}))
      .catch(err=>{assets.delete(id);throw err}))
  }
  return assets.get(id)
}
export async function load(id){
  const gltf=await preload(id), root=clone(gltf.scene)
  root.animations=gltf.animations
  return root
}
export function fit(mesh,h,yaw=0,boundsCache){
  mesh.rotation.y+=yaw
  mesh.updateMatrixWorld(true)
  // Instances of the same creature share a bind pose. Skin its vertices
  // only once for the exact bounding box. Never cache a posed actor.
  const key=boundsCache&&mesh.getObjectByProperty('isMesh',true).geometry
  let b=boundsCache?.get(key)
  if(!b){
    b=new T.Box3().setFromObject(mesh,true)
    boundsCache?.set(key,b)
  }
  const m=b.getCenter(new T.Vector3())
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
 const settings=new URLSearchParams(location.search)
 const low=settings.get('low')==='1',ultra=!low&&settings.get('ultra')==='1'
 const pixels=low?handheld?1450000:1100000:ultra?2560*1440:2300000
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.085,1100)
 const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
 camera.layers.enable(3)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.91
 const pacer=handheld?createPacer():null
 function resize(){
   renderer.setPixelRatio(Math.min(devicePixelRatio,low?handheld?2:1:ultra?2:1.5,Math.sqrt(pixels/(innerWidth*innerHeight)))*(pacer?.scale??1))
   renderer.setSize(innerWidth,innerHeight,false)
   camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 }
 resize();addEventListener('resize',resize)
 canvas.addEventListener('webglcontextlost',event=>{
   event.preventDefault()
   const note=document.createElement('button')
   note.id='graphicsLost';note.textContent='The graphics stopped. Tap to reload from your last save.'
   note.onclick=()=>location.reload()
   document.body.append(note)
 },{once:true})
 scene.fog=new T.FogExp2(0x87928e,.0096)
 scene.background=new T.Color(0xfbe9bc)
 const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
 scene.environment=pmrem.fromScene(room,.06).texture;scene.environmentIntensity=.27
 room.dispose();pmrem.dispose()
 const sun=new T.DirectionalLight(0xffcb85,4.35)
 sun.castShadow=true;sun.shadow.mapSize.setScalar(low?1024:ultra?4096:2048)
 Object.assign(sun.shadow.camera,{left:-24,right:24,bottom:-24,top:24,near:1,far:110})
 sun.shadow.bias=-.00028;sun.shadow.normalBias=.026;sun.shadow.radius=2
 scene.add(sun,sun.target)
 const rim=new T.PointLight(0x87e7ff,3.8,4.8);scene.add(rim)
 const rimOffset=v(),dayRim=rim.color.clone(),emberRim=new T.Color(0xffc68c)
 const twilightRim=new T.Color(0xffcb87),moonRim=new T.Color(0x95bcff),right=v(),back=v()
 const fill={hero:new T.Color(0xffdeaf),sage:new T.Color(0xffd5b7),razz:new T.Color(0xff9c79)}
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
 // Static parts of the map can have thousands of descendants. Keep explicit
 // pose updates working while skipping dormant branches in the render traversal.
 const dormant=new WeakSet()
 scene.updateMatrixWorld=function(force){
   if(this.matrixAutoUpdate)this.updateMatrix()
   this.matrixWorld.copy(this.matrix)
   this.matrixWorldNeedsUpdate=false
   for(const o of this.children){
     if(!force&&!o.visible){dormant.add(o);continue}
     o.updateMatrixWorld(dormant.delete(o)||force)
   }
 }
 const shadowAnchor=v(),frustum=new T.Frustum(),projection=new T.Matrix4()
 const hidden=[],bound=new T.Sphere()
 renderer.shadowMap.autoUpdate=false
 let shadowAt=-Infinity,shadowDeferred=false
 let drift=0,lastDustTime=0
 function draw(t,p){
   if(pacer?.tick(performance.now()))resize()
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
   const portrait=scene.userData.stageLight
   if(portrait){
    // Reuse the existing point light for a high, off-axis soft key.
    const scale=portrait.large?1.55:1
    rim.color.copy(fill[portrait.who])
    rim.position.copy(portrait.target).addScaledVector(back,1.45*scale)
    rim.position.addScaledVector(right.set(1,0,0).applyQuaternion(camera.quaternion),-.86*scale)
    rim.position.y+=.76*scale
    rim.intensity=(3.35+night*1.28)*scale*scale
   }
   // Keep the previous light projection with its depth map. Refresh on a
   // cut, movement, large clock jump or the next shadow sampling interval.
   const age=t-shadowAt
   // Even at Ultra, a 4096² shadow map can cover two adjacent frames.
   // Never hold it for a third frame on Ultra, or through a portrait cut.
   // When stationary, reuse low-mode shadows for one more simulation step.
   const displacement=shadowAnchor.distanceToSquared(p)
   const interval=low?(displacement<.04?.08:.064):.032
   if((ultra&&shadowDeferred)||portrait||age<=0||age>=interval||displacement>1.44){
     renderer.shadowMap.needsUpdate=true
     shadowAnchor.copy(p);shadowAt=t;shadowDeferred=false
   }else shadowDeferred=true
   scene.userData.refreshShadows=renderer.shadowMap.needsUpdate
   camera.updateMatrixWorld()
   frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   // Skinned bounds in bind pose are unreliable. Cull whole distant actors
   // with generous world-space envelopes, including weapons and wing arcs.
   if(!portrait&&scene.combatants)for(const e of scene.combatants){
     if(!e.o.visible||e.o.position.distanceToSquared(p)<225)continue
     bound.center.copy(e.o.position);bound.center.y+=e.h*.55
     bound.radius=e.h*1.65+2
     if(!frustum.intersectsSphere(bound)){hidden.push(e.o);e.o.visible=false}
   }
   try{render()}finally{
     for(const o of hidden)o.visible=true
     hidden.length=0
   }
   retain()
 }
 // Three.js frees a shader when its last material is disposed. Combat makes
 // and drops materials constantly, so the next hit would compile it again.
 // Hold one extra reference to each distinct program for the whole session.
 const kept=new WeakSet()
 let keptCount=-1
 function retain(){
   const {programs}=renderer.info
   if(programs.length===keptCount)return
   for(const program of programs)if(!kept.has(program)){kept.add(program);program.usedTimes++}
   keptCount=programs.length
 }
 // The first use of a program reads back its link result, which waits for
 // everything already queued on the GPU. Do that early, not mid-swing.
 const touched=new WeakSet()
 function touch(limit=Infinity){
   for(const program of renderer.info.programs){
     if(touched.has(program)||!program.isReady())continue
     touched.add(program);program.getUniforms();program.getAttributes()
     if(--limit<=0)return true
   }
   return false
 }
 // Compile what is still off screen in small steps once play has started, so
 // walking into a new region or mounting up does not wait on the driver.
 function warm(gap=90){
   if(!renderer.extensions.has('KHR_parallel_shader_compile'))return
   touch()
   const pending=o=>!renderer.properties.get(o.material).programs
   const all=distinct([scene]),queue=all.filter(pending)
   // A traveller can arrive with 30 textures at once. Upload the ones around
   // the player one at a time first. Distant regions stay out of GPU memory.
   const loaded=texture=>renderer.properties.get(texture).__webglInit
   const nearby=all.map(o=>({o,textures:Object.values(o.material).filter(x=>x?.isTexture&&!x.isRenderTargetTexture&&x.image)}))
     .filter(a=>a.textures.length)
   const at=v()
   let turn=0
   function upload(){
     for(let i=0;i<24&&nearby.length;i++){
       turn=(turn+1)%nearby.length
       const a=nearby[turn]
       a.textures=a.textures.filter(texture=>!loaded(texture))
       if(!a.textures.length){nearby.splice(turn,1);continue}
       if(a.o.getWorldPosition(at).distanceToSquared(camera.position)>90*90)continue
       renderer.initTexture(a.textures.pop());return
     }
   }
   const next=()=>{
     if(document.hidden)return void setTimeout(next,1000)
     if(!touch(1)&&queue.length){
       // Most materials share a program that already exists and cost almost
       // nothing. Stop as soon as this step has given the driver new work.
       const start=performance.now(),before=renderer.info.programs.length
       while(queue.length&&performance.now()-start<2.5&&renderer.info.programs.length===before){
         const samples=queue.splice(0,4).filter(pending)
         if(samples.length)submit(samples)
       }
       retain()
     }
     const compiling=queue.length||renderer.info.programs.some(program=>!touched.has(program))
     if(!compiling)upload()
     if(compiling||nearby.length)setTimeout(next,compiling?gap:gap*2)
   }
   setTimeout(next,1200)
 }
 // One object for each material and geometry variant. A flat list avoids
 // moving live objects or compiling the whole map.
 function distinct(roots){
   const seen=new Set(),samples=[]
   for(const root of roots)root?.traverse(o=>{
     if(!o.material||Array.isArray(o.material))return
     // Custom instanced effects receive their colours with the first burst.
     // Their shader is not valid before that.
     if(o.isInstancedMesh&&o.material.isShaderMaterial&&!o.instanceColor)return
     const key=o.material.id*16+(o.instanceColor?8:0)+(o.isSkinnedMesh?4:0)+(o.isInstancedMesh?2:0)+(o.geometry?.attributes.color?1:0)
     if(!seen.has(key)){samples.push(o);seen.add(key)}
   })
   return samples
 }
 function submit(samples){
   const batch=new T.Group()
   batch.traverse=visit=>samples.forEach(visit)
   // Match the linear HDR pass, or the canvas on low-end hardware.
   const prev=renderer.getRenderTarget()
   const target=!low&&renderer.extensions.has('EXT_color_buffer_float')?new T.WebGLRenderTarget(1,1):null
   try{
     if(target)renderer.setRenderTarget(target)
     return renderer.compileAsync(batch,camera,scene).catch(console.warn)
   }finally{
     if(target){renderer.setRenderTarget(prev);target.dispose()}
   }
 }
 // Submit common shader variants while the remaining actors and UI load.
 function prepare(roots){
   if(renderer.extensions.has('KHR_parallel_shader_compile'))submit(distinct(roots))
 }
 return {scene,camera,renderer,draw,prepare,warm,lightHatch,weather:(p,t,front,reduced)=>weather(p,t,camera,front,reduced)}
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
 // Keep a small pool of instance buffers. Each burst uses one draw and
 // one material, with the original individual direction, radius and fade.
 const pool=[],pose=new T.Object3D()
 function sparks(n){
   const i=pool.findIndex(o=>o.instanceMatrix.count>=n)
   if(i>=0)return pool.splice(i,1)[0]
   const material=new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false})
   const batch=new T.InstancedMesh(spark,material,Math.max(32,n))
   batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
   return batch
 }
 pool.push(sparks(32))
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
  if(n<=0)return
  const batch=sparks(Math.ceil(n)),pieces=[]
  batch.count=Math.ceil(n);batch.position.copy(at);batch.material.color.set(col)
  batch.boundingSphere=new T.Sphere(v(),size*1.21+1.6)
  let duration=0
  for(let i=0;i<n;i++){
    const dir=v(Math.random()-.5,Math.random(),Math.random()-.5).normalize()
    const rotation=new T.Quaternion().setFromUnitVectors(v(0,1,0),dir)
    const r=size*(.4+Math.random()*.8),life=.3+Math.random()*.55
    duration=Math.max(duration,life)
    pieces.push({dir,rotation,r,life})
  }
  scene.add(batch)
  const run=u=>{
    let count=0
    for(const piece of pieces){
      const f=u*duration/piece.life
      if(f>=1)continue
      pose.quaternion.copy(piece.rotation)
      pose.scale.set(.04,.18,.04).multiplyScalar(1-f)
      pose.position.copy(piece.dir).multiplyScalar(piece.r*(2-f)*f)
      pose.position.y-=1.35*f*f
      pose.updateMatrix()
      batch.setMatrixAt(count++,pose.matrix)
    }
    batch.count=count;batch.instanceMatrix.needsUpdate=true
  }
  run(0)
  active.push({o:batch,age:0,d:duration,run})
 }
 function tick(dt){
  flare.intensity*=Math.exp(-dt*10)
  for(let i=active.length-1;i>=0;i--){
    const a=active[i];a.age+=dt
    if(a.age>=a.d){
      scene.remove(a.o)
      if(a.o.isInstancedMesh&&pool.length<12)pool.push(a.o)
      else{if(a.o.isInstancedMesh)a.o.dispose();a.o.material.dispose()}
      active.splice(i,1)
    }
    else a.run(a.age/a.d)
  }
 }
 return {emit,tick,seal,flash,sample:pool[0]}
}
