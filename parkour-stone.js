import {distanceTo} from './parkour.js'

// Each Blender module has its origin at the centre of its top surface.
export async function buildCourse(blocks,load){
  const group=await load('ruins/Parkour')
  const modules=[]
  for(const [i,name] of ['Sill','Rampart','Landing'].entries()){
    const block=blocks[i],node=group.getObjectByName(name),materials=[]
    block.cutaway=true
    node.position.set(block.x,block.top,block.z)
    node.traverse(o=>{
      if(!o.isMesh)return
      o.castShadow=o.receiveShadow=true
      o.material=o.material.clone()
      materials.push(o.material)
    })
    modules.push({block,materials})
  }
  // Fade only the masonry between the camera and torso. Use the same
  // world-space segment in the orbit viewer and the game camera.
  group.cutaway=(p,camera)=>{
    const x=camera.x-group.position.x-p.x,z=camera.z-group.position.z-p.z
    const steps=Math.ceil(Math.hypot(x,camera.y-p.y,z)/.15)
    for(const {block,materials} of modules){
      // The low training sill can cover the boots without touching the
      // torso ray. Keep its full silhouette when approached from the front.
      const targetY=p.y+(block===blocks[0]?.12:1.1)
      let gap=1
      if(Math.hypot(block.x-p.x,block.z-p.z)<block.r+Math.hypot(x,z)+1){
        for(let i=1;i<=steps;i++){
          const t=i/steps
          gap=Math.min(gap,Math.max(distanceTo(block,p.x+t*x,p.z+t*z),targetY+t*(camera.y-targetY)-block.top))
        }
      }
      const opacity=block===blocks[0]?Math.max(0,Math.min(1,(gap-.2)/.54)):Math.max(.065,Math.min(1,(gap+.09)/.4))
      for(const m of materials){
        m.opacity=opacity
        if(m.transparent!==(opacity<1)){
          m.transparent=opacity<1
          m.depthWrite=!m.transparent
          m.needsUpdate=true
        }
      }
    }
  }
  return group
}
