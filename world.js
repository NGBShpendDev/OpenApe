import {surfaceLimit,radius} from './biomes.js'
// Mudtopia. Heights in metres. The same triangulated field drives water,
// character movement, vegetation roots and the map's dry routes.
import {crossings} from './crossing.js'
import * as T from 'three'
import {vaults} from './depths.js'
import {banks} from './banks.js'
import {seaHeight,seaTrail} from './shoals.js'
import {weights} from './biomes.js'
import {invaders,wrecks} from './frontier.js'
import {terrainMaterial} from './art/world/terrain.js'
import {faultTexture,populateFrontiers} from './art/world/frontiers.js'
import {ancientGrove} from './art/world/cypress.js'
import {finish} from './art/world/detail.js'
import { Reflector } from 'three/addons/objects/Reflector.js'

const {sin,cos,hypot,min,max,abs,floor} = Math
const tau = Math.PI*2, edge = 424, n = 2*edge + 1
const clamp = x => max(0,min(1,x))
const smooth = x => { x = clamp(x); return x*x*(3-2*x) }
const field = new Float32Array(n*n)
const paths = new Float32Array(n*n)
const glades = [[0,7,14,1.32],[-40,-18,9,1.6],[43,-25,9,1],[0,-74,16,2.5],[-75,60,9,1],[76,55,9,1.6],[0,32,9,1.25],
  [-111,-81,11,1.9],[112,-91,11,2.1],[-36,129,11,.74],[85,117,11,2.3]]
const sectors=new Uint8Array(n*n*4)
const arenas=[[-270,0,22,6.2],[270,0,22,4.1],[0,270,22,2.1],[0,-300,25,7.6]]
const gates=vaults.map(d=>d.gate)
const waypoints=[...crossings.map(d=>[d.x,d.z,14,1.6]),...arenas,...gates.map(([x,z])=>[x,z,7,1.6]),...wrecks.map(([,x,z])=>[x,z,8,1.6])]
for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) {
  waypoints.push([a*180,b*180,9,1.6],[a*220,b*220,10,2.1])
}
// The four roads branch at the original clearings. Keep a central strip
// passable in the outer sector so quest markers always stand on dry ground.
function outerRoad(x,z) {
  const u=abs(x),v=abs(z)
  let d=99
  if(u>=39&&v<66) {
    const t=clamp((u-40)/125)
    const bend=(x>0?-25:-18)*(1-smooth(t))+sin(2*t*tau)*6
    d=min(d,abs(z-bend))
  }
  if(z>=32&&u<34) {
    const t=clamp((z-32)/133)
    d=min(d,abs(x-(7+5*sin(2*t*tau))*sin(t*Math.PI)))
  }
  if(z<=-68&&u<34){
    const t=clamp((-z-68)/97)
    d=min(d,abs(x+12*sin(Math.PI*t)+6*sin(t*tau)*sin(Math.PI*t)))
  }
  return d
}
function frontiers(x,z,k,base) {
  const [ash,frost,lumen,north]=weights(x,z)
  sectors[4*k]=255*ash;sectors[4*k+1]=255*frost;sectors[4*k+2]=255*lumen;sectors[4*k+3]=255*north
  const f=ash+frost+lumen+north
  const fold=sin(.077*x-.045*z)+.7*sin(.088*z+.034*x)+.36*cos(.18*x+.077*z)
  const crease=cos(x*.13+sin(z*.041)*2)*sin(z*.128+.6*sin(.11*x))
  const spur=max(0,fold+.65*crease)
  return base*(1-f)
    +ash*(3.2+4*fold+2*crease+spur*spur*2.28+.46*sin(.5*x+.41*z))
    +frost*(.41+5*fold+crease*1.93+spur*spur*2.6-2*cos(z*.11+x*.014))
    +lumen*(.9+2.8*fold+1.48*crease+spur*spur*.54)
    +north*(-2.45+3.4*fold+3.2*crease+spur*spur*2.45)
}
const lairs=invaders.filter(m=>!m[7]).map(m=>[m[2],m[3]])
function clearPass(x,z,margin=0) {
  const long=max(abs(x),abs(z)),across=min(abs(x),abs(z))
  if(abs(long-180)<17+max(0,margin)&&across<21+max(0,margin))return false
  const rear=z<0&&-z>abs(x)?300:270
  if(long>=rear+21-margin&&long<=rear+37+margin&&across<24+margin)return false
  return outerRoad(x,z)>3.8+margin && lairs.every(([a,b])=>(x-a)**2+(z-b)**2>(3+margin)**2) && waypoints.every(([a,b,r])=>(x-a)**2+(z-b)**2>(r+margin)**2)
}

