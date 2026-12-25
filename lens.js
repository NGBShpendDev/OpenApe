import {Vector3,Spherical,MathUtils} from 'three'

// Repaint the frozen world only on edits. The WebGL buffer is copied in
// the draw call's frame so normal play never needs preserveDrawingBuffer.
export function createLens(camera,canvas,draw,floor){
 const panel=document.createElement('div')
 panel.id='lens'
 panel.hidden=true
 panel.innerHTML='<div class="lensTools"><strong>Photo mode</strong><span>Drag to orbit · Wheel to zoom · H to hide</span><label>Height <input type="range" min="-1" max="3" step=".05" value="0"></label><label>Lens <input type="range" min="22" max="85" value="50"></label><select aria-label="Colour grade"><option>Natural</option><option>Amber</option><option>Moonstone</option><option>Silver</option></select><button id="thirds">Grid</button><button id="centre">Reset</button><button id="expose">Save PNG</button><button id="exitLens">Exit · Esc</button></div>'
 document.body.append(panel)
 const [lift,fov]=panel.querySelectorAll('input'),grade=panel.querySelector('select')
 const filters=['none','sepia(.28) saturate(1.38) contrast(1.08)','hue-rotate(21deg) contrast(1.12) saturate(.87) brightness(1.11)','grayscale(1) contrast(1.24)']
 const overlay=document.getElementById('overlay')
 let backup,centre,drag,orbit,base
 function render(save=false){
  const point=centre.clone()
  point.y+=+lift.value
  camera.position.setFromSpherical(orbit).add(point)
  camera.position.y=Math.max(camera.position.y,floor(camera.position.x,camera.position.z)+.23)
  camera.fov=+fov.value
  camera.lookAt(point);camera.updateProjectionMatrix()
  canvas.style.filter=filters[grade.selectedIndex]
  draw()
  if(!save)return
  const photo=document.createElement('canvas')
  photo.width=canvas.width;photo.height=canvas.height
  const ctx=photo.getContext('2d')
  ctx.filter=canvas.style.filter
  ctx.drawImage(canvas,0,0)
  photo.toBlob(blob=>{
   if(!blob)return
   const a=document.createElement('a')
   a.href=URL.createObjectURL(blob)
   a.download='Mudtopia-'+Date.now()+'.png';a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),15000)
  })
 }
 function reset(){
  orbit=base.clone()
  lift.value=0;fov.value=backup.fov;grade.selectedIndex=0
  render()
 }
 function open(target){
  if(backup)return
  backup=camera.clone()
  centre=new Vector3().copy(target)
  base=new Spherical().setFromVector3(camera.position.clone().sub(centre))
  overlay.style.visibility='hidden'
  panel.hidden=false
  reset()
 }
 function close(){
  if(!backup)return
  camera.position.copy(backup.position);camera.quaternion.copy(backup.quaternion)
  camera.fov=backup.fov;camera.updateProjectionMatrix()
  backup=drag=null
  panel.hidden=true;panel.className=''
  canvas.style.filter='';overlay.style.visibility=''
 }
 panel.oninput=()=>render()
 panel.querySelector('#exitLens').onclick=close
 panel.querySelector('#centre').onclick=reset
 panel.querySelector('#expose').onclick=()=>render(true)
 panel.querySelector('#thirds').onclick=()=>panel.classList.toggle('grid')
 panel.onpointerdown=e=>{
  if(e.target!==panel)return
  drag=[e.clientX,e.clientY]
  panel.setPointerCapture(e.pointerId)
 }
 panel.onpointermove=e=>{
  if(!drag)return
  orbit.theta-=(e.clientX-drag[0])*.006
  orbit.phi=MathUtils.clamp(orbit.phi-(e.clientY-drag[1])*.005,.08,2.8)
  drag=[e.clientX,e.clientY];render()
 }
 panel.onpointercancel=panel.onpointerup=()=>drag=null
 panel.onwheel=e=>{
  if(e.target!==panel)return
  e.preventDefault()
  orbit.radius=MathUtils.clamp(orbit.radius+e.deltaY*.008,1,28);render()
 }
 window.addEventListener('resize',()=>{if(backup)render()})
 return {open,get active(){return !!backup},key(e){
  if(e.repeat)return
  if(e.code==='KeyH')panel.classList.toggle('clean')
  if(['Escape','F2'].includes(e.code)){e.preventDefault();close()}
 }}
}
