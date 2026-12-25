import * as T from 'three'

// Loft the existing weapon sections. Each lengthwise strip has its own
// normals so light rolls along a curve but breaks crisply across a bevel.
export function fluting(rows,face,edge,angle,inlay,level,put,steps){
  const parts=new Map()
  const sections=[]
  for(let i=0;i<rows.length-1;i++){
    const a=rows[Math.max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[Math.min(rows.length-1,i+2)]
    for(let k=0;k<steps;k++){
      const t=k/steps,s=1-t
      sections.push(b.map((v,j)=>v+(c[j]-v)*t*t*(3-2*t)
        +.5*t*s*((c[j]-a[j])*s-(d[j]-v)*t)))
    }
  }
  sections.push(rows.at(-1))
  const frames=sections.map(([x,y,z,w,h],i)=>{
    const a=sections[Math.max(0,i-1)],b=sections[Math.min(i+1,sections.length-1)]
    const slope=level?0:Math.atan2(b[0]-a[0],b[1]-a[1])
    return {x,y,z,w,h,dx:Math.cos(slope),dy:-Math.sin(slope)}
  })
  const fine=steps>1
  for(const side of [-1,1]){
    const grid=frames.map(({x,y,z,w,h,dx,dy},i)=>{
      const t=i/(frames.length-1)
      const vein=.21+.34*Math.sin(Math.PI*t)**2
      // Cutter, hollow grind, fine inlaid wire, raised central rib.
      const half=fine?[[1,0],[.8,.405],[.76,.35],[vein+.025,.998-.8*vein],
        [vein-.025,1.038-.8*vein],[.13,.86],[.075,1.04]]:[[1,0],[.79,.41],[.09,.97]]
      const coords=half.concat(half.slice().reverse().map(([u,v])=>[-u,v]))
      return coords.map(([u,v])=>[x+w*u*dx,y+w*u*dy,z+h*v*side])
    })
    const last=grid[0].length-2
    for(let j=0;j<=last;j++){
      const strip=Math.min(j,last-j)
      const mat=strip===0||fine&&strip===3?edge:j===last/2&&inlay?inlay:face
      if(!parts.has(mat))parts.set(mat,{positions:[],indices:[]})
      const {positions,indices}=parts.get(mat)
      for(let k=0;k<grid.length;k++){
        const i=positions.length/3
        const [a,b]=side>0?[j+1,j]:[j,j+1]
        positions.push(...grid[k][a],...grid[k][b])
        if(!k)continue
        if(frames[k-1].w)indices.push(i-2,i-1,i)
        if(frames[k].w)indices.push(i,i-1,i+1)
      }
    }
  }
  for(const [mat,{positions,indices}] of parts){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setIndex(indices)
    g.rotateY(angle)
    g.computeVertexNormals()
    put(mat,g)
  }
}
