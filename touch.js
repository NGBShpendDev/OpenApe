import {handheld} from './device.js'
import {pad,currentPlayer} from './controller-ui.js'
import {icon} from './ui.js'

// Touch shares the controller's held keys and analog stick, so every action
// keeps the timing, costs and rules it has on a keyboard.
const $=id=>document.getElementById(id)
const art={
 attack:'M20 3l-1 5L9 18l-3-3L16 5zM4 13l7 7M6 17l-3 4',
 jump:'M12 21V4M5 11l7-8 7 8',down:'M12 3v17M5 13l7 8 7-8',
 dodge:'M13 4l8 8-8 8M4 4l8 8-8 8',
 lock:'M12 2v5m0 10v5M2 12h5m10 0h5M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
 more:'M5 12h.1M12 12h.1M19 12h.1',ride:'M4 20V9l8-6 8 6v11M9 20v-6h6v6',
 cancel:'M5 5l14 14M19 5L5 19',grab:'M5 4q1 8 7 9 6-1 7-9M12 4v17m-5-5 5 5 5-5'
}
const glyph=id=>art[id]?`<svg class="glyph" aria-hidden="true" viewBox="0 0 24 24"><path d="${art[id]}"/></svg>`:icon(id)
const foot={
 attack:['Digit1','Attack','attack'],jump:['Space','Jump','jump'],dodge:['KeyF','Dodge','dodge'],
 guard:['KeyX','Guard','shield'],lock:['KeyT','Lock','lock'],down:['KeyC','Aim','down'],more:['more','More','more']
}
const layouts={
 foot,
 mount:{...foot,down:['KeyR','Dismount','cancel']},
 owl:{...foot,jump:['Space','Rise','jump'],dodge:['KeyC','Descend','down'],down:['KeyR','Dismount','cancel']},
 dragon:{...foot,attack:['Digit1','Fire','dragon'],jump:['Space','Rise','jump'],dodge:['KeyC','Dive','down'],
   guard:['KeyX','Evade','dodge'],lock:['KeyB','Grab','grab'],down:['KeyR','Dismount','cancel']},
 water:{jump:['Space','Rise','jump'],dodge:['KeyC','Dive','down'],more:foot.more},
 grip:{jump:['Space','Leap','jump'],dodge:['KeyC','Drop','down']},
 work:{...foot,dodge:['Escape','Cancel','cancel']},
 practice:{attack:['Comma','Light','attack'],jump:foot.jump,dodge:foot.dodge,guard:foot.guard,
   lock:['Period','Heavy','attack'],down:['Semicolon','Art','skills'],more:['KeyZ','Finish','skills']}
}
const extras=[['KeyR','Mount'],['KeyY','Dragon'],['KeyL','Breath'],['Digit6','Dragon ult'],['Digit7','Koda'],['KeyP','Pet'],
 ['Comma','Light hit'],['Period','Heavy hit'],['Semicolon','Weapon art'],['KeyG','Rest'],['Home','House'],['Loot','Loot']]

const slop=10,reach=54
// Direction and push of the thumb. Past the ring counts as a sprint.
export function thumb(dx,dy,radius=reach){
 const far=Math.hypot(dx,dy)
 if(far<radius*.16)return {x:0,z:0,sprint:false}
 const gain=Math.min(1,far/(radius*.86))/far
 return {x:dx*gain,z:-dy*gain,sprint:far>radius*1.42}
}

