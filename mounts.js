import * as T from 'three'
const {abs, sin, cos, PI, min, max} = Math
const {smoothstep, damp} = T.MathUtils
const v=(...args)=>new T.Vector3(...args)
const mounts = new WeakMap()

export function animateMount(o,i,t,speed,active,dt=1/60){
  if(!mounts.has(o))mounts.set(o,prepare(o,i))
  return mounts.get(o)(t,active?speed:0,active,dt)
}

function prepare(o,i){
  const owl=i===2
  const seat=[1.738,1.67,1.73][i]
  const pose=i===1?null:rigAnimal(o,owl)
  const wings=owl?[-1,1].map(s=>wing(o,s)):[]
  tack(o,i,seat)
  return (t,speed,active,dt)=>{
    if(i===1)o.animate?.(speed>1?'walk':'idle',dt,1+speed*.046)
    if(pose)o.position.y+=pose(t,speed,dt)
    for(const flap of wings)flap(t,speed,active)
    return seat
  }
}
function mesh(parent,geo,mat,x=0,y=0,z=0){
  const o=new T.Mesh(geo,mat)
  o.castShadow=o.receiveShadow=true
  o.position.set(x,y,z);parent.add(o)
  return o
}
const bronze=new T.MeshStandardMaterial({color:0xc08a4e,metalness:.63,roughness:.39})
const saddleHide=new T.MeshStandardMaterial({color:0x462a21,roughness:.68})
const oxblood=new T.MeshStandardMaterial({color:0x582327,roughness:.9,side:T.DoubleSide})
const stud=new T.SphereGeometry(1,12,8)
function strap(parent,points,r,mat=bronze){
  return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>v(...a))),24,r,6),mat)
}

function tack(o,i,h){
  const saddle=new T.Group()
  saddle.position.y=h
  o.add(saddle)
  const width=[.49,.61,.62][i]
  const blanket=new T.PlaneGeometry(1,1,24,12)
  const p=blanket.attributes.position
  for(let j=0;j<=12;j++)for(let k=0;k<=24;k++){
    const a=(k/12-1)*1.58,u=j/6-1
    p.setXYZ(j*25+k,width*sin(a),-.115-(1-cos(a))*.64+.06*u*u,.39*u)
  }
  blanket.computeVertexNormals()
  mesh(saddle,blanket,oxblood)
  mesh(saddle,stud,saddleHide,0,-.114).scale.set(.34,.12,.39)
  for(const s of [-1,1]){
    const edging=[]
    for(let j=0;j<=14;j++){
      const a=(j/7-1)*1.575
      edging.push([(width+.009)*sin(a),-.049-(1-cos(a))*.64,s*.39])
    }
    strap(saddle,edging,.017)
    strap(saddle,[[-.29,-.12,.29*s],[-.21,0,.35*s],[0,.066,.36*s],[.21,0,.35*s],[.29,-.12,.29*s]],.048,saddleHide)
    const x=(width+.039)*s
    strap(saddle,[[.16*s,-.01,0],[.39*s,-.19,0],[x,-.39,.07],[x,-.54,.19]],.033,saddleHide)
    mesh(saddle,new T.TorusGeometry(.116,.017,6,22),bronze,x,-.61,.22).rotation.y=PI/2
    mesh(saddle,stud,bronze,x,-.39,.07).scale.set(.046,.061,.061)
    const bag=mesh(saddle,new T.CylinderGeometry(.16,.144,.335,12),saddleHide,x*.92,-.37,-.28)
    bag.scale.x=.72
    mesh(saddle,new T.CylinderGeometry(.155,.176,.072,12),saddleHide,x*.92,-.208,-.28).scale.x=.76
    mesh(saddle,stud,bronze,x*.92+s*.127,-.346,-.29).scale.set(.018,.039,.034)
    strap(saddle,[[x*.78,-.18,-.29],[x*.89+s*.134,-.36,-.29],[x*.78,-.56,-.29]],.018,bronze)
  }
}

