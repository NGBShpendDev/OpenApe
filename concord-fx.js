import * as T from 'three'

const {PI,sin,cos,min,max}=Math
const clamp=u=>max(0,min(1,u))
const smooth=(u,a,b)=>T.MathUtils.smoothstep(u,a,b)
const vertexShader=`
 attribute float brightness;
 varying float alpha;
 varying vec2 st;
 varying vec3 normalV;
 void main(){
   alpha=brightness;
   st=uv;
   normalV=normalize(normalMatrix*mat3(instanceMatrix)*normal);
   gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
 }`
const fragmentShader=`
 uniform sampler2D flow;
 uniform vec3 tint,core,shade;
 uniform float phase;
 uniform bool armor;
 varying float alpha;
 varying vec2 st;
 varying vec3 normalV;
 void main(){
   vec3 light;
   float a=alpha;
   if(armor){
     vec3 n=normalize(normalV);
     float rim=1.-abs(n.z);
     float shine=clamp(dot(n,normalize(vec3(-.48,.71,.35))),0.,1.);
     light=mix(shade*.52,tint,shine)+core*(1.3*rim*rim+pow(shine,6.));
   }else{
     float edge=smoothstep(.72,.99,st.y);
     float threads=texture2D(flow,vec2(st.x-phase,st.y*.61+phase*.14)).r;
     float glow=smoothstep(.015,.32,threads);
     light=mix(shade,tint,.23+.76*st.y)+core*(1.95*edge+1.34*glow);
     a*=smoothstep(0.,.09,st.y)*min(1.,.24+.33*st.y+.61*glow+.6*edge);
   }
   gl_FragColor=vec4(light,a);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`

