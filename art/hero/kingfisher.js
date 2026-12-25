import * as T from 'three'

// Two Blender pivots. The brim and its pendants use hat coordinates, the
// clasps share the cape's spine socket. Keep the game rig unchanged.
export function kingfisher(source){
  const plume=source.getObjectByName('Kingfisher')
  const pins=source.getObjectByName('Moonclasps')
  const material=new T.MeshStandardMaterial({vertexColors:true,metalness:.48,roughness:.36,side:T.DoubleSide})
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      float vane=1.-smoothstep(.05,.26,vColor.r);
      float jewel=smoothstep(.74,.93,vColor.g)*(1.-smoothstep(.2,.55,vColor.r));
      metalnessFactor*=1.-.82*vane;
      roughnessFactor+=.32*vane-.19*jewel;
    `).replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=vColor.rgb*(.055*vane+.72*jewel);
    `)
  }
  for(const part of [plume,pins]){
    part.castShadow=true
    part.material=material
  }
  // Bend only the upper vanes, away from the felt. Baked relative
  // displacements let the GPU move all three plumes in one draw.
  plume.geometry=plume.geometry.clone()
  const pos=plume.geometry.attributes.position
  const wave=new T.BufferAttribute(new Float32Array(pos.count*3),3)
  for(let i=0;i<pos.count;i++){
    const w=T.MathUtils.smoothstep(pos.getY(i),.14,.43)
    wave.setXYZ(i,.017*w,-.008*w,-.052*w)
  }
  plume.geometry.morphTargetsRelative=true
  plume.geometry.morphAttributes.position=[wave]
  plume.updateMorphTargets()
  let weight=0
  function update(dt,t,state,reduced){
    if(!plume.visible)return
    const speed=Math.min(1,(state.speed||0)/8)
    const gust=.16*Math.sin(3.7*t)+(.1+.2*speed)*Math.sin(7*t+.53)
    weight=reduced?0:T.MathUtils.damp(weight,Math.min(1,gust+.62*speed+.3*(state.dodge||0)),10,dt)
    plume.morphTargetInfluences[0]=weight
  }
  return {pins,plume,update}
}

// Microstructure follows the original skin UVs through every pose.
// A soft grazing light picks up the down along the ears and nape.
export function fur(shader){
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    #ifdef USE_MAP
      vec2 fibres=vMapUv*vec2(2250.,734.);
      vec2 cell=floor(fibres);
      float grain=fract(52.982*fract(dot(cell,vec2(.06711,.00584))))-.5;
      float softness=1.-smoothstep(.7,1.6,length(fwidth(fibres)));
      float down=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      outgoingLight*=1.+.19*grain*softness;
      outgoingLight+=down*vec3(.145,.096,.045)*(.82+.36*grain*softness);
    #endif
    #include <opaque_fragment>
  `)
}
