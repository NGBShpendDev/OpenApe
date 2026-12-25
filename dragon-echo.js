import * as T from 'three'

const {sin,cos,min,max,PI}=Math
const {smoothstep}=T.MathUtils
const tau=2*PI

// Three persistent draws at peak (seal, formation and linked apparition).
// No geometry, shader or material creation inside the simulation loop.
export function echoFx(scene,model,element,kind,reduced){
 const low=new URLSearchParams(location.search).get('low')==='1'
 const ice=kind==='ice',dark=kind==='dark'
 const tex=new T.TextureLoader().load('art/dragon/concord.jpg')
 tex.anisotropy=low?1:4
 const seal=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
   map:tex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   color:element.tint,side:T.DoubleSide
 }))
 seal.material.forceSinglePass=true
 seal.rotation.order='YXZ'
 const shape=model.getObjectByName(ice?'Fang':dark?'Hook':'Plume').geometry
 const {normal,position}=shape.attributes,colors=[]
 const tint=new T.Color(element.tint),core=new T.Color(element.core),shade=new T.Color(element.shade)
 const color=new T.Color()
 for(let i=0;i<position.count;i++){
   const edge=Math.abs(normal.getX(i)*.52+normal.getZ(i)*.86)
   const light=edge*.76+position.getY(i)*.64
   color.copy(shade).lerp(tint,smoothstep(light,.04,.76)).lerp(core,smoothstep(light,.77,1.19))
   colors.push(color.r,color.g,color.b)
 }
 shape.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const count=low?12:22
 const quills=new T.InstancedMesh(shape,new T.MeshBasicMaterial({
   vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide
 }),count)
 quills.material.forceSinglePass=true
 quills.frustumCulled=false
 quills.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const echo=new T.Mesh(model.getObjectByName('Echo').geometry,new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   uniforms:{tone:{value:tint},hot:{value:core},deep:{value:shade},strength:{value:0},phase:{value:0}},
   vertexShader:`
   varying vec3 n,v,pos;
   void main(){
     vec4 p=modelViewMatrix*vec4(position,1.);
     n=normalMatrix*normal;
     v=-p.xyz;
     pos=position;
     gl_Position=projectionMatrix*p;
   }`,
   fragmentShader:`
   varying vec3 n,v,pos;
   uniform vec3 tone,hot,deep;
   uniform float strength,phase;
   void main(){
     vec3 N=normalize(n);
     float rim=pow(1.-clamp(dot(N,normalize(v)),0.,1.),2.);
     float sheen=.48+.48*dot(N,normalize(vec3(.45,.78,.42)));
     float flare=smoothstep(.86,1.,cos(14.*pos.y+5.*pos.z-7.*phase));
     vec3 c=mix(deep*.38,tone,sheen*sheen)+hot*(1.6*rim+.24*flare);
     gl_FragColor=vec4(c,strength*min(1.,.81+rim+.18*flare));
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`
 }))
 const q=new T.Object3D(),heading=new T.Vector3(),side=new T.Vector3()
 scene.add(seal,quills,echo)
 function hide(){seal.visible=quills.visible=echo.visible=false}
 hide()
 function formation(at,yaw,u,second,basic){
   const calm=reduced(),travel=1-(1-u)**3
   const n=quills.count=calm?5:basic?count/2:count
   const weight=smoothstep(u,0,.16)*(1-smoothstep(u,.48,1))
   quills.visible=weight>0
   quills.material.opacity=weight*(calm?.38:.72)
   const size=basic?.46:1
   for(let i=0;i<n;i++){
     const a=i*tau/n,side=i%2?1:-1,j=Math.floor(i/2)/(n/2)
     let angle=a+yaw,r=1,h=0,tilt=0,roll=0,length=1.5+.45*sin(7*i)
     if(ice){
       // Palace closes like a crown. Avalanche falls point first.
       r=second?2.5-.48*travel:.8+1.7*j
       tilt=second?.39-.68*travel:PI+.36-.18*travel
       h=second?-.18:max(.24,5-6*travel)+length
       length*=second?1.35:.86
     }else if(dark){
       angle+=calm?0:(second?1:-1)*travel*2.8
       r=second?.44+2.2*travel:3.1-2.85*travel
       h=.52+(second?j:1-j)*2.15
       tilt=second?-.81:1.28
       roll=side*1.45
     }else if(second){
       // Two banks of flight feathers spread away from the center.
       angle=yaw+side*PI/2
       r=.25+2.55*j*travel
       h=.45+j*j*1.84*travel
       tilt=.23+j*.96
       roll=-1.45
       length*=.68+.55*j
     }else{
       angle+=calm?0:travel*1.4
       r=.47+travel*1.83
       tilt=1.21-.94*travel
       h=.15+.34*j
       roll=-.9
       length*=1.42
     }
     q.position.set(at.x+size*r*sin(angle),at.y+size*h,at.z+size*r*cos(angle))
     q.rotation.set(tilt,angle,roll,'YXZ')
     const s=length*size*(.44+.56*weight)
     q.scale.set(s*(ice?.85:.47),s,s*.55)
     q.updateMatrix();quills.setMatrixAt(i,q.matrix)
   }
   quills.instanceMatrix.needsUpdate=true
 }
 function cast(castState,t,mouth,end,player){
   const {at,variant,contact,start,linked,e}=castState
   const age=t-start,after=age-contact,calm=reduced(),second=variant===19
   const u=min(1,age/contact),fade=1-smoothstep(after,.15,.61)
   const yaw=Math.atan2(end.x-mouth.x,end.z-mouth.z)
   seal.visible=true
   seal.position.copy(at);seal.position.y+=.16
   seal.rotation.set(-PI/2,yaw+(calm?0:(second?1:-1)*u*.65),0,'YXZ')
   seal.scale.setScalar((second?6.8:5.8)*(.51+.49*smoothstep(u,0,.72)+.25*(1-fade)))
   seal.material.opacity=smoothstep(u,0,.28)*fade*(calm?.54:1.25)
   echo.visible=linked&&u>.21&&fade>0
   if(echo.visible){
     // Frame the apparition on the unoccupied shoulder of the attack.
     // Lock its side once, so crossing the aim line cannot flip it mid-cast.
     heading.subVectors(player,at);heading.y=0
     if(heading.lengthSq()<.01){heading.subVectors(mouth,end);heading.y=0}
     heading.normalize()
     side.set(heading.z,0,-heading.x)
     const flank=castState.flank??=((mouth.x-at.x)*side.x+(mouth.z-at.z)*side.z>0?-1:1)
     // Broad wings, horns and tentacles extend past the collision cylinder.
     const extra=e.id==='rimewing'?2.05:e.id==='sporeheart'?1.3:e.id==='pyreking'?.85:0
     const clearance=min(5.9,2.7+.39*e.h)+extra
     const lunge=calm?0:smoothstep(u,.63,1)
     echo.position.copy(at).addScaledVector(side,flank*(clearance+.59*(1-lunge))).addScaledVector(heading,-.76+.33*lunge)
     echo.position.y+=min(4.4,1.8+e.h*.34)+(calm?0:.92*(1-lunge)-.65*(1-fade))
     echo.rotation.set(.12+.3*lunge,Math.atan2(heading.x,heading.z)-flank*1.06,second?-.12:.12,'YXZ')
     echo.scale.setScalar((calm?1.65:2.46)*(.63+.37*u))
     echo.material.uniforms.strength.value=smoothstep(u,.21,.58)*fade*(calm?.56:1)
     echo.material.uniforms.phase.value=calm?0:age
   }
   if(after>=0)formation(at,yaw,min(1,after/.62),second,false)
   else quills.visible=false
 }
 function idle(time,point,burstAt,radius){
   hide()
   const age=time-burstAt
   if(age>=0&&age<.42&&radius>0)formation(point,0,age/.42,false,true)
 }
 return {cast,hide,idle}
}
