import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Matching hat plume and chased cuffs. Combine each rigid accessory into
// one mesh so the only separate draws are on different bones.
function ornament(){
  const parts=[]
  function put(shape,color){
    const g=shape.index?shape.toNonIndexed():shape
    const rgb=new T.Color(color)
    const colors=new Float32Array(g.attributes.position.count*3)
    for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i)
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    g.deleteAttribute('uv')
    parts.push(g)
  }
  function finish(){
    const g=mergeGeometries(parts)
    const m=new T.MeshStandardMaterial({vertexColors:true,metalness:.38,roughness:.39,side:T.DoubleSide})
    const mesh=new T.Mesh(g,m)
    mesh.castShadow=true
    return mesh
  }
  return {put,finish}
}

function plume({id,color,cloth,metal}){
  const {put,finish}=ornament()
  const n=id==='silk'?2:id==='ash'?3:5
  for(let j=0;j<n;j++){
    const f=j/(n-1)
    const length=id==='snow'?.21+.1*Math.sin(f*Math.PI):.36-.11*f
    const position=(t,u)=>{
      const bend=id==='ash'?.034*Math.sin(7*t+f*3):.045*t*t
      const w=(id==='silk'?.056:id==='snow'?.027:.04)*Math.sin(Math.PI*t**1.45)
      return new T.Vector3(.16+.037*t+.134*f*t+u*w,
        .085+length*t-.067*f*t+.01*Math.abs(u),-.072-.075*t-.075*t*f-bend+.014*u*u)
    }
    for(const side of [-1,1]){
      const points=[]
      for(let k=0;k<18;k++){
        const a=k/18,b=(k+1)/18
        for(const p of [position(a,0),position(a,side),position(b,side),position(b,side),position(b,0),position(a,0)])points.push(p.x,p.y,p.z)
      }
      const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(points,3))
      g.computeVertexNormals()
      put(g,side<0?cloth:color)
    }
    const path=new T.CatmullRomCurve3(Array.from({length:12},(_,i)=>position(i/11,0)))
    put(new T.TubeGeometry(path,20,.003,6),metal)
    if(id==='silk'){
      const p=position(.72,0)
      put(new T.IcosahedronGeometry(1,1).scale(.031,.042,.017).translate(...p),metal)
      put(new T.IcosahedronGeometry(1,1).scale(.021,.032,.022).translate(...p),cloth)
      put(new T.OctahedronGeometry(1).scale(.011,.018,.026).translate(...p),color)
    }
  }
  put(new T.IcosahedronGeometry(.04,1).translate(.168,.078,-.07),metal)
  put(new T.OctahedronGeometry(.031).translate(.191,.078,-.082),color)
  return finish()
}

function cuff({cloth,color,metal}){
  const {put,finish}=ornament()
  for(const y of [-.031,.031]){
    put(new T.TorusGeometry(.072,.0035,6,32).rotateX(Math.PI/2).translate(0,y,0),metal)
  }
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4
    const lozenge=(w,h,d,c)=>put(new T.OctahedronGeometry().scale(w,h,d).translate(0,0,.073).rotateY(a),c)
    lozenge(.03,.05,.008,metal)
    lozenge(.021,.035,.013,cloth)
    lozenge(.011,.022,.016,color)
  }
  return finish()
}

const pieces=new Map()
export function trimmings(hat){
  const mounts=[]
  function bind(parent,part,scale=1,y=0){
    const root=new T.Group()
    root.scale.setScalar(scale)
    root.position.y=y
    parent.add(root)
    mounts.push({root,part})
  }
  bind(hat,'plume')
  function dress(item){
    if(item.id!=='wanderer'&&!pieces.has(item.id)){
      pieces.set(item.id,{plume:plume(item),cuff:cuff(item)})
    }
    for(const {root,part} of mounts){
      root.clear()
      if(pieces.has(item.id))root.add(pieces.get(item.id)[part].clone())
    }
  }
  return {bind,dress}
}
