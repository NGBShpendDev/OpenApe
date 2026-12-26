import * as T from 'three'

// Curled leaves peel off the canopy and drift through a ground-anchored
// volume. The instance offset survives camera motion and stream boundaries.
export function windfall(scene,height,low){
  const count=low?55:148
  const g=new T.BufferGeometry(),points=[],index=[],tint=[]
  for(let i=0;i<7;i++){
    const u=i/6,x=(u-.46)*.25,span=.057*Math.pow(Math.sin(Math.PI*u),.78)
    for(let s=-1;s<=1;s++){
      points.push(x,.024*Math.cos(3.8*u)-Math.abs(s)*span*.42,s*span)
      const c=s===0?1.17:.65+u*.34
      tint.push(c,c,c)
    }
    if(i)for(let k=0;k<2;k++){
      const j=i*3+k
      index.push(j-3,j,j+1,j-3,j+1,j-2)
    }
  }
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  g.setIndex(index);g.computeVertexNormals()
  const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.8})
  const batch=new T.InstancedMesh(g,mat,count)
  batch.name='Autumn eddies';batch.frustumCulled=false;batch.receiveShadow=!low
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(batch)
  const temp=new T.Object3D(),color=new T.Color()
  const wrap=(x,d)=>x-d*Math.floor(x/d+.5)
  const items=Array.from({length:count},(_,i)=>({
    x:wrap(16.5227*i,42),z:wrap(9.7394*i,42),a:i*2.399,t:i%7*.081+.74,
    shade:[0xc58b32,0x965431,0xb49a43,0xd9a238,0x6e7026][i%5]
  }))
  let drift=0,last=0
  return (p,t,weather,reduced)=>{
    const dt=Math.max(0,t-last);last=t
    drift+=dt*(.56+1.45*weather.wind)
    const range=Math.hypot(p.x,p.z)
    batch.visible=!reduced&&!weather.underground&&range<177&&weather.rain<.5
    if(!batch.visible)return
    let n=0
    for(const item of items){
      const {a}=item,age=t*item.t
      const x=p.x+wrap(item.x+item.t*drift+1.3*Math.sin(a+age*1.4)-p.x,42)
      const z=p.z+wrap(item.z+.41*drift+.68*Math.cos(a+age*1.9)-p.z,42)
      const d=Math.hypot(x-p.x,z-p.z)
      if(d>20)continue
      const broad=9-((age+a)%9)
      const y=Math.max(.015,height(x,z))+.036+broad+.17*Math.sin(age*4+a)*Math.min(1,broad)
      const fade=Math.min(1,20-d,broad*3,(9-broad)*2,(177-range)*.1)
      temp.position.set(x,y,z)
      const gust=scene.userData.dragonGust
      if(gust&&t>=gust.t&&t-gust.t<1.3){
        const dx=x-gust.x,dz=z-gust.z,r=Math.hypot(dx,dz)
        const pulse=Math.sin(Math.PI*(t-gust.t)/1.3)*Math.max(0,1-r/gust.r)
        temp.position.x+=dx*pulse;temp.position.z+=dz*pulse;temp.position.y+=1.8*pulse
      }
      temp.rotation.set(.83*Math.sin(age*3+a),a+age*1.7,age*3.2+Math.sin(age*2+a))
      temp.scale.setScalar((.49+.32*Math.cos(a))*fade)
      temp.updateMatrix()
      batch.setMatrixAt(n,temp.matrix)
      batch.setColorAt(n++,color.setHex(item.shade))
    }
    batch.count=n;batch.instanceMatrix.needsUpdate=true
    if(batch.instanceColor)batch.instanceColor.needsUpdate=true
  }
}