// Each of the five profiles is authored in Blender with +Y up in GLTF.
// Only the current style's instanced mesh is drawn. Fixed capacity covers
// overlapping base strikes and two partner beats.
export function concordFx(scene,model,element,reduced){
 const flow=new T.TextureLoader().load('art/dragon/filaments.jpg')
 flow.wrapS=flow.wrapT=T.RepeatWrapping
 const low=new URLSearchParams(location.search).get('low')==='1'
 const uniforms={flow:{value:flow},phase:{value:0},tint:{value:new T.Color(element.tint)},
   core:{value:new T.Color(element.core)},shade:{value:new T.Color(element.shade)}}
 const batches={}
 for(const [style,name] of Object.entries({magic:'Orbit',staff:'Crescent',elements:'Breaker',warden:'Rampart',sky:'Pinion'})){
   const geometry=model.getObjectByName(name).geometry
   const armor=style==='warden'
   const material=new T.ShaderMaterial({vertexShader,fragmentShader,transparent:true,depthWrite:false,
     side:armor?T.FrontSide:T.DoubleSide,uniforms:{...uniforms,armor:{value:armor}}})
   material.forceSinglePass=true
   geometry.setAttribute('brightness',new T.InstancedBufferAttribute(new Float32Array(20),1))
   const o=batches[style]=new T.InstancedMesh(geometry,material,20)
   o.name='Concord '+name
   o.visible=false;o.frustumCulled=false;o.renderOrder=3
   o.instanceMatrix.setUsage(T.DynamicDrawUsage)
   scene.add(o)
 }
 const q=new T.Object3D()
 let active=null
 function place(at,yaw,x,y,z,pitch,spin,bank,w,h,d,a){
   const i=active.count++
   q.position.set(at.x+cos(yaw)*x+sin(yaw)*z,at.y+y,at.z-sin(yaw)*x+cos(yaw)*z)
   q.rotation.set(pitch,yaw+spin,bank,'YXZ')
   q.scale.set(w,h,d)
   q.updateMatrix()
   active.setMatrixAt(i,q.matrix)
   active.geometry.attributes.brightness.setX(i,a)
 }
 return (cast,t,p)=>{
   if(active)active.visible=false
   if(!cast?.combo)return
   const {combo,contact,start,at,beats}=cast,{style,kind,id}=combo
   active=batches[style];active.count=0
   const calm=reduced(),motion=calm?0:1
   const age=t-start,elapsed=age-contact,u=clamp(age/contact)
   const yaw=Math.atan2(at.x-p.x,at.z-p.z)
   uniforms.phase.value=motion*age*(kind==='ice'?.45:kind==='dark'?-.96:1.32)
   // The opening glyph rises on the hero's side, clear of the lock point.
   if(elapsed<.07){
     const a=smooth(u,.08,.48)*(1-smooth(elapsed,-.09,.07))*(calm?.36:.76)
     const r=.55+u*.84
     if(style==='warden')place(p,yaw,-.95,1.23,.45,0,PI,.13,r,r,r,a)
     else if(style==='sky'){
       for(const s of [-1,1])place(p,yaw,s*.41,1.26,0,-.3-u*.33,PI+s*.94,0,r,r,r*1.34,a)
     }else place(p,yaw,0,.39+.83*u,0,style==='magic'?.66:0,u*motion*2,.35,r,r,r,a)
   }
   if(beats)for(const b of beats){
     if(b.partner===3&& !cast.finale)continue
     const dt=elapsed-b.delay
     if(dt<-.18||dt>.2)continue
     const f=smooth(dt,-.18,0),out=smooth(dt,0,.2),v=motion*(f-.82+out*.24)
     const a=f**.54*(1-out)*(calm?.47:.92)
     const {width:w,depth:d,index:i,at:spot,yaw:dir}=b
     const side=i%2?-1:1,r=1+v*.46
     switch(id){
       case 'magic-fire':
         for(let j=0;j<2;j++)place(spot,dir,0,1.28-v,0,j?.37:1.33,side*v*3,.58*j,w*r*.75,2,w*r*.75,a)
         break
       case 'magic-ice':
         for(const s of [-1,1])place(spot,dir,0,1.34+s*v*1.6,0,s*.42,s*v*2,0,w*(.8-v),1,d*(.8-v),a)
         break
       case 'magic-dark':
         place(spot,dir,0,1.5-v*1.4,0,1.26,v*2,side*.45,1.4-v,.7,1.4-v,a)
         break
       case 'staff-fire':
         place(spot,dir,0,1.5,0,.26*side,v*1.16*side,.31*side,w,2,d,a)
         break
       case 'staff-ice':
         for(const s of [-1,1])place(spot,dir,s*.45,1,v*5,.12,s*PI/2,0,d,1,.79,a)
         break
       case 'staff-dark':
         place(spot,dir,0,1.1+.33*side,0,.13*side,-side*v*4,.16,w*r,2,d*r,a)
         break
       case 'elements-fire':
         place(spot,dir,0,.12,0,.08,PI+v*.64,0,w*.63,3.4*r,d*.39,a)
         break
       case 'elements-ice':
         place(spot,dir,0,.14,v*2.4-.87,-.32,0,0,w,2.75*r,d*.66,a)
         break
       case 'elements-dark':
         for(const s of [-1,1])place(spot,dir,0,.17,0,.07,s*PI/2+v*2,0,w*(.83-v*.5),1.64,d*(.83-v*.5),a)
         break
       case 'warden-fire':
         for(const s of [-1,1])place(spot,dir,s*(2.09+v),1.48,-.46+v*2,.16,PI+s*.42,s*.23,2.8,2.6,2.6,a)
         break
       case 'warden-ice':
         for(const s of (low||calm?[-2,0,2]:[-2,-1,0,1,2]))place(spot,dir,s*1.74,1.45+v*1.8,.65,.1,PI-.14*s,.07*s,3.3,3.28,2.9,a)
         break
       case 'warden-dark':
         place(spot,dir,-side*(1.44-v*2),1.41,0,.12,PI+side*.96,side*.53,4.2,3.6,3,a)
         break
       case 'sky-fire':
         for(const s of [-1,0,1])place(spot,dir,s*.7,2.8-v*3,0,i?.22:1.19,PI+s*.33,s*.4,1.7,1.8,i?4.5:3,a)
         break
       case 'sky-ice':
         for(const s of [-1,1])place(spot,dir,s*.47,2.1,-3.2+v*3,.28,s*.1,0,1.7,2,6.7,a)
         break
       case 'sky-dark':
         for(const s of [-1,1])place(spot,dir,s*.8,1.36,side*(v*4-3),-.14,i?PI:0,s*.64,2,2,6,a)
     }
   }
   if(!active.count)return
   active.visible=true
   active.instanceMatrix.needsUpdate=true
   active.geometry.attributes.brightness.needsUpdate=true
 }
}
