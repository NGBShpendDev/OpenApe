import {createPad,standardPad} from './gamepad.js'
import {createHaptics} from './haptics.js'
import {glyph,setLayout} from './glyphs.js'
import {preferences} from './ui.js'

export const pad=createPad()
let player=null,device=null
export const haptics=createHaptics(()=>device?.vibrationActuator,
 ()=>preferences.vibration&&pad.connected&&document.body.classList.contains('usingPad'))
export function bindPlayer(input){player=input}
export const currentPlayer=()=>player
const $=id=>document.getElementById(id)
const hints=[
 ['#bar > button kbd',['R2','L2+□','L2+△','L2+○','L2+✕','↑']],
 ['#styleMeter > button kbd',['L2+←','L2+R3','L2+L3','L2+R2']],
 ['#duoControls > span',['△ mount · Hold R2 to strike · ○ dodge','✕ climb · ○ descend · R1 strike']],
 ['#flightBar kbd',['✕','○','L3','R2','R1','□']]
]
function labels(active){
 for(const [selector,values] of hints){
   document.querySelectorAll(selector).forEach((el,i)=>{
     if(!values[i])return
     el.dataset.original??=el.textContent
     el.textContent=active?glyph(values[i]):el.dataset.original
   })
 }
}
const controls='button:enabled,a[href],input:enabled,select:enabled,textarea:enabled,[tabindex="0"]'
const show=el=>el&&!el.closest('[inert],[hidden]')&&el.getClientRects().length&&getComputedStyle(el).visibility==='visible'
function focus(el){
 if(!el)return
 el.focus({preventScroll:true})
 el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
}
function navigate(root,action){
 const title=root===$('titleScreen')
 if(action==='Back'){
   if(title){focus($('play'));return}
   if(root.requestClose)root.requestClose()
   else if(root.dispatchEvent(new Event('cancel',{cancelable:true})))root.close()
   return
 }
 const buttons=[...root.querySelectorAll(controls)].filter(show)
 if(!buttons.length)return
 const current=root.getRootNode().activeElement
 const first=buttons.find(b=>b.matches('#play,#resume,#enterWorld,#retry,.advance,.gem[aria-pressed=true]'))||
   buttons.find(b=>!b.matches('.dismiss,#close,#saga-close,[aria-label="Close"]'))||buttons[0]
 const here=buttons.includes(current)?current:first
 if(action==='Select'){
   // Don't auto-accept a choice when a new dialog opens with no focus.
   if(!title&&current!==here){focus(here);return}
   here.click();return
 }
 if(action==='Inspect'){
   const inspect=root.querySelector('.inspector button:enabled')
   if(show(inspect))focus(inspect)
   return
 }
 if(action==='Previous'||action==='Next'){
   const step=action==='Next'?1:-1
   if(title&&!$('homeMenu').hidden){
     const list=buttons.filter(b=>b.hasAttribute('data-element'))
     if(list.length)list[(list.findIndex(b=>b.getAttribute('aria-pressed')==='true')+step+list.length)%list.length].click()
   }else focus(buttons[(buttons.indexOf(here)+step+buttons.length)%buttons.length])
   return
 }
 const vertical=action==='Down'||action==='Up'
 const sign=action==='Down'||action==='Right'?1:-1
 if(!vertical&&here.matches('input[type=range],select')){
   if(here.tagName==='SELECT')here.selectedIndex=Math.max(0,Math.min(here.length-1,here.selectedIndex+sign))
   else if(sign===1)here.stepUp()
   else here.stepDown()
   here.dispatchEvent(new Event('input',{bubbles:true}))
   here.dispatchEvent(new Event('change',{bubbles:true}))
   return
 }
 const siblings=here.closest('#homeMenu,.pauseList')
 if(siblings&&vertical){
   const list=buttons.filter(b=>siblings.contains(b))
   focus(list[(list.indexOf(here)+sign+list.length)%list.length]);return
 }
 const rect=here.getBoundingClientRect()
 let next,best=Infinity
 for(const b of buttons){
   if(b===here)continue
   const r=b.getBoundingClientRect()
   const dx=r.left+r.width/2-rect.left-rect.width/2,dy=r.top+r.height/2-rect.top-rect.height/2
   const along=sign*(vertical?dy:dx),off=Math.abs(vertical?dx:dy)
   if(along<3)continue
   const score=along+off*2.3+off*off/along
   if(score<best){best=score;next=b}
 }
 focus(next||here)
}
function modal(){
 const shadow=$('dock-feedback')?.shadowRoot?.querySelector('dialog[open]')
 return shadow||document.activeElement?.closest('dialog[open]')||document.querySelector('dialog[open]')
}
function scroll(root,y){
 if(!y)return
 let el=root.getRootNode().activeElement
 while(el&&el!==root&&el.scrollHeight<=el.clientHeight)el=el.parentElement
 const box=el&&root.contains(el)&&el.scrollHeight>el.clientHeight?el:
   root.querySelector('.guidePage,.loreScroll,.journalPage')||root
 box.scrollTop+=y*14
}
export function watchPad(){
 const title=$('titleScreen'),hints=title.querySelector('.hints'),original=hints.innerHTML
 const banner=document.createElement('div')
 banner.id='padStatus';banner.setAttribute('role','status');document.body.append(banner)
 let timer,index,active=false,playing=false,unsupported=false,focused=document.hasFocus()
 function message(text){
   clearTimeout(timer);banner.textContent=text;banner.hidden=false
   timer=setTimeout(()=>banner.hidden=true,3200)
 }
 banner.hidden=true
 function input(on){
   if(active===on)return
   active=on;document.body.classList.toggle('usingPad',on)
   labels(on)
   hints.innerHTML=on?glyph('<kbd>✕</kbd> Select　<kbd>○</kbd> Back　<kbd>L1 / R1</kbd> Dragon'):original
 }
 function disconnect(){
   if(!pad.connected)return
   player?.cancel()
   pad.reset();input(false);index=undefined;device=null
 }
 addEventListener('keydown',()=>input(false),true)
 addEventListener('pointerdown',()=>input(false),true)
 addEventListener('focus',()=>{focused=true})
 addEventListener('blur',()=>{focused=false;disconnect()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)disconnect()})
 addEventListener('gamepaddisconnected',e=>{
   if(e.gamepad.index===index){disconnect();message('Controller disconnected · Keyboard and mouse available')}
 })
 function frame(now){
   if(!focused||document.hidden)return
   let pads
   try{pads=navigator.getGamepads?.()}catch{disconnect();return}
   if(!pads)return
   device=standardPad(pads[index])?pads[index]:Array.from(pads).find(standardPad)
   if(!device){
     if(pad.connected){disconnect();message('Controller disconnected · Keyboard and mouse available')}
     const other=Array.from(pads).some(p=>p?.connected)
     if(other&&!unsupported)message('Controller layout unavailable · Try Windows Bluetooth in Chrome')
     unsupported=other;return
   }
   if(!pad.connected||index!==device.index){
     index=device.index
     if(setLayout(device.id)&&active){input(false);input(true)}
     message('Controller connected · Field Guide → Controller')
     input(true)
     if(show($('play')))focus($('play'))
   }
   const live=!$('overlay').hidden
   if(playing!==live){playing=live;labels(active)}
   const root=modal()||(!live?title:null)
   const mode=root?'menu':player?.mode()||'off'
   const result=pad.read(device,mode,now)
   if(result.cancel)player?.cancel()
   if(result.active)input(true)
   if(root){
     if(result.down.length)navigate(root,result.down[0])
     if(!result.down.length)scroll(root,pad.lookY)
   }else{
     for(const code of result.up)player?.release(code)
     for(const code of result.down){
       if(modal()||player?.mode()!==mode)break
       player?.press(code)
     }
   }
 }
 function poll(now){requestAnimationFrame(poll);frame(now)}
 if(typeof navigator.getGamepads==='function')requestAnimationFrame(poll)
}
