import * as T from 'three'
import {tint} from './styles.js'

// Capture the solved socket positions, then sample at equal *times* along
// the last stroke. A high refresh rate shouldn't shorten the trail.
const V=()=>new T.Vector3()
const size=48
function curve(out,key,rows,k,f){
 const a=rows[k],b=rows[k+1],before=rows[k-1]||a,after=rows[k+2]||b
 const d=b.age-a.age
 const u=f*f*(3-2*f)
 const left=f*(1-f)**2*d/(b.age-before.age)
 const right=(1-f)*f*f*d/(after.age-a.age)
 return out.lerpVectors(a[key],b[key],u)
   .addScaledVector(b[key],left).addScaledVector(before[key],-left)
   .addScaledVector(after[key],-right).addScaledVector(a[key],right)
}
export function weaponTrail(scene,hero,low,reduced){
 const rows=[],spare=Array.from({length:size},()=>({age:0,tip:V(),grip:V()}))
 const ribbon=new T.BufferGeometry(),indices=[],colors=[],n=low?12:22
 const coords=new T.BufferAttribute(new Float32Array(n*12),3).setUsage(T.DynamicDrawUsage)
 for(let i=0;i<n;i++){
   const k=i*4,w=(1-i/(n-1))**1.22
   for(const [light,alpha] of [[.11,0],[.73,.45],[1.7,.97],[.65,0]])
     colors.push(light,light,light,alpha*w)
   if(i)for(let j=k;j<k+3;j++)indices.push(j-4,j,j+1,j-4,j+1,j-3)
 }
 ribbon.setAttribute('position',coords)
 ribbon.setAttribute('color',new T.Float32BufferAttribute(colors,4))
 ribbon.setIndex(indices)
 const trail=new T.Mesh(ribbon,new T.MeshBasicMaterial({transparent:true,depthWrite:false,
   side:T.DoubleSide,forceSinglePass:true,vertexColors:true,blending:T.AdditiveBlending}))
 trail.frustumCulled=trail.visible=false;scene.add(trail)
 const tip=V(),grip=V(),q=V(),bands=[.63,.24,.03,-.045]
 let style,lastTint
 return (dt,a)=>{
   const life=reduced()?.074:style==='sky'?.16:.132
   for(const row of rows)row.age+=dt
   while(rows.length&&rows.at(-1).age>life+.061)spare.push(rows.pop())
   if(a&&(a.m?.duel||a.m?.art||a.id==='staff'||a.id==='sky')&&dt>0){
     const color=a.m?.color??tint(a.id)
     if(style!==a.id||lastTint!==color){
       style=a.id;lastTint=color;trail.material.color.setHex(color)
       while(rows.length)spare.push(rows.pop())
     }
     const row=spare.pop()||rows.pop()
     row.age=0
     hero.tip.getWorldPosition(row.tip);hero.staff.getWorldPosition(row.grip)
     rows.unshift(row)
   }
   trail.visible=rows.length>1&&rows[0].age<life
   if(!trail.visible)return
   const start=rows[0].age,span=Math.min(rows.at(-1).age,life)-start
   let k=0
   for(let i=0;i<n;i++){
     const age=start+span*i/(n-1)
     while(k<rows.length-2&&rows[k+1].age<age)k++
     const f=(age-rows[k].age)/(rows[k+1].age-rows[k].age)
     curve(tip,'tip',rows,k,f);curve(grip,'grip',rows,k,f)
     for(let j=0;j<4;j++){
       q.lerpVectors(tip,grip,bands[j]*(1-.86*age/life))
       coords.setXYZ(i*4+j,q.x,q.y,q.z)
     }
   }
   coords.needsUpdate=true
   trail.material.opacity=(reduced()?.37:.85)*(1-start/life)
 }
}
