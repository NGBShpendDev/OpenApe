import * as T from 'three'
const {smoothstep,damp}=T.MathUtils

// A translucent condensation collar. Its axis follows actual travel,
// including vertical dives, and opens toward the tail.
function collar(parent,tint){
 const geo=new T.CylinderGeometry(.95,2.45,3.6,56,1,true)
 geo.translate(0,-.8,0)
 const uniforms={clock:{value:0},amount:{value:0},tint:{value:new T.Color(tint)}}
 const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
   vertexShader:`varying vec2 st;
   void main(){
     st=uv;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
   fragmentShader:`varying vec2 st;
   uniform float amount,clock;
   uniform vec3 tint;
   void main(){
     float a=6.2831853*st.x;
     float y=st.y+.045*sin(5.*a-clock*3.)+.017*sin(a*14.+clock);
     float edge=smoothstep(.04,.39,st.y)*(1.-smoothstep(.86,1.,st.y));
     float veil=.54+.31*sin(9.*a+4.*y+clock)+.14*cos(17.*a+clock*3.);
     float arc=exp(-52.*abs(y-.76))+.47*exp(-31.*abs(y-.56));
     float ribs=pow(.5+.5*cos(32.*a+2.*sin(a*5.)+y),12.);
     float fade=amount*edge*(.043+.19*arc+.067*ribs)*veil;
     gl_FragColor=vec4(mix(vec3(.66,.86,1.),tint,.24+arc*.27),fade);
   }`})
 mat.forceSinglePass=true
 const mesh=new T.Mesh(geo,mat),up=new T.Vector3(0,1,0),axis=new T.Vector3()
 mesh.name='Dive condensation';parent.add(mesh)
 return (dt,t,f,velocity,center,scale,reduced)=>{
   if(reduced||!f.air){uniforms.amount.value=0;mesh.visible=false;return}
   const strength=smoothstep(f.speed,20,40)*.67+f.dive*.76+(f.plunge ? .52 : 0)
   uniforms.amount.value=damp(uniforms.amount.value,Math.min(1.4,strength)*f.air,10,dt)
   mesh.visible=uniforms.amount.value>.018
   if(!mesh.visible)return
   uniforms.clock.value=t
   mesh.position.copy(center)
   mesh.scale.setScalar(scale)
   axis.set(velocity.x,f.vertical,velocity.z)
   if(axis.lengthSq()>.2)mesh.quaternion.setFromUnitVectors(up,axis.normalize())
 }
}

// World-space downwash emitted once per event. A single instanced draw
// carries dust, gilded grit or water droplets out from beneath both wings.
function downwash(parent,low,element){
 const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
 const count=low?46:112
 geo.instanceCount=count
 const scatter=new Float32Array(count*4)
 for(let i=0;i<count;i++){
   const a=i*2.399963
   scatter.set([Math.cos(a),Math.sin(a),(i*47%113)/113,i%4===0?1:0],4*i)
 }
 geo.setAttribute('seed',new T.InstancedBufferAttribute(scatter,4))
 const uniforms={age:{value:2},force:{value:0},dust:{value:new T.Color()},spark:{value:new T.Color(element.core)}}
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms,
   vertexShader:`attribute vec4 seed;
     varying vec2 st;
     varying float sparkWeight,fade;
     uniform float age,force;
     void main(){
       st=uv*2.-1.;
       float u=clamp((age-.11*seed.z)/(.66+.31*seed.z),0.,1.);
       float burst=1.-pow(1.-u,3.);
       float r=.47+burst*(1.45+seed.z*2.85)*force;
       float h=.07+sin(u*3.14159)*(.22+seed.z*seed.z*1.23)*force;
       vec4 mv=modelViewMatrix*vec4(r*seed.x,h,r*seed.y,1.);
       sparkWeight=seed.w;
       fade=sin(3.14159*pow(u,.59))*(1.-u*.78);
       float size=mix((.46+burst*1.16)*(.7+seed.z),.075+.087*seed.z,seed.w);
       mv.xy+=position.xy*size*vec2(1.25,.74+seed.w);
       gl_Position=projectionMatrix*mv;
     }`,
   fragmentShader:`uniform vec3 dust,spark;
     varying vec2 st;
     varying float sparkWeight,fade;
     void main(){
       float feather=max(0.,1.-dot(st,st));
       gl_FragColor=vec4(mix(dust,spark,sparkWeight),feather*feather*fade*mix(.22,1.,sparkWeight));
     }`})
 const mesh=new T.Mesh(geo,mat)
 mesh.name='Saddle downwash';mesh.frustumCulled=mesh.visible=false;parent.add(mesh)
 return (dt,f,p,scale,reduced)=>{
   if(reduced){uniforms.age.value=2;mesh.visible=false;return}
   if(f.launch||f.contact){
     const water=p.y<.04
     uniforms.age.value=0
     uniforms.force.value=f.impact?1.7:f.launch?.92:.63+f.landingForce*.57
     uniforms.dust.value.set(water?0xb3edff:0xbc9869)
     uniforms.spark.value.set(water?0xedffff:element.core)
     mesh.position.copy(p);mesh.position.y=f.launch?p.y-f.alt:p.y
     mesh.scale.setScalar(scale)
   }
   uniforms.age.value+=dt
   mesh.visible=uniforms.age.value<1.1
 }
}
export function pressureFx(group,dragon,low){
 const rush=collar(group,dragon.element.tint),dust=downwash(group,low,dragon.element)
 const center=new T.Vector3()
 function update(dt,t,f,p,velocity,reduced){
   const scale=dragon.root.scale.x
   center.copy(p);center.y+=scale*1.52
   rush(dt,t,f,velocity,center,scale,reduced)
   dust(dt,f,p,Math.min(scale,1.6),reduced)
 }
 update.clear=()=>{
   rush(0,0,null,null,null,1,true)
   dust(0,null,null,1,true)
 }
 return update
}
