import * as T from 'three'
import {height} from './world.js'

const {sin,cos,PI,atan2,max,min}=Math
const rise=u=>1-(1-u)**3
const grow=u=>T.MathUtils.smoothstep(u,0,.32)
const side=i=>i%2?1:-1

// UV.x runs along each stroke. Reveal the baked rim through moving
// wisps from the existing impact atlas, then let the core cool separately.
export function comboMaterial(tint,atlas,contact=false){
 return new T.ShaderMaterial({
   defines:contact?{CONTACT_STROKE:1}:{},
   vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,
   uniforms:{tint:{value:new T.Color(tint)},atlas:{value:atlas},progress:{value:0},fade:{value:0}},
   vertexShader:`
     varying vec4 lightMask;
     varying vec2 st;
     uniform float progress;
     varying float depth;
     void main(){
       lightMask=color;
       st=uv;
       vec3 pos=position;
       #ifdef CONTACT_STROKE
         // The root stays on the hit. Only the tips of flexible strands move.
         float wave=uv.x*6.4+color.g*4.-progress*7.5;
         pos.yz+=color.b*vec2(.18*sin(wave),.13*cos(wave))*sin(3.14159*progress);
       #endif
       vec4 view=modelViewMatrix*instanceMatrix*vec4(pos,1.);
       depth=-view.z;
       gl_Position=projectionMatrix*view;
     }`,
   fragmentShader:`
     varying vec4 lightMask;
     varying vec2 st;
     uniform vec3 tint;
     uniform sampler2D atlas;
     uniform float progress, fade;
     varying float depth;
     void main(){
       float fog=texture2D(atlas,.04+.42*vec2(fract(st.x-progress*.52),st.y)).r;
       float dist=st.x-progress*1.65+.11*fog;
       float hot=exp(-24.*dist*dist);
       float rim=lightMask.r;
       float core=pow(rim,4.)*(.28+.48*hot);
       vec3 light=tint*(.42+.66*rim+.36*fog)+vec3(core);
       float alpha=lightMask.a*fade*min(1.,.46+.34*fog+.54*rim+.25*hot);
       #ifdef CONTACT_STROKE
         float age=progress-.12*lightMask.g;
         float x=st.x+.095*(fog-.5);
         float front=x-2.7*age;
         float pulse=exp(-44.*front*front);
         float reveal=1.-smoothstep(.05,.52,x-5.*age);
         float cool=smoothstep(-.18,.21,x+.87-1.83*progress+.23*fog);
         light+=pulse*(.24+.47*rim)*vec3(1.,.91,.83);
         // Preserve the saturated outer lip as the hot core recedes.
         light=mix(light,light*tint,lightMask.b*(1.-rim)*.77);
         alpha*=reveal*cool*(1.-.61*lightMask.b*(1.-fog));
       #endif
       gl_FragColor=vec4(light,alpha*smoothstep(.84,2.18,depth));
       #include <colorspace_fragment>
     }`
 })
}

