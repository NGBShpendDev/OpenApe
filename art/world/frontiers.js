import * as T from 'three'
import {weights} from '../../biomes.js'

const {sin,cos,sqrt,floor,max,min}=Math
const tau=Math.PI*2
const random=seed=>()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)

// Wrapping cells for the cool seams between lava plates and the frost cracks
// on the glacier. A local sample avoids a 9-neighbor search per fragment.
export function faultTexture(){
  const n=384, cells=9, data=new Uint8Array(n*n),rng=random(50893)
  const sites=Array.from({length:cells*cells},()=>[rng()*.86+.07,rng()*.86+.07])
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const x=cells*i/n,z=cells*j/n
    let nearest=9,second=9
    for(let u=floor(x)-1;u<=floor(x)+1;u++)for(let v=floor(z)-1;v<=floor(z)+1;v++){
      const [a,b]=sites[(u+cells)%cells+cells*((v+cells)%cells)]
      const d=(u+a-x)**2+(v+b-z)**2
      if(d<nearest){second=nearest;nearest=d}
      else if(d<second)second=d
    }
    data[i+n*j]=min(255,(sqrt(second)-sqrt(nearest))*790)
  }
  const tex=new T.DataTexture(data,n,n,T.RedFormat)
  tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.needsUpdate=true
  return tex
}

export const crustShader=`
  vec3 innerGlow=vec3(0.);
  float snowCover=0.;
  if(dot(vRegion,vec4(1.))>.001) {
    float rock=smoothstep(.04,.55,1.-vUp);
    vec2 cellUv=q*.033+vec2(.007*pebble+.002*loam,.018*blotch+.003*dust);
    float fault=texture2D(fracture,cellUv).r;
    float hair=texture2D(fracture,cellUv.yx*2.87).r;
    float chip=.56*dust+.25*loam+.19*pebble;
    float grain=chip*chip*2.;
    if(vRegion.x>0.) {
      vec3 basalt=mix(vec3(.036,.030,.035),vec3(.17,.085,.059),path*.72)*grain;
      float heat=smoothstep(.48,.73,blotch+.084*sin(q.x*.64+q.y*.22)+.063*sin(q.y*.8-q.x*.25));
      float crust=(1.-smoothstep(.02,.29,fault))+.24*(1.-smoothstep(0.,.32,hair));
      float red=heat*crust*vRegion.x*dry*(1.-path*.94);
      innerGlow+=vec3(4.2,.17,.009)*red+vec3(1.6,.74,.012)*red*red;
      innerGlow+=vec3(.33,.021,.004)*red/(.24+fault);
      diffuseColor.rgb=mix(diffuseColor.rgb,basalt,vRegion.x);
    }
    if(vRegion.y>0.) {
      snowCover=vRegion.y*smoothstep(.13,.8,vUp-.28+.49*chip);
      vec3 snow=mix(vec3(.044,.096,.131)*grain,vec3(.59,.716,.824)*(.65+chip*.53),snowCover);
      snow=mix(snow,vec3(.123,.216,.293)*grain,path*.84);
      vec3 ice=mix(vec3(.052,.156,.26),vec3(.121,.305,.385),chip);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(ice,snow,dry),vRegion.y);
      innerGlow+=vec3(.033,.065,.096)*snowCover+vRegion.y*vec3(.053,.12,.16)*(1.-smoothstep(.0,.22,fault))*(1.-dry);
    }
    if(vRegion.z>0.) {
      vec3 moss=mix(vec3(.058,.036,.092),vec3(.017,.114,.095),smoothstep(.43,.78,blotch))*grain;
      vec3 root=mix(moss,vec3(.218,.101,.242)*grain,path);
      float vein=smoothstep(.76,.93,loam)*smoothstep(.61,.8,pebble)*(1.-path);
      vein+=.35*path*(1.-path)*smoothstep(.51,.76,dust);
      innerGlow+=vRegion.z*vec3(.03,.84,.71)*vein;
      diffuseColor.rgb=mix(diffuseColor.rgb,root,vRegion.z);
    }
    if(vRegion.w>0.) {
      vec3 shale=mix(vec3(.042,.053,.055),vec3(.20,.17,.116),path*.64)*grain;
      diffuseColor.rgb=mix(diffuseColor.rgb,shale,vRegion.w*.88);
    }
    diffuseColor.rgb*=1.-.41*rock;
  }
`