// The original stag and owl exports were single, rigid meshes. Bake their
// fitted coordinates before weighting so the animation uses metres.
function rigAnimal(o,owl){
  const wrap=o.children[0]
  let src
  wrap.traverse(c=>{if(c.isMesh)src=c})
  o.updateWorldMatrix(true,true)
  const geom=src.geometry.clone(),local=o.matrixWorld.clone().invert().multiply(src.matrixWorld)
  const pos=geom.attributes.position
  const points=new T.BufferAttribute(new Float32Array(pos.count*3),3)
  const ids=new T.Uint16BufferAttribute(new Uint16Array(pos.count*4),4)
  const weights=new T.Float32BufferAttribute(new Float32Array(pos.count*4),4)
  const p=v()
  for(let j=0;j<pos.count;j++){
    let {x,y,z}=p.fromBufferAttribute(pos,j).applyMatrix4(local)
    if(owl){
      // Bring the face forward, sweep the tail back, and make space for a rider.
      const forward=.37+z*1.10+(y-1)*.88
      const height=.12+y*.87-z*.23
      const head=smoothstep(y,1.16,1.9)
      const tail=(1-smoothstep(y,.26,.8))*(1-smoothstep(z,-.52,-.22))
      x*=.86
      y=height;z=forward-.31*tail
      ids.setXYZW(j,0,1,2,0)
      weights.setXYZW(j,1-head-tail,head,tail,0)
    }else{
      const front=z>0,side=x>0
      const head=smoothstep(z,.2,.74)*smoothstep(y,.89,1.51)
      const hoof=(1-smoothstep(y,.56,.98))*smoothstep(abs(z),.06,.43)
      const shin=1-smoothstep(y,.24,.54)
      const tail=(1-smoothstep(z,-1.34,-1.12))*smoothstep(y,.66,1)
      const leg=3+(front?0:4)+(side?0:2)
      ids.setXYZW(j,0,tail>0?2:1,leg,leg+1)
      weights.setXYZW(j,(1-head-tail)*(1-hoof),head+tail,hoof*(1-head-tail)*(1-shin),hoof*(1-head-tail)*shin)
      z+=.21
    }
    points.setXYZ(j,x,y,z)
  }
  geom.setAttribute('position',points)
  geom.setAttribute('skinIndex',ids)
  geom.setAttribute('skinWeight',weights)
  geom.deleteAttribute('normal')
  geom.deleteAttribute('tangent')
  geom.computeVertexNormals()
  geom.computeBoundingSphere()
  const material=src.material.clone()
  material.color.set(owl?0xb6b0a8:0xbab1a1)
  material.roughness=.87
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float value=dot(diffuseColor.rgb,vec3(.25,.64,.11));
      diffuseColor.rgb=mix(vec3(value),diffuseColor.rgb,.56)*(.58+.54*smoothstep(.04,.53,value));
    `)
  }
  const body=new T.SkinnedMesh(geom,material)
  body.castShadow=body.receiveShadow=true
  body.frustumCulled=false
  o.remove(wrap)
  o.add(body)
  const bones=[]
  function bone(parent,x,y,z){
    const b=new T.Bone()
    b.position.set(x,y,z);parent.add(b);bones.push(b)
    return b
  }
  const spine=bone(body,0,0,0)
  const head=bone(spine,0,1.28,owl ? .84 : .83)
  const tail=bone(spine,0,owl ? .95 : 1.23,owl ? -.92 : -.91)
  const legs=[]
  if(!owl){
    for(const fore of [1,-1])for(const s of [1,-1]){
      const thigh=bone(spine,.286*s,.85,fore===1 ? .72 : -.48)
      const calf=bone(thigh,0,-.45,fore===1?-.033:.05)
      legs.push({fore,s,thigh,calf})
    }
    for(const s of [-1,1]){
      strap(head,[[.12*s,.61,.22],[.37*s,.31,.23],[.372*s,.049,.47],[.235*s,-.13,.66],[0,-.174,.68]],.029,saddleHide)
      strap(head,[[.23*s,-.13,.66],[.228*s,-.002,.64],[0,.065,.674]],.021,bronze)
      mesh(head,new T.TorusGeometry(.063,.016,8,20),bronze,.374*s,.05,.47).rotation.y=PI/2
      strap(spine,[[.374*s,1.33,1.30],[.478*s,1.17,.97],[.44*s,1.25,.56],[.29*s,1.66,.21]],.018,saddleHide)
    }
  }
  o.updateWorldMatrix(true,true)
  body.bind(new T.Skeleton(bones))
  let phase=0,run=0
  return (t,speed,dt)=>{
    run=damp(run,min(1,speed/6),12,dt)
    phase+=dt*min(17,speed*2.12)
    head.rotation.x=.044*sin(2.3*t)+(owl ? -.23 : run*(.105+.07*cos(phase)))
    head.rotation.y=.105*sin(1.7*t)*(1-run)
    tail.rotation.y=.25*sin(t*4)+.12*sin(phase)
    tail.rotation.x=.15*run+.12*sin(t*3)
    if(!owl)for(const {fore,s,thigh,calf} of legs){
      const a=phase+(fore<0 ? PI : 0)+(s>0 ? .91 : 0)
      const lift=max(0,sin(a))
      thigh.rotation.x=run*(.66*cos(a)-fore*.37*lift)
      calf.rotation.x=run*fore*lift*.98
    }
    return owl ? 0 : run*(.015+.064*cos(phase*2+.9))
  }
}

// A single feather fan per wing. The flight feathers have a convex rachis,
// overlapping vanes, notched tips and two shorter courses of coverts.
function wing(parent,s){
  const pivot=new T.Group()
  parent.add(pivot)
  pivot.position.set(.41*s,1.26,.4)
  pivot.scale.x=s
  const positions=[],indices=[],colors=[]
  const color=new T.Color()
  const rows=12,cols=6
  for(let layer=0;layer<3;layer++){
    const count=layer===0?24:30
    for(let j=0;j<count;j++){
      const first=positions.length/3
      const f=j/(count-1)
      const rootX=1.96*f-.12
      const rootZ=.50-.44*f**2
      const rootY=.09+.18*sin(f*PI)+.037*layer
      const scale=[1,.68,.4][layer]
      const len=scale*(1.38+.47*sin(f*PI)+.72*f)
      const sweep=.05+1.25*f*f
      for(let r=0;r<=rows;r++){
        const u=r/rows, reach=u*len
        for(let c=0;c<=cols;c++){
          const q=2*c/cols-1
          const notch=(r===9&&(j*17+layer)%5===2&&q<-.65) ? .48 : 1
          const spread=q*(.13+.066*f)*Math.pow(sin(u*PI),.47)*notch
          const x=rootX+reach*sin(sweep)+spread*cos(sweep)
          const z=rootZ-reach*cos(sweep)+spread*sin(sweep)-reach*reach*.043
          const y=rootY+.082*sin(PI*u)-.12*u+(-.041*q*q+.055*q)*sin(PI*u)+.024*sin(j*23)*u
          positions.push(x,y,z)
          color.set([0x283038,0x364445,0x4c5655][layer])
          if(u>.74&&u<.84)color.set(layer===1?0x97724d:0x575755)
          if(u>.91)color.set(layer===2?0x887357:0x1e252a)
          if(c===3)color.lerp(new T.Color(0xb99e76),.12)
          color.multiplyScalar(.84+.16*sin(j*4.79)+.1*sin(q*6+u*18))
          colors.push(...color.toArray())
          if(c<cols&&r<rows){
            const i=first+r*(cols+1)+c
            indices.push(i,i+1,i+cols+1,i+1,i+cols+2,i+cols+1)
          }
        }
      }
    }
  }
  const geometry=new T.BufferGeometry()
  const pos=new T.Float32BufferAttribute(positions,3)
  geometry.setAttribute('position',pos)
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const feathers=mesh(pivot,geometry,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.74}))
  feathers.frustumCulled=false
  const beam=mesh(pivot,stud,new T.MeshStandardMaterial({color:0x282725}),.91,.165,.30)
  beam.scale.set(1.19,.155,.18)
  beam.rotation.y=.19
  strap(pivot,[[.05,.275,.42],[.68,.362,.43],[1.33,.355,.23],[1.93,.18,.075]],.022)
  const stream=new T.PlaneGeometry(1,1,2,24)
  const radiance=new T.MeshBasicMaterial({color:0x99edd9,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,transparent:true,vertexColors:true})
  const trail=mesh(pivot,stream,radiance)
  trail.castShadow=trail.receiveShadow=trail.frustumCulled=false
  const points=stream.attributes.position
  const grad=new T.Float32BufferAttribute(new Float32Array(points.count*3),3)
  for(let j=0;j<points.count;j++){
    const value=(j%3===1 ? .55 : 0)*(1-Math.floor(j/3)/24)**2
    grad.setXYZ(j,value,value,value)
  }
  stream.setAttribute('color',grad)
  const bend=new Float32Array(pos.count)
  const normal=geometry.attributes.normal, restNormal=normal.array.slice()
  for(let j=0;j<pos.count;j++)bend[j]=max(0,pos.getX(j)-1.3)
  return (t,speed,active)=>{
    const cycle=t*4.3
    const fold=smoothstep(speed,3,11)
    pivot.rotation.z=.05+(.46-.32*fold)*sin(cycle)
    pivot.rotation.x=-.19+.16*cos(cycle)
    pivot.rotation.y=.11+.10*cos(cycle)+.11*fold
    const a=(.56-.34*fold)*sin(cycle-1.47)
    const c=cos(a),s=sin(a)
    for(let j=0;j<pos.count;j++) {
      const offset=bend[j]
      if(!offset)continue
      pos.setX(j,positions[j*3]+(c-1)*offset)
      pos.setY(j,positions[j*3+1]+s*offset)
      const nx=restNormal[j*3],ny=restNormal[j*3+1]
      normal.setXY(j,nx*c-ny*s,nx*s+ny*c)
    }
    pos.needsUpdate=normal.needsUpdate=true
    trail.visible=active
    if(!active)return
    const tip=(23*(rows+1)+11)*(cols+1)+3
    for(let j=0;j<points.count;j++){
      const u=Math.floor(j/3)/24
      const width=(j%3-1)*(.065+.064*u)
      points.setXYZ(j,pos.getX(tip)+width-.35*u,pos.getY(tip)+width-.32*u*cos(cycle)+.08*u*sin(t*5-u*8),pos.getZ(tip)-u*(1+.17*speed))
    }
    points.needsUpdate=true
  }
}
