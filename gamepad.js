// Standard Gamepad order (Windows Chrome maps Bluetooth DualSense to these slots).
const base=['Space','KeyF','KeyE','KeyR','KeyX','Comma','Aim','Digit1','KeyJ','Pause','Sprint','KeyT','KeyQ','KeyI','KeyM','KeyK']
const magic=['Digit5','Digit4','Digit2','Digit3','Semicolon','Period',null,'KeyZ','Digit7','Pause','Digit9','Digit8','Digit6','KeyY','KeyB','KeyL']
const dragon=['Space','KeyC','KeyE','KeyR','KeyX','KeyF','Strafe','Digit1','KeyJ','Pause','Sprint','KeyT','Digit6','KeyI','KeyM','KeyK']
const practice=['Space','KeyF','Semicolon','KeyN','KeyX','Comma',null,'Period','KeyV','Escape',null,null,'KeyZ','KeyR']
const nav=['Select','Back','Inspect',null,'Previous','Next',null,null,null,'Back',null,null,'Up','Down','Left','Right']
export function binding(i,mode,modifier){
 if(mode==='menu')return nav[i]
 if(mode==='practice')return practice[i]
 if(mode==='dragon')return modifier&&i===2?'KeyB':dragon[i]
 if(i===6)return 'Aim'
 if(mode==='work'&&i===1)return 'Escape'
 if(i===1&&['water','owl','grip'].includes(mode))return 'KeyC'
 return (modifier?magic:base)[i]
}

export function stick(x,y,dead=.17){
 const radius=Math.hypot(x,y)
 if(!Number.isFinite(radius)||radius<=dead)return [0,0]
 const gain=Math.min(1,(radius-dead)/(.97-dead))/radius
 return [x*gain,y*gain]
}
export function standardPad(p){
 return p?.connected!==false&&p?.mapping==='standard'&&p.buttons?.length>=16&&p.axes?.length>=4
}
export function createPad(){
 let previous=0,context='',source='',repeatAt=0,direction='',sprint=false,neutralAt=null
 const held=new Map()
 const pad={x:0,z:0,lookX:0,lookY:0,keys:new Set(),connected:false}
 function clear(){
   held.clear();pad.keys.clear();direction='';sprint=false;neutralAt=null
   pad.x=pad.z=pad.lookX=pad.lookY=0
 }
 function reset(){
   clear();previous=0;context=source='';pad.connected=false
 }
 function read(p,mode,now){
   const was=pad.connected
   const result={down:[],up:[],cancel:false,active:false}
   if(!standardPad(p)){
     result.cancel=was
     reset()
     return result
   }
   const id=p.index+':'+p.id
   const fresh=id!==source
   const changed=fresh||mode!==context
   let bits=0
   for(let i=0;i<16;i++){
     const b=p.buttons[i]
     const trigger=i===6||i===7,threshold=(previous&(1<<i)) ? .18 : .38
     if(trigger?b.value>threshold:b.pressed)bits|=1<<i
   }
   // Never reinterpret a held button across a menu, mount or device change.
   if(changed){
     result.cancel=was
     clear()
     if(fresh)previous=bits
     context=mode;source=id;pad.connected=true
   }
   const pressed=bits&~previous
   previous=bits
   if(mode==='off')return result
   const [x,y]=stick(p.axes[0],p.axes[1])
   const [rx,ry]=stick(p.axes[2],p.axes[3],.15)
   result.active=!!(pressed||x||y||rx||ry)
   const old=new Set(pad.keys)
   pad.keys.clear()
   for(const i of held.keys())if(!(bits&(1<<i)))held.delete(i)
   for(let i=0;i<16;i++)if(pressed&(1<<i)){
     const action=binding(i,mode,!!(bits&64))
     if(!action)continue
     if(action==='Sprint'){sprint=!sprint;neutralAt=null}
     else held.set(i,action)
   }
   if(mode==='menu'){
     for(const [i,action] of held)if(i<12&&pressed&(1<<i))result.down.push(action)
     const dir=held.get(12)||held.get(13)||held.get(14)||held.get(15)||
       (Math.max(Math.abs(x),Math.abs(y))<.48?'':Math.abs(x)>Math.abs(y)?x<0?'Left':'Right':y<0?'Up':'Down')
     if(dir&&(dir!==direction||now>=repeatAt)){
       result.down.push(dir);repeatAt=now+(dir===direction?135:365)
     }
     direction=dir;pad.lookY=ry
     return result
   }
   pad.x=x;pad.z=-y
   pad.lookX=rx*Math.hypot(rx,ry);pad.lookY=ry*Math.hypot(rx,ry)
   if(!x&&!y){
     neutralAt??=now
     if(now-neutralAt>240)sprint=false
   }else neutralAt=null
   if(sprint)pad.keys.add('ShiftLeft')
   if(mode==='practice'){
     if(Math.abs(x)>.28)pad.keys.add(x<0?'KeyA':'KeyD')
     if(Math.abs(y)>.28)pad.keys.add(y<0?'KeyW':'KeyS')
   }
   for(const action of held.values())pad.keys.add(action)
   for(const k of old)if(!pad.keys.has(k))result.up.push(k)
   for(const k of pad.keys)if(!old.has(k)&&k!=='ShiftLeft'&&k!=='Strafe'&&k!=='Aim')result.down.push(k)
   return result
 }
 return Object.assign(pad,{read,reset})
}
