import * as T from 'three'
import {sound} from '../../foley.js'
import {finish} from './detail.js'

// Keep the moving parts in the same space as the pin at the top of the bell.
// The four supports terminate inside the two stone towers beyond the throne.
export function vespers(scene,kit,abbey,save,low){
 const shrine=new T.Group()
 shrine.name='The last ferry'
 shrine.position.set(0,13.5,-79.9)
 const dial=kit.getObjectByName('TideDial'),bell=kit.getObjectByName('FerryBell')
 const lights=kit.getObjectByName('BellLights'),yoke=kit.getObjectByName('BellYoke')
 const metal=bell.material.clone()
 if(!low)finish(metal,.94,.9)
 for(const mesh of [bell,dial,yoke]){
  mesh.material=metal
  mesh.receiveShadow=true
  shrine.add(mesh)
 }
 lights.material=lights.material.clone()
 shrine.add(lights)
 scene.add(shrine)
 const vine=kit.getObjectByName('SaffronBower')
 const breeze={value:new T.Vector2()}
 const silk=vine.material.clone()
 silk.side=T.DoubleSide
 silk.onBeforeCompile=s=>{
  s.uniforms.season=breeze
  s.vertexShader='uniform vec2 season;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float phase=dot(instanceMatrix[3].xz,vec2(.33,1.87))+season.x*1.6;
   float sway=sin(phase+position.x*.91)+.36*sin(phase*2.13+position.z*4.4);
   transformed.xz+=season.y*(.04+.12*smoothstep(0.,2.1,-position.y))*vec2(sway,.5*sin(phase));
   transformed.y+=season.y*.056*sway*abs(position.x);`)
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   totalEmissiveRadiance+=diffuseColor.rgb*vec3(.29,.215,.085);`)
 }
 const clumps=[]
 const pose=new T.Object3D()
 function sprig(p,scale,turn,tilt){
  pose.position.copy(p)
  pose.rotation.set(.05,turn,tilt)
  pose.scale.set(scale,.92*scale,scale)
  pose.updateMatrix()
  clumps.push(pose.matrix.clone())
 }
 abbey.traverse(o=>{
  if(!o.isMesh)return
  const {x,z}=o.position,k=o.userData.module
  const anchor=(dx,h,d)=>new T.Vector3(dx,h,d).applyQuaternion(o.quaternion).add(o.position)
  if(k==='Fluted Pillar'&&z===6)sprig(anchor(0,6.25,0),1.02,x*.54,.08)
  if(k.includes('Arch')&&Math.abs(x)<15&&z<0){
   const side=x>0?-1:1
   sprig(anchor(side*4.47,6.05,.48),.91+.17*Math.sin(z),z*.43,-side*.11)
   if((!low&&x>0)||!x)sprig(anchor(-side*4.47,6.05,.46),.88,x+z*.83,.13)
   if(!low&&x&&x*z>0)sprig(anchor(side*3.83,9.25,.28),.89,x*.34,.29*side)
  }
 })
 const spray=new T.InstancedMesh(vine.geometry,silk,clumps.length)
 spray.name='Autumn cloister'
 spray.receiveShadow=true
 scene.add(spray)
 const warm=new T.Color(0xffb442),freed=new T.Color(0x51ffdc)
 let cx=Infinity,cz=Infinity,lastPeal=-1
 return (t,p)=>{
  const x=p?.x||0,z=p?.z||0
  if(Math.hypot(cx-x,cz-z)>3){
   cx=x;cz=z
   let count=0
   for(const mat of clumps){
    const e=mat.elements
    if((e[12]-x)**2+(e[14]-z)**2<(low?30:48)**2){
     const tone=.5+.5*Math.sin(e[12]*2.33+e[14]*.7)
     spray.setColorAt(count,new T.Color(.36+.54*tone,.58+.16*tone,.4+.13*tone))
     spray.setMatrixAt(count++,mat)
    }
   }
   spray.count=count
   spray.visible=!!count
   spray.instanceMatrix.needsUpdate=true
   if(count)spray.instanceColor.needsUpdate=true
   if(count)spray.computeBoundingSphere()
  }
  const still=scene.userData.still
  breeze.value.set(t,still?0:.43+(scene.userData.wind||0))
  shrine.visible=x*x+(z+80)**2<166**2
  if(!shrine.visible)return
  const rescued=!!(save.seals&4)
  // Two short strokes and a long one, the ferry signal from Sage's story.
  const phase=t%27,cycle=Math.floor(t/27)
  if(cycle!==lastPeal){
   lastPeal=cycle
   const volume=1-T.MathUtils.smoothstep(Math.hypot(x,z+80),9,43)
   if(volume>0&&phase<.15&&rescued)sound('ferry',volume*.46)
  }
  const stroke=d=>d<0?0:Math.sin(d*7.5)*Math.exp(-d*2.1)
  const call=stroke(phase)-stroke(phase-.22)+1.7*stroke(phase-.61)
  bell.rotation.x=still?0:call*(rescued?.32:.095)
  dial.rotation.z=still?0:t*(rescued?-.063:.029)
  lights.material.emissive.copy(rescued?freed:warm)
  lights.material.emissiveIntensity=2.1+(still?0:Math.abs(call)*2.5)
 }
}
