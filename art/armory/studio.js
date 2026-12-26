import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {accessories} from '../../wardrobe.js'
import {createHero} from '../../hero.js'
import {load} from '../../scene.js'
import {loadKit,displayPart} from './tide.js'
import {loadout} from './catalog.js'
import {relief} from '../world/detail.js'

// One isolated rig per viewer. Keep it across pack visits, render only when
// the user moves the camera, changes equipment, or a new texture arrives.
export async function studio(){
  const [hero,kit]=await Promise.all([createHero(load),loadKit(load)])
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
  const canvas=renderer.domElement
  canvas.setAttribute('aria-label','Equipment preview. Drag to rotate and scroll to zoom.')
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,20)
  const lighting=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
  scene.environment=lighting.fromScene(room,.04).texture
  scene.environmentIntensity=.68
  room.dispose();lighting.dispose()
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=.8
  scene.add(hero.root,new T.HemisphereLight(0xfff0df,0x707eac,1.1))
  function lamp(x,y,z,color,power){
    const light=new T.DirectionalLight(color,power)
    light.position.set(x,y,z)
    scene.add(light)
  }
  lamp(-3,4,4,0xffe4bf,3.15)
  lamp(3,1,-3,0x88dfff,4.1)
  lamp(-3,2,-4,0xffdcaa,1.6)
  let prop,view,gear,angle,pitch,zoom,width,height,queued=false,turn
  const reset=()=>{
    angle=view==='front'?.29:view==='cloak'?Math.PI:hero.root.visible?Math.PI+.28:.23
    pitch=hero.root.visible?.066:.093
    zoom=1
    turn=null
    redraw()
  }
  function render(){
    queued=false
    if(!width||!height||!gear)return
    let facing=angle
    if(turn){
      const u=Math.min(1,(performance.now()-turn.start)/turn.duration)
      facing+=turn.offset*(1-u)**3
      if(u<1&&canvas.getClientRects().length)redraw()
      else turn=null
    }
    const {weapon}=loadout(gear)
    const aspect=width/height,figure=hero.root.visible,detail=view==='detail'
    const span=view==='piece'?Math.max(2.7,2.55/aspect):view==='cloak'?Math.max(1.86,1.23/aspect):
      figure?Math.max(3.26,2.48/aspect):detail?Math.max(.97,.84/aspect):Math.max(2.69,1.36/aspect)
    const top=span*.5*zoom,right=top*aspect
    Object.assign(camera,{left:-right,right,top,bottom:-top})
    camera.updateProjectionMatrix()
    const y=view==='piece'?0:view==='cloak'?.976:figure?1.33:detail?weapon.id==='frost'?1.008:weapon.focus-.081:.244
    camera.position.set(5*Math.sin(facing)*Math.cos(pitch),y+5*Math.sin(pitch),5*Math.cos(facing)*Math.cos(pitch))
    camera.lookAt(0,y,0)
    renderer.render(scene,camera)
  }
  function redraw(){
    if(!queued){queued=true;requestAnimationFrame(render)}
  }
  function resize(w,h,ratio=Math.min(2,1600/Math.max(w,h))){
    if(w<=0||h<=0||w===width&&h===height&&canvas.width===Math.round(w*ratio)&&canvas.height===Math.round(h*ratio))return
    width=w;height=h
    renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false)
    redraw()
  }
  function show(data,mode,crowned=false,step=0,slot,ranks,look){
    const previous=view,from=angle
    gear=data;view=mode==='piece'&&!data[slot]?'front':mode
    const figure=['figure','front','cloak'].includes(view),detail=view==='detail'
    const robe=slot==='chest'||slot==='outfit'
    // Inspect the underlying outfit independently of the equipped outer robe.
    hero.equip(slot==='outfit'&&['piece','cloak'].includes(view)?{...data,chest:null}:data,ranks,look)
    hero.update(0,1.36,{crowned})
    hero.root.visible=figure
    if(prop)scene.remove(prop)
    if(view==='piece'){
      if(robe){
        hero.root.updateMatrixWorld(true)
        const garment=hero.robe.clone()
        garment.bindMode=T.DetachedBindMode
        garment.bindMatrixInverse.copy(hero.robe.bindMatrixInverse)
        garment.applyMatrix4(hero.robe.parent.matrixWorld)
        prop=new T.Group()
        prop.add(garment)
      }else prop=accessories[slot]?hero.accessory(slot):displayPart(kit,data[slot])
      const bounds=new T.Box3().setFromObject(prop,true)
      const scale=1/bounds.getBoundingSphere(new T.Sphere()).radius
      prop.position.sub(bounds.getCenter(new T.Vector3())).multiplyScalar(scale)
      prop.scale.setScalar(scale)
      scene.add(prop)
    }else if(!figure){
      prop=hero.staff.clone()
      const y=detail?loadout(data).weapon.focus:.244
      prop.rotation.set(0,0,detail?-.19:-.36)
      prop.position.set(.026,-y,0).applyQuaternion(prop.quaternion)
      prop.position.y+=y
      scene.add(prop)
    }
    if(previous!==view)reset()
    if(!document.body.classList.contains('reduced')){
      if(step)turn={start:performance.now(),duration:320,offset:step*.4}
      else if(['front','figure'].includes(previous)&&['front','figure'].includes(view)&&previous!==view)
        turn={start:performance.now(),duration:540,offset:Math.atan2(Math.sin(from-angle),Math.cos(from-angle))}
    }
    // Wait for the baked maps even on a cold cache.
    const maps=new Set([relief().ready])
    scene.traverseVisible(o=>{
      if(o.material?.map?.ready)maps.add(o.material.map.ready)
    })
    return Promise.all(maps).then(redraw)
  }
  canvas.ondblclick=reset
  canvas.onpointerdown=e=>{turn=null;canvas.setPointerCapture(e.pointerId)}
  canvas.onpointermove=e=>{
    if(!canvas.hasPointerCapture(e.pointerId))return
    angle-=e.movementX*.012
    pitch=T.MathUtils.clamp(pitch+e.movementY*.009,-1.35,1.35)
    redraw()
  }
  canvas.onwheel=e=>{
    e.preventDefault()
    zoom=T.MathUtils.clamp(zoom*Math.exp(.001*e.deltaY),.42,1.6)
    redraw()
  }
  return {canvas,show,resize,render,reset}
}
