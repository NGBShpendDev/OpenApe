import {regalia} from './art/world/regalia.js'
import {orchidGallery} from './arcade.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {fit} from './scene.js'
import {streetLighting,roadside} from './art/world/village-dress.js'
import {wall} from './parkour.js'
import {territories} from './frontier.js'
import {vaults} from './depths.js'
import {dressProp,finish} from './art/world/detail.js'

const {PI,cos,sin,hypot,atan2}=Math
const half=PI/2
const cube=new T.BoxGeometry(),pole=new T.CylinderGeometry(.45,.51,1,7)
const lathe=(curve,n)=>new T.LatheGeometry(curve.map(([x,y])=>new T.Vector2(x,y)),n)
const slab=lathe([[.51,-.5],[.49,.34],[.43,.48],[0,.5]],8)
const cap=lathe([[0,-.48],[.44,-.42],[.51,-.36],[.46,-.25],[.29,.25],[.13,.45],[0,.49]],15)
const snow=new T.SphereGeometry(.5,12,8),cone=new T.ConeGeometry(.5,1,6)
const aged=new T.MeshStandardMaterial({vertexColors:true,roughness:.87})
const lit=new T.MeshBasicMaterial({vertexColors:true})
// Batch all stationary wood, masonry and fittings under a single local
// transform. This leaves the wheel and birds free to move independently.
function batch(parent,mat=aged){
  const pieces=[]
  function part(shape,c,x,y,z,w,h,d,rz=0,ry=0,rx=0){
    const g=shape.clone()
    if(shape===slab){
      // The irregular edges follow the same outline down each face.
      const p=g.attributes.position
      for(let j=0;j<p.count;j++){
        const u=p.getX(j),v=p.getZ(j)
        const f=1+.11*sin(x+u*11+z*1.72+v*7)
        p.setXYZ(j,u*f,p.getY(j)+.064*cos(z+u*6-v*5),v*f)
      }
      g.computeVertexNormals()
    }
    g.scale(w,h,d).rotateX(rx).rotateZ(rz).rotateY(ry).translate(x,y,z)
    const col=new T.Color(c),colors=new Float32Array(g.attributes.position.count*3)
    for(let j=0;j<colors.length;j+=3)col.toArray(colors,j)
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    pieces.push(g)
  }
  part.done=()=>{
    const obj=new T.Mesh(mergeGeometries(pieces),mat)
    obj.receiveShadow=obj.castShadow=mat===aged
    parent.add(obj)
    for(const piece of pieces)piece.dispose()
    return obj
  }
  return part
}

