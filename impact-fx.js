// One bounded batch for all impact plumes, branching arcs and ballistic
// embers. World positions are simulated in metres, only the volume slices
// face the camera. Texture cells are sampled in display space.
import * as T from 'three'
import {height} from './world.js'
const {sin,cos,min,max,PI}=Math
const fire=0,ice=1,mist=2,arc=3,spark=4
const vertexShader=`
attribute vec4 phase;
varying vec4 life;
varying vec2 q;
varying vec3 tint;
void main(){
  life=phase;
  tint=instanceColor;
  q=uv;
  vec4 center=modelViewMatrix*instanceMatrix[3];
  vec2 size=vec2(instanceMatrix[0].x,instanceMatrix[1].y);
  float a=phase.w;
  center.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*(position.xy*size);
  gl_Position=projectionMatrix*center;
}`
const fragmentShader=`
uniform sampler2D atlas;
varying vec4 life;
varying vec2 q;
varying vec3 tint;
void main(){
  float kind=life.x,age=life.y,opacity=life.z;
  vec2 st=q;
  vec3 rgb;
  float alpha;
  if(kind>3.5){
    float r=length((q-.5)*2.);
    rgb=mix(tint,vec3(1.,.94,.65),.8*exp(-23.*r*r));
    alpha=1.-smoothstep(.12,1.,r);
  }else{
    vec2 offset=vec2(mod(kind,2.),1.-floor(kind*.5));
    if(kind<.5){
      // Upward convection and erosion. Advance the fine eddies separately
      // from the larger flame column so the hot core stays near its source.
      float swirl=texture2D(atlas,vec2(.04,.055)+.38*vec2(st.x,fract(st.y*.71-age*.54))).r;
      st.x+=st.y*(.108*(swirl-.2)+.031*sin(14.*st.y-10.*age));
      st.y-=.053*age*st.y;
    }
    vec2 safe=clamp(st,.008,.992);
    rgb=texture2D(atlas,.5*(safe+offset)).rgb;
    float lum=max(rgb.r,max(rgb.g,rgb.b));
    float edge=1.-smoothstep(.43,.495,max(abs(st.x-.5),abs(st.y-.5)));
    // Recover unassociated colour from the black-backed source. Use
    // partial transmission instead of adding white over the whole target.
    alpha=edge*smoothstep(.05,.66,lum);
    rgb=rgb*tint/max(.24,lum);
    if(kind<.5){
      rgb*=vec3(1.21,1.03,.86);
      alpha*=smoothstep(.0,.29,lum-.44*age*age);
    }
    if(kind==2.)alpha=edge*min(1.,lum*1.45);
  }
  gl_FragColor=vec4(rgb,alpha*opacity);
}`

// The loaded Meshy glacier and inferno have no UVs. Project fine cracks
// and flowing heat in object space so the detail stays attached in flight.
export function elementalSurface(atlas,frozen){
 return new T.ShaderMaterial({
   transparent:true,depthWrite:false,toneMapped:false,
   defines:{FROST:Number(frozen)},
   uniforms:{atlas:{value:atlas},time:{value:0},fade:{value:1}},
   vertexShader:`
    varying vec3 local,n,eye;
    void main(){
      local=position;
      vec4 pos=vec4(position,1.);
      vec3 norm=normal;
      #ifdef USE_INSTANCING
        mat3 basis=mat3(instanceMatrix);
        vec3 s=vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
        norm=basis*(normal/max(s,vec3(.00001)));
        pos=instanceMatrix*pos;
      #endif
      vec4 view=modelViewMatrix*pos;
      n=normalMatrix*norm;
      eye=-view.xyz;
      gl_Position=projectionMatrix*view;
    }`,
   fragmentShader:`
    uniform sampler2D atlas;
    uniform float time,fade;
    varying vec3 local,n,eye;
    void main(){
      vec3 N=normalize(n),V=normalize(eye);
      float edge=pow(1.-clamp(dot(N,V),0.,1.),2.);
      vec2 uv=vec2(local.x+local.z*.65,local.y+local.z*.24);
      #if FROST
        float light=dot(N,normalize(vec3(-.45,.76,.64)))*.5+.5;
        float gleam=pow(max(0.,dot(reflect(-V,N),normalize(vec3(.48,.55,.68)))),18.);
        float cracks=texture2D(atlas,vec2(.5,0.)+.494*fract(uv*vec2(1.85,.91)+.47)).r;
        vec3 col=mix(vec3(.035,.22,.42),vec3(.33,.85,1.),light*light);
        col+=vec3(.64,.87,1.)*(.66*edge+.78*cracks+.64*gleam);
        gl_FragColor=vec4(col,fade*min(.99,.63+.47*edge+.21*cracks));
      #else
        vec2 flow=vec2(local.z*1.4-time*1.8,local.y+local.x*.5);
        vec3 flame=texture2D(atlas,vec2(.07,.55)+.38*fract(flow+.5)).rgb;
        float heat=clamp(.44*flame.r+.44*flame.g+.52*(local.z+.5)-edge*.32,0.,1.);
        vec3 col=mix(vec3(.97,.135,.014),vec3(1.,.83,.22),smoothstep(.04,.76,heat));
        gl_FragColor=vec4(col+vec3(.25,.18,.69)*smoothstep(.6,.94,heat),fade*(.62+.38*heat));
      #endif
    }`
 })
}