// Sweep a series of irregular rings. Each profile has its own continuous
// texture coordinates so cap veins, pine boughs and basalt run along growth.
function sweep(name) {
  const p=[],uv=[],index=[],colors=[]
  function rings(sides,rows,shape) {
    for(let j=0;j<rows;j++){
      const start=p.length/3
      for(let i=0;i<=sides;i++){
        const [radius,y,x0,z0,shade,t,offset=0]=shape(j,i%sides)
        const a=tau*i/sides+offset
        p.push(x0+sin(a)*radius,y,z0+cos(a)*radius)
        colors.push(...shade)
        uv.push(i/sides,t)
        if(j>0&&i<sides){
          const a=start+i,b=a-sides-1
          index.push(b,b+1,a,b+1,a+1,a)
        }
      }
    }
  }
  function mesh(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setIndex(index)
    g.computeVertexNormals()
    g.name=name
    return g
  }
  return {rings,mesh}
}
const tone=(rgb,s)=>rgb.map(c=>c*s)

// A radial whorl of bowed needle sprays. Paint the fine branchlets once;
// both mesh levels share the same transparent, snow-laden silhouette.
function silverNeedles(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const c=canvas.getContext('2d'),rng=random(9803)
  c.lineCap='round'
  function stroke(x,y,u,v,w,tint){
    c.strokeStyle=tint;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
  }
  stroke(256,511,256,24,10,'#363b3c')
  for(let i=0;i<55;i++){
    const f=i/55,side=i%2?-1:1
    const x=256,y=505-f*408
    const w=side*(179*(1-f)**.64+7)*(.74+.38*rng()),h=(.46+rng()*.35)*Math.abs(w)+21
    const snow=rng()>.26
    stroke(x,y,x+w,y-h,7,'#284343')
    for(let j=0;j<33;j++) {
      const t=j/33
      const u=x+w*t,v=y-h*t
      const dx=(.33+rng()*.86)*(rng()<.26?-.6:1)*side
      const len=(19+38*rng())*(1.-.28*t)
      const bright=snow&&rng()<.76
      const shade=bright?['#98bbca','#bdd7e2','#d9e7f2','#eff5f5']:['#1c3338','#33595c','#477477','#60838a']
      stroke(u,v,u+len*dx,v-len,9,shade[0])
      for(let k=0;k<10;k++){
        const a=k*.1,px=u+a*len*dx,py=v-a*len
        const depth=rng()
        stroke(px,py,px+(rng()-.46)*33,py-7-rng()*19,3+rng()*4,shade[floor(4*depth)])
      }
    }
  }
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=2
  return new T.MeshLambertMaterial({map:tex,alphaTest:.31,vertexColors:true,side:T.DoubleSide,emissive:0x101920})
}

