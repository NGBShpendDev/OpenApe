import {surfaceLimit} from './biomes.js'
import * as T from 'three'
import {villageAt} from './depths.js'
import {weights} from './biomes.js'

// One dynamic batch for moving contact shadows and short-lived boot tracks.
// The heel is located from the animated skeleton, including sidesteps and turns.
export function groundContact(scene,hero,surface,actors,foes){
 const geo=new T.PlaneGeometry(1,1)
 geo.rotateX(-Math.PI/2)
 const opacity=new T.InstancedBufferAttribute(new Float32Array(96),1)
 geo.setAttribute('density',opacity)
 const mat=new T.ShaderMaterial({
   depthWrite:false,transparent:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
   vertexShader:`
     attribute float density;
     varying vec2 q;varying float a;
     void main(){
       a=density;q=uv*2.-1.;
       gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     varying vec2 q;varying float a;
     void main(){
       float d=dot(q,q);
       float fall=max(0.,1.-d);
       float shade=fall*fall;
       if(a<0.){
         // Interrupted tread and a recessed arch between toe and heel.
         float rim=smoothstep(.72,.95,d);
         float grip=smoothstep(.28,.45,abs(fract(q.y*5.)-.5));
         float bridge=1.-smoothstep(.09,.15,abs(q.y+.26));
         shade=(1.-rim)*(1.-.45*grip)*(1.-.88*bridge);
       }
       gl_FragColor=vec4(.012,.008,.017,shade*abs(a));
     }`
 })
 const batch=new T.InstancedMesh(geo,mat,opacity.count),dummy=new T.Object3D()
 batch.name='Travellers · Ground contact';batch.frustumCulled=false;batch.renderOrder=-2
 scene.add(batch)
 const feet=['foot_l','foot_r'].map(n=>hero.root.getObjectByName(n))
 const heel=new T.Vector3(),prints=[]
 const villagers=actors.filter(s=>['villager','keeper','guide'].includes(s.kind))
 function mark(x,z,w,d,a,yaw=0){
   const i=batch.count
   if(i>=opacity.count)return
   const y=surface(x,z)
   if(y<.018)return
   const onLane=villageAt(x,z)>=0
   dummy.position.set(x,y+(onLane?.056:.013),z)
   const dx=surface(x+.15,z)-surface(x-.15,z),dz=surface(x,z+.15)-surface(x,z-.15)
   if(Math.max(Math.abs(dx),Math.abs(dz))>.33)return
   dummy.rotation.set(Math.atan2(-dz,.3),yaw,Math.atan2(dx,.3),'XZY')
   dummy.scale.set(w,1,d);dummy.updateMatrix()
   batch.setMatrixAt(i,dummy.matrix);opacity.setX(i,a);batch.count++
 }
 return function update(p,t,contact,mounted,dragon){
   batch.count=0
   const near=(x,z)=>Math.hypot(x-p.x,z-p.z)<24
   for(const a of villagers)if(near(a.x,a.z))mark(a.x,a.z,1.38,1.2,.59)
   for(const e of foes){
     if(!e.dead&&e.o.visible&&near(e.pos.x,e.pos.z)){
       const span=T.MathUtils.clamp(e.h*.79,1.2,4.2)
       mark(e.pos.x,e.pos.z,span,span,.53)
     }
   }
   const lift=Math.max(0,p.y-surface(p.x,p.z))
   if(lift<3){
     const span=(mounted?2.7:1.46)+lift*.52
     mark(p.x,p.z,span,span,.46/(1+lift))
   }
   // Reuse the contact batch. Fade each shadow as its pad rolls up
   // and let the central body shadow remain while the dragon takes off.
   if(dragon?.root.visible){
     const size=dragon.root.scale.x
     for(const foot of dragon.feet){
       if(foot.weight<.04)continue
       const {x,z}=foot.target
       mark(x,z,size*(foot.w*2+.25),size*(foot.h*2+.27),foot.weight*.74,dragon.root.rotation.y)
     }
   }
   if(!mounted&&lift<.6){
     const yaw=hero.root.rotation.y
     let plant=Infinity,px,pz
     for(const foot of feet){
       foot.getWorldPosition(heel)
       const x=heel.x+.094*Math.sin(yaw),z=heel.z+.094*Math.cos(yaw)
       const gap=Math.max(0,heel.y-surface(x,z)-.112)
       if(gap<plant){plant=gap;px=x;pz=z}
       if(gap<.42)mark(x,z,.49,.78,.78*(1-gap/.42),yaw)
     }
     if(contact&&plant<.1&&px<surfaceLimit&&villageAt(px,pz)<0){
       const [ash,snow]=weights(px,pz)
       prints.push({x:px,z:pz,yaw,t,fade:.31+snow*.19+ash*.05})
       if(prints.length>22)prints.shift()
     }
   }
   while(prints.length&&t-prints[0].t>=7)prints.shift()
   for(const r of prints)if(near(r.x,r.z))mark(r.x,r.z,.225,.43,-r.fade*(1-T.MathUtils.smoothstep(t-r.t,2,7)),r.yaw)
   batch.instanceMatrix.needsUpdate=opacity.needsUpdate=true
 }
}
