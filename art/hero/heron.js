import * as T from 'three'

// The GLB is exported about six different pivots in the original rest pose.
// Rigid pieces follow the existing clavicle lift and counter-rotate at the belt.
const anchors={
  GorgetL:'clavicle_l',GorgetR:'clavicle_r',
  KeeledBreast:'spine_05',ApothecaryBelt:'pelvis',
  TassetL:'thigh_l',TassetR:'thigh_r'
}

export function heronArmor(template,socket,weave){
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
    map:weave,bumpMap:weave,bumpScale:.00065,metalness:.62,roughness:.39})
  material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec2 finishMask; varying vec2 vFinish;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nvFinish=finishMask;')
    shader.fragmentShader='varying vec2 vFinish;\n'+shader.fragmentShader
      .replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        metalnessFactor*=vFinish.x;
        roughnessFactor+=.3*(1.-vFinish.x)-.47*vFinish.y;
      `)
      .replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=.46*vFinish.y*vColor.rgb;
      `)
  }
  const pieces=[]
  for(const [name,bone] of Object.entries(anchors)){
    const part=template.getObjectByName(name)
    const source=part.geometry.getAttribute('color')
    const dye=new T.BufferAttribute(new Float32Array(source.count*3),3)
    const finish=new T.BufferAttribute(new Float32Array(source.count*2),2)
    part.geometry=part.geometry.clone()
    part.geometry.setAttribute('color',dye)
    part.geometry.setAttribute('finishMask',finish)
    for(let i=0;i<source.count;i++){
      const alloy=source.getX(i)
      finish.setXY(i,alloy>.16?1:.12,source.getZ(i))
    }
    part.material=material
    part.castShadow=part.receiveShadow=true
    socket(bone).add(part)
    pieces.push({source,dye})
  }
  const metal=new T.Color(),cloth=new T.Color(),jewel=new T.Color(),leather=new T.Color(0x573525)
  return item=>{
    metal.setHex(item.metal).multiplyScalar(1.35)
    cloth.setHex(item.cloth).multiplyScalar(1.28)
    jewel.setHex(item.color).multiplyScalar(1.33)
    for(const {source,dye} of pieces){
      for(let i=0;i<source.count;i++){
        const m=source.getX(i),w=source.getY(i),j=source.getZ(i)
        const c=m?metal:w?cloth:j?jewel:leather
        const k=m||w||j||1
        dye.setXYZ(i,k*c.r,k*c.g,k*c.b)
      }
      dye.needsUpdate=true
    }
  }
}