// The same patch of cloth carries the local colours on the inn and the street.
function bunting(parent,tint,end,z){
  const coords=[],rgb=[],uv=[]
  for(let i=-9;i<=9;i++){
    if(i%3===0)continue
    const c=new T.Color(i%2?tint:0xf0bb6a)
    const x=end*i/9
    for(const [dx,dy] of [[-.295,0],[.295,0],[0,-.72]]){
      coords.push(x+dx,5.3+1.1*((x+dx)/end)**2+dy,z)
      rgb.push(c.r,c.g,c.b);uv.push(x,-dy)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals()
  const clock={value:0},gust={value:0},m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  m.onBeforeCompile=shader=>{
    shader.uniforms.wind=clock
    shader.uniforms.gust=gust
    shader.vertexShader='uniform float wind,gust;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float sway=sin(4.2*wind+position.x*.95);
      transformed.z+=(.22+.22*sway+gust*(.28+.16*sin(wind*7.+position.x)))*uv.y;
      transformed.y+=(.16*sway*sway+.23*gust)*uv.y;`)
  }
  parent.add(new T.Mesh(g,m))
  return (t,strength)=>{clock.value=t;gust.value=strength}
}

function swifts(parent){
  const geom=new T.BufferGeometry()
  const pts=new T.BufferAttribute(new Float32Array(5*6*3*3),3)
  geom.setAttribute('position',pts)
  const mesh=new T.Mesh(geom,new T.MeshBasicMaterial({color:0x251f24,side:T.DoubleSide}))
  parent.add(mesh);mesh.frustumCulled=false
  return t=>{
    let k=0
    for(let i=0;i<5;i++){
      const a=t*(.51+.022*i)+i*.31
      const r=7.4+i*.92, x=r*cos(a),y=11+sin(a*2)+i*.46,z=r*sin(a)
      const flap=Math.max(-.33,sin(14*t+i*1.79))*.32
      function point(u,v,w){pts.setXYZ(k++,x+u*cos(a)-w*sin(a),y+v,z+u*sin(a)+w*cos(a))}
      for(const s of [-1,1]){
        point(0,0,.24);point(.1*s,0,-.31);point(-.025*s,0,-.047)
        point(0,0,.097);point(.28*s,flap*.47+.058,.09);point(0,0,-.131)
        point(0,0,-.131);point(.28*s,flap*.47+.058,.09);point(.58*s,flap,-.183)
      }
    }
    pts.needsUpdate=true
  }
}

function mill(parent,x,y,z){
  const pivot=new T.Group();parent.add(pivot);pivot.position.set(x,y,z)
  const part=batch(pivot)
  part(pole,0x634532,0,0,0,.64,.94,.64,0,0,half)
  for(let i=0;i<16;i++){
    const a=i*PI/8
    if(i%2===0)part(cube,0x63402f,-.92*sin(a),.92*cos(a),0,.145,1.83,.24,a)
    for(const s of [-1,1])part(cube,0x342729,-1.64*sin(a),1.64*cos(a),.28*s,.67,.16,.095,a)
    part(cube,0x8f5a37,-1.7*sin(a),1.7*cos(a),0,.13,.49,.71,a)
  }
  part.done()
  return t=>pivot.rotation.z=t*.43
}

// Local X is transverse to the road. Local +Z points out from Lantern Mire.
// The central 7m and the two crossing lanes are reserved for the keeper,
// patrolling residents, their benches and the player's mount.
export async function buildVillages({scene,world,load,site,heraldry}){
  heraldry??=regalia(await load('world/regalia'))
  const low=new URLSearchParams(globalThis.location?.search).get('low')==='1'
  if(!low)finish(aged,1.21,1.12,.42)
  const assets=['world/arcade','world/wayhouse','world/streets','world/b_shop','world/b_sign','world/b_fence','b_shack','b_lodge','b_camp','b_shrooms','p_brazier']
  const models=new Map(await Promise.all(assets.map(async id=>[id,await load(id)])))
  // The four plazas are mutually distant. Reuse a single unshadowed lantern
  // for faces within the bell's reach and let the street halos do the rest.
  const keeperLight=new T.PointLight(0xffd195,0,10)
  // Switching the light count recompiles every lit shader in sight.
  // The lantern stays in the light list and fades to zero outside town.
  scene.add(keeperLight)
  const villages=territories.map((r,i)=>{
    const town=new T.Group(),near=new T.Group(),animations=[],detailed=[]
    town.name=vaults[i].village
    town.userData.village=true
    town.position.set(r.x*180,1.6,r.z*180)
    const yaw=town.rotation.y=atan2(r.x,r.z)
    scene.add(town);town.add(near);town.visible=false
    const pos=(x,z)=>[(180+z)*r.x+x*r.z,(180+z)*r.z-x*r.x]
    const lighting=streetLighting(near,low)
    const {fire,shadow,chimney}=lighting
    // One instanced draw per surface for the whole village. The street kit
    // uses ground-level pivots and faces +Z. The main approach is from -Z.
    const frontage=models.get('world/streets').getObjectByName(['Kiln','SnowGable','Orchid','Watch'][i])
    const facades=[],glassTint=[0xff6314,0xffac49,0x4dffd3,0xbe80ff][i]
    const glass=[]
    function facade(x,z,angle,scale=1){
      const m=new T.Matrix4().makeRotationY(angle)
      m.scale(new T.Vector3(scale,scale,scale))
      facades.push(m.setPosition(x,0,z))
    }
    function assemble(){
      frontage.traverse(o=>{
        if(!o.isMesh)return
        const m=o.material.clone(),lit=m.name==='LanternGlass'
        if(lit){
          m.emissive.setHex(glassTint)
          m.color.copy(m.emissive).multiplyScalar(.58)
          glass.push([m,[2.55,1.18,1.8,1.74][i]])
        }else if(!low)finish(m,m.name==='Masonry'?1.32:1.7,m.name==='Masonry'?1.65:.69,.32)
        const batch=new T.InstancedMesh(o.geometry,m,facades.length)
        batch.name=frontage.name+' · '+m.name
        batch.castShadow=!lit;batch.receiveShadow=!lit
        facades.forEach((matrix,j)=>batch.setMatrixAt(j,matrix))
        town.add(batch)
      })
      animations.push(t=>{
        const dusk=scene.userData.night||0
        for(const [m,intensity] of glass)m.emissiveIntensity=intensity*(1+dusk*.96+.045*sin(t*5.3+i))
      })
    }
    const solid=(x,z,w,d,h)=>{
      world.solids.push(wall(...pos(x,z),w,d,1.6+h,yaw))
      shadow(x,z,w,d)
    }
    const width=[3.62,4.14,3.95,3.87][i],zGate=[-8.19,-7.86,-7.7,-8.1][i]
    const light=heraldry.pair(town,i,width,zGate,1)
    for(const side of [-1,1]){
      solid(side*width,zGate,.54,.54,4.05)
      fire(side*width,2.95,zGate,r.color,2.67)
    }
    animations.push(t=>light.value=1.5+.19*sin(t*2.1+i)+.5*(scene.userData.night||0))
    // Collect fence spans as local transforms. Both the sculpted close
    // mesh and the base mesh share the same two draw calls per village.
    const rails=[]
    const object=(id,x,z,h,angle=0,parent=near,turn=0,y=-.03)=>{
      const m=fit(models.get(id).clone(),h,turn)
      m.position.set(x,y,z);m.rotation.y=angle
      if(!low){
        dressProp(m,id)
        if(m.setDetail)detailed.push(m)
      }
      if(id==='world/b_fence'){
        m.updateMatrixWorld(true)
        m.traverse(part=>{if(part.isMesh)rails.push(part)})
      }else parent.add(m)
      return m
    }
    const wood=batch(town),stone=batch(near),lights=batch(town,lit)
    let seed=487+i
    const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)
    roadside(near,i,rand,low)
    const paving=[0x67534a,0x8a959e,0x706472,0x5a555e][i]
    for(let k=-16;k<=16;k++)for(let row=-2;row<=2;row++){
      const x=k*.95+(row%2)*.38,z=row*.68+(rand()-.5)*.1
      if(Math.abs(x)<2&&rand()<.67)continue
      if(i===2&&Math.abs(x)<5.4){for(let j=0;j<5;j++)rand();continue}
      stone(slab,new T.Color(paving).multiplyScalar(.67+rand()*.49),x,-.062,z,.93+rand()*.24,.17+rand()*.033,.73+rand()*.18,0,rand()*.36)
    }
    // Broken pavers sink into the mud outside the busiest part of the lane.
    const lanes=[4,3,2,5][i]
    for(let k=-17;k<=17;k++){
      if(Math.abs(k)<3||i===0&&k<-10)continue
      for(let j=-lanes;j<=lanes;j++){
        if(rand()<(i===2?.54:.19)+Math.abs(j/lanes)*.29)continue
        const z=k*.805+rand()*.115,x=j*.599+.24*sin(z*1.41)
        const c=new T.Color(paving).multiplyScalar(.55+rand()*.67)
        if(i===2){for(let j=0;j<4;j++)rand();continue}
        stone(slab,c,x,-.074,z,.51+rand()*.32,.181+rand()*.071,.75+rand()*.24,0,rand()*.75)
      }
    }
    for(const side of [-1,1]){
      shadow(side*10,1.8,1.22,.52)
      shadow(side*1.7,3,.78,.69)
    }
    function inn(side,z,scale=1){
      const x=12.42*side
      const home=models.get('world/wayhouse').clone()
      home.scale.setScalar(scale);home.position.set(x,0,z);home.rotation.y=-side*half
      town.add(home)
      home.traverse(m=>{
        if(!m.isMesh)return
        m.castShadow=m.receiveShadow=true
        if(m.material.name==='Rushlight'){
          m.material=m.material.clone()
          glass.push([m.material,1.32])
        }else if(m.material.name==='Slates'){
          m.material=m.material.clone()
          if(i===1)m.material.map=null
          m.material.color.set([0xbd6c4e,0xd9f8ff,0x9b71c9,0x6a778f][i])
          if(!low)finish(m.material,.93,.74,.63)
        }else if(!low&&m.material.name==='Limewash'){
          finish(m.material,1.39,1.2,.38)
        }
      })
      if(i===1){
        facade(x,z-2.68*scale,PI,scale)
        fire(x,4.7*scale,z-3.62*scale,glassTint,2.36*scale)
        // Icicles grow under the outer rows, away from the smoke flue.
        for(const edge of [-1,1])for(let j=0;j<24;j++){
          const u=sin(j*91.7+side)
          if(u<-.54)continue
          const length=(.29+.44*u*u)*scale
          const dx=(j*.237-2.72)*scale,dz=edge*3.19*scale
          stone(cone,0xaecfe2,x+dx,3.67*scale-length*.5,z+dz,.14,length,.115,PI)
        }
      }
      solid(x,z,2.58*scale,2.73*scale,6.8*scale)
      chimney(x+side*.89*scale,7.49*scale,z+1.61*side*scale)
      for(const s of [-1,1])fire(x-side*2.56*scale,2*scale,z+s*1.74*scale,0xff983d,2)
    }
    function market(side,z,twist=0){
      const x=side*(i===2?13.5:12.4)
      const shop=object('world/b_shop',x,z,6.09,-side*half+twist,town,-half)
      shop.name=town.name+' market'
      site('merchant',...pos(x-side*3.15,z),'Trade · '+town.name+' armorer',{range:3.1,region:i+1})
      solid(x,z,2.54,2.76,5.3)
    }
    function tower(x,z,h){
      const kiln=i===0,k=h/(kiln?11.11:14.42)
      facade(x,z,PI,k)
      const r=(kiln?1.96:1.85)*k
      solid(x,z,r,r,h*(kiln?.94:.68))
      for(const [a,y] of [[PI,kiln?1.66:3.49],[-Math.sign(x)*half,kiln?1.66:3.49]]){
        fire(x+sin(a)*(r+.12),y*k,z+cos(a)*(r+.12),glassTint,3.46*k)
        if(!kiln)fire(x+sin(a)*1.76*k,7.91*k,z+cos(a)*1.76*k,glassTint,3.73*k)
      }
      if(kiln){
        chimney(x,10.41*k,z);chimney(x+.36,10.86*k,z)
        fire(x,10.69*k,z,glassTint,4.75*k)
      }
    }
    function shack(x,z){
      object('b_shack',x,z,7.1,-Math.sign(x)*half,town,-half)
      solid(x,z,2.59,2.38,6.3)
    }
    if(i===0){
      inn(-1,-8.4);shack(12.4,-8.32);market(1,8.6,-.25);tower(-10.72,9.31,10)
    }else if(i===1){
      market(1,-7.6,.31);shack(-13.4,-9.75);inn(-1,7.7,.97);inn(1,9.6,1.19)
    }else if(i===2){
      inn(-1,-8.4,.85);market(1,-8.6,.2)
      object('b_lodge',11.8,8.74,9.63,-2.61,town,PI)
      solid(11.8,8.74,3.2,3.26,7.9)
      object('b_lodge',-12.2,7.23,7.56,2.13,town,PI)
      solid(-12.2,7.23,2.6,2.73,6.62)
      for(const [x,z,k] of [[11.8,8.74,1.04],[-12.2,7.23,.85]]){
        const a=PI+Math.sign(x)*.45
        facade(x+sin(a)*2.01*k,z+cos(a)*2.01*k,a,k)
        for(const side of [-1,1]){
          fire(x+(sin(a)*3.86+cos(a)*1.19*side)*k,2.58*k,z+(cos(a)*3.86-sin(a)*1.19*side)*k,glassTint,2.4)
        }
      }
    }else{
      inn(1,-9);market(-1,-7.7)
      tower(-10.24,7.68,13.44);tower(13.57,10.87,11.5)
    }
    if(i===2)animations.push(orchidGallery(town,models.get('world/arcade'),solid,fire,scene,low))
    assemble()
    if(i===0){
      animations.push(mill(town,12.38,2.12,-11.22))
      solid(12.38,-11.22,1.86,.33,4)
      // A boarded causeway between the mill and the keeper.
      for(let j=0;j<17;j++)stone(cube,j%2?0x6c4933:0x75553e,0,.037,-15.3+j*.39,6.1,.105,.372)
      for(const s of [-1,1]){
        wood(cube,0x623f27,s*3.17,.79,-12.18,.17,.15,6.72)
        for(let j=0;j<4;j++)wood(pole,0x513424,s*3.17,.49,-15.3+2.08*j,.23,1.02,.23)
        solid(s*3.17,-12.18,.095,3.32,.91)
      }
    }
    // Suspended lanterns make the settlement legible from the trail.
    const cloth=[0xb2301a,0x277393,0x7b36ba,0x564091][i]
    for(const z of [[-12.6,12.7],[7.2],[-10.4],[-12.6]][i]){
      for(const s of [-1,1]){
        wood(pole,0x50362b,s*7.5,3.27,z,.215,6.76,.215)
        wood(pole,0xb28b51,s*7.5,6.47,z,.31,.22,.31)
        solid(s*7.5,z,.1,.1,6.63)
      }
      for(let k=-9;k<=9;k++){
        const x=7.5*k/9,y=5.3+1.1*(k/9)**2
        if(k<9)wood(cube,0x45332c,x+.417,y+.55*(2*k+1)/81,z,.873,.043,.044,atan2(1.1*(2*k+1)/81,.833))
        if(k%3===0){
          const shade=k%2===0?0xffb158:r.color
          lights(pole,new T.Color(shade).multiplyScalar(3),x,y-.37,z,.27,.37,.27)
          for(const j of [-1,1])wood(pole,0x423229,x,y-.37+.23*j,z,.36,.099,.36)
          wood(pole,0x493929,x,y-.12,z,.042,.26,.042)
          if(!low||!k)fire(x,y-.37,z,shade,1.52)
        }
      }
      animations.push(bunting(town,cloth,7.5,z))
    }
    for(const s of [-1,1]){
      for(const k of [-1,1]){
        const x=16.88*s,z=k*5.2
        object('world/b_fence',x,z,1.44)
        solid(x,z,.115,1.06,1.36)
        for(let j=0;j<23;j++){
          const dx=x+rand()-.55,dz=z+rand()*3.3-1.65,h=.25+rand()*.51
          if(i===1)stone(snow,0xe2edf7,dx,.06,dz,h,.18,h*1.5)
          else stone(cone,i===2?0x579674:0x73653a,dx,.19,dz,.143,h,.17,rand()-.5,rand()*PI)
        }
        if(i===2){
          object('b_shrooms',s*8.25,k*4.45,1.7+s*.33)
          fire(s*8.25,1.1,k*4.45,r.color,2.45)
        }
        if(i===3||i===0){
          object('p_brazier',s*8.32,k*4.26,1.62)
          solid(s*8.32,k*4.26,.34,.34,1.51)
          fire(s*8.32,1.52,k*4.26,i===3?r.color:0xff7e28,3.32)
        }
        if(i===1){
          for(let j=0;j<12;j++){
            const length=.3+rand()*.68
            stone(cone,0xb2e8f5,x*.45,.36,k*(6.15+j*.32),.21,length,.23,rand()*.45-.2)
          }
        }
      }
    }
    // Carved roadside markers, snow drifts, and fruiting rings frame the
    // passage from the normal third-person approach to each settlement.
    for(const side of [-1,1]){
      if(i===3){
        for(let j=0;j<6;j++){
          const x=side*(3.95+.37*sin(j)),z=3.62+j*1.78,h=j%3===0?2.57:.47+rand()*.94
          stone(cube,0x524857,x,h*.48,z,.57,h,.58,.11*side,.19)
          stone(slab,0x817169,x-.05*h*side,h,z,.79,.14,.79)
          stone(slab,0x444451,x,.157,z,.92,.35,.91)
          for(const y of [.34,.77]){
            stone(cube,0x98784a,x-.08*h*y*side,h*y,z,.655,.072,.65,.11*side,.19)
          }
          if(j%3===0){
            lights(cone,0xde92ff,x-.05*h*side,h+.36,z,.32,.63,.32)
            fire(x,h+.35,z,0xdd8dff,2.41)
          }
          solid(x,z,.32,.32,h)
        }
      }else if(i===2){
        for(let j=0;j<6;j++){
          const size=.56+rand()**2*1.81,x=side*(4.15+rand()),z=3.48+j*1.7
          const hue=j%2?0x6698e0:0xb977cf
          stone(pole,0x96b1a0,x,size*.4,z,.18*size,size*.81,.18*size)
          lights(snow,0x79e6f5,x,size*.79,z,size*.77,size*.112,size*.77)
          stone(cap,hue,x,size*.966,z,size*.91,size*.43,size*.91)
          for(let q=0;q<11;q++){
            const a=2.401*q,r=.087+.022*q,y=1.22-r*.98
            stone(snow,0xdedfec,x+size*r*cos(a),size*y,z+size*r*sin(a),size*.077,size*.065,size*.072)
          }
          fire(x,size*.7,z,0x81e5ff,1.7)
        }
      }else{
        for(let j=0;j<6;j++){
          const z=3.34+j*1.79,x=side*(i===0?5.13:4.68)
          object('world/b_fence',x,z,1.12)
          solid(x,z,.11,.88,1.1)
          if(i===1)for(let k=0;k<4;k++){
            const d=rand()*1.43+.69
            stone(snow,0xc6d6dc,x+rand()-.5,.055,z+rand()-.5,d,d*.49,d*1.14)
          }
        }
      }
    }
    object('world/b_sign',-4.5,-13.74,2.6,PI,near,-half)
    solid(-4.5,-13.74,.32,.28,2.6)
    object('b_camp',8.89,-12.65,1.54)
    solid(8.89,-12.65,.56,.56,1.28)
    fire(8.89,.53,-12.65,0xff8927,3.75)
    site('cooking',...pos(8.89,-12.65),'Cook a meal')
    const bush=object('b_shrooms',-8.92,12,1.1)
    site('foraging',...pos(-8.92,12),'Gather marsh herbs',{bush})
    const fenceBatches=new Map()
    function refreshRails(){
      for(const b of fenceBatches.values())b.count=0
      for(const part of rails){
        const g=part.geometry
        if(!fenceBatches.has(g)){
          const b=new T.InstancedMesh(g,part.material,rails.length)
          b.receiveShadow=b.castShadow=true
          b.count=0
          fenceBatches.set(g,b)
          near.add(b)
        }
        const b=fenceBatches.get(g)
        b.setMatrixAt(b.count++,part.matrixWorld)
      }
      for(const b of fenceBatches.values()){
        b.visible=b.count>0
        if(b.visible){b.instanceMatrix.needsUpdate=true;b.computeBoundingSphere()}
      }
    }
    refreshRails()
    let oldX=Infinity,oldZ=Infinity
    animations.push(lighting.done())
    wood.done();stone.done();lights.done()
    if(!low)animations.push(swifts(town))
    return (t,p)=>{
      const dx=p.x-town.position.x,dz=p.z-town.position.z,d=hypot(dx,dz)
      town.visible=d<(low?78:115)
      if(!town.visible)return
      if(d<32){
        const [x,z]=pos(1.32,-2.59)
        keeperLight.position.set(x,5.19,z)
        keeperLight.intensity=(1.2+12.8*(scene.userData.night||0))*(1-T.MathUtils.smoothstep(d,19,32))
      }
      near.visible=d<(low?38:54)
      if(!low&&near.visible&&(p.x-oldX)**2+(p.z-oldZ)**2>.64){
        oldX=p.x;oldZ=p.z
        for(const obj of detailed){
          const [x,z]=pos(obj.position.x,obj.position.z)
          obj.setDetail((x-p.x)**2+(z-p.z)**2)
        }
        refreshRails()
      }
      for(const animate of animations)animate(t,scene.userData.wind||0)
    }
  })
  return (t,p)=>{
    keeperLight.intensity=0
    if(p)for(const tick of villages)tick(t,p)
  }
}
