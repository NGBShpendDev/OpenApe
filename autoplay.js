import {saveKey,preferences} from './ui.js'
import {playSlot} from './autoplay-slot.js'

// Times are game seconds. Each cut moves the camera and player together.
// All inventory, XP, buildings, mounts and seals come from normal play.
function interactions(game){
 const {handle,cut}=game
 const requireStep=(ok,step)=>{if(!ok)throw Error(step)}
 function* use(type,x,z,angle=0,offset=1.45){
   const building=type==='construction'
   cut(x-Math.sin(angle)*offset,z+Math.cos(angle)*offset,angle,building ? .06 : .24,building?8:5)
   yield .45
   if(game.site?.type!==type){
     cut(x,z,angle)
     yield .4
   }
   requireStep(game.site?.type===type,'Find '+type+' site')
   handle('KeyE')
   if(type!=='throne'){
     requireStep(game.busy,'Start '+type)
     while(game.busy)yield .1
     yield .55
   }
 }
 return {use,requireStep}
}
function* journey(game,show){
 const {handle,cut,save,skills,keys}=game
 const {use,requireStep}=interactions(game)
 function* train(type,name){
   requireStep(skills.learn(type,0),'Learn '+name)
   show('Learned '+name,type[0].toUpperCase()+type.slice(1)+' level '+skills.level(type)+' · 1 point spent')
   yield 1.65
 }
 const home=()=>cut(0,29,Math.PI,.06,8)
 show('A dragon wakes','Meet '+game.starter.name+' in Lantern Mire',1)
 yield 5
 handle('KeyP')
 yield 1.75
 show('Marsh herbs','Gather food for a wild Mosshorn',2)
 yield* use('foraging',-3,9)
 yield* use('foraging',4,9)
 yield* train('foraging','Keen Eye')
 show('The first ride','Feed two herbs to the Mosshorn')
 yield* use('taming',-5,2,Math.PI)
 handle('KeyR')
 requireStep(game.ride===0,'Ride Mosshorn')
 keys.add('KeyW')
 yield 1.35
 keys.clear()
 yield .5
 handle('KeyR')
 show('Fisher’s Bend','Catch fish for camp and Tideback',3)
 cut(9,7,Math.PI/2)
 yield .5
 for(let i=1;i<=3;i++){
   show('Fisher’s Bend','Cast '+i+' of 3 · '+save.fish+' fish in pack')
   requireStep(game.site?.type==='fishing','Find fishing spot')
   handle('KeyE')
   requireStep(game.busy,'Cast the fishing line')
   while(game.busy)yield .1
   yield .45
 }
 yield* train('fishing','First Cast')
 show('Campfire supper','Cook one fish into a healing meal')
 yield* use('cooking',-6,10)
 show('A friend in the reeds','Give Tideback two fish')
 yield* use('taming',17,6)
 requireStep(save.tamed.includes(1),'Tame Tideback')
 const trees=[[-7,6],[-8,14],[7,14],[-5,27],[6,26],[-6,35],[7,36]]
 let tree=0
 for(const [tier,building] of ['Timber cottage','Stone hall','Crown keep'].entries()){
   const cost=game.homeCost()
   while(save.logs<cost){
     show('Cypress Rise',building+' · '+save.logs+' / '+cost+' logs',4+tier)
     yield* use('woodcutting',...trees[tree++%trees.length])
     if(!skills.has('woodcutting',0)&&skills.points('woodcutting'))yield* train('woodcutting','First Cut')
   }
   show('Build the '+building.toLowerCase(),'Use '+cost+' logs at Cypress Rise')
   yield* use('construction',0,32,Math.PI,2.6)
   requireStep(save.house===tier+1,'Build '+building)
   game.showHome=true
   if(!tier)yield* train('construction','Footings')
   show(building+' complete','Construction level '+skills.level('construction'))
   yield 2.5
   game.showHome=false
 }
 while(save.meals<3){
   if(!save.fish)yield* use('fishing',9,7)
   yield* use('cooking',-6,10)
 }
 show('Above Owlwatch','Befriend the Lantern Owl with three meals',7)
 yield* use('taming',76,55,-Math.PI/3)
 handle('KeyR')
 requireStep(game.ride===2,'Ride Lantern Owl')
 show('Above Owlwatch','Climb above the canopy')
 keys.add('Space')
 yield 1.5
 keys.add('KeyW')
 yield 1
 keys.delete('Space')
 yield 3.5
 keys.clear()
 for(const [i,seal] of [1,2,4].entries()){
   const enemy=game.enemies.find(e=>e.seal===seal)
   const name=enemy.name.split(',')[0]
   show('Rest at the keep','Replenish health and mana before '+name,8+i)
   home()
   game.showHome=true
   yield i?5.4:1.5
   game.showHome=false
   handle('KeyG')
   yield .9
   for(let attempt=0;attempt<2&&!enemy.dead;attempt++){
     show(name,'Seal '+(i+1)+' of 3 · Chain bolts and fire')
     cut(enemy.x,enemy.z+11,0,.12,6)
     game.lock(enemy)
     yield .2
     for(let n=0;n<36&&!enemy.dead;n++){
       handle(n%8===2?'Digit2':n%13===6&&game.hp<80?'Digit3':'Digit1')
       if(game.hp<64)handle('KeyQ')
       yield .6
     }
     if(!enemy.dead){home();yield 6;handle('KeyG');yield .6}
   }
   requireStep(save.seals&seal,'Defeat '+name)
   show('Seal broken','Magic level '+skills.level('magic')+' · '+(i+1)+' of 3 seals')
   yield 1.35
   if(!i&&skills.points('magic'))yield* train('magic','Spark')
 }
 show('The Mudwater Crown','Claim the throne at the clubhouse',11)
 yield* use('throne',0,-70)
 requireStep(save.crowned,'Claim the crown')
 yield 4.2
}

