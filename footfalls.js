import * as T from 'three'
import {weights} from './biomes.js'
import {villageAt} from './depths.js'
import {relief} from './art/world/detail.js'

// Bursts stay at the point of impact. A bounded instanced buffer stores
// origins and takeoff velocities, and the GPU integrates the short arcs.
export function footfalls(scene){
  const low=new URLSearchParams(globalThis.location?.search).get('low')==='1'
  const count=low?64:128,geometry=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
  geometry.instanceCount=count
  const batch=name=>{
    const a=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
    a.setUsage(T.DynamicDrawUsage)
    geometry.setAttribute(name,a)
    return a
  }
  const origin=batch('origin'),launch=batch('launch'),style=batch('style')
  const now={value:0},day={value:1}
  const mat=new T.ShaderMaterial({
    uniforms:{now,day,grit:{value:relief()}},transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 origin,launch,style;
      uniform float now,day;
      varying vec4 tint;
      varying vec2 local;
      varying float mist;
      void main(){
        float t=now-origin.w;
        float u=t/max(.001,launch.w);
        if(launch.w<=0.||u<0.||u>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
        mist=step(style.w,0.);
        float radius=abs(style.w);
        vec3 v=launch.xyz;
        vec3 world=origin.xyz+v*t*(1.-.48*mist*u);
        world.y-=mix(7.6,0.,mist)*t*t;
        vec4 eye=viewMatrix*vec4(world,1.);
        vec2 motion=(mat3(viewMatrix)*(v-vec3(0.,15.2*t,0.))).xy;
        vec2 axis=normalize(motion+vec2(.0001));
        vec2 span=mix(vec2(.67,1.2+.32*length(motion)),vec2(1.32,.86)*(.4+1.8*u),mist);
        eye.xy+=mat2(axis.y,-axis.x,axis)*position.xy*span*radius;
        gl_Position=projectionMatrix*eye;
        local=uv-.5;
        float alpha=(1.-smoothstep(.09,1.,u))*smoothstep(0.,.08,u);
        tint=vec4(style.rgb*day,alpha*smoothstep(.45,1.4,-eye.z));
      }`,
    fragmentShader:`
      varying vec4 tint;
      varying vec2 local;
      varying float mist;
      uniform sampler2D grit;
      void main(){
        float grain=texture2D(grit,local*.52).r;
        float a=1.-smoothstep(.10,.5,length(local));
        float cloud=a*max(0.,grain-.22)*.71;
        gl_FragColor=vec4(tint.rgb,tint.a*mix(a,cloud,mist));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(geometry,mat)
  mesh.name='Windblown silt and spray';mesh.frustumCulled=false;mesh.visible=false
  scene.add(mesh)
  let cursor=0,until=0,previousRoll=0,fallSpeed=0,trail=0
  const tint=new T.Color(),rnd=Math.random
  function tick(p,t,dx,dz,vertical,air,roll,step,active){
    const length=Math.hypot(dx,dz)
    const land=!air&&fallSpeed>4.5,begin=roll>previousRoll,exit=roll<=.21&&previousRoll>.21
    fallSpeed=air&&active?Math.max(fallSpeed,-vertical):0
    previousRoll=roll
    trail=roll?trail+length:0
    now.value=t;day.value=1-.58*(scene.userData.night||0)
    mesh.visible=active&&t<until
    if(!active||air||!(land||begin||exit||step||trail>.74))return
    trail=0
    const water=p.y<.01,wet=water||(scene.userData.wetness||0)>.57
    const [ash,snow]=weights(p.x,p.z)
    const big=land||begin||exit
    if(!wet&&!big&&villageAt(p.x,p.z)>=0)return
    tint.setHex(wet?0xa2c6cc:snow>.45?0xdaf3ff:ash>.4?0xf2994d:0xcaa370)
    const n=(big?30:roll?11:7)*(low?.56:1),force=big?1:roll?.72:.42
    for(let i=0;i<n;i++){
      const index=cursor++%count,cloud=i%5===0
      const a=rnd()*Math.PI*2,rx=Math.sin(a),rz=Math.cos(a)
      const lateral=force*(.6+2.1*rnd()),push=land?0:1.2/Math.max(.0001,length)
      const up=(wet?1.35:1)*force*(.65+2.3*rnd())
      const k=cloud?.53:1
      origin.setXYZW(index,p.x+.19*rx,Math.max(.03,p.y)+.09,p.z+.19*rz,t)
      launch.setXYZW(index,(rx*lateral-dx*push)*k,cloud?.5*force:up,(rz*lateral-dz*push)*k,cloud?.57:up/7.6+.04)
      const gain=cloud?1.1:wet?.95+2.3*rnd():.22+1.15*rnd()
      style.setXYZW(index,tint.r*gain,tint.g*gain,tint.b*gain,cloud?-.65*force:.023+.043*rnd())
    }
    origin.needsUpdate=launch.needsUpdate=style.needsUpdate=true
    mesh.visible=true;until=t+.65
  }
  return tick
}