// The bends are fixed so the road junctions are visible from the starting berm.
function trail(x,z) {
  let d=99
  if (z>=-75 && z<=32) d=abs(x - (z>0 ? 1.3*sin(z*.26) : -3.8*sin(z*tau/36)*cos(z*Math.PI/90)+2.4*smooth((-z-43)/9)*sin(z*.26)))
  if (x>=-40 && x<=43) d=min(d,abs(z-3+abs(x)*.59-2*sin(x*.165))*.86)
  if (x>=-75 && x<=76) d=min(d,abs(z-32-abs(x)*.35-4*sin(x*.096))*.93)
  return d
}
for(let j=0; j<n; ++j) for(let i=0; i<n; ++i) {
  const x=i-edge,z=j-edge, k=j*n+i
  const radius=Math.sqrt(x*x+z*z)
  if(radius>411){field[k]=-4;continue}
  const d=trail(x,z)
  const detail=.125*sin(.57*x+.23*z)*sin(.65*z)+.06*cos(1.31*z-.61*x)
  const hills=smooth((radius-58)/85)
  let y= -1.15 + hills*.64 + (2+hills*5)*(
    .69*sin(.078*x+.05*z)*cos(z*.101)+.61*cos(.055*z-.114*x)+
    .23*sin(.22*x+sin(z*.21)*1.3)*cos(.21*z-.064*x)+.29*sin(.067*x+.193*z)
  )
  // The estuary runs on both sides of the causeway.
  const bay = smooth((65-hypot(1.9*x,z+21))/18)
  y += bay*(min(y,-.78+.37*sin(.13*z+.3*x))-y)
  let crown=.76+.23*cos(.22*z-.18*x)+.22*sin(.16*x+.11*z)
  const raised=smooth((6.5-d+.45*sin(z*.53+x*.61))/4.8)
  y+=raised*(crown-y)
  for (const [gx,gz,r,h] of glades) {
    if(abs(x-gx)>r+4||abs(z-gz)>r+4)continue
    const distance=hypot(x-gx,z-gz)
    const s=smooth((r+3.6-distance)/5.9)
    y += s*(h-y)
  }
  // A high bank falls away towards the clubhouse, with a small inlet to the east.
  const g=hypot(x,z-7)
  const bank=smooth((16-g)/9)
  y += bank*(1.58+min(.8,(z-7)*.083)-y)
  const inlet=smooth((9-hypot(x-15.5,z-8))/7)
  y+=inlet*(-.97-y)
  paths[k] = smooth((2.35+.26*sin(.76*x+.54*z)-d)/1.65)
  y+=detail*(1-.65*paths[k])
  if(radius>143)y=frontiers(x,z,k,y)
  const road=outerRoad(x,z)
  if(road<10) {
    const ramp=smooth((radius-65)/100)
    let bank=1.07+.74*ramp+.23*sin(radius*.18)
    if(radius>213){
      const north=-z>abs(x)
      const target=north?7.6:z>abs(x)?2.1:x<0?6.2:4.1
      bank=2.1+(target-2.1)*smooth((radius-229)/(north?42:18))
    }
    const blend=smooth((9.5-road+.34*sin(.45*radius))/6.1)
    y+=blend*(bank+.18*detail-y)
    paths[k]=max(paths[k],smooth((2.73+.29*sin(.49*radius)-road)/1.62))
  }
  if(radius>152) for(const [gx,gz,r,h] of waypoints){
    if(abs(x-gx)>r+13||abs(z-gz)>r+13)continue
    const dist=hypot(x-gx,z-gz)
    y+=smooth((r+12.5-dist)/11)*(h-y)
    paths[k]*=smooth((dist-r*.43)/(.53*r))
  }
  // Four market terraces. A cross street opens along the passage road.
  if(radius>148&&radius<216) {
    const f=abs(max(abs(x),abs(z))-180),u=min(abs(x),abs(z))
    const bank=smooth((28-f)/12)*smooth((32-u)/12)
    y+=bank*(1.6-y)
    paths[k]=max(paths[k],bank*smooth((3.15-min(f,u))/1.77))
  }
  // A level rock foundation under the monuments behind the four arenas.
  if(radius>286&&radius<352) {
    const north=-z>abs(x)
    const behind=max(abs(x),abs(z))-(north?300:270)
    const across=min(abs(x),abs(z))
    const shelf=smooth((behind-16)/7)*smooth((47-behind)/11)*smooth((37-across)/12)
    const level=north?7.6:z>abs(x)?2.1:x<0?6.2:4.1
    y+=shelf*(level-y)
  }
  // Grade the courtyard before baking the terrain and its collision heights.
  const rise=smooth((25-abs(x))/5)*smooth((19-abs(z-42))/5)
  y+=rise*(1.25-y)
  paths[k]=max(paths[k],rise*smooth((3-abs(x))/2)*smooth((39-z)/2))
  field[k]=y-(3+max(0,y))*smooth((radius-374)/28)
}

// Give roaming monsters in deep channels small intertidal ledges.
for(const [x,z] of lairs) {
  const center=(z+edge)*n+x+edge
  if(field[center]>=.05)continue
  for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++){
    const k=center+n*j+i
    field[k]+=max(0,.22-field[k])*smooth((7-hypot(i,j))/5)
  }
}
function sample(a,x,z) {
  x+=edge; z+=edge
  if (x<0 || z<0 || x>=n-1 || z>=n-1) return a===field?-4:0
  const i=floor(x),j=floor(z),k=j*n+i,u=x-i,v=z-j
  return u+v<=1 ? a[k]*(1-u-v)+a[k+1]*u+a[k+n]*v :
    a[k+n+1]*(u+v-1)+a[k+n]*(1-u)+a[k+1]*(1-v)
}
export function trailValue(x,z) { return x*x+z*z<346**2?sample(paths,x,z):max(sample(paths,x,z),seaTrail(x,z)) }
export function height(x,z) { if(x>surfaceLimit)return 1.6
  const old=sample(field,x,z)
  return x*x+z*z<344**2?old:max(old,seaHeight(x,z)) }

// Coarse cells share every perimeter vertex with the full metre grid so
// the water line never opens into cracks when adjacent patches change LOD.
function ridgeIndices(x,z,width) {
  const out=[]
  const id=(i,j)=>(z+j)*n+x+i
  for(let j=0;j<width;j+=4)for(let i=0;i<width;i+=4) {
    const right=min(width,i+4), bottom=min(width,j+4)
    if(i>0 && j>0 && right<width-1 && bottom<width-1){
      out.push(id(i,j),id(i,bottom),id(right,j),id(i,bottom),id(right,bottom),id(right,j))
      continue
    }
    if(right-i===1 || bottom-j===1) {
      for(let v=j;v<bottom;v++)for(let u=i;u<right;u++)
        out.push(id(u,v),id(u,v+1),id(u+1,v),id(u,v+1),id(u+1,v+1),id(u+1,v))
      continue
    }
    const ring=[]
    for(let v=j;v<bottom;v+=i===0?1:4) ring.push(id(i,v))
    for(let u=i;u<right;u+=bottom>=width-1?1:4)ring.push(id(u,bottom))
    for(let v=bottom;v>j;v-=right>=width-1?1:4)ring.push(id(right,v))
    for(let u=right;u>i;u-=j===0?1:4)ring.push(id(u,j))
    const middle=id(i+2,j+2)
    for(let q=0;q<ring.length;q++)out.push(middle,ring[q],ring[(q+1)%ring.length])
  }
  return out
}

