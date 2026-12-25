import * as T from 'three'

// Abbey stone stays linked and unmodified. Anchor the smaller kit at the
// capitals and springing points, preserving each block's existing lean.
export function procession(scene,abbey,kit,low) {
  const root=new T.Group()
  root.name='Lantern Mire procession'
  scene.add(root)
  const banners=[],chains=[],lamps=[]
  const breeze={value:new T.Vector2()}
  abbey.traverse(o=>{
    if(!o.isMesh)return
    const {x,z}=o.position,side=Math.sign(x)
    const arch=o.userData.module.includes('Arch')
    const pillar=o.userData.module==='Fluted Pillar'
    const near=pillar&&z===6&&Math.abs(x)===6
    const bay=arch&&Math.abs(x)===10&&(z===-14||z===-2)
    if(!near&&!bay)return
    const anchor=(dx,y)=>new T.Vector3(dx,y,0).applyQuaternion(o.quaternion).add(o.position)
    if(near||z===-14||(!low&&bay)){
      const outer=z===-2
      const start=near?anchor(0,6.08):anchor((outer?4.5:-4.5)*side,5.55)
      const m=new T.Matrix4().makeRotationY(side===1?Math.PI:0)
      if(!near)m.scale(new T.Vector3(.87,.84,.86))
      banners.push(m.setPosition(start))
    }
    if(bay&&side===1&&z===-2){
      const right=anchor(-4.5,7.82)
      chains.push(new T.Matrix4().makeScale(right.x/5.34,1,1).setPosition(0,right.y-.7,z))
    }
  })
  function hang(name,placements){
    if(!placements.length)return
    kit.getObjectByName(name).traverse(o=>{
      if(!o.isMesh)return
      const mat=o.material.clone()
      if(mat.name==='Saffron')lamps.push(mat)
      if(mat.name==='Silk'||mat.name==='Laurel'){
        const silk=mat.name==='Silk'
        mat.side=T.DoubleSide
        mat.customProgramCacheKey=()=>silk?'pilgrim-thread':'pilgrim-ivy'
        mat.onBeforeCompile=s=>{
          s.uniforms.airMotion=breeze
          s.vertexShader='uniform vec2 airMotion; varying vec2 stitch;\n'+s.vertexShader
            .replace('#include <begin_vertex>',`#include <begin_vertex>
              float lengthwise=max(0.,-position.y-.14);
              float phase=airMotion.x*2.+instanceMatrix[3].x+position.x*3.+lengthwise*1.7;
              float loose=smoothstep(.0,2.6,lengthwise);
              transformed.z+=loose*(sin(phase)+.5*sin(phase*.74))*(.076+.12*airMotion.y);
              transformed.x+=loose*.068*cos(phase*.8);
              stitch=vec2(position.x-1.46-.074*sin(lengthwise*2.47)*lengthwise/2.43,position.y+1.21);
            `)
          if(silk)s.fragmentShader='varying vec2 stitch;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
            vec2 pt=abs(stitch);
            float frame=abs(pt.x+.55*pt.y-.42);
            float cusp=abs(length(stitch)-.247);
            float pendant=max((pt.x+.6*pt.y)-.136,0.);
            float ornament=min(frame,min(cusp,pendant));
            float gilt=1.-smoothstep(.019,.027+min(.05,fwidth(ornament)),ornament);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.51,.115),gilt);
            totalEmissiveRadiance+=gilt*vec3(.14,.059,.012);
          `)
        }
      }
      const batch=new T.InstancedMesh(o.geometry,mat,placements.length)
      placements.forEach((m,i)=>batch.setMatrixAt(i,m))
      batch.receiveShadow=!low
      root.add(batch)
    })
  }
  hang('Pilgrim',banners)
  hang('Orrery',chains)
  return (t,p)=>{
    root.visible=!p||(p.x*p.x+(p.z+4)**2<(low?62:100)**2)
    if(!root.visible)return
    breeze.value.set(t,scene.userData.wind||0)
    const light=2.24+1.26*(scene.userData.night||0)+.17*Math.sin(t*5.2)
    for(const m of lamps)m.emissiveIntensity=light
  }
}
