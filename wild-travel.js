// Fixed-world branch anchors, free-swimming depth and exploration accomplishments.
// The standard controller still owns air control, landing and every collision.
const {sin,cos,abs,min,max,hypot,exp,atan2,PI}=Math
const clamp=(x,a,b)=>min(b,max(a,x))
export const dives=[[-18,4],[-22,1],[-26,5]]
export const challenges=[
 ['Mire runner','Join the vault, wall run and mantle south of Lantern Mire in eight seconds.'],
 ['Crown climber','Climb to the upper band of a cypress and spring away.'],
 ['Brachiator','Catch the turquoise grip under a branch and swing past the trunk.'],
 ['River diver','Find all three pearls on the riverbed west of Lantern Mire.'],
 ['Soft landing','Sprint through a hard landing from a high ledge to roll out.']
]
export const rewards=['Longer leaps from a knuckle sprint','20% less stamina spent sprinting','Chain wall runs on different walls','Ten extra seconds of breath','Faster climbing and +4 stamina recovery per second']
export function training(save){
 const old=save.traversal||{}
 const book=save.traversal={done:challenges.map((_,i)=>old.done?.[i]===true),shells:dives.map((_,i)=>old.shells?.[i]===true)}
 let stage=0,clock=0
 return {book,get rank(){return book.done.filter(Boolean).length},
  event(id){
   if(book.done[id]||!challenges[id])return false
   book.done[id]=true;return true
  },
  line(dt,kind){
   clock=max(0,clock-dt)
   if(!clock)stage=0
   if(kind==='vault'){stage=1;clock=8}
   if(stage===1&&kind==='wall')stage=2
   if(stage===2&&kind==='climb')stage=3
   if(stage===3&&kind==='top'){stage=0;return true}
   return false
  },
  reset(){clock=stage=0},get chain(){return stage}
 }
}

export function river(){
 const r={active:false,depth:0,breath:1,forced:false,vertical:0,blend:0}
 return Object.assign(r,{
   reset(){Object.assign(r,{active:false,depth:0,breath:1,forced:false,vertical:0,blend:0})},
   update(dt,bed,allowed,down,up,rank){
     const limit=max(0,-bed-1.32)
     r.active=!!allowed&&bed<(r.active?-.81:-1.19)
     if(!r.active){r.depth=r.vertical=0;r.forced=false}
     else{
       const goal=r.forced||up?-3.9:down?2.88:0
       r.vertical+=(goal-r.vertical)*(1-exp(-dt*10))
       r.depth=clamp(r.depth+dt*r.vertical,0,limit)
       if(!r.depth||r.depth===limit)r.vertical=0
     }
     r.blend+=(Number(r.active)-r.blend)*(1-exp(-dt*10))
     r.breath=clamp(r.breath+dt*(r.depth>.32?-1/(rank>=4?32:22):.27),0,1)
     if(!r.breath)r.forced=true
     if(r.breath>.45&&!down)r.forced=false
   },
   floor(bed,normal){
     return r.active?max(bed+.06,-1.29-r.depth):normal
   }
 })
}
export function canopy(){
 let m=null,cool=0
 function release(v,fall){
   const {fx,fz,kind}=m
   const pace=fall?1.5:kind==='swing'?clamp(m.rate*2.3*cos(m.theta),5.2,10):6.55
   const up=fall?-1:kind==='swing'?clamp(3.6+m.rate*sin(m.theta),2.4,7.8):7.25
   v.x=fx*pace;v.z=fz*pace
   const award=fall?null:(kind==='swing'?m.theta>.21?2:null:m.crowned?1:null)
   m=null;cool=.39
   return {up,award}
 }
 return {reset(){m=null;cool=0},get active(){return m},get coasting(){return cool>.22},
   advance(dt,p,v,limbs,input,free){
     cool=max(0,cool-dt)
     if(!m&&!cool&&input.enabled&&input.hold&&input.air&&input.energy>3){
       for(const limb of limbs){
         if(!limb.live)continue
         const {x,z,y,side}=limb,dx=x-p.x,dz=z-p.z,d=hypot(dx,dz)
         if(d>5)continue
         if(d<1.36&&d>.46&&(dx*input.x+dz*input.z)>.52*d&&p.y>y+.15&&p.y<y+4.12){
           m={kind:'tree',limb,age:0,angle:atan2(-dx,-dz),climbed:0,fx:-dx/d,fz:-dz/d}
           break
         }
         const s=Math.sign(v.z||input.z),ax=x+side*2.45,az=z,high=y+3.4
         if(abs(ax-p.x)<.64&&abs(az-p.z)<1.24&&(az-p.z)*s>-.16&&abs(v.z)>1.8&&high-p.y<2.58&&high-p.y>1.43){
           m={kind:'swing',limb,age:0,ax,az,high,fx:0,fz:s,rate:clamp(abs(v.z)/2,2.2,4.6),theta:clamp(atan2((p.z-az)*s,high-p.y-1),-.85,.2)}
           break
         }
       }
     }
     if(!m)return null
     const {limb}=m
     if(!input.enabled||!limb.live||input.drop||input.energy<=0)return release(v,true)
     if(m.age>.12&&input.jump)return release(v,false)
     const k=1-exp(-dt*22)
     m.age+=dt
     let x,y,z
     if(m.kind==='tree'){
       const around=input.x*m.fz-input.z*m.fx
       m.angle+=around*dt*1.9
       m.fx=sin(m.angle);m.fz=cos(m.angle)
       x=limb.x+m.fx*1.03;z=limb.z+m.fz*1.03
       const drive=clamp(-input.x*m.fx-input.z*m.fz,-1,1)
       y=clamp(p.y+dt*drive*(input.rank>=5?3.8:3.05),limb.y+.06,limb.y+4.24)
       if(y<=limb.y+.07&&drive<0)return release(v,true)
       m.climbed+=max(0,y-p.y)
       m.crowned=m.climbed>.55&&y>=limb.y+3.45
       m.phase=(m.phase||0)+(y-p.y)*4.6+abs(around)*dt*3
       m.face=atan2(-m.fx,-m.fz)
       x=p.x+(x-p.x)*k;z=p.z+(z-p.z)*k
     }else{
       m.rate+=dt*(-4.8*sin(m.theta)+.68*input.z*m.fz)
       m.theta+=dt*m.rate
       m.face=atan2(0,m.fz)
       if(m.theta>.99||m.age>.12&&!input.hold||m.rate<.12)return release(v,false)
       x=p.x+(m.ax-p.x)*k;z=p.z+(m.az+m.fz*1.16*sin(m.theta)-p.z)*k
       y=p.y+(m.high-1-1.13*cos(m.theta)-p.y)*k
     }
     if(!free(x,y,z,limb))return release(v,true)
     v.x=v.z=0
     p.x=x;p.y=y;p.z=z
     return {pose:m}
   }}
}