function terrain(scene,tex,player,weather,low,coast,clock) {
  const g=new T.PlaneGeometry(n-1,n-1,n-1,n-1).rotateX(-Math.PI/2)
  const p=g.attributes.position
  for(let k=0;k<field.length;++k) p.setY(k,field[k])
  g.computeVertexNormals()
  g.setAttribute('road',new T.BufferAttribute(paths,1))
  g.setAttribute('region',new T.BufferAttribute(sectors,4,true))
  const m=terrainMaterial(tex,player,weather,low)
  const reeds=breeze(new T.MeshLambertMaterial({map:tex.reed,side:T.DoubleSide,alphaTest:.48}),clock,player)
  const updateBanks=banks(scene,m,coast,low,fronds(),reeds,player)
  // Share the attribute buffers but split indices for frustum culling.
  const tiles=[]
  const tile=53
  for(let j=0;j<n-1;j+=tile)for(let i=0;i<n-1;i+=tile) {
    const indices=new Uint32Array(tile*tile*6)
    for(let row=0;row<tile;row++) {
      const offset=((j+row)*(n-1)+i)*6
      indices.set(g.index.array.subarray(offset,offset+6*tile),6*row*tile)
    }
    const patch=new T.BufferGeometry()
    for(const [name,a] of Object.entries(g.attributes)) patch.setAttribute(name,a)
    patch.setIndex(new T.BufferAttribute(indices,1))
    patch.boundingSphere=new T.Sphere(new T.Vector3(i+tile*.5-edge,0,j+tile*.5-edge),49)
    const ground=new T.Mesh(patch,m)
    ground.receiveShadow=true
    scene.add(ground)
    const distant=new T.BufferGeometry()
    for(const [name,a] of Object.entries(g.attributes)) distant.setAttribute(name,a)
    distant.setIndex(ridgeIndices(i,j,tile))
    distant.boundingSphere=patch.boundingSphere
    tiles.push({ground,patch,distant})
  }
  return position=>{
    updateBanks(position)
    for(const {ground,patch,distant} of tiles){
      const c=patch.boundingSphere.center
      const d=(position.x-c.x)**2+(position.z-c.z)**2
      ground.visible=d<285**2
      ground.geometry=d<84**2?patch:distant
    }
  }
}

