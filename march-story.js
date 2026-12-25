import {teachings} from './high-road-arts.js'
import {districts,completed,task,errandGoal} from './marches.js'
import {marchScenes} from './march-scenes.js'
import {coasts} from './shoals.js'
import {marches} from './outlands.js'
import {transact} from './wallet.js'

export function marchStory(ctx){
 const {talk,save,hud,close,finish,persist,skills,setTrack,teleport}=ctx
 const log=save.marches??={},local=marchScenes(ctx),state=i=>log[i]??={}
 const leave=['Leave',close]
 function track(d,hall=false){
   log.pick=d.i;log.hall=hall;setTrack(11)
 }
 function advance(d,s){
   s.step=(s.step||0)+1
   return d.quest+' · '+errandGoal(save,d)[0]
 }
 function picture(d){return '<img class="portRelic" src="art/marches/'+d.i+'.webp" alt="">'}
 function lesson(d,s){
   const [name,effect]=teachings[d.i]
   return (s.helped?'Learned':'Village lesson')+' · '+name+'<br>'+effect+' Applies in '+marches[d.i].name+'.'
 }
 function page(d){
   const s=state(d.i)
   talk(marches[d.i].name+' · '+d.village,d.quest,[s.helped?d.ending:d.intro,
     s.helped?'Errand complete':errandGoal(save,d)[0],lesson(d,s),
     picture(d)+d.name+' · '+d.warden+'<br>Rare · '+d.relic+' · '+d.gift+(s.taken?' · Active':'')],[
       ['Track '+(s.started?'errand':d.npc),()=>track(d),s.helped],
       ['Track dungeon',()=>track(d,true),s.taken],leave])
 }
 function journal(ops,btn){
   let helped=0,taken=0
   const rows=districts.map(d=>{
     const s=state(d.i),key='march'+d.i
     if(s.helped)helped++
     if(s.taken)taken++
     ops[key]=()=>page(d)
     return btn((completed(s)?'✓ ':log.pick===d.i?'◆ ':'')+d.village,key)
   })
   return helped+' / 8 errands · '+taken+' / 8 rare charms<br>'+rows.join('')
 }
 function speak(d,s,a){
   const ask=['About '+d.name,()=>page(d)]
   if(a.part==='scout'){
     const step=task(d,s)==='scout'
     const [item,qty,price]=[['ward',1,10],['meals',3,13],['fish',5,13],['meals',2,9],['herbs',4,10],['logs',6,14],['ward',2,19],['herbs',3,8]][d.i]
     const cost=price-(s.helped?3:0),goods=qty+' '+item
     const buy=['Buy '+goods+' · '+cost+' Mudmarks',()=>{
       if(!transact(save,-cost,d.village+' · '+goods))return
       a.emote='trade';save[item]+=qty;finish('Bought '+goods)
     },save.gold<cost]
     return talk(d.village+' · '+a.activity,d.scout,[d.tip,teachings[d.i][2],step?'Bring word back to '+d.npc+' when you’re through.':d.clue,save.gold+' Mudmarks · '+(s.helped?'Neighbour price':'Finish the errand for a discount')],[
       ...step?[['Take the clue',()=>finish(advance(d,s))]]:[],buy,ask,leave])
   }
   const speaker=d.role+' · '+a.activity
   if(!s.started)return talk(speaker,d.npc,[d.quest,d.intro,'Reward · 90 Mudmarks, 2 wards and 140 vitality XP',lesson(d,s)],[
     ['Accept and track',()=>{s.started=true;track(d)}],['Accept without tracking',()=>{s.started=true;finish(errandGoal(save,d)[0])}],ask,leave])
   if(s.helped)return talk(speaker,d.npc,[d.ending,lesson(d,s)],[ask,leave])
   if(task(d,s))return talk(speaker,d.npc,[d.intro,errandGoal(save,d)[0]],[['Track errand',()=>track(d)],ask,leave])
   talk(speaker,d.npc,[d.ending,'90 Mudmarks · 2 wards · 140 vitality XP',lesson(d,s)],[
     ['Finish '+d.quest,()=>{
       if(s.helped)return
       s.helped=true;a.emote='teach';save.ward+=2;transact(save,90,d.quest);skills.award('vitality',140)
       finish('Errand complete · '+d.village);hud.reveal('Learned · '+teachings[d.i][0])
     }],leave])
 }
 function door(d,s){
   const button=talk(marches[d.i].name,d.name,[d.clue,
     s.taken?'The vault is clear.':s.fallen&4?'The guardian has fallen. Retrieve the charm.':d.warden+' guards the inner court. Defeat the sentries and solve the two inscriptions in either order.',
     picture(d)+d.relic+' · '+d.gift],[
     ['Descend',async()=>{
       button.disabled=true;button.textContent='Opening…'
       try{
         if(!await local.enter(d,s,()=>button.isConnected&&button.closest('dialog').open))return
         teleport(d.cx,-1);finish('M · Dungeon map    /    E · Interact');hud.reveal(d.name)
       }catch(err){console.error(err);button.disabled=false;button.textContent='Retry passage'}
     }],leave])
 }
 // The pass and lantern keep their survey rewards even during an errand.
 function choices(a){
   const d=districts[a.i],s=state(a.i),what=task(d,s),result=[]
   if(a.j===0)result.push([d.village+' · '+d.quest,()=>page(d)])
   if(what==='lamp'&&a.j===2||what==='pass'&&a.j===1){
     result.push([d[what],()=>{
       if((s.step||0)!==d.quiz)return finish(advance(d,s))
       talk(d.quest,d[what],[d.scout+' said, “'+d.tip+'”'],[...d.options.map((o,n)=>[o,()=>{
         if(n!==d.answer)return finish('Try again · Remember '+d.scout+'’s advice')
         finish(advance(d,s))
       }]),leave])
     }])
   }
   if(a.j===1)result.push(['Enter '+d.name,()=>door(d,s)])
   return result
 }
 function interact(a){
   const {district:i,part,j}=a,d=districts[i],s=state(i)
   if(part==='exit'){
     const shore=coasts[i]
     teleport(...shore.at(1257,163*shore.side));finish('Returned to '+marches[i].name);return
   }
   if(part==='seal'){
     const bit=1<<j
     if(s.lit&bit)return hud.toast(d.wing[j]+' is awake')
     if(!(s.fallen&bit))return hud.toast('Defeat the '+d.wing[j]+' guard')
     talk(d.name,'Inscription · '+d.wing[j],[d.clue],[
       ...d.runes.slice(j*2,j*2+2).map((name,k)=>[name,()=>{
         if(k!==d.keys[j])return finish('The inscription stays dark')
         s.lit=(s.lit||0)|bit
         finish(s.lit===3?'The inner gate opens':'One inscription remains')
       }]),leave])
     return
   }
   if(part==='loot'){
     if(s.taken)return
     if(s.lit!==3||!(s.fallen&4))return hud.toast('Defeat '+d.warden+' first')
     return talk(d.name+' · Rare charm',d.relic,[picture(d)+d.gift+' permanently · View in your travel pack'],[
       ['Claim charm',()=>{
         if(s.taken)return
         s.taken=true;transact(save,110,d.relic)
         finish(d.gift+' · +110 Mudmarks');hud.reveal(d.relic)
       }],leave])
   }
   speak(d,s,a)
 }
 function kill(e){
   const d=districts[e.district],s=state(d.i)
   if(e.dungeon){
     s.fallen=(s.fallen||0)|1<<e.guard;e.dead=Infinity
     if(e.guard===2)hud.reveal(d.relic+' awaits')
   }else if(task(d,s)==='hunt')hud.toast(advance(d,s))
   persist()
 }
 return {...local,journal,interact,kill,choices}
}
