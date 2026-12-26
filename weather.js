import * as T from 'three'

// Rain streaks are camera-facing ribbons in world space. Wrap a fixed set of
// drops around the viewer to cover ground travel and high dragon flight.
export function precipitation(scene,low,height){
 const size=low?1050:3150
 const drops=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
 drops.instanceCount=size
 const seed=Float32Array.from({length:3*size},()=>Math.random())
 drops.setAttribute('seed',new T.InstancedBufferAttribute(seed,3))
 const uniforms={drift:{value:new T.Vector2()},sand:{value:0},seconds:{value:0},rates:{value:new T.Vector3()},flow:{value:0},dim:{value:1}}
 function field(name,geometry,vertexShader,fragmentShader){
   const mesh=new T.Mesh(geometry,new T.ShaderMaterial({uniforms,depthWrite:false,transparent:true,side:T.DoubleSide,
     vertexShader:'uniform vec2 drift;uniform float seconds,flow,dim,sand;uniform vec3 rates;varying vec2 vUv;varying float opacity;\n'+vertexShader,
     fragmentShader:'uniform float dim,sand;uniform vec3 rates;varying vec2 vUv;varying float opacity;\n'+fragmentShader}))
   mesh.name=name;mesh.frustumCulled=false;mesh.visible=false
   mesh.material.forceSinglePass=true
   scene.add(mesh)
   return mesh
 }
 const veil=field('Passing front',drops,`
 attribute vec3 seed;
 void main(){
   float n=seed.x*277.;
   float rain=smoothstep(.0,.33,rates.x);
   float ash=smoothstep(.0,.33,rates.z);
   vec3 extent=vec3(38.,24.,38.);
   vec3 pos=seed*extent;
   float t=seconds*(.78+.55*seed.y);
   pos.y+=drift.y*(.78+.55*seed.y)+sand*sin(t*1.8+n);
   pos.x+=drift.x*(.81+.34*seed.z)+sin(t+n)*(.9-.66*rain)+sin(seconds*.41+n*.03)*flow*1.6;
   pos.z+=sin(n+.5*t)*1.6;
   pos=mod(pos-cameraPosition+.5*extent,extent)-.5*extent;
   float depth=length(pos);
   vec4 mv=viewMatrix*vec4(pos+cameraPosition,1.);
   opacity=(1.-smoothstep(12.,18.,depth))*smoothstep(1.1,3.3,depth)*(.42+seed.z*.55);
   vec2 tilt=(mat3(viewMatrix)*vec3(.13+.1*flow,-1.,.07)).xy;
   mv.xy+=position.xy*mix(.09,.028,rain)+tilt*position.y*rain*(.28+.36*seed.z);
   mv.xy+=(mat3(viewMatrix)*vec3(1.,.14,.04)).xy*position.y*sand*.32;
   gl_Position=projectionMatrix*mv;
   vUv=uv;
 }`,`
 void main(){
   float ribbon=1.-smoothstep(.0,.51,abs(vUv.x-.5));
   float bead=1.-smoothstep(.12,.5,length(vUv-.5));
   float a=rates.x*.52*ribbon*sin(3.14159*vUv.y)+(rates.z+rates.y+sand)*bead;
   vec3 tint=mix(vec3(.74,.85,.95),vec3(1.,.55,.16),smoothstep(.0,.25,rates.z));
   gl_FragColor=vec4(mix(tint,vec3(.94,.59,.26),sand)*dim,opacity*a);
 }`)
 // A small rolling grid conforming to the heightfield. Hits expand briefly at
 // the surface, while droplets in the air are independent of the grid.
 const radius=low?6:10,span=radius*2+1,count=span*span
 const circles=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
 circles.instanceCount=count
 const hits=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
 circles.setAttribute('hit',hits)
 const splashes=field('Rain impacts',circles,`
 attribute vec4 hit;
 void main(){
   float f=fract(seconds*1.75+hit.w);
   vec3 p=hit.xyz;
   p.xz+=position.xy*(.06+.34*f);
   opacity=rates.x*(1.-f)*(1.-smoothstep(6.,13.,length(cameraPosition-p)));
   vUv=uv;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,`
 void main(){
   float r=length(vUv-.5);
   float ring=1.-smoothstep(.01,.09,abs(r-.37));
   gl_FragColor=vec4(vec3(.72,.83,.94)*dim,ring*opacity*.58);
 }`)
 let lastX,lastZ
 function scatter(x,z){
   if(lastX===x&&lastZ===z)return
   lastX=x;lastZ=z
   const random=n=>{const a=Math.sin(n)*13458.357;return a-Math.floor(a)}
   let k=0
   for(let j=z-radius;j<=z+radius;j++)for(let i=x-radius;i<=x+radius;i++){
     const n=i*31.44+j*12.17
     const u=i+random(n),v=j+random(n+3)
     hits.setXYZW(k++,u,Math.max(0,height(u,v))+.026,v,random(n+9))
   }
   hits.needsUpdate=true
 }
 return (p,t,front,reduced)=>{
   const {rain,snow,ash,wind,night}=front
   const dt=Math.max(0,Math.min(.1,t-uniforms.seconds.value))
   const sand=front.sand||0
   uniforms.sand.value=sand
   uniforms.drift.value.x+=dt*(1.2+wind*3.8+sand*8)
   uniforms.drift.value.y+=dt*(-1.55+ash*3-18.45*Math.min(1,rain*3)+sand*1.35)
   uniforms.seconds.value=t
   uniforms.rates.value.set(rain,snow,ash)
   uniforms.flow.value=wind
   uniforms.dim.value=(1-.28*night)*(reduced?.6:1)
   veil.visible=rain+snow+ash+sand>.005
   splashes.visible=rain>.02&&p.y<12
   if(splashes.visible)scatter(Math.floor(p.x),Math.floor(p.z))
 }
}