function estuary(scene,tex,clock,player,low,sunDirection,conditions) {
  const tint=new T.DataTexture(sectors,n,n,T.RGBAFormat)
  tint.minFilter=tint.magFilter=T.LinearFilter
  tint.needsUpdate=true
  const depths=new T.DataTexture(Uint8Array.from(field,h=>255*clamp(-h/2)),n,n,T.RedFormat)
  depths.minFilter=depths.magFilter=T.LinearFilter
  depths.needsUpdate=true
  const shader={
    name:'Estuary',
    uniforms:{...Reflector.ReflectorShader.uniforms,...T.UniformsLib.fog},
    vertexShader:`
      #include <common>
      #include <fog_pars_vertex>
      uniform mat4 textureMatrix;
      varying vec4 coord;
      varying vec3 point;
      void main(){
        coord=textureMatrix*vec4(position,1.);
        point=(modelMatrix*vec4(position,1.)).xyz;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      #include <common>
      #include <fog_pars_fragment>
      uniform sampler2D tDiffuse,eddy,depths,noiseMap,regions;
      uniform float tick;
      uniform vec3 actor,sunDirection;
      uniform vec4 conditions;
      varying vec4 coord;
      varying vec3 point;
      void main(){
        vec2 q=point.xz;
        float t=tick;
        float s=texture2D(depths,q/${n}.0+.5).r;
        vec4 region=texture2D(regions,q/${n}.0+.5);
        float a=texture2D(noiseMap,q*vec2(.023,.064)+vec2(t*.004,t*.007)).r;
        float b=texture2D(noiseMap,q.yx*vec2(.033,.017)+vec2(-t*.005,t*.003)).r;
        float c=texture2D(eddy,q*.047+vec2(-t*.008,.004*t)).r;
        vec3 v=normalize(cameraPosition-point);
        vec2 radial=q-actor.xz;
        float d=length(radial);
        float wake=(1.-smoothstep(.1,.63,actor.y))*(1.-smoothstep(.4,3.2,d));
        float rings=sin(13.*d-t*9.)*wake;
        // Swell and capillary waves travel along three different fetches.
        vec2 swell=vec2(.8,.6)*sin(dot(q,vec2(3.1,2.6))+1.46*t+a*.54)
                  +vec2(-.6,.8)*sin(dot(q,vec2(-6.2,8.4))-2.8*t+b*.86)
                  +vec2(.28,.74)*sin(dot(q,vec2(5.,19.))+3.4*t+a*1.53);
        vec2 chop=vec2(texture2D(noiseMap,q*.079+t*.014).r,texture2D(noiseMap,q*.081-t*.005).r)-.61;
        vec2 ripples=vec2(a-.63,b-.63)*.23+.019*swell+.106*chop;
        ripples+=.095*rings*radial/max(.01,d);
        vec3 normal=normalize(vec3(ripples.x,1.,ripples.y));
        float f=pow(1.-clamp(dot(v,normal),0.,1.),3.);
        vec2 uv=coord.xy/coord.w+ripples*vec2(.09,.22);
        vec3 refl=texture2D(tDiffuse,clamp(uv,.001,.999)).rgb;
        vec3 pool=mix(vec3(.044,.066,.041),vec3(.009,.021,.025),smoothstep(.0,.79,s));
        pool+=vec3(.055,.073,.043)*c*(1.-s)*(.45+a);
        pool=mix(pool,vec3(.092,.024,.017)*(.56+a),region.x);
        pool=mix(pool,mix(vec3(.132,.467,.608),vec3(.013,.136,.258),s),region.y);
        pool=mix(pool,mix(vec3(.017,.27,.244),vec3(.047,.016,.15),s),region.z);
        float night=conditions.y;
        float obscured=max(conditions.z*.86,conditions.w);
        vec3 light=normalize(sunDirection);
        vec3 illumination=mix(vec3(1.,.71,.42),vec3(.44,.65,.97),night);
        float shine=mix(1.,.25,night)*(1.-.92*obscured);
        pool*=mix(vec3(1.),vec3(.24,.37,.58),night)*(1.-.31*obscured);
        float glint=max(0.,dot(reflect(-v,normal),light));
        vec3 water=mix(pool,refl*vec3(.77,.86,.87),.12+.63*f);
        water+=region.z*vec3(.028,.72,.67)*c*(.29+.43*(1.-s));
        water+=region.y*vec3(.028,.09,.14)*(.37+c);
        water+=region.x*vec3(.39,.028,.009)*max(.0,.86-s+c*.34);
        water+=illumination*shine*(pow(glint,46.)*.085+pow(glint,725.)*3.2);
        water+=vec3(.32,.47,.42)*(1.-.53*night)*(smoothstep(.73,.99,rings)+.28*(1.-smoothstep(0.,.065,s+c*.11)))*a;
        gl_FragColor=vec4(water,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  }
  const water=new Reflector(new T.PlaneGeometry(2*(radius+480),2*(radius+480)),{shader,textureWidth:448,textureHeight:300,multisample:0})
  water.rotation.x=-Math.PI/2
  water.material.fog=true
  Object.assign(water.material.uniforms,{regions:{value:tint},depths:{value:depths},eddy:{value:tex.eddy},noiseMap:{value:tex.mud},actor:player,tick:clock,sunDirection,conditions})
  // Reuse the last projected reflection between samples. The surface keeps
  // animating at full speed. A fast camera turn refreshes the sample early.
  const reflect=water.onBeforeRender, oldRotation=new T.Quaternion()
  let last=-1
  water.onBeforeRender=function(renderer,world,camera) {
    if(clock.value-last<.067 && oldRotation.angleTo(camera.quaternion)<.095) return
    last=clock.value; oldRotation.copy(camera.quaternion)
    reflect.call(this,renderer,world,camera)
  }
  if(low) {
    water.onBeforeRender=()=>{}
    water.material.fragmentShader=water.material.fragmentShader.replace(
      'texture2D(tDiffuse,clamp(uv,.001,.999)).rgb',
      'mix(vec3(.068,.096,.104),mix(vec3(.54,.448,.327),vec3(.051,.103,.188),conditions.y),smoothstep(.53,1.,dot(reflect(-v,normal),sunDirection)+.08*a))*(1.-.48*conditions.z)'
    )
  }
  scene.add(water)
}

// One draw per species and LOD. Spatial bins bound the CPU work and only
// rebuild the visible matrix buffers when we cross a two-metre cell.
function grove(scene,updates,geo,material,list,near,far,shadow=false) {
  if(!list.length) return
  const bins=new Map(), stride=20
  const tmp=new T.Object3D()
  for(const item of list) {
    const {x,y,z,size,yaw,tilt=0,tint=0xffffff,wide=1}=item
    const id=floor(x/stride)+100*floor(z/stride)
    if(!bins.has(id)) bins.set(id,[])
    tmp.rotation.set(0,yaw,tilt,'YXZ')
    tmp.position.set(x,y,z)
    tmp.scale.set(size*wide,size,size*wide)
    tmp.updateMatrix()
    bins.get(id).push({x,z,m:tmp.matrix.clone(),color:new T.Color(tint)})
  }
  const m=new T.InstancedMesh(geo,material,list.length)
  m.receiveShadow=true; m.castShadow=shadow
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.name=geo.name
  scene.add(m)
  updates.push((cx,cz)=>{
    let count=0
    for(let i=floor((cx-far)/stride);i<=floor((cx+far)/stride);i++) {
      for(let j=floor((cz-far)/stride);j<=floor((cz+far)/stride);j++) {
        const bin=bins.get(i+100*j)
        if(!bin)continue
        for(const o of bin) {
          const d=(o.x-cx)**2+(o.z-cz)**2
          if(d<near*near || d>=far*far)continue
          m.setMatrixAt(count,o.m)
          m.setColorAt(count++,o.color)
        }
      }
    }
    m.visible=!!count
    m.count=count
    if(count) {
      for(const a of [m.instanceMatrix,m.instanceColor]){
        a.clearUpdateRanges()
        a.addUpdateRange(0,count*a.itemSize)
        a.needsUpdate=true
      }
      m.computeBoundingSphere()
    }
  })
}

// Combine two crossing sheets into one clump. Upward-facing vertex normals
// keep the undergrowth from shimmering as the camera circles it.
function fronds() {
  const p=[],uv=[],normal=[],index=[]
  for(let i=0;i<2;i++) {
    const a=i*Math.PI/2,dx=cos(a),dz=sin(a)
    for(let j=0;j<4;j++) {
      const x=(j%2-.5)*1.35, y=floor(j/2)
      p.push(dx*x,y,dz*x)
      uv.push(j%2,y)
      normal.push(0,1,0)
    }
    const o=4*i
    index.push(o,o+1,o+2,o+1,o+3,o+2)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index)
  return g
}

function breeze(m,clock,player) {
  m.onBeforeCompile=s=>{
    // Thin leaves transmit light on their back face.
    if(m.map) s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      if(!gl_FrontFacing) normal=-normal;
    `).replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(.19,.17,.135)*vMapUv.y;
    `)
    s.uniforms.tick=clock; s.uniforms.actor=player;s.uniforms.gust=clock.wind
    s.vertexShader='uniform float tick,gust; uniform vec3 actor;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 patchPos=instanceMatrix[3].xz;
      float flow=sin(tick*1.6+.37*patchPos.x+.61*patchPos.y)+.5*sin(tick*2.+patchPos.y);
      flow+=gust*(1.25+sin(.54*patchPos.x-.32*patchPos.y-3.3*tick)+.45*sin(5.8*tick+patchPos.y));
      vec2 bend=patchPos-actor.xz;
      bend*=1.3*(1.-smoothstep(.1,.95,length(bend)))*(1.-smoothstep(.2,2.,abs(instanceMatrix[3].y-actor.y)));
      vec2 shift=(bend+vec2(.082,.053)*flow)*position.y*position.y;
      transformed.xz+=vec2(dot(normalize(instanceMatrix[0].xz),shift),dot(normalize(instanceMatrix[2].xz),shift));
      // Fold nearby blades out of the lens during low-angle orbits.
      float viewGap=length((modelMatrix*instanceMatrix[3]).xyz-cameraPosition);
      transformed.y*=smoothstep(.48,1.72,viewGap);
    `)
  }
  return m
}

