import {watchPad} from './controller-ui.js'
import {touchControls} from './touch.js'
import {setupDuo} from './duo.js'
import {elements,elementOf} from './dragon-elements.js'
import {audioEnabled,toggleAudio,sound} from './foley.js'
import {dialog,guideContent,bindGuide,icon,settings,preferences,saveKey,returnPoint} from './ui.js'
import {beginTour} from './loading.js'
import {tracking,pageNames} from './frontier.js'
import {terrainReady} from './terrain-ready.js'
import {encode,decode,deliver} from './save-transfer.js'

const $=id=>document.getElementById(id)
const home=$('homeMenu'),system=$('system')
let slot=1
try{slot=[1,2,3].find(n=>n===Number(localStorage.getItem('openape.slot')))||1}catch{}
function read(n,suffix=''){
 try{
  const data=JSON.parse(localStorage.getItem(saveKey(n)+suffix))
  return data&&typeof data==='object'&&!Array.isArray(data)?data:null
 }catch{return null}
}
for(const b of home.children){
 b.insertAdjacentHTML('afterbegin',icon(b.id))
 b.insertAdjacentHTML('beforeend',icon('arrow'))
}
const chooser=document.createElement('section')
chooser.id='dragonChoice'
chooser.setAttribute('aria-label','Dragon companion')
$('titleScreen').append(chooser)
let element
function choose(id){
 element=id
 const picked=elementOf({element})
 for(const button of chooser.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.element===element))
 chooser.querySelector('output').textContent=picked.name+'  ·  '+picked.attack+'  ·  '+picked.ability
}
function select(n){
 slot=n
 const save=read(slot)
 const current=elementOf(save?.dragon)
 const choices=Object.values(elements)
 if(current.id==='cinder'||save?.dragon?.marsh===true)choices.unshift({...elementOf({element:'cinder'}),type:'Marsh'})
 chooser.innerHTML='<h2>Choose your dragon</h2><div>'+choices.map(d=>
   `<button data-element="${d.id}" style="--aura:${d.tint};--mist:${d.shade}"><img alt="" src="${d.portrait}"><span>${d.type}</span></button>`
 ).join('')+'</div><output aria-live="polite"></output>'
 for(const b of chooser.querySelectorAll('button'))b.onclick=()=>{choose(b.dataset.element);sound('take')}
 choose(current.id)
 $('play').querySelector('span').innerHTML=save?'Continue<small>'+returnPoint(save)+' · Slot 0'+slot+'</small>':'Begin Journey'+(slot===1?'':'<small>Slot 0'+slot+'</small>')
 $('slots').title='Active slot 0'+slot
 $('journeySummary').querySelector('strong').textContent=save?pageNames[tracking(save)]:'The borrowed sun'
}
select(slot)
watchPad()
touchControls()
function progressStamp(data){
 const minutes=Math.floor((Number(data?.played)||0)/60)
 return (minutes?Math.floor(minutes/60)+'h '+minutes%60+'m · ':'')+(Number(data?.kills)||0)+' slain'+(data?.savedAt?' · '+new Date(Number(data.savedAt)).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'')
}
function restore(n){
 const key=saveKey(n),old=read(n,'.previous'),live=read(n)
 if(!old)return
 const back=()=>$('slots').click()
 const box=dialog('Restore slot 0'+n+'?',`<p>Previous session · ${returnPoint(old)}<br>${progressStamp(old)}</p>
 <p>Current · ${live?progressStamp(live):'Unavailable'}</p>
 <p>This replaces your current progress. You can switch back here before starting the game.</p>
 <div class="pauseList"><button id="keepSlot">Cancel</button><button id="restoreSlot">Restore previous session</button></div>`,back)
 box.querySelector('#keepSlot').onclick=back
 box.querySelector('#restoreSlot').onclick=()=>{
  try{
   const current=localStorage.getItem(key)
   if(current!==null&&live&&JSON.stringify(live)!==JSON.stringify(JSON.parse(current)))return back()
   if(live)localStorage.setItem(key+'.previous',current)
   try{localStorage.setItem(key,JSON.stringify(old))}
   catch(error){localStorage.setItem(key+'.previous',JSON.stringify(old));throw error}
   select(n);box.close();$('play').focus()
  }catch{dialog('Restore unavailable','<p>Check browser storage before trying again.</p>',back)}
 }
}
// Back up or bring in a journey. The slot's current journey is kept as its
// previous session, so an import can be undone from this same menu.
async function backup(n){
 const save=read(n),back=()=>$('slots').click()
 if(!save)return
 try{
  const code=await encode(save),name='mudtopia-slot-'+n+'-'+new Date().toISOString().slice(0,10)+'.txt'
  const box=dialog('Back up slot 0'+n,`<p>${returnPoint(save)}<br>${progressStamp(save)}</p><p>Save the file, or copy the code and paste it into Mudtopia on your other device.</p>
  <textarea class="saveCode" readonly rows="4" aria-label="Journey code"></textarea>
  <div class="pauseList"><button id="saveFile">Save file</button><button id="copyCode">Copy code</button></div><p role="status"></p>`,back)
  const area=box.querySelector('textarea'),say=text=>box.querySelector('[role=status]').textContent=text
  area.value=code
  box.querySelector('#saveFile').onclick=()=>deliver(code,name).catch(()=>say('The file could not be saved. Copy the code instead.'))
  box.querySelector('#copyCode').onclick=async()=>{
   try{await navigator.clipboard.writeText(code);say('Copied.')}catch{area.focus();area.select();say('Press and hold the code, then choose Copy.')}
  }
 }catch{dialog('Backup unavailable','<p>This journey could not be read.</p>',back)}
}
function bring(){
 const back=()=>$('slots').click()
 const box=dialog('Bring in a journey',`<p>Open a journey file or paste its code.</p><textarea class="saveCode" rows="4" aria-label="Journey code" placeholder="MUD1…" autocomplete="off" spellcheck="false"></textarea>
 <div class="pauseList"><button id="openFile">Open file</button><button id="readCode">Read code</button></div><input type="file" accept=".txt,text/plain" hidden><p role="status"></p>`,back)
 const say=text=>box.querySelector('[role=status]').textContent=text,file=box.querySelector('input'),area=box.querySelector('textarea')
 async function check(text){
  let save
  try{save=await decode(text)}catch(e){return say(e.message)}
  const page=dialog('Choose a slot',`<p>${returnPoint(save)}<br>${progressStamp(save)}</p><div class="pauseList">${[1,2,3].map(n=>{
   const old=read(n)
   return `<button data-into="${n}"><b>0${n}</b><span>${old?'Replace '+returnPoint(old):'Empty slot'}<small>${old?progressStamp(old):'Nothing is replaced'}</small></span></button>`
  }).join('')}</div><p>A replaced journey stays available through Restore until that slot is next played.</p>`,bring)
  for(const b of page.querySelectorAll('[data-into]'))b.onclick=()=>{
   const n=Number(b.dataset.into),key=saveKey(n)
   try{
    const current=localStorage.getItem(key),older=localStorage.getItem(key+'.previous')
    if(current!==null&&read(n))localStorage.setItem(key+'.previous',current)
    try{localStorage.setItem(key,JSON.stringify(save))}
    catch(error){if(older===null)localStorage.removeItem(key+'.previous');else localStorage.setItem(key+'.previous',older);throw error}
    select(n);back()
   }catch{dialog('Not enough space','<p>This browser could not store the journey. Nothing was replaced.</p>',bring)}
  }
 }
 box.querySelector('#readCode').onclick=()=>area.value.trim()?check(area.value):say('Paste a code first.')
 box.querySelector('#openFile').onclick=()=>file.click()
 file.onchange=async()=>{const f=file.files[0];if(f)f.size>4_000_000?say('This file is too large.'):check(await f.text())}
}
$('slots').onclick=()=>{
 const box=dialog('Save slots',`<div class="pauseList">${[1,2,3].map(n=>{
   const save=read(n)
   return `<button data-slot="${n}" aria-pressed="${n===slot}"><b>0${n}</b><span>${save?returnPoint(save):'Empty slot'}<small>${save?pageNames[tracking(save)]+' · '+progressStamp(save):'Start a new journey'}</small></span>${n===slot?'◆':''}</button>`
 }).join('')}</div><p>Choose a slot, then start from the title screen. Progress saves automatically in this browser.</p><div class="restoreRow">${[1,2,3].filter(n=>read(n,".previous")).map(n=>`<button data-restore="${n}">Restore slot 0${n}…</button>`).join("")}</div>`)
 box.insertAdjacentHTML('beforeend','<div class="restoreRow">'+[1,2,3].filter(n=>read(n)).map(n=>`<button data-backup="${n}">Back up slot 0${n}</button>`).join('')+'<button id="bringSave">Bring in a journey</button></div>')
 for(const button of box.querySelectorAll('[data-backup]'))button.onclick=()=>backup(Number(button.dataset.backup))
 box.querySelector('#bringSave').onclick=bring
 for(const button of box.querySelectorAll("[data-restore]"))button.onclick=()=>restore(Number(button.dataset.restore))
 for(const button of box.querySelectorAll('[data-slot]'))button.onclick=()=>{
   select(Number(button.dataset.slot));box.close();$('play').focus()
 }
}
$('guide').onclick=()=>bindGuide(dialog('Field guide',guideContent()))
$('settings').onclick=()=>settings()
function audioButton(){
 const on=audioEnabled()
 $('audio').innerHTML=icon(on?'sound':'silent')
 $('audio').title=on?'Mute sound':'Enable sound'
 $('audio').setAttribute('aria-label',$('audio').title)
}
audioButton()
system.addEventListener('close',audioButton)
$('audio').onclick=()=>{toggleAudio();audioButton()}
$('fullscreen').hidden=!document.fullscreenEnabled
$('fullscreen').innerHTML=icon('full')
$('fullscreen').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen()
 else await document.documentElement.requestFullscreen()}catch{$('fullscreen').hidden=true}
}
document.addEventListener('fullscreenchange',()=>$('fullscreen').innerHTML=icon(document.fullscreenElement?'exit':'full'))
for(let i=0;i<48;i++){
 const m=document.createElement('i')
 m.style.cssText=`left:${Math.random()*100}%;top:${10+Math.random()*92}%;animation-delay:-${Math.random()*14}s;animation-duration:${6+Math.random()*9}s`
 $('motes').append(m)
}
document.addEventListener('keydown',event=>{
 if(event.metaKey||event.altKey||event.ctrlKey||system.open||home.hidden)return
 if(['ArrowUp','ArrowDown'].includes(event.code)){
   event.preventDefault()
   const buttons=[...home.children],i=buttons.indexOf(document.activeElement)
   buttons[i<0?(event.code==='ArrowUp'?buttons.length-1:0):(i+(event.code==='ArrowUp'?-1:1)+buttons.length)%buttons.length].focus()
 }else if(event.code==='Enter'&&!event.target.closest('button'))$('play').click()
 else if(event.code==='KeyV')$('audio').click()
})
$('retry').onclick=()=>location.reload()
async function stage(label,percent){
 $('status').textContent=label
 $('loading').querySelector('progress').value=percent
 // Let the browser paint each milestone before the next CPU-heavy step.
 await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
}
// Shape the map while the title is up so entering never waits on it.
terrainReady()
$('play').onclick=()=>enter(false)
$('autoplay').onclick=()=>enter(true)
async function enter(autoplay,trial=false,room=null){
 if(home.hidden)return
 const save=!room&&!autoplay&&!trial&&read(slot)
 sound('take')
 home.hidden=chooser.hidden=true
 $('titleScreen').querySelector('footer').hidden=true
 $('titleScreen').querySelector('.titleContent').hidden=true
 const tour=beginTour()
 $('arrival').textContent=save?returnPoint(save):'Lantern Mire'
 if(!room&&!autoplay&&!trial)try{localStorage.setItem('openape.slot',String(slot))}catch{}
 if(preferences.low&&!new URL(location.href).searchParams.has('low')){
   const url=new URL(location.href)
   url.searchParams.set('low','1')
   history.replaceState(null,'',url)
 }
 try{
   // Start the height field and long asset transfers alongside module loading.
   // Don't wait on optional prefetch. Required loads share the same cache
   // and will retry normally if a speculative transfer failed.
   import('./scene.js').then(({preload})=>Promise.all([
     'hero/ape','ruins/Abbey','home/atelier','home/masonry','razz','sage'
   ].map(preload))).catch(console.warn)
   await Promise.all([terrainReady(),stage('Opening the passage',8)])
   const {start}=await import('./main.js')
   await start(slot,async (label,percent)=>{
     await stage(label,percent)
     if(percent===100)await tour.finish()
   },autoplay,element,trial,room)
   $('overlay').hidden=false
   room?.playing()
   $('titleScreen').classList.add('depart')
   setTimeout(()=>{
     $('titleScreen').hidden=true
     $('vistas').replaceChildren()
   },650)
 }catch(e){
   tour.stop()
   console.error(e)
   $('status').textContent='Couldn’t enter the world'
   $('tip').textContent=e.message+' · Check WebGL support or try performance graphics in Settings.'
   $('retry').hidden=false
 }
}

// Free flight uses temporary progress and leaves journey slots untouched.
const trialElement=new URLSearchParams(location.search).get('flight')
if(Object.hasOwn(elements,trialElement)&&!new URLSearchParams(location.search).has('join')){
 choose(trialElement)
 enter(false,true)
}else setupDuo(room=>enter(false,false,room))
