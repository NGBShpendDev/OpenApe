// Each shot is oriented along local +Z. The same sculptures also fly from the
// staff and the mounted dragon. Spell projectiles own disposable geometry.
import * as T from 'three'
import {glow} from './scene.js'
const {sin,cos,PI,max,min}=Math
const {smoothstep}=T.MathUtils
const front=new T.Vector3(0,0,1)

export function bolt(forms,element,size=1){
 const geo=forms.getObjectByName(element.shape).geometry.clone()
 const ice=element.shape==='glacier',dark=element.shape==='eclipse'
 if(ice)geo.rotateX(PI/2)
 const {position,normal}=geo.attributes
 const a=new T.Color(element.shade),b=new T.Color(element.tint),c=new T.Color(element.core)
 const color=new T.Color(),colors=[]
 for(let i=0;i<position.count;i++){
   const z=position.getZ(i)+.5
   const ridge=Math.abs(normal.getX(i)*.63+normal.getY(i)*.44+normal.getZ(i)*.64)
   const f=ice?.74*z+.41*ridge:dark?1-ridge:.56*z+.7*ridge
   color.copy(a).lerp(b,smoothstep(f,.04,.62)).lerp(c,smoothstep(f,.56,1.06))
   colors.push(color.r,color.g,color.b)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide}))
 if(ice)mesh.scale.set(1.4,1.4,2.1)
 if(!ice&&!dark)mesh.scale.set(1.65,1,1.55)
 mesh.scale.multiplyScalar(size)
 return mesh
}

