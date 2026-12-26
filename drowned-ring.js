// The arena shared by the Endless Mire and the Clubhouse last stand. It sits
// between the map edge and the vaults, where the outdoor scene is not drawn.
import * as T from 'three'
let made
export async function arena(load){
  return made??=build(await load('world/drowned-ring'))
}
arena.x=1900;arena.z=150;arena.limit=16.6
function build(kit){
  const root=new T.Group(),looks={
    Stone:new T.MeshStandardMaterial({vertexColors:true,roughness:.86,metalness:.04,flatShading:true}),
    Gold:new T.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.72}),
    Glow:new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  }
  for(const [name,material] of Object.entries(looks)){
    const mesh=new T.Mesh(kit.getObjectByName(name).geometry,material)
    mesh.receiveShadow=name!=='Glow';mesh.castShadow=name==='Stone';root.add(mesh)
  }
  // Still water around the foundation hides where the world stops.
  const water=new T.Mesh(new T.CircleGeometry(260,48).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x173b3d,roughness:.18,metalness:.35}))
  water.position.y=-1.5;root.add(water)
  const halo=new T.Mesh(new T.RingGeometry(arena.limit+.35,arena.limit+.55,96).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0x6bffc8,transparent:true,opacity:.5,depthWrite:false,toneMapped:false}))
  halo.position.y=.07;root.add(halo)
  root.position.set(arena.x,1.6,arena.z);root.visible=false
  return {root,show(on){root.visible=on},tick(t){halo.material.opacity=.42+.16*Math.sin(t*2)}}
}