export function createImpacts(scene,low,reduced){
 const atlas=new T.TextureLoader().load('art/impact-atlas.webp')
 const capacity=low?48:96
 const geometry=new T.PlaneGeometry(1,1)
 const phase=new T.InstancedBufferAttribute(new Float32Array(4*capacity),4).setUsage(T.DynamicDrawUsage)
 geometry.setAttribute('phase',phase)
 const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{atlas:{value:atlas}},
   transparent:true,depthWrite:false,toneMapped:false})
 const mesh=new T.InstancedMesh(geometry,material,capacity)
 mesh.name='Elemental impacts'
 mesh.frustumCulled=false
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.visible=false
 mesh.renderOrder=2
 scene.add(mesh)
 const matrix=new T.Matrix4(),color=new T.Color()
 const pool=Array.from({length:capacity},()=>({end:0}))
 let cursor=0,clock=0
 function puff(kind,at,width,h,life,hex,opacity,x=0,y=0,z=0,angle=0,delay=0){
   const item=pool[cursor]
   cursor=(cursor+1)%capacity
   Object.assign(item,{kind,width,h,life,hex,opacity,x:at.x+x,y:at.y+y,z:at.z+z,
     vx:0,vy:0,vz:0,angle,start:clock+delay,end:clock+delay+life})
   return item
 }
 function burst(kind,at,radius,boost=false){
   if(!atlas.image)return
   const calm=reduced(),count=calm?1:low?4:7
   const size=min(5.6,max(1.6,radius*.81))*(calm?.75:1)
   const strength=calm?.56:1
   const base=max(.06,height(at.x,at.z))
   if(kind==='fire'){
     for(let i=0;i<count;i++){
       const a=i*2.4+clock,r=i?size*(.36+.11*(i%3)):0
       const x=r*cos(a),z=r*sin(a),h=size*(i?.54+.42*sin(i*7)**2:1.14)
       const ground=max(.06,height(at.x+x,at.z+z))
       const flame=puff(fire,at,h*1.08,h,boost?.89:.71,0xffffff,.98*strength,
         x,ground-at.y+.32*h,z,.22*sin(a),.024*i)
       flame.vy=h*.29
       flame.vx=.33*x;flame.vz=.33*z
       if(!calm&&i%2===1){
         const smoke=puff(mist,at,h*1.23,h,1.13,0x694239,.64,x,ground-at.y+.51*h,z,a,.16)
         smoke.vy=h*.76;smoke.vx=x*.26
       }
     }
     if(!calm)for(let i=0;i<(low?9:22);i++){
       const a=i*2.4,r=size*(.31+.65*sin(i*8)**2)
       const ember=puff(spark,at,.048+.033*(i%3),.19+.09*(i%4),.6+.12*(i%4),0xff6921,1,0,base-at.y+.45,0,.49*sin(a),i%4*.025)
       ember.vx=r*cos(a);ember.vz=r*sin(a);ember.vy=3.1+1.15*(i%5)
     }
   }else if(kind==='ice'||kind==='shatter'||kind==='water'){
     const wet=kind==='water'
     const spray=puff(ice,at,size*1.45,size*(wet?.75:1.45),wet?.48:.61,
       wet?0x63eaff:0xdafaff,.91*strength,0,0,0,wet?0:clock)
     spray.vy=.48
     for(let i=0;i<count;i++){
       const a=i*2.4,r=size*.45
       const fog=puff(mist,at,size*.96,size*.61,.87,wet?0x6fe1ed:0xbbebff,.72*strength,
         r*sin(a),base-at.y+.37,r*cos(a),a,.043*i)
       fog.vx=r*sin(a);fog.vz=r*cos(a);fog.vy=.67
     }
   }else{
     const dust=kind==='dust'||kind==='wind'
     const tint=({wind:0xb4dfff,dust:0xe7bb86,ward:0x79ffd4,soul:0xdb82ff,storm:0xc1efff,sun:0xffb246})[kind]
     const flash=puff(dust?mist:arc,at,size*1.5,size*(dust?.67:1.5),dust?.57:.37,tint,.96*strength,0,0,0,dust?0:clock)
     flash.vy=dust?1.4:0
   }
 }
 function tick(dt){
   clock+=dt
   let count=0
   for(const p of pool){
     if(p.end<=clock||p.start>clock)continue
     const t=clock-p.start,u=t/p.life,v=1-(1-u)**3
     const scale=p.kind===spark?1-u*u:p.kind===fire?.46+.62*sin(PI*u**.69):.35+.93*v
     const y=p.y+t*p.vy-(p.kind===spark?5.9*t*t:0)
     matrix.makeScale(scale*p.width,scale*p.h,1).setPosition(p.x+t*p.vx,y,p.z+t*p.vz)
     mesh.setMatrixAt(count,matrix)
     mesh.setColorAt(count,color.setHex(p.hex,T.SRGBColorSpace).convertLinearToSRGB())
     phase.setXYZW(count,p.kind,u,p.opacity*(1-T.MathUtils.smoothstep(u,.39,1)),p.angle)
     count++
   }
   mesh.count=count;mesh.visible=count>0
   if(count)phase.needsUpdate=mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
 }
 function clear(){
   for(const p of pool)p.end=0
   clock=cursor=0
   mesh.visible=false;mesh.count=0
 }
 return {atlas,burst,tick,clear}
}
