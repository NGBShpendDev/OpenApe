import {surveyed} from './outlands.js'
import {terrainPatch} from './atlas.js'
import {depthIndex,layout} from './depths.js'
import {ports} from './ports.js'
import {coasts} from './shoals.js'
import {checkpoints} from './frontier.js'

// North stays up. Cache a patch wider than the lens and redraw markers separately.
const size=320,mid=size/2,tau=Math.PI*2
export function createMinimap(canvas,p,enemies,merchants=[],sites=[],save={},persist){
 const ctx=canvas.getContext('2d')
 const radar=canvas.closest('#radar'),range=document.createElement('span')
 range.id='radarRange';radar.append(range)
 let scale=[1,2,4].includes(save.radarScale)?save.radarScale:1
 radar.title='Open atlas · M   /   Scroll to change range'
 radar.onwheel=e=>{
   if(inside>=0)return
   e.preventDefault()
   const next=Math.max(1,Math.min(4,e.deltaY>0?scale*2:scale/2))
   if(scale===next)return
   scale=save.radarScale=next;ox=Infinity;persist?.()
 }
 let ox=Infinity,oz=Infinity,inside=-1,rooms,patch
 const shade=ctx.createRadialGradient(mid,mid,70,mid,mid,mid)
 shade.addColorStop(0,'#100d0b00');shade.addColorStop(1,'#080805c2')
 function draw(yaw,gx,gz,pin){
   if(canvas.closest('[hidden]'))return
   const floor=depthIndex(p.x)
   if(p.underway){inside=floor;rooms=p.underway}
   else if(inside!==floor||rooms?.roster){inside=floor;rooms=inside<0?null:layout(inside)}
   const k=inside<0?3/scale:4.2
   const label=Math.round(mid/k)+' m'
   if(label!==range.textContent)range.textContent=label
   const X=x=>mid+(x-p.x)*k,Y=z=>mid+(z-p.z)*k
   ctx.fillStyle='#151619';ctx.fillRect(0,0,size,size)
   if(inside<0){
     if(Math.abs(p.x-ox)>32*scale||Math.abs(p.z-oz)>32*scale){
       ox=Math.round(p.x);oz=Math.round(p.z)
       patch=terrainPatch(ox-90*scale,oz-90*scale,180,scale)
     }
     ctx.drawImage(patch,X(ox-90*scale),Y(oz-90*scale),180*k*scale,180*k*scale)
   }else{
     for(const edge of [3,0]){
       ctx.fillStyle=edge?'#be9c5e':'#484538'
       for(const [x,z] of rooms.cells)ctx.fillRect(X(rooms.cx+x-6)-edge,Y(z-6)-edge,12*k+2*edge+.5,12*k+2*edge+.5)
     }
   }
   ctx.fillStyle=shade;ctx.fillRect(0,0,size,size)
   ctx.strokeStyle='#0f100f';ctx.lineWidth=3
   function dot(x,z,color,r){
     ctx.fillStyle=color;ctx.beginPath();ctx.arc(X(x),Y(z),r,0,tau);ctx.fill();ctx.stroke()
   }
   if(inside<0){
     ctx.save();ctx.translate(X(0),Y(32))
     ctx.fillStyle='#85dfca';ctx.beginPath();ctx.moveTo(-11,-1);ctx.lineTo(0,-11);ctx.lineTo(11,-1)
     ctx.lineTo(8,-1);ctx.lineTo(8,8);ctx.lineTo(-8,8);ctx.lineTo(-8,-1);ctx.closePath();ctx.fill();ctx.stroke()
     ctx.fillStyle='#133237';ctx.fillRect(-2,1,4,7);ctx.restore()
   }
   if(inside<0)for(const d of coasts){
     const town=ports[d.i]
     for(const [x,z] of [town.gate])if(Math.hypot(x-p.x,z-p.z)<mid/k)dot(x,z,'#94ffe4',8)
     for(const [x,z] of [d.camp,d.spire,d.trial])if(Math.hypot(x-p.x,z-p.z)<mid/k)dot(x,z,'#ffdf99',6)
   }
   for(const [,x,z] of checkpoints)dot(x,z,'#ffeac1',7)
   if(inside<0)for(const {x,z} of merchants){
     if(Math.hypot(x-p.x,z-p.z)*k<25||Math.hypot(x-p.x,z-p.z)*k>145)continue
     dot(x,z,'#ffcb65',11)
     ctx.fillStyle='#714324';ctx.fillRect(X(x)-3,Y(z)-6,6,12)
   }
   for(const a of sites){
     if(a.type==='choir'){
       if(!a.disabled&&Math.hypot(a.x-p.x,a.z-p.z)*k<146)dot(a.x,a.z,'#ffbc56',7)
       continue
     }
     if(a.kind==='waystone'&&inside<0&&Math.hypot(a.x-p.x,a.z-p.z)*k<146){
       dot(a.x,a.z,surveyed(save,a)?'#83ecce':'#ffdc87',10)
       dot(a.x,a.z,'#162231',4)
       continue
     }
     if((a.kind==='port'||a.kind==='march')&&inside<0&&['chief','trader','scout'].includes(a.part)){
       if(Math.hypot(a.x-p.x,a.z-p.z)*k<143)dot(a.x,a.z,a.part==='chief'?'#94ffe4':a.part==='trader'?'#ffcb65':'#b6caff',7)
       continue
     }
     if(a.kind!=='trace'&&a.kind!=='guardian'&&a.kind!=='archive')continue
     if(Math.hypot(a.x-p.x,a.z-p.z)*k>143||a.disabled)continue
     const s=save.depths?.[a.district]?.witness
     if(a.kind==='trace'&&s?.done&&a.j)continue
     dot(a.x,a.z,s?.done||a.kind==='trace'&&s?.marks&1<<a.j?'#a6efc8':'#c7baff',7)
   }
   for(const e of enemies){
     if(!e.dead && Math.hypot(e.pos.x-p.x,e.pos.z-p.z)<mid/k){
       if(e.snare)dot(e.pos.x,e.pos.z,'#ffe483',10)
       dot(e.pos.x,e.pos.z,e.locked?'#fff5ce':'#fb5945',e.boss||e.seal?8:5.7)
     }
   }
   ctx.save();ctx.translate(mid,mid)
   function diamond(x,z,color){
     const dx=X(x)-mid,dy=Y(z)-mid,s=Math.min(1,132/Math.hypot(dx,dy))
     ctx.save();ctx.translate(dx*s,dy*s);ctx.rotate(Math.PI/4)
     ctx.fillStyle=color;ctx.fillRect(-10,-10,20,20);ctx.strokeRect(-10,-10,20,20)
     ctx.fillStyle='#282117';ctx.fillRect(-4,-4,8,8);ctx.restore()
   }
   if(gx!=null)diamond(gx,gz,'#ffc74e')
   if(pin&&inside<0)diamond(...pin,'#5effec')
   ctx.fillStyle='#f2d094aa'
   for(let i=0;i<60;i++){
     ctx.fillRect(-1.5,-160,3,i%5===0?13:6);ctx.rotate(tau/60)
   }
   ctx.rotate(yaw)
   ctx.fillStyle='#ffe69744'
   ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-28,-50);ctx.lineTo(28,-50);ctx.closePath();ctx.fill()
   ctx.fillStyle='#fff6ce'
   ctx.beginPath();ctx.moveTo(0,-21);ctx.lineTo(14,13);ctx.lineTo(0,7);ctx.lineTo(-14,13);ctx.closePath()
   ctx.fill();ctx.stroke();ctx.restore()
 }
 return draw
}
