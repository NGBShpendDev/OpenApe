import * as T from 'three'
import {wake} from './flight-fx.js'

// World-space motes detach from the moving sockets. Keep the batch small
// and recycle it through repeat takeoffs, recalls and changes of mount.
export function companionFx(scene,element,b,tip){
 const low=new URLSearchParams(location.search).get('low')==='1'
 const count=low?24:64
 const trails=low?[]:[wake(scene,element,17),wake(scene,element,17)]
 const source=new T.Vector3()
 const pos=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 const glow=new T.BufferAttribute(new Float32Array(count*2),2).setUsage(T.DynamicDrawUsage)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',pos);geo.setAttribute('spark',glow)
 const sparks=new T.Points(geo,new T.ShaderMaterial({
   transparent:true,blending:T.AdditiveBlending,depthWrite:false,
   uniforms:{edge:{value:new T.Color(element.tint)},core:{value:new T.Color(element.core)}},
   vertexShader:`attribute vec2 spark;
    varying float ink;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      ink=spark.y;
      gl_PointSize=clamp(spark.x*projectionMatrix[1][1]/max(.5,-p.z),1.,46.);
      gl_Position=projectionMatrix*p;
    }`,
   fragmentShader:`uniform vec3 edge,core;
    varying float ink;
    void main(){
      vec2 xy=gl_PointCoord*2.-1.;
      float fall=max(0.,1.-dot(xy,xy));
      gl_FragColor=vec4(mix(edge,core,pow(fall,9.)),ink*(.32*fall*fall+.94*pow(fall,12.)));
    }`
 }))
 sparks.name='Companion slipstream'
 sparks.visible=false;sparks.frustumCulled=false
 scene.add(sparks)
 const pool=Array.from({length:count},()=>({age:1,life:0}))
 let cursor=0,timer=0,puff=0,active=false
 function spray(n,spread,up,scale,life){
   for(let i=0;i<n;i++){
     const m=pool[cursor++%count],a=cursor*2.4
     m.x=source.x;m.y=source.y;m.z=source.z
     m.dx=Math.cos(a)*spread*scale;m.dz=Math.sin(a)*spread*scale
     m.dy=(up+.27*Math.cos(a*4))*scale
     m.radius=(28+9*Math.sin(a))*scale
     m.age=0;m.life=life*(1+.2*Math.sin(5*a))
   }
 }
 function clear(){
   if(!active)return
   for(const ribbon of trails)ribbon(source,0,0,0)
   for(const m of pool)m.life=0
   sparks.visible=active=false;timer=puff=0
 }
 function update(dt,f,frame,size,firing){
   if(!f?.companion||f.reset){clear();return}
   active=true
   const scale=Math.min(1.8,.54+size*.72)
   const strength=frame.lift*T.MathUtils.smoothstep(f.speed,1.9,6)*(.36+.27*frame.glide+.43*Math.abs(frame.bank))
   if((strength>.01&&!low)||frame.thump)b.Withers.parent.updateWorldMatrix(true,true)
   for(let i=0;i<trails.length;i++){
     if(strength>.01)tip(i?-1:1,source)
     trails[i](source,dt,strength,.91,scale*.7)
     if(timer>.085&&strength>.28&&Math.abs(frame.bank)>.12)spray(1,.23,-.21,scale,.4)
   }
   timer+=dt;puff+=dt
   if(f.launch||f.touch){
     for(const foot of ['HindLPaw','HindRPaw','ForeLPaw','ForeRPaw']){
       b[foot].getWorldPosition(source)
       spray(low?2:5,1.23,.58,scale,.47)
     }
   }
   if(frame.thump&&frame.lift>.36){
     for(const side of [-1,1]){
       tip(side,source)
       spray(low?1:4,.53,-.87,scale,.48)
     }
   }
   if(timer>.085&&strength>.05){
     timer=0
     b.Tail6.getWorldPosition(source)
     spray(1,.2,.08,scale,.36)
   }
   if(puff>2.35&&firing<.1&&frame.lift>.55){
     puff=0
     b.Breath.getWorldPosition(source)
     spray(low?2:5,.48,.46,scale,.49)
   }
   let n=0
   for(const m of pool){
     m.age+=dt
     if(m.age>=m.life)continue
     m.x+=m.dx*dt;m.z+=m.dz*dt;m.y+=m.dy*dt
     const k=1-m.age/m.life
     pos.setXYZ(n,m.x,m.y,m.z)
     glow.setXY(n++,m.radius*(1.4-.72*k),.9*k)
   }
   sparks.visible=n>0
   if(n){geo.setDrawRange(0,n);pos.needsUpdate=glow.needsUpdate=true}
 }
 return {clear,update}
}