export function createAutoplay(game){
 const live=!!game.onStop
 const panel=document.createElement('section')
 panel.id='director'
 panel.setAttribute('aria-label','Autoplay controls')
 panel.innerHTML=`<div class="tourHeading"><b>Autoplay</b><span id="chapter"></span></div>
   <div class="tourTrack" aria-hidden="true"><i></i></div>
   <div aria-live="polite"><strong></strong><div id="goal"></div></div>
   <nav><button id="hold">Pause</button><button id="rate" aria-label="Change speed">1×</button><button id="stop">Exit</button></nav>
   <button hidden id="keep"></button>`
 document.getElementById('overlay').after(panel)
 document.getElementById('overlay').inert=true
 document.getElementById('view').inert=true
 document.body.classList.add('watching')
 const find=s=>panel.querySelector(s)
 const hold=find('#hold'),rate=find('#rate'),keep=find('#keep')
 const total=live&&game.save.crowned?game.bounties.length:11
 const exit=(message='Autoplay stopped')=>{
   if(!live)return location.reload()
   if(!panel.isConnected)return
   document.getElementById('overlay').inert=false
   document.getElementById('view').inert=false
   document.body.classList.remove('watching')
   panel.remove()
   game.onStop(message)
 }
 if(live){
   panel.classList.add('liveRun')
   find('#stop').textContent='Stop'
   find('#stop').title='Take control here (Esc)'
   keep.remove()
   const status=document.createElement('small')
   status.textContent='Slot 0'+game.slot+'  ·  Esc to take control'
   panel.append(status)
 }
 find('#stop').onclick=()=>exit()
 let paused=false,finished=false,speed=1,wait=0,chapter=0,slot
 function show(title,detail,number=chapter){
   if(!live&&chapter&&number!==chapter&&!preferences.motion){
     document.getElementById('view').animate([{opacity:.35},{opacity:1}],{duration:450/speed})
   }
   chapter=number
   find('#chapter').textContent=chapter+' / '+total
   find('.tourTrack i').style.width=(100*chapter/total)+'%'
   find('strong').textContent=title
   find('#goal').textContent=detail
 }
 function offerSave(){
   keep.hidden=true
   try{
     slot=[1,2,3].find(n=>localStorage.getItem(saveKey(n))===null)
     if(!slot)return
     keep.textContent='Save to empty slot 0'+slot+' & exit'
     keep.hidden=false
   }catch{}
 }
 keep.onclick=()=>{
   try{
     if(!slot||localStorage.getItem(saveKey(slot))!==null)return offerSave()
     localStorage.setItem(saveKey(slot),JSON.stringify(game.save))
     localStorage.setItem('openape.slot',String(slot))
     exit()
   }catch{keep.textContent='Save unavailable';keep.disabled=true}
 }
 hold.onclick=()=>{
   paused=!paused
   hold.textContent=paused?'Resume':'Pause'
   find('.tourHeading b').textContent=paused?'Paused':'Autoplay'
   if(paused&&!live)offerSave()
   else keep.hidden=true
 }
 rate.onclick=()=>{
   speed=speed===4?1:speed*2
   rate.textContent=speed+'×'
 }
 function finish(error){
   if(live){
     if(error)console.warn('Autoplay stopped',error)
     return exit(error?error.message:'Autoplay complete')
   }
   finished=paused=true
   game.keys.clear()
   rate.hidden=hold.hidden=true
   find('.tourHeading b').textContent=error?'Run stopped':'Run complete'
   if(error){
     console.error('Autoplay',error)
     show('Journey interrupted',error.message)
   }else{
     const level=document.getElementById('level').textContent
     show('King Ape · Level '+level,'Crown keep built · 3 mounts · 3 seals')
     offerSave()
   }
 }
 const run=live?playSlot(game,show,interactions(game)):journey(game,show)
 return {
   get showHome(){return game.showHome},
   get paused(){return paused},get speed(){return speed},
   keydown(event){
     if(event.repeat)return
     if(event.code==='Escape')exit()
     if(event.code==='KeyV')game.handle('KeyV')
     if(!finished&&(event.code==='Space'||event.code==='KeyP')){
       event.preventDefault()
       hold.click()
     }
   },
   tick(dt){
     wait-=dt
     if(wait>0||paused)return
     try{
       const step=run.next()
       if(step.done)finish()
       else wait+=step.value
     }catch(error){finish(error)}
   }
 }
}
