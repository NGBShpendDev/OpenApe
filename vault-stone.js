import * as T from 'three'
import {relief} from './art/world/detail.js'

// Local two-dimensional irradiance field. Rasterising the actual wall and
// prop footprints keeps lamps and contact darkening aligned in either aisle.
// Coordinates are relative to the vault origin so one material serves all tiles.
export function vaultStone(i,hue,width=64){
  const scale=3, w=width*scale, h=88*scale
  const data=new Uint8Array(w*h*4)
  const mask=new T.DataTexture(data,w,h)
  mask.minFilter=mask.magFilter=T.LinearFilter
  mask.needsUpdate=true
  const tint=new T.Color(hue)
  const clock={value:0}
  function paint(x,z,a,b,spread,channel,strength=1){
    const u=(x+width/2)*scale,v=(z+80)*scale
    const dx=(a+spread)*scale,dz=(b+spread)*scale
    for(let y=Math.max(0,Math.floor(v-dz));y<Math.min(h,v+dz);y++)
      for(let j=Math.max(0,Math.floor(u-dx));j<Math.min(w,u+dx);j++){
        const sx=Math.max(0,Math.abs(j+.5-u)/scale-a)
        const sz=Math.max(0,Math.abs(y+.5-v)/scale-b)
        const k=(y*w+j)*4+channel
        const r=Math.max(0,1-(sx*sx+sz*sz)/(spread*spread))
        data[k]=Math.max(data[k],Math.round(255*strength*r*r*r))
      }
  }
  function occlude(x,z,a,b){
    paint(x,z,a,b,2.3,0)
    paint(x,z,a,b,.82,2)
  }
  function light(x,z,r=5.7,strength=1){
    paint(x,z,0,0,r,1,strength)
  }

  // All stone uses a continuous position-based projection across glTF seams.
  // Retain the hand-painted block tint and use the same detail grain as the abbey.
  function coat(original,rock=false){
    const m=original.clone()
    m.customProgramCacheKey=()=>rock?'vault-stone':'vault-metal'
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{
        vStoneWidth:{value:width},vStoneMask:{value:mask},vStoneTile:{value:relief()},
        vStoneTint:{value:tint},vStoneTime:clock,vStoneKind:{value:i}
      })
      s.vertexShader='varying vec3 vVault;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vVault=position;
        #ifdef USE_INSTANCING
          vVault=(instanceMatrix*vec4(position,1.)).xyz;
        #endif`)
      s.fragmentShader=`
        varying vec3 vVault;
        uniform vec3 vStoneTint;
        uniform sampler2D vStoneMask,vStoneTile;
        uniform float vStoneTime, vStoneKind, vStoneWidth;
      `+s.fragmentShader
      s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        vec2 uvStone=vVault.xz+vec2(.81,-.73)*vVault.y;
        vec3 grain=texture2D(vStoneTile,uvStone*.67).rgb-.5;
        vec3 veins=texture2D(vStoneTile,uvStone*.116+grain.bg*.027).rgb-.5;
        float reliefDepth=dot(grain,vec3(.76,.27,.34))+dot(veins,vec3(.76,.71,.21));
        float crust=clamp(.85+2.27*reliefDepth,.23,1.78);
        vec3 pools=texture2D(vStoneMask,(vVault.xz+vec2(.5*vStoneWidth,80.))/vec2(vStoneWidth,88.)).rgb;
        float floorArea=1.-smoothstep(.0,.22,vVault.y);
        float humidity=clamp(.32+.84*pools.r+veins.r*2.+grain.b,0.,1.);
        float shadow=1.-(.46*pools.r+.43*pools.b)*(1.-smoothstep(.0,1.75,vVault.y));
        float glowField=pools.g*(.89+.09*sin(vStoneTime*3.8+vVault.z*1.6));
        ${rock?`
          diffuseColor.rgb*=crust*shadow*mix(.66,.38,humidity);
          // Keep the wet reflection on the open flags and soften sparkling
          // highlights on vertical joints and the tiny bevels below grade.
          float polished=floorArea*smoothstep(-.025,.0,vVault.y);
          roughnessFactor=clamp(.62-.25*humidity-reliefDepth*.51,.28,.91)+.13*(1.-polished);
          float pulse=.5+.5*sin(vStoneTime*1.63+vVault.z+veins.g*8.);
          float glint=0.;
          if(vStoneKind<.5){
            diffuseColor.rgb*=vec3(1.12,.83,.67);
            float crack=abs(veins.g+.18*grain.b+.09);
            glint=(1.-smoothstep(.002,.013,crack))*(.12+.6*pulse)*smoothstep(.45,1.,humidity);
          }else if(vStoneKind<1.5){
            diffuseColor.rgb*=vec3(.64,.93,1.23);
            roughnessFactor*=.88;
            vec2 ripple=sin(uvStone*4.+veins.rg*5.+vec2(1.04,-.91)*vStoneTime);
            glint=pow(max(0.,1.-abs(ripple.x+ripple.y)),6.)*.12*(.4+.6*pulse);
          }else if(vStoneKind<2.5){
            diffuseColor.rgb*=mix(vec3(.88,.88,.77),vec3(.43,1.21,.49),humidity);
            glint=smoothstep(.18,.31,grain.b)*humidity*pulse*.66;
          }else{
            diffuseColor.rgb*=vec3(.76,.64,1.13);
            glint=smoothstep(.22,.34,grain.r)*(.6+2.7*pulse);
          }
          float spill=glowField*(.085+.045*crust)*(1.-smoothstep(.4,5.,vVault.y));
          totalEmissiveRadiance+=vStoneTint*(spill+glint*(.24+.76*floorArea)*shadow);
        `:`
          diffuseColor.rgb*=mix(1.,crust,.57);
          roughnessFactor=clamp(roughnessFactor-reliefDepth*.32,.18,.91);
        `}
      `).replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 rx=normalize(dFdx(-vViewPosition)),ry=normalize(dFdy(-vViewPosition));
        normal=normalize(normal-(rx*dFdx(reliefDepth)+ry*dFdy(reliefDepth))*${rock?'1.21':'.48'});
      `)
    }
    return m
  }
  return {coat,occlude,light,dispose:()=>mask.dispose(),tick:t=>{clock.value=t}}
}
