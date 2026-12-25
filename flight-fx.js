import {bolt} from './dragon-fx.js'
import {pressureFx} from './flight-pressure.js'
import * as T from 'three'
import {glow} from './scene.js'
const {sin,cos,min,max,PI}=Math
const v=()=>new T.Vector3()
const {smoothstep}=T.MathUtils

// Sample the actual wingtip positions in world space. Old samples stay behind
// through turns and the ribbon tapers at both ends.
export function wake(parent,element,count=34){
 const trail=Array.from({length:count},v),positions=new T.BufferAttribute(new Float32Array(count*6),3)
 const geometry=new T.PlaneGeometry(1,1,1,count-1)
 geometry.setAttribute('position',positions)
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
   uniforms:{intensity:{value:0},heat:{value:0},tint:{value:new T.Color(element.tint)}},
   vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 q;uniform float intensity,heat;uniform vec3 tint;
    void main(){
      float t=1.-q.y;
      float fade=smoothstep(0.,.05,t)*pow(q.y,1.7)*pow(1.-abs(q.x*2.-1.),2.);
      vec3 c=mix(vec3(.31,.83,1.),tint+vec3(.14),heat);
      gl_FragColor=vec4(c,intensity*fade);
    }`
 })
 const strip=new T.Mesh(geometry,mat)
 strip.frustumCulled=false;parent.add(strip)
 const side=v(),dir=v()
 let elapsed=0,live=false
 return (point,dt,strength,heat,width=1)=>{
   strip.visible=strength>.01
   if(!strip.visible){live=false;return}
   if(!live||trail[0].distanceToSquared(point)>20)for(const q of trail)q.copy(point)
   live=true
   elapsed+=dt
   while(elapsed>=.016){
     elapsed-=.016
     for(let i=count-1;i>0;i--)trail[i].copy(trail[i-1])
   }
   trail[0].copy(point)
   mat.uniforms.intensity.value=strength;mat.uniforms.heat.value=heat
   for(let i=0;i<count;i++){
     const p=trail[i],f=i/count
     dir.subVectors(trail[max(0,i-1)],trail[min(i+1,count-1)]).normalize()
     side.set(-dir.z,.47,dir.x).normalize().multiplyScalar((.042+.21*f)*width)
     positions.setXYZ(i*2,p.x+side.x,p.y+side.y+.45*f*f*width,p.z+side.z)
     positions.setXYZ(i*2+1,p.x-side.x,p.y-side.y+.45*f*f*width,p.z-side.z)
   }
   positions.needsUpdate=true
 }
}

// Sparse, world-anchored sunlit vapour. A single instanced draw with a
// feathered procedural density field fades near the camera and at the edges.
function mist(parent,low){
 const geometry=new T.PlaneGeometry(1,1)
 const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,
   uniforms:{level:{value:0},clock:{value:0},sky:{value:new T.Color()}},
   vertexShader:`varying vec2 q; varying float opacity,seed;
    uniform float level,clock;
    void main(){
      q=uv;seed=instanceMatrix[3].x;
      vec3 center=instanceMatrix[3].xyz;
      center.x+=7.*sin(seed+.095*clock);
      vec4 mv=modelViewMatrix*vec4(center,1.);
      float range=length(mv.xyz);
      opacity=level*smoothstep(12.,37.,range)*(1.-smoothstep(85.,179.,range));
      mv.xy+=position.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y);
      gl_Position=projectionMatrix*mv;
    }`,
   fragmentShader:`varying vec2 q;varying float opacity,seed;uniform float clock;uniform vec3 sky;
    float hash(vec2 p){return fract(sin(dot(p,vec2(12.34,77.59)))*43758.54);}
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    void main(){
      if(opacity<.005)discard;
      vec2 p=q*vec2(6.,3.)+seed+vec2(.04*clock,0.);
      float n=noise(p)*.51+noise(p*2.4)*.28+noise(p*5.4)*.14+noise(p*12.)*.07;
      float shape=1.-length(q*2.-1.);
      float a=smoothstep(.31,.95,shape*.68+n*.82-.18);
      vec3 color=mix(sky*.84,vec3(1.28,1.09,.87),smoothstep(.17,.97,q.y+n*.19));
      gl_FragColor=vec4(color,a*opacity*.41);
    }`
 })
 const mesh=new T.InstancedMesh(geometry,material,low?130:240)
 mesh.frustumCulled=false;mesh.renderOrder=-5
 const m=new T.Matrix4()
 let seed=352
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<mesh.count;i++){
   const theta=i*2.39996,r=410*Math.sqrt(random())
   m.makeScale(44+random()*69,9+random()*16,1)
   m.setPosition(cos(theta)*r,25+random()*28,sin(theta)*r)
   mesh.setMatrixAt(i,m)
 }
 parent.add(mesh)
 return (t,level,sky)=>{
   mesh.visible=level>.01
   material.uniforms.clock.value=t;material.uniforms.level.value=level;material.uniforms.sky.value.copy(sky)
 }
}

function slipstream(parent,low){
 const n=low?40:95,points=new T.BufferAttribute(new Float32Array(n*6),3)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',points)
 const streaks=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xc8f1ff,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 streaks.frustumCulled=false;parent.add(streaks)
 const wrap=x=>x-36*Math.floor(x/36+.5)
 return (p,velocity,f,intensity)=>{
   streaks.visible=intensity>.01
   if(!streaks.visible)return
   streaks.position.copy(p);streaks.material.opacity=.26*intensity
   for(let i=0;i<n;i++){
     const x=wrap(23.79*i-p.x),z=wrap(17.26*i-p.z),y=wrap(154.97*i-p.y)
     points.setXYZ(i*2,x,y,z)
     points.setXYZ(i*2+1,x+velocity.x*.043,y+f.vertical*.043,z+velocity.z*.043)
   }
   points.needsUpdate=true
 }
}

export function flightFx(scene,dragon,low){
 const group=new T.Group();scene.add(group)
 const pressure=pressureFx(group,dragon,low)
 const left=wake(group,dragon.element),right=wake(group,dragon.element),vapor=mist(group,low),streaks=slipstream(group,low)
 const tip=v(),ball=new T.Group()
 const {element,breath}=dragon
 const core=bolt(breath,element,1.52)
 ball.add(core,glow(element.tint,3.8),glow(element.core,1.9))
 const forward=new T.Vector3(0,0,1)
 const sparks=Array.from({length:8},(_,i)=>{
   const s=glow(i%2?element.tint:element.core,1.7-i*.13)
   ball.add(s);return s
 })
 scene.add(ball)
 group.visible=ball.visible=false
 return {
   hide(){
     group.visible=ball.visible=false;scene.userData.flightHeight=0
     left(tip,0,0,0);right(tip,0,0,0)
     pressure.clear()
   },
   projectile(at,dir,t){
     ball.visible=!!at
     if(!at)return
     core.quaternion.setFromUnitVectors(forward,dir);core.rotateZ(t*14)
     ball.position.copy(at);ball.scale.setScalar(1+.11*sin(38*t))
     sparks.forEach((o,i)=>{
       o.position.copy(dir).multiplyScalar(-.39*(i+1))
       o.position.y+=.026*i*sin(24*t+i);o.position.x+=.031*i*cos(28*t+i)
     })
   },
   tick(dt,t,f,p,velocity,reduced){
     group.visible=true
     pressure(dt,t,f,p,velocity,reduced)
     scene.userData.flightHeight=f.alt
     const intensity=Math.min(1,smoothstep(f.speed,10,31)*f.air+.42*f.flare+.36*Math.abs(f.roll))*(reduced?.26:1)
     const heat=max(f.dive,f.boost)
     for(const s of [1,-1]){
       dragon.tip(s,tip)
       const outer=Math.max(0,s*f.roll)
       ;(s===1?left:right)(tip,dt,intensity*(.78+.42*outer),Math.min(1,heat+outer),1+.34*outer)
     }
     vapor(t,smoothstep(f.alt,6,29),scene.fog.color)
     streaks(p,velocity,f,reduced?0:heat*smoothstep(f.speed,17,35))
   }
 }
}