export function dragonBreath(scene,forms,element,reduced){
 const root=new T.Group(),tip=bolt(forms,element),dir=new T.Vector3()
 const low=new URLSearchParams(location.search).get('low')==='1'
 const ice=element.id==='ice',dark=element.id==='dark'
 const color=new T.Color(element.tint),core=new T.Color(element.core)
 const flash=glow(element.tint,3),charge=glow(element.core,1)
 flash.material.toneMapped=charge.material.toneMapped=false
 const corona=glow(element.tint,1.2)
 corona.material.toneMapped=false
 const flow=new T.Mesh(new T.CylinderGeometry(1,1,1,low?13:25,low?24:56, true)
   .rotateX(PI/2).translate(0,0,.5),new T.ShaderMaterial({
   transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,toneMapped:false,
   uniforms:{hot:{value:core},cold:{value:color},shade:{value:new T.Color(element.shade)},t:{value:0},power:{value:0}},
   defines:{ICE:ice?1:0,DARK:dark?1:0},
   vertexShader:`varying vec2 v;uniform float t;
    void main(){
      v=uv;
      float z=position.z;
      float a=uv.x*6.283185;
      float twist=a*3.+z*18.-t*26.;
      float r=(.054+.34*z)*(.84+.17*sin(twist)+.10*sin(5.*a+45.*z-48.*t));
      #if ICE
        r*=.58+.12*cos(6.*a+12.*z);
      #elif DARK
        r*=1.+.32*sin(3.*a+25.*z-t*19.);
      #else
        r*=1.+.24*sin(12.*z-27.*t+sin(twist));
      #endif
      vec3 p=position;
      p.xy*=r;
      p.xy+=.094*sin(z*3.14159)*vec2(cos(z*9.-19.*t),sin(z*13.-22.*t));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
   fragmentShader:`varying vec2 v;uniform float t,power;uniform vec3 hot,cold,shade;
    void main(){
      float a=v.x*6.283185, u=v.y;
      float f=sin(a*4.+u*33.-t*42.+1.5*sin(a*3.-u*18.+t*23.));
      f=.52+.30*f+.15*sin(8.*a+u*90.-t*78.);
      float ribbon=sin(2.*a+35.*u-27.*t);
      #if ICE
        f=smoothstep(.24,.69,f)*.72+.28*step(.6,cos(6.*a+12.*u));
      #elif DARK
        f=.32*f+.68*pow(.5+.5*ribbon,3.);
      #else
        f+=.14*sin(14.*a+85.*u-92.*t+4.*ribbon);
      #endif
      vec3 tint=mix(shade,cold,smoothstep(.12,.56,f));
      tint=mix(tint,hot,smoothstep(.53,.88,f));
      float alpha=.24+.74*smoothstep(.09,.8,f);
      tint+=hot*.47*pow(.5+.5*ribbon,10.);
      #if DARK
        tint=mix(shade*.36,tint,smoothstep(.29,.82,f));
        alpha=.81;
      #endif
      gl_FragColor=vec4(tint,alpha*power);
      #include <colorspace_fragment>
    }`
 }))
 // The blast travels with the leading edge, then expands from the hit.
 const count=low?24:58
 const debris=ice?new T.OctahedronGeometry(1):new T.IcosahedronGeometry(1)
 const spray=new T.InstancedMesh(debris,new T.MeshBasicMaterial({toneMapped:false}),count)
 const arcs=new T.InstancedMesh(tip.geometry,tip.material,low?4:8)
 const pivot=new T.Object3D()
 for(const mesh of [arcs,spray]){
   mesh.frustumCulled=false
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 }
 for(let i=0;i<count;i++)spray.setColorAt(i,i%3===0?core:color)
 const wave=new T.Mesh(new T.RingGeometry(.94,1,56),new T.MeshBasicMaterial({
   side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,color,blending:T.AdditiveBlending
 }))
 root.add(tip,flow,flash,charge,corona,spray,arcs,wave)
 root.visible=false
 scene.add(root)
 function draw(origin,end,h){
   const head=smoothstep(h,.13,.54),tail=smoothstep(h,.54,.89)
   const hit=smoothstep(h,.536,.93),power=1-smoothstep(h,.57,.89)
   const speed=reduced()?.38:1
   dir.subVectors(end,origin)
   const inset=min(.17,dir.length()*.05),length=dir.length()+inset
   root.visible=true;root.position.copy(origin).addScaledVector(dir.normalize(),-inset)
   root.quaternion.setFromUnitVectors(front,dir.normalize())
   const z=head*length,span=(head-tail)*length
   charge.scale.setScalar((.78+.81*sin(PI*min(1,h/.47)))*power)
   charge.position.z=corona.position.z=inset*.5
   corona.scale.setScalar((2+.24*sin(h*48))*power)
   corona.material.opacity=reduced()?.42:.8
   flash.position.z=tip.position.z=z
   flash.scale.setScalar(head*(2.8+5*sin(PI*hit)))
   flash.material.opacity=power*(reduced()?.42:.85)
   tip.visible=h>.13
   tip.rotation.z=h*18*speed
   tip.scale.setScalar(head*power*(dark?1.55:.91))
   if(!dark)tip.scale.z*=2
   flow.position.z=tail*length
   flow.scale.z=span
   flow.visible=span>.03
   flow.material.uniforms.t.value=h*speed
   flow.material.uniforms.power.value=power
   for(let i=0;i<arcs.count;i++){
     const u=(i/arcs.count+h*1.7)%1,a=i*2.4+h*13*speed
     const r=dark?0:.24*u
     pivot.position.set(cos(a)*r,sin(a)*r,tail*length+u*span)
     pivot.rotation.set(0,0,a)
     pivot.scale.setScalar((dark?.26+u*.68:.15+u*.29)*power*head)
     if(!dark)pivot.scale.z*=ice?3.5:2.4
     pivot.updateMatrix();arcs.setMatrixAt(i,pivot.matrix)
   }
   arcs.instanceMatrix.needsUpdate=true
   for(let i=0;i<count;i++){
     const a=i*2.4+h*speed*5,u=(i*.427+h*(1.7+.24*sin(i)))%1
     const burst=hit>0&&i%3!==0
     const r=burst?(1-(1-hit)**3)*(.74+i%7*.28):(.06+.69*u)*sin(u*PI)*(.84+.32*cos(i))
     pivot.position.set(cos(a)*r,sin(a)*r,burst?length+sin(i*7)*hit*2:tail*length+span*u)
     pivot.rotation.set(burst?-sin(a)*1.45:0,burst?cos(a)*1.45:0,a)
     const k=(.015+.009*(i%4))*head*(burst?1-hit:power)
     pivot.scale.set(k,k,k*(ice?7:3.6))
     pivot.updateMatrix();spray.setMatrixAt(i,pivot.matrix)
   }
   spray.instanceMatrix.needsUpdate=true
   wave.visible=hit>0
   wave.position.z=length-.2
   wave.scale.setScalar(2.45*Math.sqrt(hit))
   wave.material.opacity=(1-hit)*.87
 }
 return {draw,hide(){root.visible=false}}
}
