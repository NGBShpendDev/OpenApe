import * as T from 'three'
import {load,glow} from './scene.js'
import {actor,aureole} from './court-cast.js'
import {direct} from './court-direction.js'
import {memories,speakers} from './court-story.js'
import {sound,toggleAudio,audioEnabled} from './foley.js'
import {preferences} from './ui.js'

// Keep the actors in the world and on the dialogue stage independent.
// Both sets use the loader's cached geometry, textures and animation clips.
export async function createCourt(context){
 const {scene,save,sites,p,floor,persist,clear,clock,combat}=context
 const [sage,princess,warrior,sun,heart]=await Promise.all(['sage','sage','razz','razz','ferry-heart'].map(load))
 const reduced=()=>preferences.motion
 const body=actor(sage,2.2,'sage',reduced)
 const seal=aureole(1.6,0x70ffe0)
 seal.rotation.x=-Math.PI/2
 body.add(seal)
 const wheel=aureole(1.9,0xffda88)
 wheel.position.set(0,1.73,-.32);body.add(wheel)
 const light=glow(0x68fedd,3,.62);light.position.set(0,1.36,-.29);body.add(light)
 const snare=aureole(6,0x83ffe6)
 snare.visible=false;scene.add(body,snare)
 const site={type:'court',label:'Speak with Princess Sage',range:2.95,ready:0}
 sites.push(site)
 const overlay=document.getElementById('overlay')
 const call=document.createElement('button')
 call.id='bellCall';call.hidden=true
 call.innerHTML='<img alt="" src="art/chronicle/sage.webp"><span><b>Princess Sage</b><span></span><small>Hear the bell  ›</small></span>'
 overlay.append(call)
 const box=document.createElement('dialog')
 box.id='court';box.setAttribute('aria-label','The bells of Mudtopia')
 box.innerHTML=`<header><span>◆</span> <b class="eyebrow"></b></header>
  <div class="leave"><button class="listen" title="Replay line (R)">↻ Replay</button>
   <button class="mute" title="Toggle game sound (V)"></button><button class="exit">Close <kbd>Esc</kbd></button></div>
  <article aria-live="polite"><h2></h2><p></p></article>
  <nav aria-label="Bell memories"></nav>
  <footer><span></span><button class="advance"></button></footer>`
 document.body.append(box)
 const $=s=>box.querySelector(s)
 const stage=direct(context,body,actor(princess,2.2,'sage',reduced),actor(warrior,4.8,'razz',reduced),actor(sun,8.4,'eclipse',reduced),heart,reduced)
 let list,index,line,until=0,seen=0,last=0,previous,pending,ready=false,aid
 function select(n){
  index=n
  stage.select(list[n])
  $('nav').replaceChildren(...list.map(({title},i)=>{
   const b=document.createElement('button')
   b.textContent=String(i+1).padStart(2,'0')
   b.title=title;b.setAttribute('aria-label',title)
   b.setAttribute('aria-current',String(n===i))
   b.onclick=()=>select(i)
   return b
  }))
  speak(0)
  // Commit the new camera and cast before a memory can be advanced or closed.
  stage.render(0)
 }
 function speak(i){
  const {lines,place,title}=list[index]
  line=i
  const beat=lines[i]
  stage.speak(beat)
  $('.mute').textContent=audioEnabled()?'Sound on':'Sound off'
  box.dataset.speaker=beat.who
  $('.eyebrow').textContent=place+'   ·   '+title
  $('h2').textContent=speakers[beat.who]
  $('p').textContent=beat.text
  $('footer span').textContent=(i+1)+' / '+lines.length
  $('.advance').textContent=beat.action|| (i+1<lines.length?'Continue  ›':index+1<list.length?'Next memory  ›':'Return to the realm')
  $('.advance').focus({preventScroll:true})
 }
 let afterEcho
 function open(echo,back){
  if(box.open)return
  if(echo?.id!=='undertow')echo=null
  afterEcho=echo?back:null
  pending=null;snare.visible=false
  clear();call.hidden=true;until=0
  if(!echo&&!save.story.heardSage){save.story.heardSage=true;persist()}
  list=echo?[echo]:memories(save);box.showModal();overlay.style.visibility='hidden'
  stage.start();select(list.length-1)
 }
 function close(){
  stage.stop();box.close();overlay.style.visibility=''
  const back=afterEcho;afterEcho=null;back?.()
 }
 function next(){
  if(line+1<list[index].lines.length)speak(line+1)
  else if(index+1<list.length)select(index+1)
  else close()
 }
 $('.listen').onclick=()=>speak(line)
 $('.mute').onclick=()=>{
  if(toggleAudio())speak(line)
  else $('.mute').textContent='Sound off'
 }
 $('.exit').onclick=close;$('.advance').onclick=next
 box.oncancel=e=>{e.preventDefault();close()}
 box.onkeydown=e=>{
  e.stopPropagation()
  if(!e.repeat&&e.code==='KeyR')speak(line)
  if(!e.repeat&&e.code==='KeyV')$('.mute').click()
  if(['KeyE','ArrowRight','ArrowLeft'].includes(e.code)){
   e.preventDefault()
   if(!e.repeat){
    if(e.code!=='ArrowLeft')next()
    else if(line>0)speak(line-1)
    else if(index>0)select(index-1)
   }
  }
 }
 call.onclick=open
 // Start only on a safe frame. Travel, retries and trials must never inherit
 // a queued victory cutscene from a different arena.
 function victory(e){
  if(p.distanceTo(e.pos)<38)pending={at:clock()+1.3,pos:e.pos.clone()}
 }
 function begin(){
  if(pending&&(p.distanceTo(pending.pos)>40||clock()>pending.at+12))pending=null
  if(!ready)return false
  const approach=Math.hypot(p.x,p.z+300)
  if(save.crowned&&(save.bosses&15)===7&&!save.story.lastParade&&approach>24&&approach<30){
   save.story.lastParade=true;persist();open();return true
  }
  if(pending&&clock()>=pending.at){open();return true}
  return false
 }
 function assist(e,counter){
  const dx=e.pos.x-p.x,dz=e.pos.z-p.z,k=2.9/(Math.hypot(dx,dz)||1)
  const x=p.x+(dx*.65-dz)*k,z=p.z+(dz*.65+dx)*k
  aid={x,z,e,counter,until:clock()+(counter?3.1:2.55)}
  const to=counter?e.pos.clone():p.clone();to.y+=counter?e.h*.57:1.4
  if(!reduced())combat.lightning(new T.Vector3(x,floor(x,z)+1.76,z),to,0x81ffe1)
  sound(counter?'ferry':'relic')
 }
 function tick(t,free,coronation){
  const dt=Math.min(.1,t-last);last=t
  ready=free&&!coronation&&!document.getElementById('hatching')
  if(aid&&(t>=aid.until||aid.e.dead))aid=null
  const rescued=!!(save.seals&4),north=save.crowned&&!save.story.ending&&p.z< -150
  // After a guardian falls the princess can reach that bell, too.
  const roots=!rescued&&(save.seals&1)&&Math.hypot(p.x+40,p.z+18)<17
  const silt=!rescued&&(save.seals&2)&&Math.hypot(p.x-43,p.z+25)<17
  site.x=north?3.5:rescued?1.86:roots?-40:silt?43:1.55
  site.z=north?-220:rescued?-71:roots?-18:silt?-25:9.6
  const hatching=!!document.getElementById('hatching')
  const gap=Math.hypot(p.x-site.x,p.z-site.z)
  snare.visible=!!aid?.counter
  if(snare.visible){
   const {e,until}=aid
   snare.position.copy(e.pos);snare.position.y+=e.h*.59
   snare.quaternion.copy(context.camera.quaternion)
   snare.rotateZ(reduced()?0:t*.86)
   snare.material.opacity=Math.min(.94,(until-t)*2)
  }
  body.visible=!hatching&&(!!aid||gap<(rescued?40:16))
  if(aid){
   body.position.set(aid.x,floor(aid.x,aid.z)+.18,aid.z)
   const target=aid.counter?aid.e.pos:p
   body.rotation.y=Math.atan2(target.x-aid.x,target.z-aid.z)
   seal.visible=true;seal.position.y=-.12;wheel.material.opacity=1
   body.animate('bless',dt,1.14)
  }else if(body.visible){
   const y=floor(site.x,site.z)
   body.position.set(site.x,y+(rescued?0:.13+(preferences.motion?0:.045*Math.sin(t*2))),site.z)
   if(gap>.35){
    const delta=Math.atan2(p.x-site.x,p.z-site.z)-body.rotation.y
    body.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*6))
   }
   seal.visible=!rescued
   seal.position.y=y-body.position.y+.064
   seal.rotation.z=preferences.motion?0:-t*.36
   wheel.rotation.z=preferences.motion?0:t*.15
   wheel.material.opacity=rescued?.45:.9
   body.animate(coronation?'bless':gap<6&&t%11<3.15?'greet':'idle',dt)
  }
  // The original three guardian bits and four boss bits remain independent.
  const flags=save.seals|(save.bosses<<3)|(save.crowned?128:0)|(save.story.ending?256:0)
  if(hatching){call.hidden=true;return}
  if(flags!==previous){
   previous=flags
   const progress=memories(save)
   if(seen!==progress.length){
    if(seen||!save.kills&&!save.crowned&&!save.seals&&!save.story.heardSage){
     until=t+11
     const {who,text}=progress.at(-1).lines[0],robot=who==='razz'
     call.querySelector('b').textContent=robot?'Razz':'Princess Sage'
     call.querySelector('img').src='art/chronicle/'+(robot?'razz':'sage')+'.webp'
     call.querySelector('span span').textContent=text
    }
    seen=progress.length
   }
  }
  call.hidden=!free||until<t
 }
 return {open,reset(){pending=aid=null;ready=false},get active(){return box.open},draw(dt){
  stage.render(dt)
  if(stage.failed)$('.listen').textContent='↻ Retry audio'
  else if($('.listen').textContent!=='↻ Replay')$('.listen').textContent='↻ Replay'
 },tick,begin,victory,assist}
}