function pine(simple){
  const p=[],uv=[],index=[],colors=[],normals=[]
  const tiers=simple?13:19, branches=simple?6:8
  const rows=simple?1:2
  for(let k=0;k<tiers;k++)for(let i=0;i<branches;i++){
    const f=k/(tiers-1)
    const turn=i*tau/branches+2.397*k+.11*sin(7.24*i+11.05*k)
    const width=(.194-.156*f)*(.91+.17*sin(4.1*i+5.8*k))
    const h=.239+.749*f+.016*cos(i*14.3+k)
    const reach=width*(1.05-.34*f)
    const base=p.length/3
    for(let j=0;j<=rows;j++)for(let col=0;col<3;col++){
      const t=j/rows,u=col-1
      const radius=t*reach
      const side=u*width*(simple ? .97 : .72)
      const fall=.69*width*t-.011*t*f
      const y=h-fall-.032*u*u+.024*sin(t*3.14159)-.021*(1-t)
      const light=(.47+.52*t)*(.79+.22*f)
      p.push(sin(turn)*radius+cos(turn)*side,y,cos(turn)*radius-sin(turn)*side)
      uv.push(col*.5,t)
      normals.push(.61*sin(turn),.793,.61*cos(turn))
      colors.push(light,light,light)
      if(j>0&&col>0){
        const b=base+j*3+col
        index.push(b-4,b-1,b-3,b-3,b-1,b)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(index)
  g.name='Frostveil fir sprays'
  return g
}

function mushroom(simple) {
  const g=sweep('Lumenwild bellcap')
  const profile=[
    [.117,-.12,0],[.077,.06,.054],[.048,.265,.145],[.041,.46,.236],[.046,.6,.316],[.068,.695,.356],
    [.083,.703,.375],[.148,.717,.43],[.229,.707,.49],[.31,.68,.536],[.339,.662,.561],[.347,.681,.594],
    [.315,.758,.654],[.264,.83,.72],[.19,.886,.811],[.102,.922,.91],[.004,.937,1]
  ].filter((_,i)=>!simple||![1,4,6,8,9,12,14,15].includes(i))
  const segments=simple?10:34
  g.rings(segments,profile.length,(j,i)=>{
    const [r,y,t]=profile[j],a=tau*i/segments
    const bend=.038*sin(y*5+.1)+y*.069
    const rim=sin(5*a)*.016+cos(3*a)*.012
    const wave=r*(.052*cos(3*a)+.025*sin(9*a))
    const shade=.64+.19*cos(a*6+.51)+.17*sin(a*13)
    return [r*(1+rim),y+wave,bend,.026*sin(y*5.8),[shade,shade,shade],t]
  })
  return g.mesh()
}

function formation(type,simple=false){
  const g=sweep(type==='ice'?'Fjord glass':type==='ash'?'Columnar basalt':'Shattered shale')
  const rng=random(912),ice=type==='ice'
  const size=ice ? .136 : .187
  const pillars=type==='ash'?8:5
  for(let k=0;k<pillars;k++){
    const center=tau*(k-1)/(pillars-1)
    const span=k===0?0:(1.38+rng()*.56)*size
    const h=k===0?1:.28+.56*rng()
    const width=k===0?size:size*(.43+.29*rng())
    const tilt=k===0?.06:ice ? .214*rng() : .08*rng()
    const offset=k===0?.26:rng()*tau
    // Keep the same pillar centres and crowns beyond the near field.
    // Skip hidden lower loops on small satellites.
    const sides=simple&&k?4:ice?5:6
    g.rings(sides,simple?3:5,(j,i)=>{
      if(simple)j=[0,ice?2:3,4][j]
      const a=tau*i/sides+offset
      const lean=sin(a*2+.44)
      const y=[-.52,.1,h*(ice ? .68 : .9)+.043*lean,h+.083*cos(a),h+.055][j]
      const spread=span+tilt*y
      const r=[1.3,1,.96,ice ? .17 : .83,.001][j]*width*(1+lean*.095)
      const shade=ice?[.21,.47,.81,1,1][j]:[.27,.48,.73,.87,1][j]
      return [r,y,spread*sin(center),spread*cos(center),[shade,shade,shade],j*.25,offset]
    })
  }
  return g.mesh()
}

// Use one shared fragment program per species, varying colour with
// instance tint. Twilight gills and cooling seams remain visible in shade.
function skin(kind,tex,clock) {
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:kind==='ice' ? .22 : .84,flatShading:['ash','ice','north'].includes(kind),envMapIntensity:.18})
  mat.customProgramCacheKey=()=>kind
  mat.onBeforeCompile=s=>{
    s.uniforms.time=clock
    s.uniforms.grain={value:tex.mud}
    s.uniforms.fissure={value:tex.fracture}
    s.vertexShader='varying vec2 localUV; varying float stratum;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      localUV=uv;
      stratum=fract(dot(instanceMatrix[3].xz,vec2(.2792,.3137)));`)
    const pattern={
      ash:`
        float corner=texture2D(fissure,v*vec2(1.,1.75)+.018*dust).r;
        float core=(1.-smoothstep(.0,.24,corner))*(1.-smoothstep(.07,.99,v.y));
        float flow=.73+.27*sin(time*1.8-8.*v.y+stratum*13.+3.*dust);
        float seep=1.-smoothstep(.012,.09,corner);
        float cooled=smoothstep(.16,.8,v.y+dust*.23);
        diffuseColor.rgb*=mix(vec3(.68,.45,.41),vec3(1.06,.95,.99),cooled);
        totalEmissiveRadiance+=vec3(1.68,.117,.014)*core*flow+vec3(1.74,.62,.022)*flow*core*seep;
        roughnessFactor=mix(.77,.31,seep);
      `,
      ice:`
        float seam=texture2D(fissure,v*vec2(1.,1.48)+.009*dust).r;
        float cloud=smoothstep(.65,.97,v.y+.13*dust);
        float facet=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
        float rift=1.-smoothstep(.0,.08,seam);
        roughnessFactor=mix(.19,.59,cloud);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.83,.95,1.),cloud);
        totalEmissiveRadiance+=vec3(.25,.51,.68)*(facet*.56+rift*(.5+.32*dust));
        totalEmissiveRadiance+=vec3(.016,.19,.35)*(.48+v.y*.91+.62*(1.-smoothstep(.01,.16,seam)));
      `,
      north:`
        float vein=texture2D(fissure,v*vec2(.79,1.65)+.037*dust).r;
        float quartz=(1.-smoothstep(.006,.087,vein))*smoothstep(.36,.91,v.y+.25*dust);
        float sheen=1.-abs(dot(normal,normalize(vViewPosition)));
        diffuseColor.rgb*=.79+.23*sin(42.*v.y+9.*dust);
        roughnessFactor=.51-.28*quartz;
        totalEmissiveRadiance+=vec3(.68,.18,1.27)*(.087*sheen*sheen+quartz*(.18+.45*sheen));
      `,
      lumen:`
        float stripe=pow(abs(cos(v.x*113.097+.31*sin(v.y*23.)+.29*dust)),6.);
        float bell=smoothstep(.345,.408,v.y)*(1.-smoothstep(.54,.647,v.y));
        float rim=exp(-128.*abs(v.y-.586));
        float top=smoothstep(.605,.755,v.y);
        vec2 n=v*vec2(18.,6.)+vec2(.31*sin(v.y*14.),0.);
        float spots=(1.-smoothstep(.08,.14,length(fract(n)-.5)))*top*smoothstep(.58,.82,dust);
        vec3 tint=diffuseColor.rgb;
        vec3 ghost=mix(vec3(.037,.102,.131),vec3(.232,.091,.337),v.y);
        diffuseColor.rgb=mix(ghost,tint,.67)*(.46+.41*dust+.36*stripe);
        float pulse=.86+.14*sin(1.43*time+v.x*6.283+stratum*11.);
        vec3 cyan=vec3(.023,1.08,.96);
        totalEmissiveRadiance+=pulse*((cyan*(.39+.69*stripe)+tint)*bell+cyan*rim*1.34+(cyan+vec3(.5))*spots*2.);
        totalEmissiveRadiance+=tint*(.22+.93*top)+vec3(.02,.046,.051)*(1.-top)*stripe;
      `
    }[kind]
    s.fragmentShader='varying vec2 localUV; varying float stratum; uniform sampler2D grain,fissure; uniform float time;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      vec2 v=localUV+vec2(stratum,0.);
      float dust=texture2D(grain,v*vec2(1.43,1.23)).g;
      diffuseColor.rgb*=.26+1.34*dust;
      ${pattern}
    `)
  }
  return mat
}

