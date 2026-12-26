import {masteryOf,masteryRanks} from './feats.js'
import {cue} from './glyphs.js'
import {goals,tally,progress,tradeXP,toggleGuide} from './fieldwork.js'
import {surfaceLimit} from './biomes.js'
import {transact} from './wallet.js'
import {trails,witness,countMarks} from './pilgrimage.js'
import {vaults} from './depths.js'
import {ranks} from './boss-trials.js'
import {response} from './battlecraft.js'
import {glow} from './scene.js'
import {territories} from './frontier.js'
import {gearCatalog,signature} from './equipment.js'
import {preferences} from './ui.js'
import {sound} from './foley.js'
import {initRoad,inscriptions,routes,notes,recordHunt,minutes,recap} from './roadbook.js'

const regions=['Lantern Mire',...territories.map(a=>a.name)]
const vista=i=>'art/regions/'+regions[i].toLowerCase().replaceAll(' ','-')+'.webp'
const portrait=id=>'<img alt="" src="art/chronicle/'+id+'.webp">'
const total=mask=>mask.toString(2).split('1').length-1
const gift=kind=>kind==='kin'?'Village time · +1 health per second outside combat':'Road time · +4 stamina per second while recovering on foot'
const coords=[[2.5,2.5],[-164,4],[164,-4],[-3,164],[3,-164]]
// Keep enough standing room for the interaction, even if the village moves.
function roadside([x,z],solids,sites,floor){
 for(let radius=0;radius<=6;radius+=.5){
  for(let j=0;j<12;j++){
   const a=j*Math.PI/6,u=x+radius*Math.sin(a),v=z+radius*Math.cos(a)
   if(floor(u,v)<.3||solids.some(o=>Math.hypot(o.x-u,o.z-v)<(o.r||0)+1.6))continue
   if(sites.some(s=>Math.hypot(s.x-u,s.z-v)<3))continue
   return [u,v]
  }
 }
 return [x,z]
}
const shortName=e=>e.id==='razz'?'Razz · Iron Reveler':e.id==='eclipse'?'Razz · Hollow Sun':e.name.split(',')[0]
const tasks=['Speak with Ivo · E','Gather herbs · E','Defeat a foe · T to lock on']
export function createChronicle({save,fresh,model,world,scene,realm,p,persist,hud,fx,floor,combat}){
 const c=initRoad(save,fresh),{sites,enemies}=realm
 if(c.focus==='race')c.focus=null
 // Saga creates the island populations before binding the journal.
 let foes,species
 const dist=a=>Math.hypot(a.x-p.x,a.z-p.z)
 const nearest=list=>list.reduce((a,b)=>!a||dist(b)<dist(a)?b:a,null)
 const dialSites=coords.map((spot,i)=>{
  const [x,z]=roadside(spot,world.solids,sites,floor)
  const hue=territories[i-1]?.color??0x47ffcc
  const dial=model.clone(),orb=glow(hue,1.8,.48)
  // Only the crystal needs a per-region material. Stone and brass stay shared.
  let crystal
  dial.traverse(o=>{
   if(o.material?.name==='Cold starlight'){
    crystal=o.material=o.material.clone()
    crystal.color.setHex(hue)
    crystal.emissive.setHex(hue)
    crystal.emissiveIntensity=1.22
   }
  })
  scene.add(dial)
  dial.position.set(x,floor(x,z)-.07,z)
  orb.position.y=1.91;dial.add(orb)
  const site={type:'dial',label:'Read the star dial',range:3.3,x,z,i,dial,orb,crystal}
  sites.push(site);world.solids.push({x,z,r:.68})
  return site
 })
 const echo=glow(0xffe49b,3.2,.95)
 scene.add(echo)
 const signal=document.createElement('div')
 signal.id='dangerArc'
 signal.hidden=true
 signal.innerHTML='<i></i><span></span>'
 document.getElementById('overlay').append(signal)
 let run,show,btn,close,journal,talk,riposte=0,clock=0
 function pin(focus){
  if(focus!=='race')run=null
  c.focus=focus;save.story.roam=false;persist();close()
 }
 function credit(bit){
  if(c.first&bit)return
  c.first|=bit
  if(c.first===7){
   if(c.focus==='first')c.focus=null
   transact(save,25,'First light');save.ward++
   hud.reveal('First light · 25 Mudmarks & a ward')
  }
  persist()
 }
 function kill(e){
  if(foes.includes(e))c.defeats[e.name]=(c.defeats[e.name]||0)+1
  if(c.focus==='hunt:'+e.name)c.focus=null
  credit(4)
  if(!run)return
  const result=recordHunt(c,run,e.name)
  if(!result)return
  transact(save,result.gold,'Hunting contract')
  hud.reveal((result.record?'New record':'Contract complete')+' · '+minutes(result.seconds)+' · +'+result.gold+' Mudmarks')
  cancel()
 }
 function cancel(){
  run=null
  if(c.focus==='race')c.focus=null
  persist()
 }
 function death(e){
  if(run)cancel()
  c.loss={name:e.name,id:e.id,x:p.x,z:p.z}
  c.focus='echo'
  riposte=0;persist()
  hud.toast(e.name+' · '+(notes[e.id]||'Recover your light where you fell.'))
 }
 function objective(){
  if(typeof c.focus!=='string')return
  if(/^(tide|leaf|friend):/.test(c.focus))return api.tides.objective()
  if(c.focus.startsWith('trail:'))return api.journeys.objective()
  if(c.focus==='echo'&&c.loss){
   const {x,z}=c.loss
   if((x>surfaceLimit)!==(p.x>surfaceLimit))return
   return ['Recover your light',x,z,'Last stand',c.loss.name]
  }
  if(p.x>surfaceLimit)return
  if(c.focus==='koda'||c.focus.startsWith('koda:'))return api.koda.route()
  if(c.focus==='first'){
   if(!c.first&&!save.seals&&!save.story?.heardSage){
    const bell=sites.find(s=>s.type==='court')
    if(bell)return ['Answer Princess Sage · E',bell.x,bell.z,'Prologue','The first bell']
   }
   const n=tasks.findIndex((_,i)=>!(c.first&1<<i))
   const a=n===0?sites.find(s=>s.kind==='guide')
    :n===1?nearest(sites.filter(s=>s.type==='foraging'&&s.bush&&s.ready<=clock))
    :nearest(foes.filter(e=>!e.dead&&e.name==='Mire Widow').map(e=>e.pos))
   if(n>=0&&a)return [tasks[n],a.x,a.z,'Prologue  ·  '+total(c.first)+' / 3','First light']
  }
  if(c.focus==='dial'){
   const a=nearest(dialSites.filter(s=>!(c.dials&1<<s.i)))||dialSites[0]
   return [c.dials===31?'Choose a gift':'Align the star dial',a.x,a.z,'The lost hours  ·  '+total(c.dials)+' / 5',regions[a.i]]
  }
  const race=c.focus==='race'&&run
  const name=race?routes[run.index][3][run.step]:c.focus.slice(5)
  const matches=foes.filter(e=>e.name===name)
  const living=matches.filter(e=>!e.dead)
  const e=nearest(living.map(e=>e.pos))||nearest(matches)
  if(!e)return
  const label=living.length?name:name+' · '+Math.ceil(Math.min(...matches.map(a=>a.dead)))+'s'
  return [label,e.x,e.z,race?'Contract  ·  '+minutes(Math.ceil(routes[run.index][1]-run.elapsed)):'Bestiary',race?routes[run.index][0]+' · '+run.step+'/'+routes[run.index][3].length:'Field study']
 }
 function tick(dt){
  if(run&&(run.elapsed+=dt)>=routes[run.index][1]){cancel();hud.toast('Time expired · Retry from Journal → Contracts')}
  if(!c.loss){echo.visible=false;return}
  echo.visible=!!c.loss&&dist(c.loss)<52
  if(echo.visible){
   const {x,z}=c.loss
   echo.position.set(x,floor(x,z)+1.1,z)
   if(dist(c.loss)<2.6&&Math.abs(p.y-echo.position.y)<3){
    c.loss=null
    if(c.focus==='echo')c.focus=null
    echo.visible=false
    persist();hud.toast('Light reclaimed · 3 seconds of protection')
    if(!preferences.motion)fx.emit(p,0xffde94,1.8,18)
    return true
   }
  }
 }
 function survey(t,yaw){
  clock=t
  for(const s of dialSites){
   s.dial.visible=dist(s)<(preferences.low?38:68)
   if(!s.dial.visible)continue
   const found=c.dials&1<<s.i
   if(found&&!s.aligned){
    s.aligned=true;s.label='Read recovered letter'
    s.orb.material.color.setHex(0xffc256)
    if(s.crystal){
     s.crystal.color.setHex(0xffc256)
     s.crystal.emissive.setHex(0xffb431)
     s.crystal.emissiveIntensity=.64
    }
   }
   s.dial.rotation.y=found||preferences.motion?.4:.4+.55*Math.sin(t*.63)
   s.orb.material.opacity=found?.18:preferences.motion?.6:.56+.21*Math.sin(t*3)
  }
  let threat
  for(const e of enemies)if(e.wind>0&&!e.dead&&(!threat||e.wind<threat.wind)&&combat.threatened(e,p))threat=e
  signal.hidden=!threat&&riposte<=t
  if(signal.hidden)return
  signal.classList.toggle('reveler',threat?.seal===4||threat?.boss===4)
  signal.classList.toggle('counter',!threat)
  if(threat){
   signal.style.setProperty('--angle',Math.atan2(threat.pos.x-p.x,p.z-threat.pos.z)-yaw+'rad')
   signal.style.setProperty('--left',100*threat.wind/threat.duration+'%')
  }
  const remaining=threat?threat.wind/((threat.trial?.tempo||1)*(threat.frozen>t?.46:1)):0
  signal.classList.toggle('urgent',!!threat&&remaining<=.16)
  signal.lastChild.textContent=threat?response(threat.attack).replace(/· (Space|F)$/,(_,key)=>'· '+cue(key)):'Counter · '+(riposte-t).toFixed(1)+'s'
 }
 function align(i,error=false){
  const [title,riddle,answer,line]=inscriptions[i]
  if(c.dials&1<<i){
   if(c.dials===31&&!c.gift)return ending()
   return talk('The lost hours · '+regions[i],title,[line],[[c.gift?'Read the record':'Track next dial',()=>c.gift?pages('hours'):pin('dial')],['Leave',close]])
  }
  talk('Star dial · '+regions[i],title,[riddle,...error?['The hands slip back. Try another direction.']:[]],
   ['North','East','South','West'].map(d=>[d,()=>{
    if(d!==answer)return align(i,true)
    c.dials|=1<<i;transact(save,12,'Memory dial');persist();sound('take')
    talk('Memory '+total(c.dials)+' of 5 · +12 Mudmarks',title,[line],[[c.dials===31?'Turn back the wheel':'Track next dial',()=>c.dials===31?ending():pin('dial')],['Leave',close]])
   }]))
 }
 function ending(){
  const choose=kind=>{
   c.gift=kind
   if(c.focus==='dial')c.focus=null
   persist();close();sound('take');hud.reveal(gift(kind))
  }
  talk('The lost hours · Final choice','One more minute',['A boy and an old man lean over the glass together. “Where would you spend it?” the boy asks.','This blessing is permanent.'],['kin','road'].map(k=>[gift(k),()=>choose(k)]))
 }
 const tabs={quests:'Quests',tides:'Undertow',koda:'Koda',fieldwork:'Fieldwork',first:'First light',trails:'Trails',hours:'Lost hours',beasts:'Bestiary',trials:'Echo trials',races:'Contracts',letters:'Chronicle'}
 // Ask the real attack planner, so the notes can never disagree with a fight.
 function attacksOf(e){
  const seen=new Set(),target={x:e.pos.x+3,y:e.pos.y,z:e.pos.z+3}
  for(const phase of e.boss?[1,2,3,4]:e.seal?[1,2]:[1])for(let turn=0;turn<5;turn++)seen.add(combat.plan({...e,phase,turn,beat:1},target).name)
  return [...seen].filter(Boolean).slice(0,7)
 }
 function nav(tab,ops){
  return '<div class="roadTabs">'+Object.entries(tabs).map(([id,label])=>{
   ops[id]=()=>id==='quests'?journal():pages(id)
   return '<button data-act="'+id+'" aria-pressed="'+(id===tab)+'">'+label+'</button>'
  }).join('')+'</div>'
 }
 function pages(tab,index=0){
  if(tab==='tides')return api.tides.page()
  if(tab==='koda')return api.koda.page()
  const ops={unpin:()=>pin(null),echo:()=>pin('echo')}
  const header='<div class="eyebrow">The borrowed sun</div><h2>'+tabs[tab]+'</h2>'+nav(tab,ops)
  let body='',panel='',list='',region=0,img='',title='',tag='',footer=''
  const option=(name,i,detail)=>{
   ops['item'+i]=()=>pages(tab,i)
   return '<button data-act="item'+i+'" aria-pressed="'+(index===i)+'">'+name+'<small>'+detail+'</small></button>'
  }
  if(tab==='fieldwork'){
   tag='Repeatable · Active throughout the story'
   title='Beyond the quest trail'
   panel='Follow the gold marker or wander at will. Your skills, gear and quest progress travel with you.'
   const card=(key,name,reward,detail)=>{
    const count=tally(save,key),goal=goals[key]
    return `<section><div class="eyebrow">${name} · ${progress(save,key)}</div>
     <progress aria-label="${name}" max="${goal}" value="${count%goal}"></progress>
     <b>${reward}</b><p>${detail}</p><small>Completed ${Math.floor(count/goal)} times</small></section>`
   }
   body='<div class="fieldGoals">'+
     card('hunts','Hunts','Bonus gear','Defeat '+goals.hunts+' regular enemies. The last enemy drops an extra piece from its gear set. Bosses and echo trials have separate rewards.')+
     card('trades','Trades','+'+tradeXP+' skill XP','Finish '+goals.trades+' tasks in any mix of fishing, woodcutting, foraging, cooking, construction or taming. The last skill earns the bonus.')+'</div>'
   ops.follow=()=>{toggleGuide(save);persist();close()}
   footer=btn(save.story.roam?'Resume quest':'Explore','follow')
  }else if(tab==='trails'){
   const complete=trails.filter((_,i)=>witness(save,i).done).length
   list=trails.map((d,i)=>{
     const s=witness(save,i)
     return option(d.name,i,s.done?'✓ Passage open':s.solved?'Return to '+d.voice:s.marks===7?d.hall:s.started?countMarks(s.marks)+' / 3 traces':s.seen?countMarks(s.seen)+' / 3 mapped':vaults[i].village)
   }).join('')+option('The four witnesses',4,save.legacy?'✓ Remembered':complete+' / 4 stories')
   if(index===4){
     title='A place at the table';img=portrait('t_dabney');tag='Lantern Mire · '+complete+' / 4'
     panel=save.legacy?(save.legacy==='roads'?'The names line the road. Sprinting costs 25% less stamina.':'There is a place for everyone at the table. Meals restore 15 additional HP.'):'Four villages kept a secret from the king. Bring their accounts to Ivo, the ferryman in Lantern Mire.'
     body=trails.map((d,i)=>'<p class="trailLine">'+(witness(save,i).done?'✦':'◇')+' '+d.voice+' · '+d.name+'</p>').join('')
     footer=btn(save.legacy?'Remembered':'Find Ivo','follow',!api.journeys.ready())
   }else{
     const d=trails[index],s=witness(save,index)
     region=index+1;title=d.name;tag=regions[region]+' · '+d.voice
     img=portrait(d.face)
     panel=s.done?d.ending:s.solved?'Take the record back to '+d.voice+' in '+vaults[index].village+'.':s.marks===7?'Follow the '+vaults[index].wing[index%2]+' aisle in '+vaults[index].name+'. Awaken the shrine to unseal the side chamber.':s.started?d.task:'“'+d.plea+'”'
     const step=s.done?'Passage · '+d.labels[0]+' ↔ '+d.hall:api.journeys.goal(index)?.[0]||'Leave the island hall'
     body='<div class="trailNotes" style="--ink:'+territories[index].css+'">'+d.labels.map((name,j)=>'<p class="trailLine">'+(s.marks&1<<j?'✦ '+d.scraps[j]:(s.seen&1<<j?'◆ ':'◇ ')+name)+'</p>').join('')+
       '<p class="trailLine">'+(s.solved?'✦ ':'◇ ')+d.hall+' · '+vaults[index].name+'</p></div><p class="quarry">'+step+'</p>'
     footer=btn(s.done?'Reward claimed':'Track · 85 Mudmarks + 150 '+d.trade+' XP','follow',s.done)
   }
   ops.follow=()=>pin('trail:'+index)
  }else if(tab==='first'){
   img=portrait('t_dabney');title='A seat in the boat';tag='Lantern Mire  ·  '+total(c.first)+' / 3'
   panel='“Take a handful of marsh herbs for the crossing,” Ivo says. “And do something about those teeth by the north road.”'
   body=tasks.map((label,i)=>'<p>'+(c.first&1<<i?'✓  ':'◇  ')+label+' · '+['Follow the gold compass mark to the ferry.','Tap E again in the gold band for a better harvest.','Use 1 to strike. Roll with F just before impact, then counter within 3 seconds for 50% more damage.'][i]+'</p>').join('')
   footer=btn(c.first===7?'Claimed · 25 Mudmarks & a ward':'Track · 25 Mudmarks & a ward','follow',c.first===7)
   ops.follow=()=>pin('first')
  }else if(tab==='hours'){
   list=inscriptions.map(([name],i)=>option(regions[i],i,c.dials&1<<i?name:'Unaligned')).join('')
   region=index;title=inscriptions[index][0];tag=total(c.dials)+' / 5  ·  The clockmaker’s letters'
   panel=c.dials&1<<index?inscriptions[index][3]:'Seek the brass star dial on the village road. Set its hands by the inscription to recover a minute of stolen sunlight.'
   body='<p>'+(c.gift?gift(c.gift):'Each dial grants 12 Mudmarks. Align all five to choose a permanent blessing.')+'</p>'
   ops.follow=()=>c.dials===31?ending():pin('dial')
   if(!c.gift)footer=btn(c.dials===31?'Choose blessing':'Track nearest dial','follow')
  }else if(tab==='beasts'){
   const count=e=>c.defeats[e.name]||((e.seal&save.seals)||(e.boss&&save.bosses&1<<(e.boss-1))?1:0)
   list=species.map((e,i)=>option(shortName(e),i,count(e)?count(e)+' slain':'Unstudied')).join('')
   const rankOf=masteryOf(save,species[index]),e=species[index],item=gearCatalog[signature(e)]
   const family=foes.filter(f=>f.name===e.name)
   const health=family.map(f=>f.max)
   const low=Math.min(...health),high=Math.max(...health)
   const quarry=nearest(family.filter(f=>!f.dead).map(f=>f.pos))
   img=portrait(e.id==='eclipse'?'razz-core':e.id);title=e.name;tag=(e.boss?'Sovereign':e.seal?'Guardian':'Field notes')+' · '+species.filter(count).length+' / '+species.length+' studied'
   panel=notes[e.id]
   if(e.boss||e.seal)body='<p class="quarry">Alternate attacks, parry or dodge late to break guard. Call your dragon with L between two hits for a Twin strike.</p>'
   const yieldText=item?'Signature drop · '+item.name:low>=180?'14 Mudmarks · Elite loot':high>=180?'6–14 Mudmarks · Field & elite loot':'6 Mudmarks · Field loot'
   body+='<div class="beastFacts"><b>'+(low===high?low:low+'–'+high)+' HP</b> · '+yieldText+'</div>'
   body+='<div class="beastFacts mastery"><b>'+rankOf.name+'</b> · '+(rankOf.rank?'+'+Math.round(rankOf.bonus*100)+'% damage to this foe':'Defeat it to study it')+
     (rankOf.next?'<progress max="'+rankOf.next+'" value="'+rankOf.count+'" aria-label="Mastery"></progress>'+rankOf.count+' / '+rankOf.next+' to '+masteryRanks[rankOf.rank].name+' · +'+Math.round(masteryRanks[rankOf.rank].bonus*100)+'%':' · Mastery complete')+'</div>'
   body+='<p class="quarry">'+(rankOf.rank?'Attacks · '+attacksOf(e).join(' · '):'Attacks are recorded once studied.')+'</p>'
   if(quarry&&p.x<surfaceLimit)body+='<p class="quarry">Nearest sighting · '+Math.round(dist(quarry))+' m</p>'
   const gone=!!((e.seal||e.boss)&&count(e))
   const echo=gone||e.trial
   footer=btn(e.trial?'Trial options':gone?'Challenge echo':'Track '+title.split(',')[0],'follow')
   if(echo)body+='<p class="quarry">Echo trials · Bronze / Silver / Gold · Stay within 34 m.</p>'
   ops.follow=()=>echo?api.trials.offer(e,talk,close):pin('hunt:'+e.name)
   region=e.boss||e.element||0
  }else if(tab==='trials'){
   const listBosses=species.filter(e=>e.boss||e.seal)
   list=listBosses.map((e,i)=>{
    const rank=save.trials[e.id]?.length||0
    return option(shortName(e),i,e.trial?'In progress':rank?ranks[rank-1].name+' cleared':e.dead===Infinity?'Challenge ready':'Undefeated')
   }).join('')
   const e=listBosses[index],row=save.trials[e.id]||[]
   const unlocked=e.dead===Infinity||e.trial
   region=e.boss||0;tag=regions[region]+' · '+row.length+' / 3 ranks'
   title=shortName(e)
   img=portrait(e.id==='eclipse'?'razz-core':e.id)
   panel=unlocked?'Return to the arena. Each rank pays once.':'Defeat this foe in the world to unlock its echo.'
   body='<div class="echoRanks">'+ranks.map(({name,prize},i)=>{
    const best=row[i]
    return '<div class="tier'+i+'"><b>'+name+'</b><span>'+(best?(best.ms/1000).toFixed(2)+' s':!unlocked||i>row.length?'Locked':'+'+prize+' Mudmarks')+'</span><small>'+(best?(best.clean?'◆ Flawless':best.wins+' won'):'')+'</small></div>'
   }).join('')+'</div><p class="quarry">Stay within 34 m. Defeat or retirement returns you to your starting point. A flawless win requires taking no health damage.</p>'
   footer=btn(api.trials.active?'Trial options':unlocked?'Choose rank':'Track in world','follow')
   ops.follow=()=>api.trials.active||unlocked?api.trials.offer(e,talk,close):pin('hunt:'+e.name)
  }else if(tab==='races'){
   list=routes.map(([name],i)=>option(name,i,c.times[i]?'Best · '+minutes(c.times[i])+(c.clean&1<<i?' · Flawless':''):'Unranked')).join('')
   const [name,limit,gold,order]=routes[index]
   title=name;region=index<5?index:0;tag=minutes(limit)+' limit  ·  '+gold+' Mudmarks'
   panel=order.map((target,j)=>'<span class="huntStep '+(run?.index===index&&run.step>j?'cleared':'')+'">'+(j+1)+'  '+target+'</span>').join(' ')
   img=portrait(foes.find(e=>e.name===order[0]).id)
   body='<p>Hunt in order for '+gold+' Mudmarks. Finish unhurt for '+(gold+Math.ceil(gold/2))+' Mudmarks.</p><p class="quarry">Menus pause the clock. Defeat, leaving the game or switching objectives ends the contract.</p>'
   if(run)body+='<p>Active · '+routes[run.index][0]+' · '+run.step+' slain · '+minutes(run.elapsed)+'</p>'
   footer=btn(run?'Abandon contract':'Accept contract','follow',!run&&(p.x>surfaceLimit||api.trials.active))
   ops.follow=()=>{if(run){cancel();return pages(tab,index)}run={index,elapsed:0,step:0,clean:true};pin('race')}
  }else{
   title='Letters from home';tag=save.story.ending?'Epilogue':'Your story so far'
   panel='The people you meet remember the choices you make.'
   body=recap(save).map(([name,text])=>'<p><strong>'+name+'</strong>  ·  '+text+'</p>').join('')
   if(save.runners?.total)body+='<p><strong>Reed runners</strong> · '+save.runners.total+' befriended or freed. Check the marshes after each midnight.</p>'
   if(c.loss){
    body='<p>Last stand · '+(enemies.find(e=>e.name===c.loss.name)?.name||'Beyond the village')+'<br>'+(notes[c.loss.id]||'')+' Return to the light to gain three seconds of protection.</p>'+body
    footer=btn('Track last stand','echo')
   }
  }
  if(c.focus&&tab!=='fieldwork'&&tab!=='trials'&&!(tab==='races'&&run))footer+=' '+btn('Resume campaign','unpin')
  show(header+'<div class="roadLeaf">'+(list?'<div class="roadIndex">'+list+'</div>':'')+'<div class="roadText" style="--land:url('+vista(region)+')">'+img+'<div class="eyebrow">'+tag+'</div><h3>'+title+'</h3><p>'+panel+'</p>'+body+'<footer>'+footer+'</footer></div></div>',ops)
 }
 const api={nav,align,credit,tick,kill,death,survey,objective,bind(api){
    foes=enemies.filter(e=>!e.dungeon&&!e.captain&&notes[e.id])
    species=[...new Map(foes.map(e=>[e.name,e])).values()]
    ;({show,btn,close,journal,talk}=api)
  },
  clear(){if(run)cancel();c.focus=null},
  hit(){if(run)run.clean=false},
  prime(t){riposte=t+3},
  counter(t){if(t>=riposte)return false;riposte=0;return true},
  reset(){riposte=0}
 }
 return api
}
