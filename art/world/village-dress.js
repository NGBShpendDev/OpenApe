import * as T from 'three'

// Camera-facing quads share one draw for the entire street. Keep the smoke's
// normal blending independent of the additive lantern halos.
function sprites(parent,data,smoke){
  const clock={value:0}
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry())
  g.instanceCount=data.length
  g.setAttribute('centre',new T.InstancedBufferAttribute(new Float32Array(data.flatMap(o=>o.slice(0,4))),4))
  g.setAttribute('tint',new T.InstancedBufferAttribute(new Float32Array(data.flatMap(o=>o.slice(4))),3))
  const m=new T.ShaderMaterial({
    uniforms:{time:clock},transparent:true,depthWrite:false,
    blending:smoke?T.NormalBlending:T.AdditiveBlending,
    defines:smoke?{SMOKE:1}:{},
    vertexShader:`
      uniform float time;
      attribute vec4 centre;
      attribute vec3 tint;
      varying vec2 offset;
      varying vec4 shade;
      void main(){
        vec3 p=centre.xyz;
        float size=centre.w;
        offset=position.xy;
        #ifdef SMOKE
          float t=fract(time*.22+tint.r);
          size*=1.+3.3*t;
          p+=vec3(t*t*2.44+sin(tint.r*29.+time*2.)*t*.29,t*4.7,t*t*.62);
          shade=vec4(.28,.25,.22,.48*(1.-t));
        #else
          shade=vec4(tint,.68+.08*sin(time*5.+p.x)+.069*cos(time*11.+p.z));
        #endif
        vec4 mv=modelViewMatrix*vec4(p,1.);
        shade.a*=smoothstep(.35,2.,-mv.z)*(1.-smoothstep(32.,55.,-mv.z));
        mv.xy+=offset*size;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec2 offset;
      varying vec4 shade;
      void main(){
        float d=dot(offset,offset);
        #ifdef SMOKE
          float a=exp(-16.*d)*(1.-smoothstep(.15,.25,d));
        #else
          float a=.31*exp(-23.*d)+.76*exp(-176.*d);
        #endif
        gl_FragColor=vec4(shade.rgb,shade.a*a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(g,m)
  mesh.frustumCulled=false
  parent.add(mesh)
  return t=>clock.value=t
}

export function streetLighting(near,low){
  const halos=[],smoke=[],patches=[]
  function fire(x,y,z,color,size){
    halos.push([x,y,z,size,...new T.Color(color).toArray()])
    if(y<2.65)patches.push([x,z,size*1.16,size*1.16,color,.34])
  }
  function chimney(x,y,z){
    if(!low)for(let j=0;j<7;j++)smoke.push([x,y,z,1.1,j/7,0,0])
  }
  function shadow(x,z,w,d){
    patches.push([x,z,Math.max(w*3.83,1.28),Math.max(d*3.83,1.28),0x161217,.74])
  }
  function done(){
    const ticks=[sprites(near,halos,false)]
    if(smoke.length)ticks.push(sprites(near,smoke,true))
    // Baked-in contact shading at the level plaza. Warm pools sit over it.
    patches.sort((a,b)=>a[4]-b[4])
    const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry())
    g.instanceCount=patches.length
    g.setAttribute('base',new T.InstancedBufferAttribute(new Float32Array(patches.flatMap(p=>p.slice(0,4))),4))
    g.setAttribute('ink',new T.InstancedBufferAttribute(new Float32Array(patches.flatMap(p=>[...new T.Color(p[4]).toArray(),p[5]])),4))
    const m=new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,
      vertexShader:`
        attribute vec4 base;
        attribute vec4 ink;
        varying vec4 colorOut;
        varying vec2 offset;
        void main(){
          offset=position.xy;
          vec2 pos=base.xy+offset*base.zw;
          vec4 mv=modelViewMatrix*vec4(pos.x,.012,pos.y,1.);
          colorOut=vec4(ink.rgb,ink.a*(1.-smoothstep(28.,46.,-mv.z)));
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`
        varying vec4 colorOut;
        varying vec2 offset;
        void main(){
          float r=dot(offset,offset);
          gl_FragColor=vec4(colorOut.rgb,colorOut.a*(1.-smoothstep(.016,.245,r)));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
    const mesh=new T.Mesh(g,m)
    mesh.frustumCulled=false; mesh.renderOrder=-2;near.add(mesh)
    return t=>{for(const tick of ticks)tick(t)}
  }
  return {fire,shadow,chimney,done}
}

// Drifts of pointed blades follow the road verges, thinning out toward the
// doorsteps and disappearing at the crossroads. Tint tips separately from roots.
function tufts(){
  const vertices=[],colors=[]
  for(let j=0;j<8;j++){
    const a=j*2.4,s=Math.sin(a),c=Math.cos(a)
    const reach=.12+j*.041,d=.03+j*.013,h=.6+.36*Math.cos(j*4.6)
    const far=[reach*s*.44,h*.64,reach*c*.44]
    const base=[d*s,-.02,d*c],left=[-.054*c,0,.054*s],right=[.054*c,0,-.054*s]
    const sum=(u,v)=>u.map((x,k)=>x+v[k])
    const l=sum(base,left),r=sum(base,right),u=sum(far,left),v=sum(far,right)
    vertices.push(...l,...u,...r,...u,...v,...r,...u,reach*s,h,reach*c,...v)
    for(const b of [.23,.7,.23,.7,.7,.23,.7,1,.7])colors.push(b,b,b)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  return g
}
const leaves=tufts(),leafMaterial=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
const rocks=new T.IcosahedronGeometry(.5,0),rockMaterial=new T.MeshStandardMaterial({roughness:.94})
const bud=new T.IcosahedronGeometry(.5),petals=new T.MeshLambertMaterial({emissive:0x271812})
function scatter(parent,g,m,spots){
  if(!spots.length)return
  const mesh=new T.InstancedMesh(g,m,spots.length),o=new T.Object3D()
  for(const [j,[x,y,z,w,h,d,a,col]] of spots.entries()){
    o.position.set(x,y,z);o.rotation.y=a;o.scale.set(w,h,d);o.updateMatrix()
    mesh.setMatrixAt(j,o.matrix);mesh.setColorAt(j,col)
  }
  mesh.receiveShadow=true
  parent.add(mesh)
}
export function roadside(parent,i,rng,low){
  const grass=[],stones=[],flowers=[]
  const base=[0x9b6d3f,0xb7c8ba,0x598973,0xa89867][i]
  const rock=[0x52423b,0xb6c6ce,0x796280,0x59545c][i]
  const bloom=[0xfc9146,0xd7e4ff,0xbffcff,0xf5d2a2][i]
  const tint=(c)=>new T.Color(c).multiplyScalar(.61+rng()*.72)
  function patch(x,z,scale){
    const h=scale*(.17+rng()*.33)
    grass.push([x,0,z,h*1.6,h,h*1.6,rng()*6.28,tint(base)])
    if(rng()<(i===2?.64:.21)){
      const d=.063+scale*.044
      flowers.push([x,h*.8,z,d,d*.88,d,rng()*6.28,tint(bloom)])
    }
  }
  for(let j=0;j<(low?650:1470);j++){
    const s=j%2?1:-1,z=(rng()-.5)*29,u=rng()
    const x=s*(u<.47?3.65+.63*Math.sin(z*.7)+rng()*1.17:6.9+rng()*11.6)
    if(Math.abs(z)<1.96||(i===0&&z< -9&&Math.abs(x)<3.55))continue
    const f=.69+.27*Math.sin(z*.86+x*.51)+.22*Math.cos(z*2.38-.4*x)
    if(rng()>.28)patch(x,z,f)
    if(rng()<.51){
      const size=.11+rng()**3*.62*f
      stones.push([x,.01,z,size*1.6,size*(.47+rng()*.38),size,rng()*6.28,tint(rock)])
    }
  }
  for(let j=0;j<260;j++){
    const x=(rng()-.5)*7.4,z=(rng()-.5)*27
    const k=.036+.156*rng()**2
    stones.push([x,0,z,k,k*.42,k*1.32,rng()*6.28,tint(rock)])
  }
  scatter(parent,leaves,leafMaterial,grass)
  scatter(parent,rocks,rockMaterial,stones)
  scatter(parent,bud,petals,flowers)
}
