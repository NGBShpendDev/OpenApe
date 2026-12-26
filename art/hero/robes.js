import * as T from 'three'
import {validDye} from '../../wardrobe.js'
import {texture} from '../armory/forge.js'

// Ground, contrast silk and lining. The alloy and cabochons belong to the
// existing item so hat, jewellery, weapon and robe share a finish.
const dyes={
  wanderer:[0x185056,0x418784,0x693d30],
  reed:[0x165241,0x78ac67,0x553529],
  silk:[0x075251,0x3acbab,0x252044],
  ash:[0x822034,0xe05435,0x2d1c30],
  snow:[0x304c88,0xc4edf9,0x90b4e5],
  dusk:[0x4b2060,0xb852ad,0x201639],
  bloom:[0x782552,0xf989a8,0x482045],
  pyre:[0x8e210f,0xff7123,0x301822],
  rime:[0x154372,0x63c7f5,0xd1efff],
  eclipse:[0x261441,0x8143b6,0x1e294d],
  vesper:[0x084558,0x18a9b5,0x172947],
  briar:[0x15503a,0x95bc4a,0x862849],
  meridian:[0x291d74,0x846bdf,0x101733]
}
let embroidery
export function velvet(accessory=false){
  if(!embroidery){
    embroidery=texture(new URL('brocade.webp',import.meta.url))
    embroidery.flipY=false
    embroidery.anisotropy=8
  }
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,map:embroidery,roughness:.81})
  const grade={value:0}
  const dye=Array.from({length:9},()=>new T.Color())
  mat.customProgramCacheKey=()=>accessory?'wizard-trim':'wizard-robe'
  mat.onBeforeCompile=shader=>{
    shader.uniforms.grade=grade
    shader.uniforms.dye={value:dye}
    shader.vertexShader='uniform vec3 dye[9]; varying vec3 vFinish; varying vec3 vWeft;\n'+shader.vertexShader.replace('#include <color_vertex>',`
      float slot=floor(10.*color.r+.5);
      vColor=vec4(dye[int(slot)]*color.g,1.);
      vFinish=vec3(float(slot==5.||slot==6.),float(slot==7.),color.g);
      vWeft=position;
    `)
    if(accessory){
      shader.vertexShader='uniform float grade;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        // Collapse locked settings at their socket until reinforced.
        if(round(color.b*3.)>grade)transformed=vec3(0.);
      `)
    }
    shader.fragmentShader='uniform float grade; uniform vec3 dye[9]; varying vec3 vFinish; varying vec3 vWeft;\n'+shader.fragmentShader
      .replace('#include <map_fragment>','')
      .replace('#include <color_fragment>',`
        vec3 textile=texture2D(map,vMapUv).rgb;
        // One pair of cut stones per forge rank on each heraldic panel.
        vec2 uv=vMapUv*4.;
        vec2 panel=fract(uv);
        if(grade>0. && dot(floor(uv),vec2(1.,4.))<13.){
          float row=clamp(floor((panel.y-.25)*6.),0.,grade-1.);
          float d=abs(abs(panel.x-.5)-.353)+1.9*abs(panel.y-.333-row/6.);
          float aa=max(.004,fwidth(d));
          textile=mix(textile,vec3(1.,0.,0.),1.-smoothstep(.068-aa,.068+aa,d));
          textile=mix(textile,vec3(0.,0.,1.),1.-smoothstep(.044-aa,.044+aa,d));
        }
        float gilt=max(textile.r,vFinish.x);
        float crystal=max(textile.b,vFinish.y);
        vec3 base=mix(vColor.rgb,dye[2]*vFinish.z,textile.g*.8);
        base=mix(base,dye[6],textile.r);
        base=mix(base,dye[7],crystal);
        vec2 weave=vec2(vWeft.x+vWeft.z,vWeft.y)*1040.;
        float grain=sin(weave.x+weave.y)*cos(weave.x-weave.y);
        float fade=1.-smoothstep(1.,4.,length(fwidth(weave)));
        diffuseColor.rgb=base*(1.+.12*grain*fade);
      `)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=max(.08,roughness-.51*gilt-.54*crystal);')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=.61*gilt;')
      .replace('#include <emissivemap_fragment>',`
        float nap=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
        totalEmissiveRadiance+=.7*crystal*dye[7]+.07*gilt*dye[6]+.19*nap*dye[2]*(1.-gilt);
      `)
  }
  function tailor(item,under,color){
    const [ground,silk,lining]=dyes[item.key||item.id]
    const contrast=!accessory&&item.key&&under.id!=='wanderer'?dyes[under.id][1]:lining
    ;[0x151425,ground,silk,contrast,0x76462b,item.metal,0xffdc96,item.color,0x4b2c24].forEach((c,i)=>dye[i].setHex(c))
    if(validDye(color)){
      const pigment=new T.Color(color)
      dye[1].copy(pigment)
      dye[2].lerp(pigment,.7).lerp(new T.Color(0xffefdf),.1)
      dye[3].lerp(pigment,.65).multiplyScalar(.62)
      dye[0].lerp(pigment,.16)
    }
    dye[6].lerp(dye[5],.52)
    if(item.key==='rime'||item.id==='snow')dye[6].setHex(0xe0faff)
  }
  return {mat,tailor,grade}
}

// Pose-space offsets are generated once per cut, shared by the game and
// wardrobe. Three applies these before skinning in both colour and shadow passes.
const prepared=new WeakSet()
function pleats(g){
  if(prepared.has(g))return
  prepared.add(g)
  const p=g.attributes.position
  const shapes=Array.from({length:3},()=>new T.BufferAttribute(new Float32Array(3*p.count),3))
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),h=g.attributes.color.getZ(i)*Math.max(0,1.07-p.getY(i))
    const hem=h*h,back=1-T.MathUtils.smoothstep(z,-.29,.09)
    shapes[0].setXYZ(i,hem*.07,hem*.023*Math.cos(17*x),hem*.044*Math.sin(19*x))
    shapes[1].setXYZ(i,hem*.038*Math.sin(11*z),hem*.10,hem*back*-.39)
    shapes[2].setXYZ(i,h*x*.36,h*.33,-h*.28*back)
  }
  g.morphTargetsRelative=true
  g.morphAttributes.position=shapes
}
export function bindGarment(mesh,rig,model,joints){
  const body=model.getObjectByName('BAYC_Fur_Cheetah_GEO')
  const skin=body.skeleton
  const bones=joints.map(b=>rig.bones[b.name])
  mesh.bind(new T.Skeleton(bones,bones.map(b=>skin.boneInverses[skin.bones.indexOf(b)])),body.bindMatrix)
  mesh.frustumCulled=false
  mesh.castShadow=mesh.receiveShadow=true
  model.add(mesh)
}

export function vesture(source,rig,model,pins){
  const {mat,tailor,grade}=velvet()
  const body=model.getObjectByName('BAYC_Fur_Cheetah_GEO')
  // The same fitted breeches sit beneath every skirt. Exclude covered fur
  // triangles from this instance so the knees stay inside during a high step.
  const g=body.geometry,p=g.attributes.position,indices=g.index.array
  // The glove covers the hand from the wrist. Keep a small ankle overlap
  // at the boot opening so a flexed foot never exposes a gap.
  const keep=[],exposed=i=>(p.getY(i)>.951&&Math.abs(p.getX(i))<.717)||(p.getY(i)>.153&&p.getY(i)<.229)
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2]
    if(exposed(a)||exposed(b)||exposed(c))keep.push(a,b,c)
  }
  body.geometry=new T.BufferGeometry()
  for(const [key,attr] of Object.entries(g.attributes))body.geometry.setAttribute(key,attr)
  body.geometry.setIndex(keep)
  const suit=new T.SkinnedMesh(undefined,mat)
  bindGarment(suit,rig,model,source.getObjectByProperty('isSkinnedMesh',true).skeleton.bones)
  let wind=0,gather=0
  function dress(outfit,armor,color){
    const item=armor||outfit
    const name='Robe_'+(item.key||item.id)
    if(suit.name!==name){
      suit.name=name
      suit.geometry=source.getObjectByName(name).geometry
      pleats(suit.geometry)
      suit.updateMorphTargets()
    }
    tailor(item,outfit,color)
    pins.visible=name==='Robe_wanderer'
  }
  function flutter(dt,t,run,ride,tuck,stride){
    wind=T.MathUtils.damp(wind,run*(1-ride),9,dt)
    gather=T.MathUtils.damp(gather,Math.max(ride,Math.min(1,tuck)),17,dt)
    const reduced=globalThis.document?.body?.classList.contains('reduced')
    suit.morphTargetInfluences[0]=reduced?0:.38*Math.sin(2.7*t)+wind*.56*Math.sin(stride-1)
    suit.morphTargetInfluences[1]=wind
    suit.morphTargetInfluences[2]=gather
  }
  return {dress,flutter,mesh:suit,rank(value){grade.value=value}}
}
