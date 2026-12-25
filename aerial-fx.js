import * as T from 'three'

// Five tapered ribbons in a single dynamic mesh. The head travels on the
// same segment as the collision sweep. Soul threads flow back to the rider.
export function aerialFx(scene,element,low){
 const ice=element.id==='ice',dark=element.id==='dark'
 const steps=low?12:24,n=5*(steps+1)*2
 const geo=new T.BufferGeometry(),indices=[]
 const position=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage)
 const uv=new T.BufferAttribute(new Float32Array(n*2),2)
 for(let j=0;j<5;j++)for(let i=0;i<=steps;i++){
   const k=2*(j*(steps+1)+i)
   uv.setXY(k,i/steps,-1);uv.setXY(k+1,i/steps,1)
   if(i<steps)indices.push(k,k+1,k+2,k+1,k+3,k+2)
 }
 geo.setAttribute('position',position);geo.setAttribute('uv',uv);geo.setIndex(indices)
 const mat=new T.ShaderMaterial({
   transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,
   uniforms:{edge:{value:new T.Color(element.tint)},core:{value:new T.Color(element.core)},clock:{value:0}},
   vertexShader:`varying vec2 st;
     void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 st;uniform vec3 edge,core;uniform float clock;
     void main(){
       float rim=abs(st.y), spine=1.-smoothstep(.0,.38,rim);
       float flicker=.75+.25*sin(st.x*35.-clock*18.+rim*3.);
       float glow=(1.-rim)*flicker*(.27+st.x*.67);
       gl_FragColor=vec4(edge*1.42+core*spine,glow);
     }`
 })
 mat.forceSinglePass=true
 const tails=new T.Mesh(geo,mat)
 const tips=new T.InstancedMesh(new T.OctahedronGeometry(1,ice?0:1),
   new T.MeshBasicMaterial({color:element.core}),5)
 tails.name='Sky trails';tips.name='Sky lances'
 tails.frustumCulled=tips.frustumCulled=false
 tails.visible=tips.visible=false
 scene.add(tails,tips)
 const q=new T.Object3D(),side=new T.Vector3(),dir=new T.Vector3(),up=new T.Vector3(0,1,0)
 const point=new T.Vector3(),normal=new T.Vector3()
 return function draw(paths,t,camera,reduced){
   let count=0
   mat.uniforms.clock.value=reduced?0:t
   for(const ray of paths){
     if(!ray.show)continue
     const {from,to,u,lane}=ray
     dir.subVectors(to,from)
     const length=dir.length()
     if(length<.01)continue
     dir.normalize()
     side.subVectors(camera.position,from).cross(dir).normalize()
     normal.crossVectors(side,dir)
     const size=(reduced?.65:1)*(ice?.34:dark?.26:.45)
     const tail=dark?0:Math.max(0,u-(ice?10:7)/length)
     for(let i=0;i<=steps;i++){
       const f=i/steps,h=tail+f*(u-tail),a=15*h+lane-8*t
       const curl=(reduced?0:dark?.64:ice?.067:.22)*Math.sin(Math.PI*f)
       point.lerpVectors(from,to,h).addScaledVector(side,curl*Math.sin(a)).addScaledVector(normal,curl*Math.cos(a))
       const width=size*(dark?.54+.32*Math.sin(a):ice?f:Math.sqrt(f)*(.78+.22*Math.cos(a*2)))
       const k=(count*(steps+1)+i)*2
       position.setXYZ(k,point.x-side.x*width,point.y-side.y*width,point.z-side.z*width)
       position.setXYZ(k+1,point.x+side.x*width,point.y+side.y*width,point.z+side.z*width)
     }
     q.position.lerpVectors(from,to,u)
     q.quaternion.setFromUnitVectors(up,dir)
     q.scale.set(size,size*(ice?4:1.42),size)
     q.updateMatrix();tips.setMatrixAt(count++,q.matrix)
   }
   tips.visible=tails.visible=count>0
   if(count){
     geo.setDrawRange(0,count*steps*6)
     tips.count=count;tips.instanceMatrix.needsUpdate=position.needsUpdate=true
   }
 }
}