export function touchControls(){
 if(!handheld||$('touchPad'))return
 document.body.classList.add('touch')
 const zone=document.createElement('div'),controls=document.createElement('div')
 zone.id='touchStick';zone.innerHTML='<i><b></b></i>'
 controls.id='touchPad';controls.hidden=zone.hidden=true
 controls.innerHTML=Object.keys(foot).map(slot=>`<button data-slot="${slot}"></button>`).join('')+
   `<div id="touchMore" hidden>${extras.map(([code,label])=>`<button data-touch="${code}">${label}</button>`).join('')}</div>`
 $('overlay').before(zone);$('overlay').after(controls)
 const tray=$('touchMore'),ring=zone.firstChild,knob=ring.firstChild,canvas=$('view')
 const held=new Map(),looks=new Map(),walked=new Set()
 let stick=null,mode='',pinch=0,quiet=0
 const player=()=>currentPlayer()

 function walk(codes){
   // The practice court listens for key presses instead of reading the stick.
   for(const code of walked)if(!codes.includes(code)){walked.delete(code);player()?.release(code)}
   for(const code of codes)if(!walked.has(code)){walked.add(code);player()?.press(code)}
 }
 function centre(){
   stick=null;pad.x=pad.z=0;pad.keys.delete('ShiftLeft');walk([])
   ring.style.translate=knob.style.translate='';zone.className=''
 }
 function steer(x,y){
   const dx=x-stick.x,dy=y-stick.y,far=Math.hypot(dx,dy)||1,push=thumb(dx,dy)
   const show=Math.min(far,reach)/far
   knob.style.translate=dx*show+'px '+dy*show+'px'
   if(mode==='practice')walk([push.z>.35&&'KeyW',push.z<-.35&&'KeyS',push.x<-.35&&'KeyA',push.x>.35&&'KeyD'].filter(Boolean))
   else{
     pad.x=push.x;pad.z=push.z
     pad.keys[push.sprint?'add':'delete']('ShiftLeft')
   }
   zone.className=push.sprint?'live sprint':'live'
 }
 function press(e,code,el){
   e.preventDefault()
   if(code==='more'){tray.hidden=!tray.hidden;return}
   if(!player())return
   try{el.setPointerCapture(e.pointerId)}catch{}
   held.set(e.pointerId,{code,el,x:e.clientX,y:e.clientY,turn:false})
   el.classList.add('held');pad.keys.add(code);player().press(code)
 }
 function release(id){
   const hold=held.get(id)
   if(!hold)return
   held.delete(id);hold.el.classList.remove('held')
   if([...held.values()].some(other=>other.code===hold.code))return
   pad.keys.delete(hold.code);player()?.release(hold.code)
 }
 function drop(cancel){
   for(const id of [...held.keys()])release(id)
   centre();looks.clear();pinch=0
   if(cancel)player()?.cancel()
 }

 zone.onpointerdown=e=>{
   e.preventDefault()
   if(stick||!player())return
   zone.setPointerCapture(e.pointerId)
   const box=ring.getBoundingClientRect()
   stick={id:e.pointerId,x:e.clientX,y:e.clientY}
   ring.style.translate=e.clientX-box.left-box.width/2+'px '+(e.clientY-box.top-box.height/2)+'px'
   steer(e.clientX,e.clientY)
 }
 zone.onpointermove=e=>{if(stick?.id===e.pointerId)steer(e.clientX,e.clientY)}
 zone.onpointerup=zone.onpointercancel=e=>{if(stick?.id===e.pointerId)centre()}

 const pressable='#touchPad [data-slot],#touchPad [data-touch],#bar>button,#flightBar [data-skill],#prompt'
 const target=e=>e.target.closest?.(pressable)
 addEventListener('pointerdown',e=>{
   const el=target(e)
   if(!el||el.disabled)return
   const code=el.id==='prompt'?el.dataset.code:el.dataset.touch||el.dataset.skill||el.dataset.key
   if(code)press(e,code,el)
 })
 addEventListener('pointermove',e=>{
   // Sliding off a held button also turns the camera.
   const hold=held.get(e.pointerId)
   if(!hold)return
   const dx=e.clientX-hold.x,dy=e.clientY-hold.y
   if(!hold.turn&&Math.hypot(dx,dy)<slop*1.6)return
   if(hold.turn)player()?.look(dx,dy,true)
   hold.turn=true;hold.x=e.clientX;hold.y=e.clientY
 })
 const lift=e=>{if(held.has(e.pointerId)){release(e.pointerId);quiet=performance.now()}}
 addEventListener('pointerup',lift);addEventListener('pointercancel',lift)
 // A press already acted on the way down.
 addEventListener('click',e=>{
   if(target(e)&&(e.detail||performance.now()-quiet<80)){e.preventDefault();e.stopImmediatePropagation()}
 },true)

 const mine=(name,run)=>canvas.addEventListener(name,e=>{
   if(e.pointerType==='mouse'||!player())return
   e.stopImmediatePropagation();run(e)
 },true)
 const spread=()=>{const [a,b]=[...looks.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
 mine('pointerdown',e=>{
   try{canvas.setPointerCapture(e.pointerId)}catch{}
   looks.set(e.pointerId,{x:e.clientX,y:e.clientY,moved:false,at:performance.now()})
   if(looks.size===2){pinch=spread();for(const look of looks.values())look.moved=true}
 })
 mine('pointermove',e=>{
   const look=looks.get(e.pointerId)
   if(!look)return
   const dx=e.clientX-look.x,dy=e.clientY-look.y
   if(!look.moved&&Math.hypot(dx,dy)<slop)return
   const first=!look.moved
   look.moved=true;look.x=e.clientX;look.y=e.clientY
   if(looks.size>1){
     const now=spread()
     if(pinch&&now)player().zoom(pinch/now)
     pinch=now
   }else if(!first)player().look(dx,dy)
 })
 mine('pointerup',e=>{
   const look=looks.get(e.pointerId)
   looks.delete(e.pointerId);pinch=0
   if(look&&!look.moved&&performance.now()-look.at<320)player().tap()
 })
 mine('pointercancel',e=>{looks.delete(e.pointerId);pinch=0})

 // Safari ignores the viewport's zoom limits.
 for(const name of ['gesturestart','gesturechange'])document.addEventListener(name,e=>e.preventDefault())
 document.addEventListener('contextmenu',e=>{if(!e.target.closest?.('input,textarea'))e.preventDefault()})
 addEventListener('blur',()=>drop(true))
 document.addEventListener('visibilitychange',()=>{if(document.hidden)drop(true)})

 function draw(next){
   if(next===mode)return
   if(mode)drop(false)
   mode=next
   const layout=layouts[mode]
   controls.hidden=zone.hidden=!layout
   if(!layout)return
   controls.dataset.mode=mode
   if(mode==='practice')tray.hidden=true
   for(const button of controls.querySelectorAll('[data-slot]')){
     const action=layout[button.dataset.slot]
     button.hidden=!action
     if(!action)continue
     const [code,label,image]=action
     button.dataset.touch=code;button.setAttribute('aria-label',label)
     button.innerHTML=glyph(image)+'<span>'+label+'</span>'
   }
 }
 function frame(){
   requestAnimationFrame(frame)
   const live=!$('overlay').hidden&&player()&&!document.querySelector('dialog[open]')
   let next=live?player().mode():'off'
   if(next==='foot'&&player().riding)next='mount'
   draw(next)
 }
 requestAnimationFrame(frame)
}
