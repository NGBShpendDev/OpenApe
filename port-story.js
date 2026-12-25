import {transact} from './wallet.js'
import {ports,errand,portDone} from './ports.js'
import {coasts} from './shoals.js'
import {localLine,routine} from './island-life.js'
import {settlements} from './port-scenes.js'

const wardenHints=[
 'When Orro calls down the stars, cross the gaps between their shadows.',
 'Stay between the strands of Fenn’s frozen loom.',
 'Krag closes both pincers at once. Step sideways out of their crossing.',
 'Vela’s sun casts five rays. Take the space between them.',
 'The seed pods bloom in a ring. Slip into the eye of the flower.',
 'Nix vents steam along the rails. Stand between the jets.',
 'Eid strikes twice around a quiet band. Keep a few steps from the centre.',
 'Aro sweeps the clearing. Stay close and step out of his charge.'
]
const aftermath=[
 'Last night two of my compasses pointed to the same star. I think Orro left it there for us.',
 'We found a cocoon tucked inside each shutter. When they hatch, we’ll light the road with blue silk.',
 'The sea read out the names at low tide. I heard my sister’s laugh between the bells.',
 'The kiln finally went cold. The children scratched their names inside before we lit it again.',
 'The roots have stopped singing in unison. Now each tree seems to know a different tune.',
 'We put the boiler whistle on the mill. Every shift ends with a long, ridiculous squeak.',
 'A voice came out of the fog yesterday and asked for directions. First time I ever got the last word.',
 'There were two sets of hoofprints on the boundary this morning. I’m glad Aro had company at the end.'
]
export function portStory({renderer,camera,save,setTrack,realm,scene,world,coast,skills,hud,p,talk,finish,close,teleport,persist}){
 const log=save.ports??={}
 const state=i=>log[i]??={}
 const city=settlements({renderer,camera,scene,realm,world,p,save,hud,coast})
 function follow(i,trail='jobs'){
   log.pick=i;log.trail=trail
   setTrack(10)
 }
 function next(){
   const d=ports.find(d=>!portDone(state(d.i)))
   if(d){log.pick=d.i;log.trail='jobs'}
   else if(save.story.track===10)save.story.track=null
 }
 function journal(ops,btn){
   const active=ports[log.pick]||ports[0]
   const select=ports.map(d=>{
     const s=state(d.i),key='isle'+d.i
     ops[key]=()=>page(d)
     return btn((portDone(s)?'✓ ':active===d?'◆ ':'')+d.village,key)
   }).join('')
   return ports.filter(d=>state(d.i).helped).length+' / 8 errands &nbsp; · &nbsp; '+ports.filter(d=>state(d.i).taken).length+' / 8 rare relics<br>'+select
 }
 const leave=['Leave',close]
 function page(d){
   const s=state(d.i)
   talk(coasts[d.i].name+' · '+d.village,d.quest,[d.npc+' · '+d.role+'<br>'+ (s.helped?d.ending:s.started?errand(d,s)[0]:d.intro),
    '<img class="portRelic" src="art/ports/relic'+d.i+'.webp" alt="">'+d.name+'<br>Rare · '+d.relic+' · '+d.gift+(s.taken?' · Active':''),
    s.taken?'The hall is clear.':d.clue],[
     [s.helped?'Errand complete':'Track errand',()=>follow(d.i),s.helped],
     [s.taken?'Relic claimed':'Track dungeon',()=>follow(d.i,'hall'),s.taken],
     [save.coast.camps&1<<d.i?'Travel to village':'Read the camp log to travel',()=>coast.travel(coasts[d.i]),!(save.coast.camps&1<<d.i)],leave])
 }
 function speak(d,j,speaker,title,lines,choices){
   const lead=localLine(save.worldTime,d.i,j)
   return talk(speaker+' · '+routine(save.worldTime,d.i,j),title,['“'+lead+'”',...lines],choices,d.i*3+j)
 }
 function resident(d,s){
   const [type,a,b,c]=d.job
   if(!s.started)return speak(d,0,d.village+' · '+d.role,d.npc,[d.intro,'Reward · 60 Mudmarks, 2 wards and 100 vitality XP'],[
     ['Accept and track',()=>{s.started=true;follow(d.i)}],['Ask about '+d.name,()=>page(d)],leave])
   if(s.helped)return speak(d,0,d.village,d.npc,[d.ending],[['View the village record',()=>page(d)],leave])
   const goal=errand(d,s)
   if(goal[1]!==d.chief[0]||goal[2]!==d.chief[1])return speak(d,0,d.village,d.npc,[d.intro,goal[0]],[['Track errand',()=>follow(d.i)],leave])
   const [item,n]=type==='give'?[a,b]:type==='wrap'?[b,c]:[null,0]
   talk(d.village,d.quest,[d.intro,item?'You have '+(save[item]||0)+' / '+n+' '+item+'.':'The work is done. Tell '+d.npc+'.'],[
     [item?'Hand over '+n+' '+item:'Report back',()=>{
       if(s.helped||item&&save[item]<n)return
       if(item)save[item]-=n
       s.helped=true;save.ward+=2;transact(save,60,d.village+' · Errand');skills.award('vitality',100)
       if(s.taken&&log.pick===d.i)next()
       persist();hud.reveal(d.quest+' · Complete')
       talk(d.village,d.npc,[d.ending,'+60 Mudmarks · 2 wards · 100 vitality XP'],[...s.taken?[]:[['Track '+d.name,()=>follow(d.i,'hall')]],leave],d.i*3)
     },!!item&&(save[item]||0)<n],leave],d.i*3)
 }
 function survey(d,s,j){
   const [type,a,b]=d.job,field=j?'two':'one'
   if(!s.started)return talk(d.village,d.quest,['This bears the mark of '+d.npc+'. Find them by the camp tower.'],[['Mark village',()=>follow(d.i)],leave])
   if(type==='signal'&&!s.hunts)return hud.toast('Hunt a dusk ray for the whistle first')
   if(s[field])return hud.toast('Already recovered')
   const recover=()=>{s[field]=true;finish(d.quest+' · '+errand(d,s)[0])}
   if(type==='align')return talk(d.village,'The sun prism',[d.intro],['North','East','South','West'].map(dir=>[dir,()=>dir===a?recover():finish('The prism stays dark')]))
   talk(d.village,type==='signal'?b:j?b:a,[d.intro],[[type==='signal'?'Blow the whistle':'Retrieve',recover],leave])
 }
 function interact(site){
   const {port:i,part,j}=site,d=ports[i],s=state(i)
   if(part==='chief')return resident(d,s)
   if(part==='survey')return survey(d,s,j)
   if(part==='trader'){
     const goods=['ward','herbs','fish','meals','herbs','logs','ward','meals'][i]
     const label=goods==='ward'?'wards':goods
     const price=goods==='ward'?24:goods==='meals'?10:6
     return speak(d,1,d.village+' · Stallholder',d.vendor,['Fresh from '+coasts[i].name+'. '+(s.helped?'You’ve earned the guild price.':'Help '+d.npc+' for a discount.'),'Your purse · '+save.gold+' Mudmarks'],[
       ['Buy 2 '+label+' · '+(price-(s.helped?2:0))+' Mudmarks',()=>{
         const cost=price-(s.helped?2:0)
         if(save.gold<cost)return
         transact(save,-cost,d.village+' · '+label);save[goods]+=2;finish('Bought 2 '+label)
       },save.gold<price-(s.helped?2:0)],leave])
   }
   if(part==='scout'&&(s.fallen&4))return speak(d,2,d.village+' · Pathfinder',d.scout,
     [aftermath[i],s.taken?'Keep the '+d.relic+' safe.':'The '+d.relic+' is still inside.'],
     [...s.taken?[]:[['Mark the gate',()=>follow(i,'hall')]],['View the village record',()=>page(d)],leave])
   if(part==='scout')return speak(d,2,d.village+' · Pathfinder',d.scout,['Past the market lies '+d.name+'. The sentries guard two seals. Listen to the old verse before you choose the first one.',d.clue],[
     ['Mark the gate',()=>follow(i,'hall')],['Ask about the reward',()=>page(d)],leave])
   if(part==='door'){
     const description=s.taken?'You claimed the '+d.relic+'.':s.fallen&4?'The warden has fallen. The '+d.relic+' awaits.':
       d.warden+' · '+routine(save.worldTime,i,3)+'<br>“'+localLine(save.worldTime,i,3)+'”'
     const hint=s.fallen&4?'You can leave and return at any time.':(s.lit!==3?'Defeat both guards and wake the seals in order. ':'')+wardenHints[i]
     const button=talk(d.village,d.name,[d.clue,description,hint],[
     ['Descend',async()=>{
       button.disabled=true;button.textContent='Opening passage…'
       try{
         if(!await city.enter(d,s,()=>button.isConnected&&button.closest('dialog').open))return
         teleport(d.cx,-1);finish('M · Hall map    /    E · Interact');hud.reveal(d.name)
       }catch(err){
         console.error(err)
         button.textContent='Retry passage';button.disabled=false
       }
     }],leave])
     return
   }
   if(part==='exit'){
     const [x,z]=coasts[i].at(630,84*coasts[i].side)
     teleport(x,z);finish('Returned to '+coasts[i].name);return
   }
   if(part==='seal'){
     const bit=1<<j
     if(s.lit&bit)return hud.toast(d.wing[j]+' is awake')
     if(!(s.fallen&bit))return hud.toast('Defeat the '+d.wing[j]+' guard first')
     return talk(d.name,'Seal of '+d.wing[j],[d.clue],[
       ['Wake the seal',()=>{
         if(!s.lit&&d.first!==j)return finish('The other seal must wake first')
         s.lit=(s.lit||0)|bit
         finish(s.lit===3?'The inner gate opens':'One seal remains')
       }],leave])
   }
   if(part==='loot'){
     if(s.taken)return hud.toast(d.relic+' is active')
     if(s.lit!==3||!(s.fallen&4))return hud.toast('Defeat '+d.warden+' first')
     talk(d.name+' · Rare relic',d.relic,['<img class="portRelic" src="art/ports/relic'+i+'.webp" alt="">'+d.gift+' permanently. Your collection is in the travel pack.'],[
       ['Claim relic',()=>{
         if(s.taken)return
         s.taken=true;transact(save,85,d.relic)
         if(s.helped&&log.pick===i)next()
         finish(d.gift+' · +85 Mudmarks');hud.reveal(d.relic)
       }],leave])
   }
 }
 function kill(e){
   if(e.hall!=null){
     const s=state(e.hall);s.fallen=(s.fallen||0)|1<<e.guard
     e.dead=Infinity;persist();return
   }
   const s=state(e.coast),[kind,n]=ports[e.coast].job
   if(!s.started||s.helped||!['hunt','signal'].includes(kind)||(s.hunts||0)>=n)return
   s.hunts=(s.hunts||0)+1;hud.toast(ports[e.coast].quest+' · '+s.hunts+' / '+n)
 }
 return {interact,kill,journal,update:city.update}
}
