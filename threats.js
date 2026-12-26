// Point to blows that are about to land from outside the camera's view.
import * as T from 'three'
const count=3
export function offscreen(point){
 return point.z>1||point.z<-1||Math.abs(point.x)>.97||point.y>1.15||point.y<-1.05
}
export function createThreats(camera,parent){
 const layer=document.createElement('div')
 layer.id='threats';layer.setAttribute('aria-hidden','true')
 const arrows=Array.from({length:count},()=>{
   const arrow=document.createElement('i')
   arrow.hidden=true;layer.append(arrow);return arrow
 })
 parent.prepend(layer)
 const point=new T.Vector3(),forward=new T.Vector3()
 return function update(p,enemies,threatened){
   let used=0,ready=false
   for(const e of enemies){
     if(used===count)break
     if(!e.attack||e.dead||!e.o.visible||!threatened(e))continue
     if(!ready){camera.updateMatrixWorld();camera.getWorldDirection(forward);ready=true}
     point.copy(e.pos);point.y+=e.h*.5;point.project(camera)
     if(!offscreen(point))continue
     const angle=Math.atan2(e.pos.x-p.x,p.z-e.pos.z)-Math.atan2(forward.x,-forward.z)
     const arrow=arrows[used++],wind=1-e.wind/(e.duration||1)
     arrow.hidden=false
     arrow.classList.toggle('now',wind>.7)
     arrow.style.transform='rotate('+angle.toFixed(3)+'rad) translateY(-31vh) scale('+(1.35-.35*wind).toFixed(3)+')'
     arrow.style.opacity=(.45+.55*wind).toFixed(2)
   }
   for(let i=used;i<count;i++)if(!arrows[i].hidden)arrows[i].hidden=true
 }
}
