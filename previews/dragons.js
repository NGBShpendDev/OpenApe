import * as T from 'three'
import {load} from '../scene.js'
import {drake} from '../dragon.js'
import {elements} from '../dragon-elements.js'
import {dragonBreath} from '../dragon-fx.js'
import {dragonAura} from '../dragon-aura.js'
import {growth,restHeight} from '../dragon-growth.js'
import {threshold} from '../talents.js'
import {createHero} from '../hero.js'

const $=q=>document.querySelector(q)
const canvas=$('canvas'),renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.15
const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.07,260)
const focus=new T.Vector3(),mouth=new T.Vector3(),target=new T.Vector3(0,1.46,8.5)
scene.add(new T.HemisphereLight(0xf3f6ff,0xbba799,1.65))
function light(color,power,x,y,z){
 const l=new T.DirectionalLight(color,power)
 l.position.set(x,y,z);scene.add(l);return l
}
light(0xffe6cc,3.5,-4,5,5)
light(0xaad8ff,2.4,4,1,2)
const rim=light(0xff9459,6,1,4,-4)
const glow=new T.PointLight(0xff7033,0,4)
scene.add(glow)
function resize(){
 renderer.setPixelRatio(Math.min(2,devicePixelRatio))
 renderer.setSize(innerWidth,innerHeight,false)
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
resize();addEventListener('resize',resize)
const forms=await load('dragon/starters/breath')
const cast={}
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
await Promise.all(Object.values(elements).map(async d=>{
 const actor=drake(await load(d.model))
 actor.root.visible=false
 scene.add(actor.root)
 cast[d.id]={...actor,height:restHeight(actor.root),stream:dragonBreath(scene,forms,d,()=>reduced),aura:dragonAura(scene,d,()=>reduced)}
}))
const ape=await createHero(load)
scene.add(ape.root)
const slider=$('#compare input')
const floor=new T.GridHelper(40,40,0x94ada8,0x6b8382)
floor.material.transparent=true;floor.material.opacity=.21
scene.add(floor)
let metres
function compare(){
 const level=Number(slider.value),stage=growth(threshold(level))
 metres=stage.metres
 $('#compare output').textContent='Level '+level+'   ·   '+stage.size+'   ·   '+metres.toFixed(1)+' m'
 cast[type].root.scale.setScalar(metres/cast[type].height)
 const side=1.1+metres*.64
 ape.root.position.set(-side,0,-side*.46)
}
slider.oninput=compare
let type='fire',mode='pose',yaw,pitch,zoom,t=0,paused=reduced,drag
function select(id,m){
 type=id;mode=m;t=0;zoom=1
 const d=elements[id]
 for(const [name,actor] of Object.entries(cast)){actor.root.visible=name===id;actor.stream.hide();actor.aura.hide()}
 for(const el of document.querySelectorAll('[data-type]'))el.setAttribute('aria-pressed',el.dataset.type===id)
 for(const el of document.querySelectorAll('[data-mode]'))el.setAttribute('aria-pressed',el.dataset.mode===m)
 document.body.style.setProperty('--aura',d.tint)
 document.body.style.setProperty('--mist',d.shade)
 $('#name').textContent=d.name
 $('#line').textContent=d.type+'  /  '+d.attack+'  /  '+d.ability
 rim.color.set(d.tint);glow.color.copy(rim.color)
 yaw=m==='attack'?-1.32:m==='fly'?-.62:-.78
 pitch=m==='attack'?.09:m==='fly'?.28:.15
 const show=m==='growth'
 ape.root.visible=floor.visible=show
 $('#compare').hidden=!show
 cast[id].root.scale.setScalar(1)
 if(show){compare();yaw=-.53;pitch=.14}
}
function draw(dt){
 const actor=cast[type],fly=mode==='fly',attack=mode==='attack'
 t+=dt
 const h=t%2.25-.44
 const pressure=attack?T.MathUtils.smoothstep(h,0,.19)*(1-T.MathUtils.smoothstep(h,.58,.89)):0
 actor.pose(dt,t,fly?4:0,fly?1:0,fly?.11*Math.sin(t*2):0,0,pressure,0)
 actor.b.Breath.getWorldPosition(mouth)
 if(attack&&h>=0&&h<.93)actor.stream.draw(mouth,target,h)
 else actor.stream.hide()
 if(attack&&h>=.54&&h<1.38)actor.aura.draw(target,1,t,(h-.54)/.84,1.75)
 else if(mode==='pose')actor.aura.draw(mouth,0,t,0,1)
 else actor.aura.hide()
 glow.intensity=pressure*6
 glow.position.copy(mouth)
 let radius
 if(mode==='growth'){
   ape.update(dt,t,{})
   focus.set(ape.root.position.x*.32,Math.max(1.16,metres*.39),0)
   radius=Math.max(2.62,metres*1.22)*2.65*Math.max(1,1.55/camera.aspect)
 }
 else if(attack){focus.set(0,1.54,3.32);radius=12.4*Math.max(1,1.8/camera.aspect)}
 else if(fly){focus.set(0,1.49,0);radius=10.1*Math.max(1,1.55/camera.aspect)}
 else{
   actor.b.Skull.getWorldPosition(focus)
   focus.y+=.14
   radius=5.52*Math.max(1,1.06/camera.aspect)
 }
 camera.position.setFromSphericalCoords(radius*zoom,Math.PI/2-pitch,yaw).add(focus)
 camera.lookAt(focus);renderer.render(scene,camera)
}
select(type,location.hash==='#growth'?'growth':mode)
$('#status').textContent='Drag to orbit  ·  Scroll to zoom'
for(const el of document.querySelectorAll('[data-type]'))el.onclick=()=>select(el.dataset.type,mode)
for(const el of document.querySelectorAll('[data-mode]'))el.onclick=()=>select(type,el.dataset.mode)
function pause(value){paused=value;$('#pause').textContent=paused?'Play':'Pause'}
pause(paused);$('#pause').onclick=()=>pause(!paused)
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.pointerId}
canvas.onlostpointercapture=()=>drag=null
canvas.onpointermove=e=>{
 if(drag!==e.pointerId)return
 yaw-=e.movementX*.009;pitch=T.MathUtils.clamp(pitch+.008*e.movementY,-1.25,1.4)
}
canvas.onwheel=e=>zoom=T.MathUtils.clamp(zoom*Math.exp(.001*e.deltaY),.46,1.9)
let last=0
renderer.setAnimationLoop(now=>{
 const dt=Math.min(.06,(now-last)/1000);last=now
 draw(paused?0:dt)
})
