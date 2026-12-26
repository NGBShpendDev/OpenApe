import * as T from 'three'
import {crustShader} from './frontiers.js'

// Keep the original Swamp Dock photos in their own colour spaces. The three
// independent channels in bedding.webp are linear height fields.
export function terrainMaterial(tex,player,weather,low){
  const m=new T.MeshStandardMaterial({map:tex.moss,roughness:.91})
  m.name='Estuary soil'
  m.customProgramCacheKey=()=>low?'fen-soil-low':'fen-soil'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{
      setts:{value:tex.setts},courses:{value:tex.courses},soil:{value:tex.mud},bedding:{value:tex.bedding},fracture:{value:tex.fracture},
      walker:player,conditions:weather
    })
    s.vertexShader=`
      attribute float road;
      attribute vec4 region;
      attribute vec3 earthTint;
      varying vec4 vTerrain,vRegion;
      varying vec3 vGround,vTint;
    `+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vTerrain=vec4(position,road);
      vRegion=region;
      vGround=normal;
      vTint=earthTint;
    `)
    s.fragmentShader=`
      uniform sampler2D setts,courses,soil,bedding,fracture;
      uniform vec3 walker;
      uniform vec4 conditions;
      varying vec4 vTerrain,vRegion;
      varying vec3 vGround,vTint;
    `+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 q=vTerrain.xz;
      float vUp=normalize(vGround).y;
      float heightY=vTerrain.y;
      // Large-scale moisture and smaller rotated bands break up the repeating
      // wood chips in the path photograph, also when viewed from a mount.
      mat2 turn=mat2(.805,.593,-.593,.805);
      vec2 lateral=turn*q;
      float bank=texture2D(bedding,q*.017).r;
      float sward=texture2D(bedding,lateral*.068+.13).r;
      vec2 drift=vec2(bank-.5,sward-.5);
      vec3 clods=texture2D(bedding,lateral*.263+drift*.041).rgb;
      float stones=clods.b;
      float dust=texture2D(soil,q*.286+drift*.094).g;
      float loam=${low?'dust':'texture2D(soil,lateral*.504+drift.yx*.073).g'};
      float chipBlend=smoothstep(.32,.66,sward);
      float grit=mix(dust,loam,chipBlend);
      float blotch=.59+(bank-.5)*.88+(sward-.5)*.27;
      float pebble=.58+(clods.r-.5)*.73+(stones-.49)*.61;
      vec3 patchA=texture2D(map,q*.295+drift*.095).rgb;
      vec3 patchB=${low?'patchA':'texture2D(map,lateral*.153-drift.yx*.058).rgb'};
      vec3 turf=mix(patchA,patchB,smoothstep(.35,.65,bank));
      float path=smoothstep(.19,.81,vTerrain.w+dot(drift,vec2(.34,.58))+.42*(grit-.6)+.26*(stones-.49));
      float dry=smoothstep(.016,.42,heightY+.45*(sward-.53)+.11*(grit-.59));
      vec3 moss=mix(vec3(.048,.071,.037),vec3(.14,.142,.057),smoothstep(.28,.73,bank));
      moss*=clamp(.34+4.31*turf.g+1.63*turf.r,.38,1.98);
      moss+=turf*vec3(.23,.18,.47);
      float stain=smoothstep(.25,.78,.57*sward+.28*bank+.15*clods.r);
      vec3 road=mix(vec3(.082,.054,.037),vec3(.29,.211,.142),stain);
      road*=clamp(.12+grit*1.52+(stones-.51)*.93,.24,1.93);
      vec3 earth=mix(moss,road,path);
      diffuseColor.rgb=mix(vec3(.061,.054,.038)*grit,earth,dry);
      ${crustShader}
      // Project strata vertically on the two cliff axes, independently of
      // the top surface. Lengthwise seams remain level around steep bends.
      float cliff=smoothstep(.105,.431,1.-vUp+.26*(sward-.5)+.095*(stones-.5));
      float strata=clods.g;
      if(cliff>.001){
        vec2 rockUv=vec2(.133,.079);
        float xBed=texture2D(bedding,vTerrain.zy*rockUv+drift*.079).g;
        float zBed=texture2D(bedding,vTerrain.xy*rockUv+drift*.079).g;
        strata=mix(xBed,zBed,smoothstep(-.36,.36,abs(vGround.z)-abs(vGround.x)));
        vec3 shade=mix(vec3(.059,.069,.068),vec3(.134,.111,.086),bank);
        shade=mix(shade,vec3(.049,.031,.026),vRegion.x);
        shade=mix(shade,vec3(.085,.157,.196),vRegion.y);
        shade=mix(shade,vec3(.061,.043,.088),vRegion.z);
        shade=mix(shade,vec3(.044,.049,.054),vRegion.w);
        shade*=clamp(.11+1.24*strata+.43*grit,.13,1.72);
        diffuseColor.rgb=mix(diffuseColor.rgb,shade,cliff*.94);
      }
      if(vTint.r>.01){
        vec3 marl=vTint*vTint*(.25+.71*grit)*(.63+.55*stones);
        float dune=smoothstep(.68,.84,vTint.r)*(1.-smoothstep(.31,.62,vTint.b));
        float ripple=.5+.5*sin(q.x*3.8+sin(q.y*.94+drift.x)*1.3+q.y*1.2);
        marl*=1.+dune*(.22*ripple-.11);
        float pigment=.32+.49*dune-.19*cliff;
        diffuseColor.rgb=mix(diffuseColor.rgb,marl,pigment*dry*(1.-path*.78));
      }
      float gritMask=mix(.21,.72,path)+.28*cliff;
      diffuseColor.rgb*=max(.63,1.+(stones-.5)*gritMask);
      // Follow the same field as the pathfinding and grass masks. Rotate
      // the survey a little off grid and let the mire reclaim low joints.
      vec2 paving=mat2(.993,-.118,.118,.993)*q*.258+drift*.041;
      vec3 cut=texture2D(courses,paving).rgb;
      float crown=cut.b;
      float intact=smoothstep(.17,.64,path+.32*(bank-.48)+.52*(crown-.48));
      float precinct=1.-smoothstep(4.6,7.1,length(q-vec2(0.,-68.)));
      float roadEdge=1.-smoothstep(1.4,2.37,abs(q.x)+.75*(sward-.5));
      float pilgrim=roadEdge*smoothstep(-5.,3.,q.y)*(1.-smoothstep(13.,21.,q.y));
      float masonry=max(intact,max(precinct,pilgrim));
      masonry*=dry*smoothstep(.72,.96,vUp)*(1.-snowCover*.86);
      masonry*=1.-smoothstep(.03,.41,cliff);
      float worn=smoothstep(.14,.48,crown+.19*(bank-.5)+.14*(grit-.5));
      masonry*=mix(.46,1.,worn);
      vec3 blocks=texture2D(setts,paving).rgb*vec3(.66,.72,.78);
      blocks*=.73+.55*bank+.32*(loam-.48);
      blocks=mix(blocks,moss*.57,(1.-worn)*.43);
      blocks*=mix(vec3(1.),vec3(.55,.32,.31),vRegion.x);
      blocks*=mix(vec3(1.),vec3(.53,.64,.78),vRegion.w);
      blocks*=mix(vec3(1.),vec3(.46,.67,.68),vRegion.z);
      diffuseColor.rgb=mix(diffuseColor.rgb,blocks,masonry);
      // Water fills the low patches of the road first, leaving individual
      // stones and the raised margins of mossy banks matte.
      float rainSoak=conditions.x*(1.-vRegion.x*.96)*(1.-snowCover*.84);
      float basin=.46*clods.r+.34*sward+.2*bank+.15*(stones-.5);
      basin=mix(basin,.73*basin+.41*crown-.056,masonry);
      float level=.273+.31*rainSoak;
      float damp=1.-smoothstep(.094+level,.28+level,basin);
      float levelBank=smoothstep(.904,.997,vUp);
      float slick=levelBank*(1.-smoothstep(level-.021,level+.025,basin));
      slick*=mix(.19,1.,path)*(.22+.78*rainSoak);
      float film=max(slick,(1.-dry)*.65);
      float wet=clamp(.14*damp+.48*rainSoak+.49*film,0.,1.);
      diffuseColor.rgb*=1.-.39*wet;
      float contact=1.-smoothstep(.06,.74,length(q-walker.xz));
      contact*=1.-smoothstep(.1,.83,abs(walker.y-heightY));
      diffuseColor.rgb*=1.-.74*contact;
      float surface=mix(.012*turf.g+.003*grit,.006*grit+.013*stones,path);
      surface+=.005*clods.r+.016*sward;
      surface=mix(surface,.042*strata+.008*grit,cliff);
      surface=mix(surface,.041*crown+.004*grit,masonry);
      surface*=1.-.9*film;
    `).replace('#include <normal_fragment_maps>',`
      // Differentiate the final blended height, rather than sampling the
      // original repeated bump map three more times on every surface.
      vec2 slope=(cut.rg-.5)*1.42*masonry*(1.-film);
      normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x-.118*slope.y,0.,.118*slope.x+slope.y));
      vec3 soilDX=dFdx(-vViewPosition),soilDY=dFdy(-vViewPosition);
      vec3 rx=cross(soilDY,normal),ry=cross(normal,soilDX);
      float detSoil=dot(soilDX,rx);
      vec3 gradSoil=(dFdx(surface)*rx+dFdy(surface)*ry)*sign(detSoil);
      normal=normalize(normal-gradSoil/max(1.e-8,abs(detSoil)+2.3*length(gradSoil)));
    `).replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=innerGlow;
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(.973-.073*path-masonry*(.12+.11*crown)-.11*wet-.23*rainSoak-.318*film+.04*(grit-.61),.235,.99);
    `)
  }
  return m
}
