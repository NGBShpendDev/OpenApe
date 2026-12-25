import * as T from 'three'
import {relief} from '../world/detail.js'

// Preserve the actual red heart frames. Only their dark lens area catches
// a moving reflection of sky and the small green flash of a casting hand.
function lensFinish(material,light){
  material.roughness=.39
  material.onBeforeCompile=s=>{
    s.uniforms.castingLight=light
    s.fragmentShader='uniform float castingLight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 reflectedSky=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float glass=1.-smoothstep(.045,.18,diffuseColor.r);
      float horizon=smoothstep(-.02,.19,reflectedSky.y);
      float sliver=1.-smoothstep(.01,.045,abs(reflectedSky.y-.27+reflectedSky.x*.15));
      vec3 reflections=vec3(.045,.114,.142)*horizon+vec3(.16,.19,.17)*sliver;
      reflections+=castingLight*vec3(.035,.42,.39)*(1.-smoothstep(-.33,.12,reflectedSky.y));
      outgoingLight+=glass*reflections;
      #include <opaque_fragment>
    `)
  }
}

export function moonwood(source,model,head,stave){
  const brow=source.getObjectByName('Reedwire')
  const drop=source.getObjectByName('Teardrop')
  const scale=source.getObjectByName('MoonwoodFerrules')
  const light={value:0}
  model.traverse(o=>{
    if(!o.isMesh)return
    if(o.material.name==='BAYC_Eyes_Heart_MAT')lensFinish(o.material,light)
    if(o.name==='BAYC_Mouth_BoredCigaretteMouth_GEO')o.material.roughness=.59
  })
  const alloy=new T.MeshStandardMaterial({vertexColors:true,metalness:.59,roughness:.39,side:T.DoubleSide})
  alloy.onBeforeCompile=s=>{
    s.uniforms.wearMap={value:relief()}
    s.vertexShader='varying vec3 forgingPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nforgingPoint=position;')
    s.fragmentShader='varying vec3 forgingPoint;uniform sampler2D wearMap;\n'+s.fragmentShader
      .replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        vec3 wear=texture2D(wearMap,(forgingPoint.xy+vec2(-.74,.36)*forgingPoint.z)*6.).rgb-.5;
        float metal=smoothstep(.2,.34,vColor.r);
        float stone=smoothstep(.81,.96,vColor.g);
        diffuseColor.rgb*=clamp(1.+wear.g*.96+wear.b*.41,.58,1.36);
        metalnessFactor*=metal;
        roughnessFactor=clamp(.68-.32*metal-.46*stone+.6*wear.r,.19,.91);
      `)
      .replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=vColor.rgb*.44*stone;
      `)
  }
  for(const part of [brow,drop,scale])part.material=alloy
  head.add(brow,drop)
  drop.position.set(.146,.127,.05)
  // Keep the ferrules on the original GLB so equip() also swaps them.
  stave.add(scale)
  let angle=0,velocity=0
  return (dt,t,state,helmet,reduced)=>{
    brow.visible=drop.visible=!helmet
    light.value=reduced?0:T.MathUtils.damp(light.value,state.cast||0,19,dt)
    if(reduced||helmet)angle=velocity=0
    else{
      // Damp a short pendulum at the measured ear pivot. Substeps keep
      // long frames stable and make recoil decay independently of FPS.
      const turn=T.MathUtils.clamp((state.turnRate||0)*.042,-.39,.39)
      const drive=.05*Math.sin(3.3*t)+.018*Math.min(state.speed||0,10)*Math.sin(9*t)+turn
      const n=Math.max(1,Math.ceil(dt*90)),h=dt/n
      for(let i=0;i<n;i++){
        velocity+=(176*(drive-angle)-11*velocity)*h
        angle+=h*velocity
      }
    }
    drop.rotation.z=angle
    drop.rotation.x=-.095+velocity*.014
  }
}
