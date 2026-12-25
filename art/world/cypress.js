// Bald cypress silhouettes. All lengths below are fractions of adult height.
// Both detail levels come from one growth pattern, including the crooked
// trunk, boughs and fork positions. No random changes on cell transitions.
import * as T from 'three'

const {sin,cos,PI}=Math, tau=2*PI
const v=(...p)=>new T.Vector3(...p)
const random=seed=>()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)

// Hanging strands start close together in the wind shadow of a bough.
// A local atlas gives smaller strands enough coverage to survive mip maps.
function tillandsia() {
  const rng=random(176),canvas=document.createElement('canvas')
  canvas.width=256; canvas.height=512
  const ctx=canvas.getContext('2d')
  ctx.lineCap='round'
  for(let i=0;i<160;i++) {
    const x=38+174*rng(), y=3+rng()*9, h=87+352*rng()**2
    const a=rng()*tau,w=.74+rng()*2.3,c=36+Math.floor(75*rng())
    ctx.strokeStyle='rgb('+c+','+(c+9)+','+(c-11)+')'
    ctx.lineWidth=w
    ctx.beginPath();ctx.moveTo(128+(x-128)*.18,y)
    for(let j=1;j<=42;j++) {
      const t=j/42
      const px=128+(x-128)*(.17+.77*Math.min(1,t*3))+(15*sin(7*t+a)+11*cos(17*t+a)+13*(rng()-.5))*t
      ctx.lineTo(px,y+h*t)
      if(rng()<.26){ctx.lineTo(px+6-12*rng(),y+h*t+12);ctx.moveTo(px,y+h*t)}
    }
    ctx.stroke()
  }
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=2
  return tex
}

function skeleton(seed) {
  const rng=random(seed), limbs=[],strands=[]
  const axis=rng()*tau, sway=.065+.085*rng()
  function center(t) {
    const r=t*(sway+.042*sin(t*12+axis))
    return v(.018*sin(14*t)+cos(axis)*r,t,.011*sin(10*t)+sin(axis)*r)
  }
  const trunk=[]
  for(let j=0;j<=15;j++) {
    const t=j/15
    trunk.push([center(t),(.035*(1-t)**.64+.003+.065*Math.exp(-t*16))*(.91+.21*rng())])
  }
  trunk[0][0].y-=.08
  limbs.push({path:trunk,order:0})
  for(let i=0;i<9;i++) {
    const a=i*tau/9+.16*rng(),l=.115+rng()*.132,h=.065+.13*rng()
    const path=[]
    for(let j=0;j<=6;j++) {
      const t=j/6,r=.012+l*t,b=a+.22*sin(t*4)
      path.push([v(cos(b)*r,h*(1-t)**4+.038*sin(4.4*t)-.04*t,sin(b)*r),.035*(1-t)+.004])
    }
    limbs.push({path,order:1})
  }
  // The oldest branches initially reach sideways or down, then curl back
  // toward the sky. Smaller offshoots grow from the outside of each elbow.
  function branch(origin,heading,rise,length,radius,order) {
    const path=[[origin,radius]], n=order===2?7:4
    let a=heading,r=rise
    for(let j=1;j<=n;j++) {
      const parent=path[j-1][0],t=j/n
      a+=(rng()-.5)*.8
      r=Math.max(-.34,Math.min(1.36,r+(rng()-.43)*.74+.052))
      const p=parent.clone().addScaledVector(v(cos(a)*cos(r),sin(r),sin(a)*cos(r)),length/n)
      path.push([p,radius*(1-.975*t)**.79])
    }
    limbs.push({path,order})
    if(order<4) {
      const side=rng()<.5?1:-1
      for(let j=order===2?2:1;j<=n;j+=order===2?2:3) {
        const p=path[j][0]
        const s=(j%4<2?1:-1)*side
        const fork=p.clone().lerp(path[j-1][0],j===n?.66:.06)
        branch(fork,heading+s*(.51+.83*rng()),.11+rng()*.94,length*(.40+.35*rng()),radius*(j===n?.19:.39),order+1)
        if(order===2&&rng()<.67) {
          for(let k=0;k<3;k++) {
            const at=p.clone().lerp(path[j-1][0],rng())
            strands.push({at,a:tau*rng(),w:.045+rng()*.08,l:.091+.203*rng()})
          }
        }
      }
    }
  }
  for(let i=0;i<13;i++) {
    const t=.275+i*.048+.035*rng()
    branch(center(t),axis+2.4*i,.64*rng()+t*.66-.39,(.24+.25*rng())*(1.27-t),.021*(1.4-t),2)
  }
  return {limbs,strands}
}