export function createFinishers(model,p,batch,low,reduced){
 const forms={}
 model.traverse(o=>{
   if(!o.isMesh)return
   forms[o.name]=o.geometry
   o.geometry.userData.combo=o.name
 })
 return function finishLink(id,point,dir,branch,radius,reach,target,beat){
   const at=point.clone(),yaw=atan2(dir.x,dir.z),calm=reduced(),motion=calm?0:1
   const count=calm?4:low?6:10
   const offset=(q,x,y,z)=>{
     q.position.set(at.x+x*cos(yaw)+z*sin(yaw),at.y+y,at.z-x*sin(yaw)+z*cos(yaw))
   }
   // One batched silhouette per connected beat. The second cut is never
   // scheduled ahead of its hit test, even if the first cut landed.
   if(id==='magic'){
     if(branch.key===2){
       batch(forms.Flare,0xff631c,count,.66,(q,u,i,b)=>{
         const a=b+.34*motion*u,r=(.18+.68*rise(u))*radius
         offset(q,r*cos(a),r*sin(a)*.81+.62*u,.55*sin(3*b))
         q.rotation.set(.23*sin(b),yaw,a+.21,'YXZ')
         q.scale.setScalar((1.14+1.85*sin(PI*u))*(i%2?.67:1))
       })
     }else{
       batch(forms.Vortex,0xb774ff,calm?1:3,.88,(q,u,i)=>{
         const t=T.MathUtils.smoothstep(u,.09*i,.81+.09*i)
         offset(q,.58*sin(t*PI*2)*motion,0,0)
         q.position.lerp(p,t*motion)
         q.position.y+=(1.32*t+.7*sin(PI*t))*motion
         q.rotation.set(.19,yaw,i*1.2-3.3*t*motion,'YXZ')
         q.scale.setScalar((3.8-3.14*t)*(1-.13*i))
       })
     }
   }else if(id==='staff'){
     if(branch.key===4){
       batch(forms.Root,0xffab36,count,.79,(q,u,i,b)=>{
         const a=yaw+b,r=radius*(.32+.44*rise(u)),h=grow(u-.055*(i%3))
         q.position.set(at.x+sin(a)*r,at.y-.08,at.z+cos(a)*r)
         q.rotation.set(.29+.42*u,a,.18*sin(b),'YXZ')
         q.scale.setScalar((i%2?2.1:3.24)*h)
       })
     }else{
       at.copy(target.pos).addScaledVector(dir,-min(.92,target.h*.22))
       at.y+=target.h*.48
       const sign=side(beat)
       batch(forms.Shear,beat?0xffe78f:0xff8228,1,.62,(q,u)=>{
         const slide=motion*(rise(u)-.57)
         offset(q,sign*slide,.69*slide,-.33)
         q.rotation.set(0,yaw,sign*.64,'YXZ')
         q.scale.set(1.24+.97*rise(u),1.55,1.2)
       })
     }
   }else if(id==='elements'){
     if(branch.key===3){
       batch(forms.Rime,0x5ddcff,count,.93,(q,u,i,b)=>{
         const a=b+yaw,r=radius*(.56+.21*rise(u)),split=T.MathUtils.smoothstep(u,.53,1)*motion
         const h=(i%2?2.8:4.1)*grow(u-.042*(i%3))
         q.position.set(at.x+r*sin(a),at.y+h*.39-.73*split,at.z+r*cos(a))
         q.rotation.set(.19+.68*split,a,.17*cos(b),'YXZ')
         q.scale.set(h*1.42,h,h)
       })
     }else{
       // Sample the terrain once, even on a long upgraded fault.
       const nodes=Array.from({length:count},(_,i)=>{
         const v=p.clone().addScaledVector(dir,reach*(i+.5)/count)
         v.x+=cos(yaw)*side(i)*2.1;v.z-=sin(yaw)*side(i)*2.1
         v.y=max(.05,height(v.x,v.z))
         return v
       })
       batch(forms.Fork,0xffc04e,count,.72,(q,u,i)=>{
         const t=max(0,u-.31*i/count)
         q.position.copy(nodes[i])
         q.rotation.set(.12,yaw,-side(i)*.24,'YXZ')
         q.scale.setScalar((2.1+.94*cos(14*t)*motion)*grow(t*2))
       })
     }
   }else if(id==='warden'){
     if(branch.key===1){
       at.copy(target.pos).addScaledVector(dir,-min(1.1,target.h*.25))
       at.y+=target.h*.48
       batch(forms.Aegis,0xffce68,1,.78,(q,u)=>{
         const pull=T.MathUtils.smoothstep(u,.23,.94)
         q.position.copy(at).lerp(p,pull*motion)
         q.position.y+=1.38*pull*motion+.24*sin(PI*u)
         q.rotation.set(-.12,yaw,.16*(1-u),'YXZ')
         q.scale.setScalar(2.88-2.13*pull)
       })
     }else{
       // Leave a sightline through the back of the sanctuary.
       batch(forms.Vault,0x54ffca,count,.94,(q,u,i)=>{
         const a=yaw+(i/(count-1)-.5)*PI*1.41,r=radius*(.54+.26*rise(u))
         q.position.set(at.x+r*sin(a),at.y-.1,at.z+r*cos(a))
         q.rotation.set(-.12,a,0,'YXZ')
         q.scale.set(low?3.9:2.8,(i%2?3.9:4.8)*grow(1.7*u),2)
       })
     }
   }else if(branch.key===4){
     batch(forms.Wing,0xf197ff,2,.83,(q,u,i)=>{
       offset(q,.28*side(i),.34+1.33*u,0)
       q.rotation.set(-.21,yaw,side(i)*(.29*motion*rise(u)-.09),'YXZ')
       q.scale.set(side(i)*radius*(.28+.49*rise(u)),4.2,3.4)
     })
   }else{
     batch(forms.Helix,beat?0x82eeff:0xbc8eff,2,.61,(q,u,i)=>{
       offset(q,0,-.62+u*(beat?2.25:1.12),0)
       q.rotation.set(0,yaw+PI*i+motion*rise(u)*2.76+beat*1.53,0,'YXZ')
       const r=radius*(.26+.42*rise(u))
       q.scale.set(r,beat?3.58:2.2,r)
     })
   }
 }
}
