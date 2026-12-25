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
    const y=camera.y-p.y-1.1,steps=Math.ceil(Math.hypot(x,y,z)/.15)
    for(const {block,materials} of modules){
      let gap=1
      if(Math.hypot(block.x-p.x,block.z-p.z)<block.r+Math.hypot(x,z)+1){
        for(let i=1;i<=steps;i++){
          const t=i/steps
          gap=Math.min(gap,Math.max(distanceTo(block,p.x+t*x,p.z+t*z),p.y+1.1+t*y-block.top))
        }
      }
      const opacity=Math.max(.065,Math.min(1,(gap+.09)/.4))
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
