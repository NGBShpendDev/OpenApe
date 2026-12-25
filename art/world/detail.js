import * as T from 'three'

// One small linear tile for the whole scene. The original paint, tangent
// normals, metal masks and emissive channels remain in their own UV space.
let tile
export function relief(){
  if(!tile){
    tile=new T.Texture()
    tile.wrapS=tile.wrapT=T.RepeatWrapping
    tile.ready=new Promise(resolve=>new T.ImageLoader().load(new URL('relief.webp',import.meta.url).href,image=>{
      tile.image=image
      tile.needsUpdate=true
      resolve()
    },undefined,resolve))
  }
  return tile
}

export function finish(material,scale,depth,fold=0){
  const grain=relief()
  const jewel=!material.map&&material.emissive.getHex()!==0
  material.customProgramCacheKey=()=>jewel?'river-glass':'marsh-relief'
  material.onBeforeCompile=s=>{
    s.uniforms.reliefTile={value:grain}
    s.uniforms.finishParams={value:new T.Vector3(scale,depth,fold)}
    s.vertexShader='varying vec3 localPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      localPoint=position;`)
    s.fragmentShader='varying vec3 localPoint; uniform sampler2D reliefTile; uniform vec3 finishParams;\n'+s.fragmentShader
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        vec2 grainUV=vec2(localPoint.x+.63*localPoint.z,localPoint.y-.57*localPoint.z)*finishParams.x;
        vec3 grain=texture2D(reliefTile,grainUV).rgb-.5;
        float heightDetail=(mix(grain.r,grain.g,finishParams.z)+grain.b*.22)*finishParams.y;
        diffuseColor.rgb*=clamp(1.+heightDetail*1.32,.42,1.58);
        roughnessFactor=clamp(roughnessFactor-heightDetail*.48,.13,1.);`)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 gx=normalize(dFdx(-vViewPosition)),gy=normalize(dFdy(-vViewPosition));
        normal=normalize(normal-.86*(gx*dFdx(heightDetail)+gy*dFdy(heightDetail)));`)
    // Amber and river glass have a luminous core, a band of deep colour
    // and a pale grazing reflection. Reuse the grain for suspended flecks.
    if(jewel)s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float facing=saturate(dot(normal,isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition)));
      float core=pow(facing,4.)*clamp(1.+grain.g*3.,.24,1.75);
      float rim=pow(1.-facing,4.);
      diffuseColor.rgb*=.28+.55*core;
      totalEmissiveRadiance*=.32+core*2.1+rim;
      totalEmissiveRadiance+=vec3(.56,.65,.72)*(rim+.32*core*core);`)
  }
  return material
}

// One curvature-aware split per long edge. Match positions across texture
// islands, but interpolate UVs and tangents on their own side of each seam.
const detailed=new WeakMap()
export function refine(source){
  if(detailed.has(source))return detailed.get(source)
  const {position,normal}=source.attributes
  const vertices=[],points=new Map(),edges=new Map(),indices=[]
  const data=Object.entries(source.attributes).map(([name,a])=>({name,a,values:[]}))
  for(let i=0;i<position.count;i++){
    const p=new T.Vector3().fromBufferAttribute(position,i)
    const key=p.x+','+p.y+','+p.z
    if(!points.has(key))points.set(key,{p,n:new T.Vector3()})
    const v=points.get(key)
    v.n.add(new T.Vector3().fromBufferAttribute(normal,i))
    vertices.push(v)
    for(const {a,values} of data)for(let j=0;j<a.itemSize;j++)values.push(a.getComponent(i,j))
  }
  for(const v of points.values())v.n.normalize()
  const delta=new T.Vector3(),mid=new T.Vector3()
  function split(i,j){
    const key=Math.min(i,j)*position.count+Math.max(i,j)
    if(edges.has(key))return edges.get(key)
    const a=vertices[i],b=vertices[j]
    delta.subVectors(b.p,a.p)
    if(delta.lengthSq()<.065**2)return -1
    mid.lerpVectors(a.p,b.p,.5)
    // Hermite midpoint, damped at creases so sharp tips and rims stay put.
    const bend=.105*T.MathUtils.smoothstep(a.n.dot(b.n),.35,.91)
    mid.addScaledVector(a.n,-bend*delta.dot(a.n)).addScaledVector(b.n,bend*delta.dot(b.n))
    const index=position.count+edges.size
    edges.set(key,index)
    for(const {name,a,values} of data){
      if(name==='position')values.push(mid.x,mid.y,mid.z)
      else for(let k=0;k<a.itemSize;k++){
        const x=a.getComponent(i,k),y=a.getComponent(j,k)
        values.push(name==='tangent'&&k===3?x:(x+y)*.5)
      }
    }
    return index
  }
  const tri=source.index.array
  for(let i=0;i<tri.length;i+=3){
    let a=tri[i],b=tri[i+1],c=tri[i+2]
    let u=split(a,b),v=split(b,c),w=split(c,a)
    if(u<0&&v<0&&w<0){indices.push(a,b,c);continue}
    // Rotate to the first split edge after an unsplit one.
    if(u<0&&v>=0){[a,b,c]=[b,c,a];[u,v,w]=[v,w,u]}
    else if(w>=0&&v<0){[a,b,c]=[c,a,b];[u,v,w]=[w,u,v]}
    if(w>=0)indices.push(a,u,w,u,b,v,w,v,c,u,v,w)
    else if(v>=0)indices.push(a,u,c,u,b,v,u,v,c)
    else indices.push(a,u,c,u,b,c)
  }
  const g=new T.BufferGeometry()
  for(const {name,a,values} of data)g.setAttribute(name,new T.Float32BufferAttribute(values,a.itemSize))
  g.setIndex(indices)
  g.normalizeNormals()
  detailed.set(source,g)
  return g
}

// Frequency in local coordinates, relief strength, proportion of flowing grain.
const props={
  p_lantern:[1.75,1.1,.12],p_brazier:[1.75,1.1,.12],b_skiff:[3,1.1,.12],
  b_crystal:[1.75,1.1,.74],b_camp:[1.75,1.1,.12],b_shrooms:[1.75,.72,.12],
  'world/b_sign':[2,.96,.38],'world/b_fence':[2.6,.97,.34]
}
const finishes=new WeakMap()
export function dressProp(root,id){
  if(!Object.hasOwn(props,id))return
  const parts=[]
  root.traverse(o=>{
    if(!o.isMesh)return
    const mat=o.material
    if(!finishes.has(mat)){
      const m=mat.clone()
      if(m.map)m.map.anisotropy=4
      finishes.set(mat,finish(m,...props[id]))
    }
    o.material=finishes.get(mat)
    parts.push([o,o.geometry])
  })
  let close=false
  root.setDetail=distanceSq=>{
    const next=distanceSq<(close?100:64)
    if(close===next)return
    close=next
    for(const [mesh,base] of parts)mesh.geometry=close?refine(base):base
  }
}