function blades(random) {
  const vertices=[],colors=[],normals=[],ids=[]
  for(let i=0;i<12;i++) {
    const base=vertices.length/3
    const a=tau*random(),w=.009+.014*random(),h=.64+random()*.55
    const x=random()*1.5-.75,z=random()*1.5-.75
    for(const [u,v] of [[-1,0],[1,0],[-.63,.55],[.63,.55],[0,1]]) {
      vertices.push(x+w*u*cos(a)+.36*v*v*sin(a),h*v-.15,z+w*u*sin(a)-.36*v*v*cos(a))
      colors.push(.066+v*.79,.092+.72*v,.08+.61*v)
      normals.push(.23*sin(a),.975,-.23*cos(a))
    }
    ids.push(base,base+1,base+2,base+2,base+1,base+3,base+2,base+3,base+4)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(ids)
  return g
}

// A few thin stalks per clump with bent, split bronze seed heads. Unlike the
// background cards each blade has a distinct silhouette from overhead.
function panicles(random) {
  const p=[],c=[],ids=[]
  function line(x,z,w,h,angle,lean,head) {
    const base=p.length/3
    const stages=head?
      [[0,.36,.15,.17,.089],[.76,.21,.45,.41,.21],[.82,1.1,.74,.55,.31],[.94,.66,1.11,.93,.61],[1,.04,1.25,1.03,.81]]:
      [[0,.83,.13,.17,.10],[.54,.76,.32,.34,.19],[.84,.41,.41,.46,.25],[1,0,.58,.53,.32]]
    for(const [t,width,r,g,b] of stages) {
      for(const s of [-1,1]){
        const dx=cos(angle)*lean*t*t, dz=sin(angle)*lean*t*t
        p.push(x+dx-s*sin(angle)*width*w,t*h-.12,z+dz+s*cos(angle)*width*w)
        c.push(r,g,b)
      }
    }
    for(let i=1;i<stages.length;i++){
      const j=base+2*i
      ids.push(j-2,j,j-1,j-1,j,j+1)
    }
  }
  for(let i=0;i<8;i++) {
    const a=tau*random(),x=random()*.46-.23,z=random()*.46-.23
    if(i<3) line(x,z,.022,.93+.32*random(),a,.09+random()*.19,true)
    else line(x,z,.018,.58+.26*random(),a,.29+random()*.31,false)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  g.setIndex(ids);g.computeVertexNormals()
  return g
}

function marshStars() {
  const p=[],colors=[]
  function triangle(a,b,c,tint) {
    p.push(...a,...b,...c)
    colors.push(...tint,...tint,...tint)
  }
  for(let i=0;i<5;i++) {
    const a=tau*i/5,tip=[cos(a),.54,sin(a)]
    const l=[cos(a-.52)*.6,.18,sin(a-.52)*.6],r=[cos(a+.52)*.6,.18,sin(a+.52)*.6]
    triangle([0,0,0],l,tip,[1,.92,.64])
    triangle([0,0,0],tip,r,[1,1,.95])
  }
  for(let i=0;i<2;i++) {
    const x=i*.064,z=(1-i)*.064
    const tint=[.079,.175,.064]
    triangle([-x,0,-z],[x,0,z],[x,-10,z],tint)
    triangle([-x,0,-z],[x,-10,z],[-x,-10,-z],tint)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  return g
}

function landscape(scene,models,tex,clock,player,low,flower) {
  let seed=872713
  const rng=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
  const pick=arr=>arr[floor(rng()*arr.length)]
  const solids=[],updates=[],items={}
  const add=(name,x,z,size,opts={})=>{
    const item={x,z,size,y:height(x,z)-.04,yaw:rng()*tau,...opts}
    ;(items[name]??=[]).push(item)
    return item
  }
  const clear=(x,z)=>!(z<-65 && z>-106 && abs(x)<26) && glades.every(([gx,gz,r])=>(gx-x)**2+(gz-z)**2>r*r)
  const trunks=new Map()
  const plant=(name,x,z,size)=>{
    const tree=add(name,x,z,size,{wide:name==='e_mangrove'?1.14:name==='e_willow'?1.08:1,y:max(-1.43,height(x,z))-.18,tilt:(rng()-.5)*.16,
      tint:pick([0xb9cebc,0xf3d591,0xeadfc1,0x9abbb6,0xd8e5ce])})
    if(x*x+z*z<190**2) {
      const solid={x,z,r:size*(name==='e_mangrove' ? .082 : .056)}
      solids.push(solid)
      trunks.set(solid,tree)
    }
  }
  // Retain the Swamp Dock species footprints. Flooded hollows carry
  // squat, broad trees while the high banks have taller cypress forms.
  for(const [name,x,z,h] of [
    ['e_cypress',-14.7,6,20],['e_willow',15.6,1,16],['e_mangrove',-14,-4,8],
    ['e_cypress',14,-10,14],['e_cypress',-19,-6,18],['e_mangrove',22,13,11],
    ['e_cypress',-8,-33,12],['e_cypress',8,-44,16],['e_willow',-26,11,13]
  ]) plant(name,x,z,h)
  for(let i=0;i<1700;i++) {
    const x=rng()*422-211,z=rng()*422-211,h=height(x,z)
    if(x*x+z*z>211**2 || !clear(x,z) || trail(x,z)<4 || (abs(x)<8 && z>-79 && z<15))continue
    if(h<-.64 && rng()<.78) continue
    if(solids.some(o=>(o.x-x)**2+(o.z-z)**2<30)) continue
    const species=h<-.21?'e_mangrove':rng()<.17?'e_willow':'e_cypress'
    plant(species,x,z,(species==='e_mangrove'?5:8)+rng()**2*11)
  }
  // Let the eye travel along the causeway to the lodge and its towers.
  for(const [o,p] of trunks){
    if(o.x===-19&&o.z===-6){o.x=p.x=-23;p.y=max(-1.43,height(p.x,p.z))-.18}
    if(o.z<-10&&o.z>-65&&Math.abs(o.x)<(18-o.z)*.36) {
      if(o.x<0&&o.z>-28){p.size*=.63;o.r*=.63}
      o.x=p.x=Math.sign(o.x)*Math.max(Math.abs(o.x)+3,(18-o.z)*(o.x>0?.41:.29))
      p.y=max(-1.43,height(p.x,p.z))-.18
    }
  }
  for(let j=0;j<11;j++) {
    const a=tau*j/11,r=j<2?35:59+rng()*76
    const x=sin(a)*r,z=-cos(a)*r
    for(let k=-2;k<=2;k++) {
      const px=x+k*4.5*cos(a),pz=z+k*4.5*sin(a)
      if(!clear(px,pz)||trail(px,pz)<3.1 || (abs(px)<7 && pz<0 && pz>-79))continue
      const size=.8+rng()*2.4
      add('e_boulders',px,pz,size,{tilt:rng()**4*.43,yaw:a+.3*rng(),y:height(px,pz)-.61,tint:0x848e86})
      solids.push({x:px,z:pz,r:.53*size,top:height(px,pz)-.61+size})
    }
  }
  for(let i=0;i<4200;i++) {
    const x=rng()*394-197,z=rng()*394-197,h=height(x,z)
    if(h<-.48 || trail(x,z)<2.1 || !clear(x,z)) continue
    const size=.52+rng()**2*1.64
    const name=h<.22?'e_cattail':pick(['e_bush','e_palmetto','e_boulders','e_boulders'])
    add(name,x,z,size,{y:h-size*.21,tint:pick([0xa0b99d,0xf2d8b3,0x96baa8])})
    if(name==='e_boulders'&&size>1.1)solids.push({x,z,r:size*.5,top:h+.79*size})
  }
  for(const [x,z] of [[-5,8],[-4,5],[7,1],[3,12],[-6.5,13],[10,4],[-9,1],[-5,-13],[5,-10]]) {
    add('e_boulders',x,z,.72+rng()*.63,{y:height(x,z)-.31})
    add('e_palmetto',x-.58,z+.81,.54+rng()*.57)
  }
  const inner=o=>!(abs(o.x)<20&&o.z>28&&o.z<56)&&!(abs(o.x)<11&&o.z>19&&o.z<=30&&((trunks.get(o)||o).size>7))&&o.x*o.x+o.z*o.z<175**2 && clearPass(o.x,o.z,max(.75,(o.r||.55)))
  for(const k of Object.keys(items))items[k]=items[k].filter(inner)
  for(let i=solids.length-1;i>=0;i--)if(!inner(solids[i]))solids.splice(i,1)
  const trunksToDraw=['e_cypress','e_willow','e_mangrove'].flatMap(k=>items[k])
  trunksToDraw.push({x:10.6,z:1.5,size:14,y:height(10.6,1.5)-.23,yaw:1.8})
  solids.push({x:10.6,z:1.5,r:.84})
  for(const [name,root] of Object.entries(models)) {
    root.updateMatrixWorld(true)
    const box=new T.Box3().setFromObject(root,true)
    const h=box.max.y-box.min.y,c=box.getCenter(new T.Vector3())
    const cutoff=low?17:26
    root.traverse(mesh=>{
      if(!mesh.isMesh)return
      // Decode quantized coordinates before baking the static transform.
      const g=mesh.geometry.clone()
      const attr=g.attributes.position
      const positions=new Float32Array(3*attr.count)
      for(let i=0;i<attr.count;i++){
        positions[3*i]=attr.getX(i); positions[3*i+1]=attr.getY(i); positions[3*i+2]=attr.getZ(i)
      }
      g.setAttribute('position',new T.BufferAttribute(positions,3))
      g.applyMatrix4(mesh.matrixWorld).translate(-c.x,-box.min.y,-c.z).scale(1/h,1/h,1/h)
      g.name=name
      const m=mesh.material.clone()
      m.roughness=.91; m.metalness=.04
      m.envMapIntensity=.34
      m.color.multiply(new T.Color(0xbabcb5))
      if(!low&&name==='e_boulders')finish(m,2.4,1.23)
      grove(scene,updates,g,m,items[name],0,cutoff,!low&&name==='e_boulders')
    })
  }

  // Scatter fine foliage in a denser belt around the first crossroads.
  const grassy=[0x8f906a,0x81876b,0x969772,0x8d8b66,0x6f826e]
  for(let i=0;i<72000;i++) {
    const extent=i<12000?50:193
    const x=(rng()*2-1)*extent,z=(rng()*2-1)*extent,h=height(x,z)
    if(h<-.11) {
      if(h>-.44 && rng()<.39) add('reed',x,z,.73+rng()*.68)
      if(h>-.98 && rng()<.24){
        for(let j=0;j<4;j++)add('lily',x+rng()*1.5,z+rng()*1.6,.22+rng()*.63,{y:.019+rng()*.02,tint:pick([0xb4c38e,0x72977b,0xe3ca81])})
      }
      continue
    }
    const p=sample(paths,x,z)
    if(p>.55) {
      if(rng()<.21) add('grit',x,z,.031+.087*rng(),{wide:1.83,y:h-.015,tint:pick([0x746d65,0x928d7e,0x776e62])})
      continue
    }
    const cluster=.48+.26*sin(.9*x+.65*z)+.26*sin(1.5*z-.47*x)
    const size=(.28+rng()*.72)*(.6+cluster*.46)*(1-.83*p)
    if(rng()<cluster) add(rng()<.83?'reed':'fern',x,z,size,{tint:pick([0xb7d1c2,0x91c8bb,0xb9dcd6])})
    if(!low || i%2) add('grass',x,z,.22+size*.41,{wide:1.75,tint:pick(grassy)})
    if(cluster>.79 && rng()<.19) {
      const tint=pick([0xffb729,0xe7c58e,0xff932f,0xffe4a5,0xb5d3ef])
      for(let j=0;j<7;j++){
        const px=x+rng()*.84,pz=z+rng()*.84
        const scale=.031+rng()*.037
        add('bloom',px,pz,scale,{y:height(px,pz)+8*scale,tint,wide:1.4})
      }
    }
  }
  const card=(map)=>breeze(new T.MeshLambertMaterial({map,color:0xc9b999,side:T.DoubleSide,alphaTest:.48}),clock,player)
  for(let i=0;i<17000;i++){
    const extent=i<780?22:192
    const x=(2*rng()-1)*extent,z=(2*rng()-1)*extent
    const h=height(x,z)
    if(h<-.46 || sample(paths,x,z)>.34 || (h>.25 && rng()>.34))continue
    const scale=h<.26?1.04:.64
    for(let j=0;j<4;j++)add('panicles',x+rng()*.74,z+rng()*.61,scale*(.63+rng()*.54),{tint:pick([0xe4d3a5,0xd5bd8f,0xb6ba98])})
  }
  // Wind-blown seed heads in the foreground. Keep the tread, herbs and
  // lantern bases clear for interaction prompts.
  for(const [x,z] of [[-2.75,13.3],[2.96,13.1],[-2.48,10.4],[3.3,10.35],[-3.7,7.1],[2.3,6.3]]) {
    for(let i=0;i<6;i++){
      add('panicles',x+rng()*.57-.28,z+rng()*.65-.32,.45+rng()*.37,{tint:pick([0xead8b9,0xcdb991,0xc5bfa2])})
    }
  }
  for(const k of ['reed','fern','grass','panicles','bloom','grit','lily']){
    items[k]=items[k].filter(o=>(abs(max(abs(o.x),abs(o.z))-180)>16||min(abs(o.x),abs(o.z))>20)&&o.x*o.x+o.z*o.z<172**2 && (o.x*o.x+o.z*o.z<29**2||outerRoad(o.x,o.z)>1.3))
  }
  populateFrontiers({scene,grove,updates,tex,clock,low,height,clear:clearPass,solids,trunks:trunksToDraw,items})
  const makeTree=ancientGrove(scene,updates,grove,trunksToDraw,tex,clock,low)
  const tree=(x,z,h,yaw)=>makeTree(x,z,height(x,z),h,yaw)
  // Roadside vegetation breaks up the transition to the high canopy.
  // Keep the low tufts off the paths and the flattened quest clearings.
  let vergeSeed=7841
  function roll(){return (vergeSeed=(1664525*vergeSeed+1013904223)>>>0)/4294967296}
  for(let j=0;j<5200;j++){
    const sector=j%4,forward=163+roll()*193,side=(roll()<.5?-1:1)*(2.2+roll()**2*8.2)
    const x=sector<2?(sector===0?-forward:forward):side
    const z=sector<2?side:(sector===2?forward:-forward)
    const y=height(x,z)
    if(y<-.27||!clearPass(x,z,-1.6))continue
    const scale=.19+roll()*.52
    const tuft={x,y:y-.036,z,size:scale,yaw:roll()*tau}
    if(sector===0){
      items.grit.push({...tuft,size:scale*.43,tint:0x615055,wide:1.63})
    }else if(sector===1){
      items.panicles.push({...tuft,tint:0xbcd7db})
    }else if(sector===2){
      items.fern.push({...tuft,size:scale*1.63,tint:roll()<.5?0x7fa5ef:0xb888ff})
      items.grass.push({...tuft,tint:0x86cee3,wide:1.54})
      for(let i=0;i<3;i++){
        const size=.023+.028*roll(),bx=x+roll()*.61,bz=z+roll()*.61
        items.bloom.push({x:bx,y:height(bx,bz)+size*8,z:bz,size,wide:1.42,yaw:roll()*tau,tint:0xa1ffff})
      }
    }else {
      items.reed.push({...tuft,tint:0xc496ba})
      items.grit.push({...tuft,size:scale*.32,tint:0x858093,wide:1.9})
    }
  }
  for(const k of ['reed','fern','grass','panicles','bloom','grit','lily'])
    items[k]=items[k].filter(o=>!(abs(o.x)<19.3&&o.z>28.7&&o.z<55.3))
  const plume=breeze(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x211a0f}),clock,player)
  grove(scene,updates,panicles(rng),plume,items.panicles,0,low?13:26)
  const bladeMat=breeze(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),clock,player)
  const dist=low?21:36
  grove(scene,updates,fronds(),card(tex.reed),items.reed,0,dist)
  grove(scene,updates,fronds(),card(tex.fern),items.fern,0,dist)
  if(!low) {
    const farReeds=items.reed.filter((_,i)=>i%4===0).map(r=>({...r,size:r.size*1.31,wide:1.9}))
    grove(scene,updates,fronds(),card(tex.reed),farReeds,dist,75)
  }
  grove(scene,updates,blades(rng),bladeMat,items.grass,0,low?12:19)
  const stone=tex.mud.clone()
  stone.repeat.set(.65,.42)
  grove(scene,updates,new T.DodecahedronGeometry(.51,1),new T.MeshStandardMaterial({roughness:.52,map:stone,bumpMap:stone,bumpScale:.035,color:0xaaa7a4}),items.grit,0,16)
  const petals=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x221506})
  if(flower)grove(scene,updates,flower,petals,items.bloom,0,7)
  grove(scene,updates,marshStars(),petals,items.bloom,flower?7:0,dist)
  const pads=new T.MeshStandardMaterial({map:tex.lily,color:0x9fa895,alphaTest:.41,roughness:.65})
  if(!low){
    const cupped=new T.PlaneGeometry(1,1,6,6).rotateX(-Math.PI/2)
    const p=cupped.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),r=x*x+z*z
      p.setY(i,r*(.18+.071*sin(5*Math.atan2(z,x))))
    }
    cupped.computeVertexNormals()
    grove(scene,updates,cupped,pads,items.lily,0,10)
  }
  grove(scene,updates,new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),pads,items.lily,low?0:10,dist*1.4)
  let oldX=NaN,oldZ=NaN
  function refresh(position) {
    const x=Math.round(position.x/2)*2,z=Math.round(position.z/2)*2
    if(oldX===x&&oldZ===z)return
    oldX=x;oldZ=z
    for(const update of updates)update(x,z)
  }
  refresh({x:0,z:12})
  return {solids,refresh,tree}
}