function spores(scene,points,clock){
  if(!points.length)return
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points.flatMap(p=>[p.x,p.y,p.z]),3))
  g.setAttribute('seed',new T.Float32BufferAttribute(points.flatMap(p=>[p.a,p.kind]),2))
  const m=new T.ShaderMaterial({uniforms:{tick:clock},blending:T.AdditiveBlending,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float tick;
      attribute vec2 seed;
      varying vec3 tint;
      void main(){
        float y=fract(tick*(.14+seed.x*.093)+seed.x);
        float h=seed.y<.5?3.8:7.;
        vec3 p=position+vec3(.59*sin(y*6.+seed.x*25.),y*h,.77*cos(y*5.+seed.x*29.));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(112./max(-mv.z,1.),1.,25.);
        float k=(1.-smoothstep(32.,80.,-mv.z))*sin(y*3.14159);
        tint=mix(vec3(1.,.24,.027),vec3(.057,.87,.94),seed.y)*k;
      }`,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        float d=length(gl_PointCoord-.5);
        gl_FragColor=vec4(tint,exp(-27.*d*d));
      }`
  })
  scene.add(new T.Points(g,m))
}

export function populateFrontiers({scene,grove,updates,tex,clock,low,height,clear,solids,trunks,items}){
  const rng=random(834923)
  const pick=arr=>arr[floor(rng()*arr.length)]
  const populations={ash:[],ice:[],pine:[],lumen:[],north:[],buds:[],shards:[],stones:[],slag:[]}
  const particles=[]
  const tints={
    ash:[0x413433,0x372e30,0x453833,0x312a2b],
    ice:[0x8ccbea,0x5fabc6,0xafc6eb,0x8fb9e5],
    lumen:[0x8044bb,0xa634ab,0x4e54cb,0x376c94,0x6e41a8],
    north:[0x514d4b,0x404346,0x545657],
    pine:[0xffffff,0xc3daee,0xf5fbff]
  }
  function piece(name,x,z,h,wide=1,tilt=0,kind=name){
    const y=height(x,z)
    const instance={x,y,z,size:h,yaw:tau*rng(),wide,tilt,tint:pick(tints[kind])}
    populations[name].push(instance)
    return instance
  }
  const spaced=new Map()
  function room(x,z,r){
    const u=floor(x/12),v=floor(z/12)
    for(let i=u-1;i<=u+1;i++)for(let j=v-1;j<=v+1;j++){
      const bucket=spaced.get(i+j*100)
      if(bucket?.some(o=>(o.x-x)**2+(o.z-z)**2<(o.r+r+1.2)**2))return false
    }
    const key=u+100*v
    if(!spaced.has(key))spaced.set(key,[])
    spaced.get(key).push({x,z,r})
    return true
  }
  function landmark(name,x,z,h,wide=1){
    const radius=h*wide*({pine:.041,lumen:.083,ash:.287,north:.262,ice:.202}[name])
    if(!clear(x,z,radius+.85)||!room(x,z,radius))return
    const p=piece(name,x,z,h,wide,(rng()-.5)*(name==='pine' ? .09 : .18))
    solids.push({x,z,r:radius,h})
    if(name==='lumen'||name==='ash'){
      for(let i=0;i<(low?4:12);i++){
        const a=rng()*tau,l=radius*(.9+rng())+rng()*2.6
        const sx=x+sin(a)*l,sz=z+cos(a)*l
        particles.push({x:sx,y:max(0,height(sx,sz)),z:sz,a:rng(),kind:name==='ash'?0:1})
      }
    }
    return p
  }
  // Tall formations overlook the outer arenas. Leave an open gate toward
  // the original marsh and clear lateral exits for mounted exploration.
  for(const [kind,cx,cz] of [['ash',-270,0],['ice',270,0],['lumen',0,270],['north',0,-300]]) {
    for(let i=0;i<19;i++){
      const a=i*tau/19+.04*rng(),radius=32+rng()*9
      const x=cx+radius*sin(a),z=cz+radius*cos(a)
      if((x-cx)*cx+(z-cz)*cz<0&&rng()<.44)continue
      const h=(kind==='north'?14:kind==='lumen'?10:9)+rng()**1.7*17
      if(kind==='lumen'&&height(x,z)<-1)continue
      landmark(kind,x,z,h,.68+rng()*.58)
    }
  }
  for(let i=0;i<11300;i++){
    const a=rng()*tau,r=sqrt(162**2+rng()*(389**2-162**2))
    const x=sin(a)*r,z=cos(a)*r,y=height(x,z)
    const [ash,frost,lumen,north]=weights(x,z),roll=rng()
    if(roll<ash) {
      if(rng()<.63||y<-2.7)continue
      landmark('ash',x,z,3.4+rng()**2*(y>5?21:12),.75+rng()*.58)
    } else if(roll<ash+frost) {
      if(y>.57&&rng()<.81)landmark('pine',x,z,5.1+rng()**.7*11,.68+rng()*.69)
      else if(y>-3.5&&rng()<.51)landmark('ice',x,z,3.6+rng()**2*19,.76+.71*rng())
    } else if(roll<ash+frost+lumen) {
      if(y<-.78||rng()<.45)continue
      landmark('lumen',x,z,3.2+rng()**.75*14,.75+rng()*.52)
    } else if(roll<ash+frost+lumen+north) {
      if(y<-2.2||rng()<.56)continue
      if(rng()<.46&&clear(x,z,2)&&room(x,z,.84)){
        const h=8+rng()*15
        trunks.push({x,y:y-.27,z,size:h,yaw:tau*rng(),tint:0x8e9992,wide:.92,tilt:rng()*.28-.14})
        solids.push({x,z,r:h*.056,h})
      }else landmark('north',x,z,4+rng()**2*23,.65+.71*rng())
    }
  }
  // Small drifts of scree, sprouts and cap colonies at ground level.
  for(let i=0;i<21500;i++) {
    const a=rng()*tau,r=sqrt(160**2+rng()*(381**2-160**2))
    const x=sin(a)*r,z=cos(a)*r,y=height(x,z)
    if(y<-.42||!clear(x,z,.05))continue
    const [ash,frost,lumen]=weights(x,z)
    if(lumen>.43) {
      const h=.2+rng()**2*1.7
      for(let j=0;j<3;j++)piece('buds',x+rng()*.84,z+rng()*.84,h*(.38+rng()*.62),1.3,(rng()-.5)*.45,'lumen')
      items.fern.push({x,y:y-.07,z,size:1.2*rng()+.72,yaw:tau*rng(),tint:pick([0x86ced7,0x658fb5,0x947bcd])})
      items.grass.push({x,y,z,size:.55+rng()*.44,yaw:tau*rng(),tint:0x7f9bc0,wide:1.8})
    }else if(frost>.5) {
      piece('shards',x,z,.22+rng()**2*1.21,.72+rng(),rng()*.19,'ice')
    }else if(ash>.42) {
      piece('slag',x,z,.22+rng()*.78,1.4,.3*rng(),'ash')
    }else {
      piece('stones',x,z,.35+rng()*.83,1.1,.3*rng(),'north')
      items.reed.push({x,y:y-.06,z,size:1.2*rng()+.4,yaw:tau*rng(),tint:0xadaca2})
    }
  }
  // Cull high-poly silhouettes before drawing the broad backdrop.
  for(const kind of ['pine','lumen','ash','ice','north']){
    const m=kind==='pine'?silverNeedles():skin(kind,tex,clock)
    const geo=kind==='pine'?pine(false):kind==='lumen'?mushroom(false):formation(kind)
    const far=kind==='pine'?pine(true):kind==='lumen'?mushroom(true):formation(kind,true)
    const cutoff=low?22:39, horizon=low?91:144
    if(kind==='pine') {
      const trunk=new T.CylinderGeometry(.006,.032,1.1,6).translate(0,.39,0)
      grove(scene,updates,trunk,new T.MeshLambertMaterial({color:0x423b39}),populations.pine,0,horizon)
    }
    grove(scene,updates,geo,m,populations[kind],0,cutoff,true)
    // Subdivide the canopy for frustum culling on the broad outer slopes.
    const plots=new Map()
    for(const item of populations[kind]) {
      const key=floor(item.x/92)+100*floor(item.z/92)
      if(!plots.has(key))plots.set(key,[])
      plots.get(key).push(item)
    }
    for(const group of plots.values())grove(scene,updates,far,m,group,cutoff,horizon)
    const child={lumen:'buds',ash:'slag',ice:'shards',north:'stones'}[kind]
    if(child)grove(scene,updates,far,m,populations[child],0,low?17:32)
  }
  spores(scene,particles,clock)
}