function timber({limbs},distant) {
  const points=[],uv=[],colors=[],idx=[]
  for(const {path,order} of limbs) {
    if(distant&&order===4)continue
    const sides=(distant?[6,3,3,3]:[15,5,6,4,3])[order]
    const end=path.length-1,step=distant?[2,3,2,3][order]:order===4?2:1
    let right=v(1,0,0)
    let previous
    for(let j=0;j<=end;j=Math.min(j+step,end)) {
      const [center,width]=path[j]
      const direction=path[Math.min(end,j+1)][0].clone().sub(path[Math.max(0,j-1)][0]).normalize()
      const back=v().crossVectors(direction,right).normalize()
      right=v().crossVectors(back,direction).normalize()
      const base=points.length/3
      // Keep the distant lower limbs visible at a small projected size.
      const r=width*(distant&&order>0?1.08:1)*(distant&&order===0?.78:1)
      for(let k=0;k<=sides;k++) {
        const theta=tau*k/sides
        const flute=(.11*cos(6*theta+j*.32)+.09*sin(4*theta+j*.6))
        const p=center.clone().addScaledVector(right,r*cos(theta)*(1+flute)).addScaledVector(back,r*sin(theta)*(1+flute))
        const ao=Math.min(1,.57+3*Math.max(0,p.y))*(.85+flute)
        points.push(p.x,p.y,p.z)
        uv.push(k/sides*2+.055*sin(j*.63+theta*2),j/end*(order===0?2.7:1))
        colors.push(ao,ao,ao*.94)
        if(k<sides&&j>0)idx.push(previous+k,previous+k+1,base+k,base+k,previous+k+1,base+k+1)
      }
      previous=base
      if(j===end)break
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(idx);g.computeVertexNormals()
  g.name=distant?'Cypress canopy':'Old growth cypress'
  return g
}

function beards({strands}) {
  const p=[],uv=[],idx=[]
  for(const {at,a,w,l} of strands) {
    const start=p.length/3
    for(let i=0;i<3;i++) {
      const y=i*.5
      for(const x of [-.5,.5]){
        p.push(at.x+w*x*cos(a)+.012*sin(a+5*y),at.y+.009-l*y,at.z+w*x*sin(a)+.012*cos(a+6*y))
        uv.push(x+.5,1-y)
      }
      const j=start+2*i
      if(i)idx.push(j-2,j,j-1,j,j+1,j-1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals();g.name='Spanish moss'
  return g
}

export function ancientGrove(scene,updates,grove,trees,tex,clock,low) {
  const barkMap=tex.mud.clone()
  barkMap.repeat.set(1,.25)
  const bark=new T.MeshStandardMaterial({vertexColors:true,map:barkMap,bumpMap:barkMap,bumpScale:.19,color:0x574639,roughness:.93,envMapIntensity:.18})
  bark.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float lichen=texture2D(map,vMapUv*vec2(.47,4.)).r;
      float furrow=texture2D(map,vMapUv*vec2(2.,.19)+.014*lichen).r;
      diffuseColor.rgb*=clamp(2.8*furrow*furrow,.27,2.1);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.92,1.64,1.23),smoothstep(.67,.93,lichen));
    `)
  }
  const farBark=new T.MeshLambertMaterial({vertexColors:true,color:0x403a32})
  const moss=new T.MeshLambertMaterial({map:tillandsia(),alphaTest:.32,side:T.DoubleSide})
  moss.onBeforeCompile=s=>{
    s.uniforms.tick=clock
    s.vertexShader='uniform float tick;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.x+=.013*sin(tick*1.6+position.x*11.+position.z*17.)*(1.-uv.y);
    `)
  }
  const near=low?17:30,far=low?78:128
  const variants=[823,2882,4481].map((seed,index)=>{
    const form=skeleton(seed)
    const detail=timber(form,false), simple=timber(form,true), fringe=beards(form)
    const list=trees.filter((_,i)=>i%3===index)
    grove(scene,updates,detail,bark,list,0,near,true)
    grove(scene,updates,fringe,moss,list,0,low?23:53)
    const plots=new Map()
    for(const item of list){
      const key=Math.floor(item.x/86)+100*Math.floor(item.z/86)
      if(!plots.has(key))plots.set(key,[])
      plots.get(key).push(item)
    }
    for(const plot of plots.values())grove(scene,updates,simple,farBark,plot,near,far)
    return {detail,simple,fringe}
  })
  // Harvestable trees are independent so a stump appears on chopping.
  return (x,z,y,h,yaw)=>{
    const {detail,simple,fringe}=variants[Math.floor(Math.abs(x*17+z))%3]
    const root=new T.Group(),lod=new T.LOD(),nearby=new T.Group()
    root.position.set(x,y-.09,z);root.rotation.y=yaw
    root.add(lod);lod.scale.setScalar(h)
    const trunk=new T.Mesh(detail,bark)
    trunk.castShadow=trunk.receiveShadow=true
    nearby.add(trunk,new T.Mesh(fringe,moss))
    lod.addLevel(nearby,0);lod.addLevel(new T.Mesh(simple,farBark),near,.08)
    scene.add(root)
    return root
  }
}