// Folded and eroded ridges. The near range reaches right down to the
// lake floor. Separate atmospheric perspective leaves the far peaks hazy.
function mountains(scene,tex,fog,sunDirection,conditions) {
  const count=520, steps=11
  for(let layer=0;layer<3;layer++) {
    const g=new T.PlaneGeometry(1,1,count,steps)
    const p=g.attributes.position
    const uv=g.attributes.uv
    for(let j=0;j<=steps;j++)for(let i=0;i<=count;i++) {
      const a=tau*i/count, t=1-j/steps
      const f=a+layer*4.72
      const ridge=1+.19*sin(7*f)+.2*cos(f*11)+.11*cos(19*f)+.06*sin(39*f)+.025*sin(99*f)+.017*cos(187*f)
      const reach=sin(a*13+layer)*5+sin(a*43)*3+sin(79*a+3*t)*2
      const r=810+layer*92+86*t+2*reach
      const summit=(30+25*layer)*ridge*(1-.46*smooth((.68-abs(sin(a+.04)))/.43))
      const h=-10+summit*(.79*t+.21*t*t)+3*t*sin(48*f+t*2)+1.5*t*cos(181*f-t*4)
      const v=j*(count+1)+i
      p.setXYZ(v,sin(a)*r,h*2,-cos(a)*r)
      uv.setXY(v,i/count*29,t*1.35)
    }
    g.computeVertexNormals()
    const m=new T.ShaderMaterial({
      uniforms:{sunDirection,conditions,cliff:{value:tex.mud},mist:{value:fog?.color||new T.Color(0x87928e)},layer:{value:layer}},
      vertexShader:`
        varying vec3 p,n;
        varying vec2 vUv;
        void main(){
          p=position;n=normal;vUv=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 p,n;
        varying vec2 vUv;
        uniform sampler2D cliff;
        uniform vec3 mist;
        uniform float layer;
        uniform vec3 sunDirection;
        uniform vec4 conditions;
        void main(){
          float grit=texture2D(cliff,vUv*vec2(1.,.47)).r;
          float patches=texture2D(cliff,p.xz*.0038+grit*.018).g;
          vec3 normal=normalize(n)*sign(dot(n,cameraPosition-p));
          vec3 sun=normalize(sunDirection);
          float light=(1.-.83*conditions.z)*(1.-.79*conditions.y);
          float exposure=max(0.,dot(normal,sun))*light;
          float variation=.046+grit*.73+.74*patches;
          vec3 rock=vec3(.048,.064,.071)*variation+vec3(.165,.137,.107)*exposure*variation+.108*max(.0,patches-.54)*grit;
          float haze=smoothstep(60.,560.,length(cameraPosition-p));
          float pool=1.-smoothstep(-6.,36.+layer*42.+patches*14.,p.y);
          vec3 atmosphere=mist*vec3(.79,.89,.95);
          rock*=mix(vec3(1.),vec3(.27,.37,.52),conditions.y);
          vec3 color=mix(rock,atmosphere,.15+.19*haze+layer*.14);
          color=mix(color,mist,.76*pool);
          float glow=pow(max(0.,dot(normalize(p-cameraPosition),sun)),13.);
          color+=vec3(.19,.125,.08)*glow*(.21+.45*layer)*light;
          gl_FragColor=vec4(color,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      side:T.DoubleSide
    })
    scene.add(new T.Mesh(g,m))
  }
}

export async function createWorld(scene,load) {
  const clock={value:0,wind:{value:0}},player={value:new T.Vector3()}
  const low=new URLSearchParams(globalThis.location?.search).get('low')==='1'
  const loader=new T.TextureLoader()
  const maps={bedding:'bedding.webp',moss:'alb_moss.jpg',mud:'det_mud.jpg',eddy:'det_caus.jpg',reed:'reed.webp',fern:'leafB.webp',lily:'lily.webp'}
  const tex={fracture:faultTexture()},models={}
  const assets=['e_cattail','e_palmetto','e_boulders','e_bush']
  const [star,coast]=await Promise.all([
    low?null:load('world/marsh-star'),load('coast'),
    ...assets.map(async name=>{models[name]=await load('world/'+name)}),
    ...Object.entries(maps).map(async ([name,file])=>{
      const t=tex[name]=await loader.loadAsync('./art/world/'+file)
      if(name!=='eddy'&&name!=='mud'&&name!=='bedding')t.colorSpace=T.SRGBColorSpace
      t.anisotropy=4
      t.wrapS=t.wrapT=T.RepeatWrapping
    })
  ])
  const outdoor=new T.Group()
  outdoor.name='Mudtopia landscape'
  scene.add(outdoor)
  // Shared by the trail, reflective surface and far ridges. The climate
  // controller updates the values just before the scene is rendered.
  const conditions={value:new T.Vector4(0,0,0,0)}
  const sunDirection={value:scene.userData.sunDirection||new T.Vector3(-.184,.276,-1).normalize()}
  const refreshGround=terrain(outdoor,tex,player,conditions,low,coast,clock)
  mountains(outdoor,tex,scene.fog,sunDirection,conditions)
  estuary(outdoor,tex,clock,player,low,sunDirection,conditions)
  const {solids,refresh,tree}=landscape(outdoor,models,tex,clock,player,low,star?.children[0].geometry)
  return {coast,solids,tree,update(dt,time,position){
    outdoor.visible=position.x<=surfaceLimit
    if(!outdoor.visible)return
    const sky=scene.userData
    conditions.value.set(sky.wetness||0,sky.night||0,sky.cloudCover||0,sky.rain||0)
    if(sky.sunDirection)sunDirection.value=sky.sunDirection
    clock.value=time
    clock.wind.value=sky.wind||0
    refreshGround(position)
    player.value.copy(position)
    refresh(position)
  }}
}
