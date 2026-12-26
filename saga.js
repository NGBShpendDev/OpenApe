import {dialogueLens} from './undertow-camera.js'
import {createUndertow} from './undertow-ui.js'
import {people} from './undertow-tales.js'
import {mudwater} from './mudwater.js'
import {surfaceLimit} from './biomes.js'
import {marchStory} from './march-story.js'
import {driftRoutes} from './wilds/explore.js'
import {highRoad} from './high-road.js'
import {passages} from './outlands.js'
import {income,marks} from './wallet.js'
import {crossings} from './crossing.js'
import {portStory} from './port-story.js'
import {createCoast} from './coast.js'
import {chartTitle} from './shoals.js'
import {createFerry,entry} from './ferry.js'
import {createJourneys} from './wayfarer.js'
import {vaultStory} from './vault-story.js'
import {vaults,discovery,depthIndex,vaultGoal,chosenVault} from './depths.js'
import {bookNav} from './ui.js'
import {wrecks,territories,pageNames,bells,melody,objective,finished,tracking,checkpoints} from './frontier.js'
import {sound} from './foley.js'

const chapters=[
 ['The princess in the belfry','Razz, the robot ape who once led the lantern parade, has imprisoned Princess Sage. Break the seals held by the Rootbound and Mother Silt. Defeat Razz and meet Sage at the northern throne.'],
 ['Rook  ·  Bellfounder','The foundry bell rang once for every boat that reached the far bank. Rook can still hear his daughter counting the strokes. Mend its wheel with three cypress logs, or take its iron pin from a Cinder Knight.'],
 ['Siv  ·  Keeper of names','The ice has swallowed a whole fishing village. Its three bells remember the way home. First the shell beneath the waves, then the reed on the bank, last the wing above the water.'],
 ['Pip  ·  Lamplighter','Pip’s brother followed a lantern into the bloom. Defeat a Blight Oracle and take its spark to the empty cradle. Decide whose path the last light should guide.'],
 ['Sir Fen  ·  The last watch','Mordane was the first ape to wear the crown. He cut a piece from the sun for every village he swore to protect. Razz has wired his core to that stolen light. Bring the crown and three embers to break his shield, then gather the village voices at the altar.'],
 ['A king’s work','The crown calls out five returning predators in turn. Each bounty grants a ward, a meal and experience. A full circuit trains every trade and earns two more meals.'],
 ['Ivo  ·  Ferryman','Four skiffs left the mire when the sun went out. None returned. Find their logbooks at the four outlying camps in any order, then take the pages to Ivo in Lantern Mire. Look for a tall gold signal over each wreck.'],
 ['Village lore','Ask the people living near the four bell passages about their ruins. Find each hidden entrance, awaken both shrines and defeat its warden. Every relic grants a permanent blessing.'],
 ['Nera  ·  The untold crossing','Ivo reported four boats to the king. A fifth set out without a bell. Follow the brass lamps beyond the villages, decipher their signals and face the collectors who tried to silence them.'],
 ['Maia  ·  Royal chartmaker','Ivo’s sister erased eight islands from the king’s maps. Follow the sandbars beyond the old shores in any order. Recover the mirrors, kindle the high beacons and choose who will see her chart.'],
 ['Eight island guilds','Read the logs by the coastal towers to unlock passage. Meet the villagers or venture straight into the halls. Each relic grants a permanent blessing.'],
 ['Beyond the beacons','Meet the keepers at the eight orreries. Follow their errands or explore the passes independently. Defeat each guardian to earn a permanent charm.']
]
const speeches=[
 ['I made the bell that called our boats home. Then Vulkran melted its wheel. I have one boat left to count.','Build a new wheel with three logs, or win an iron pin from a Cinder Knight. The bell stands forty metres west of me.'],
 ['Our village sank singing. The children knew which sound came first, even before they knew their names.','At the east chimes, start under the water with a shell. Climb to a reed. Finish with a wing.'],
 ['A light took my brother into the trees. Every night I see it come back, alone.','Bring an Oracle’s spark to the empty cradle, south of here. You can guide him home or give the glade its dawn.'],
 ['I carried Mordane’s shield. When its shadow reached the last house, I was still calling him my king.','Razz is using my old king’s sun to build another body. Bring the crown and the three embers. You will need all three villages behind you to change the sun.']
]
const farewells=[
 'One last boat has come in. My little girl stood at the bow, counting. Take our voice to the last watch.',
 'The ice cracked when the last note faded. The names came up as bubbles. I remembered my own.',
 'Listen. You can hear footsteps on the old boardwalk again. Tell Razz we are still here.'
]
const rewards=['+12% spell damage','+12% maximum health','+18% mount speed','A new dawn']
export function createSaga({hero,dragon,floor,prepare,buddy,kodaSite,bearing,renderer,camera,court,chronicle,world,save,p,skills,persist,hud,canTravel,teleport,scene,realm,kit,fx}){
 const storySites=realm.sites.filter(a=>a.type==="story")
 const s=save.story??={}
 save.bosses??=0
 s.chimes??=0;s.met??=0;s.complete??=0
 const box=document.createElement('dialog')
 box.id='saga';box.setAttribute('aria-label','Mudtopia journal')
 document.body.append(box)
 const lens=dialogueLens({box,realm,scene,camera,p,hero,dragon})

 function close(){if(box.open)box.close()}
 function show(html,handlers){
   if(!html.startsWith('<article>'))lens.begin(null)
   box.innerHTML='<button id="saga-close" aria-label="Close">×</button>'+html
   box.querySelector('#saga-close').onclick=close
   for(const btn of box.querySelectorAll('[data-act]'))btn.onclick=()=>handlers[btn.dataset.act]?.()
   if(box.querySelector('.roadTabs'))bookNav(box,'KeyJ')
   box.scrollTop=0
   box.querySelector('.roadIndex [aria-pressed=true]')?.scrollIntoView({block:'nearest'})
   box.onkeydown=e=>{
    if(!box.querySelector('article')||!/^Digit[1-9]$/.test(e.code)||e.repeat)return
    e.stopPropagation();e.preventDefault()
    box.querySelectorAll('article footer button')[Number(e.code.slice(-1))-1]?.click()
   }
   if(!box.open)box.showModal()
   if(box.querySelector('article'))box.querySelector('footer button:enabled')?.focus({preventScroll:true})
 }
 const btn=(name,id,off=false)=>'<button class="saga-choice" data-act="'+id+'" '+(off?'disabled':'')+'>'+name+'</button>'
 function talk(speaker,title,lines,choices,face,person){
  if(title==='The borrowed sun'&&speaker.includes('Ferryman'))tides.append('Ivo',lines,choices)
  const buttons=choices.map(([label,,off],i)=>btn(label,i,off)).join('')
  const actor=person?'t_'+people[person][0]:territories.find(r=>r.npc===title)?.model||(/Ivo|Ferryman/.test(speaker)?'t_dabney':null)
  const portrait=face!=null?'<aside><img src="art/islanders/face'+face+'.webp" alt=""></aside>':actor?'<aside><img src="art/chronicle/'+actor+'.webp" alt=""></aside>':''
  show('<article>'+portrait+'<div class="eyebrow">'+speaker+'</div><h2>'+title+'</h2>'+lines.map(a=>'<p>'+a+'</p>').join('')+'<footer>'+buttons+'</footer></article>',choices.map(a=>a[1]))
  lens.begin(person||(people[title]?title:/Ferryman/.test(speaker)?'Ivo':null),lines[0])
  return box.querySelector('article footer button')
 }
 function finish(msg){persist();sound('take');close();hud.toast(msg)}
 function setTrack(i){chronicle.clear();s.roam=false;s.track=i;persist();close();hud.toast('Tracking · '+pageNames[i])}
 function unlocked(i){return !i||!!(s.met&(1<<(i-1)))}
 function bind(i){
   const [,x,z]=checkpoints[i]
   save.spawn=i?[x-territories[i-1].x*4,z-territories[i-1].z*4]:[0,12]
 }
 function travel(i){
   if(!unlocked(i))return
   if(!canTravel()){box.querySelector('.passage p').textContent='Land, dismount and leave combat before travelling.';return}
   bind(i);teleport(...save.spawn);persist();close();sound('roll');hud.reveal(checkpoints[i][0])
 }
 function journal(i=tracking(save)){

   const active=s.roam||save.chronicle.focus?-1:tracking(save)
   const ops={track:()=>setTrack(i),river:()=>tides.page()}
   const links=pageNames.map((name,n)=>{
     ops['q'+n]=()=>journal(n)
     return '<button data-act="q'+n+'" aria-pressed="'+(n===i)+'"><b>'+(finished(save,n)?'✓':n===active?'◆':'◇')+'</b>'+name+'</button>'
   }).join('')
   const ways=checkpoints.map(([name],j)=>{
     ops['w'+j]=()=>travel(j)
     return btn((unlocked(j)?'✧ ':'◇ ')+name,'w'+j,!unlocked(j))
   }).join('')
   const done=finished(save,i),[a,x,z]=objective(save,i),r=territories[i-1]
   let progress=done?'Completed':a+' · '+Math.round(Math.hypot(x-p.x,z-p.z))+' m'
   if(p.x>surfaceLimit&&!done&&i!==7)progress=a+' · Surface'
   let hint=i===0?'Sage’s bell · Restores health during both battles with Razz.':i===5?'Hunts completed · '+save.hunt:'Reward · '+rewards[i-1]
   if(i===7){
     const inside=depthIndex(p.x)
     if(inside>=0&&inside<4)progress=vaultGoal(save,inside)[0]
     hint=vaults.map((d,j)=>{
       const entry=discovery(save,j)
       ops['v'+j]=()=>{s.vault=j;setTrack(7)}
       return btn((entry.taken?'✓ ':chosenVault(save)===j?'◆ ':'')+(entry.known?d.name:d.village),'v'+j,entry.taken)
     }).join('')+'<br>'+vaults.filter((_,j)=>discovery(save,j).taken).length+' / 4 relics'
   }
   if(i===6)hint='Reward · Sun moth (+3 mana per second)   /   Logbooks · '+wrecks.filter((_,n)=>s.pages&(1<<n)).length+' of 4'
   if(i===1&&!done)hint+='  /  '+(s.kiln?'Bell restored':s.pin?'Iron pin acquired':save.logs+' of 3 logs')
   if(i===2&&!done)hint+='  /  '+s.chimes+' of 3 chimes'
   if(i===3&&s.light)hint+='  /  '+(s.light==='home'?'The homeward path':'Light for the glade')
   if(i===4){
    if((save.bosses&8)&&(s.complete&7)!==7)progress='Return to the three keepers to earn their voices'
    hint=done?(s.ending==='share'?'The shared dawn':'Sovereign of the sun'):'Embers · '+[1,2,4].filter(bit=>save.bosses&bit).length+' / 3     ·     Voices · '+[1,2,4].filter(bit=>s.complete&bit).length+' / 3'
   }
   if(i>=0&&i<=4)hint+=' · '+marks(income[i===0?'crown':r.id])
   if(i===9)hint=coast.journal(ops,btn)
   if(i===11){
     hint=uplands.journal(ops,btn)
     const inside=depthIndex(p.x)
     if(inside>=12)progress=vaultGoal(save,inside)[0]
   }
   if(i===10){
     hint=guilds.journal(ops,btn)
     const inside=depthIndex(p.x)
     if(inside>=4&&inside<12)progress=vaultGoal(save,inside)[0]
   }
   const ferryPage=i===8?entry(save):null
   let memories=''
   if(i===0||i===4){
     ops.court=()=>{close();court.open()}
     memories=' '+btn('Sage’s memories','court')+' '+btn('The Uncounted · New chapters','river')
   }
   if(ferryPage){
     hint=ferryPage[1]
     const count=save.ferry?.run?crossings.length:save.ferry?.leg||0
     if(count){
       const read=n=>{
         const d=crossings[n],options=[]
         if(n>0)options.push(['Previous',()=>read(n-1)])
         if(n+1<count)options.push(['Next',()=>read(n+1)])
         options.push(['Journal',()=>journal(8)])
         talk('Nera · Memory '+(n+1)+' of '+count,d.name,[d.memory],options)
       }
       ops.memories=()=>read(0)
       memories=' '+btn('Read memories · '+count,'memories')
     }
   }
   const preview=!done&&p.x<=surfaceLimit&&Number.isFinite(x)&&Number.isFinite(z)
   if(preview)ops.preview=()=>{
     close()
     hud.open('KeyM',null,{goal:[a,x,z],back:()=>journal(i)})
   }
   const vista=(ferryPage?.[0]||r?.name||'Lantern Mire').toLowerCase().replaceAll(' ','-')
   show('<div class="eyebrow">The borrowed sun</div><h2>Quest journal</h2>'+chronicle.nav('quests',ops)+'<div class="chapters"><nav>'+links+
     '</nav><section style="--vista:url(art/regions/'+vista+'.webp);--accent:'+(r?.css||'#f4dba2')+'"><small>'+chapters[i][0]+'</small><h3>'+pageNames[i]+'</h3><p>'+chapters[i][1]+'</p><strong>'+progress+'</strong><p class="reward">'+hint+'</p>'+
     (done?'':btn(i===active?'Tracking':i===5&&!save.crowned?'Claim the crown first':'Track this quest','track',i===active||(i===5&&!save.crowned)))+(preview?' '+btn('Show on map','preview'):'')+memories+
     '</section></div><div class="passage"><div class="eyebrow">Bell passages</div><p>Meet a keeper to unlock travel. Travelling sets your return point.</p><footer>'+ways+'</footer></div>',ops)
 }
 function keeper(n){
   const i=n+1,r=territories[n],bit=1<<n,first=!(s.met&bit)
   s.met|=bit
   if(first&&!finished(save,i)&&!/^(tide|leaf|friend):/.test(save.chronicle.focus))s.track=i
   persist()
   const ready=n===0?s.kiln:n===1?s.chimes===3:n===2?s.light:false
   if(ready&&(save.bosses&bit)&&!finished(save,i)){
     talk(r.name,r.npc,[n===2&&s.light==='glade'?'The glade has its children back. I put my brother’s name on the first new tree.':farewells[n],'Village blessing · '+rewards[n]],[['Accept the blessing',()=>{
      s.complete|=bit;s.track=null
      save.ward+=2;skills.award(['construction','fishing','foraging'][n],140)
      finish(r.name+' · '+rewards[n]+' · 2 wards')
     }]])
     return
   }
   const lines=finished(save,i)?['We still ring the bell each sunset. You are always welcome here.']:[...speeches[n]]
   if(first)lines.push('Bell passage unlocked · '+r.name)
   if(!first&&!finished(save,i))lines.push('Next · '+objective(save,i)[0])
   const actions=[['Rest here on return',()=>{bind(i);finish('Return point · '+r.name)}],['Bell passages',()=>journal(i)]]
   if(!finished(save,i))actions.unshift(['Follow this lead',()=>setTrack(i)])
   tides.append(r.npc,lines,actions)
   talk(r.name,r.npc,lines,actions)
 }
 const coast=createCoast({setTrack,world,realm,scene,p,save,hud,talk,finish,close,persist,teleport,canTravel,skills,fx})
 const ferry=createFerry({save,realm,scene,p,kit,skills,hud,talk,close,finish,persist,fx})
 chronicle.koda=mudwater({save,buddy,sites:realm.sites,site:kodaSite,p,show,close,btn,persist,hud,fx,chronicle})
 const journeys=chronicle.journeys=createJourneys({save,p,sites:realm.sites,chronicle,talk,finish,close,teleport,hud,skills,fx,persist,canTravel,bearing})
 const tides=chronicle.tides=createUndertow({save,p,realm,scene,world,floor,hud,skills,persist,chronicle,show,close,talk,btn,court,journal,canTravel})
 const explore=vaultStory({relations:tides.append,journeys,save,skills,hud,teleport,persist,talk,close,finish})
 const guilds=portStory({renderer,camera,save,setTrack,realm,scene,world,coast,skills,hud,p,talk,finish,close,teleport,persist})
 const uplands=marchStory({warmActors:prepare,renderer,camera,save,setTrack,realm,scene,world,coast,skills,hud,p,talk,finish,close,teleport,persist})
 const drifts=driftRoutes({scene,world,realm,p,save,skills,talk,finish,close,teleport,hud,persist,canTravel,fx})
 const road=highRoad({uplands,scene,world,realm,coast,p,save,talk,finish,close,hud,persist})
 hud.travel(index=>{
   const destination=passages(save)[index]
   if(!destination||p.x>surfaceLimit||!canTravel()||realm.estate.keep.above||realm.estate.keep.moving||save.chronicle.focus==='race')return false
   save.spawn=destination.landing
   teleport(...save.spawn);persist();sound('roll');hud.reveal(destination.name)
   return true
 })
 function interact(a){
   if(a.kind==='folio')return tides.read(a)
   if(a.kind==='drift')return drifts.interact(a)
   if(a.kind==='koda')return chronicle.koda.page()
   if(a.kind==='march')return uplands.interact(a)
   if(a.kind==='waystone')return road.interact(a)
   if(a.kind==='port')return guilds.interact(a)
   if(a.kind==='coast')return coast.interact(a)
   if(a.kind==='ferry')return ferry.interact(a)
   if(journeys.interact(a)||explore(a))return
   if(a.kind==='wreck'){
     const bit=1<<a.number,[name,,,entry]=wrecks[a.number]
     const take=()=>{
       chronicle.clear();s.pages=(s.pages||0)|bit;s.track=6;save.meals+=2
       skills.award('foraging',65);finish('Logbook recovered · 2 meals')
     }
     return talk('The Missing Fleet · Ship’s log',name,[entry],s.pages&bit?[['Close',close]]:[['Take the logbook',take],['Leave',close]])
   }
   if(a.kind==='guide'){
     if(journeys.ready()&&save.chronicle.focus==='trail:4')return journeys.finale()
     const homecoming=save.coast.guardian&&!save.coast.ending
     if(s.track===9&&homecoming)return coast.guide()
     const chart=[chartTitle,homecoming?coast.guide:()=>journal(9)]
     if(s.track===8&&!save.ferry||save.ferry?.stage==='return')return ferry.guide()
     const voyage=['The Fifth Ferry',ferry.guide]
     if(s.pages===15&&!s.moth){
       return talk('The Missing Fleet · Ivo','All accounted for',[
         'I kept a place on the ferry for every missing soul. They walked back years ago, didn’t they? And here I am, still setting out their cups.',
         'Something moves between the pages. A pair of golden wings unfolds. The sun moth will follow you and restore an extra 3 mana each second.'
       ],[['Welcome the sun moth',()=>{s.moth=true;s.track=null;finish('Sun moth befriended · +3 mana per second')}],voyage,chart,['Later',close]])
     }
     talk('Lantern Mire · Ferryman','The borrowed sun',[
      'The old king borrowed daylight from four villages and hammered it into a crown. He promised us a sun that would never set. He kept the sun.',
      save.dragon?.bond>=100?'I know those wings. I saw their shadow on the water the night the king stole the sun. Now you two can chase him all the way to the throne.':'See that little drake? I hid the last warm egg under my coat the night the king took our sun. Your dragon heard your footsteps and started tapping back.',
      save.chronicle.focus==='first'?(!(save.chronicle.first&2)?'Gather the blue herbs by the road. Tap E as the needle crosses the gold mark. Then deal with the widow past the arch. I’ll put a ward aside for you.':'One last favour. Clear the road beyond the arch. Lock on with T and roll with F just as the blow lands.'):'Sage’s voice carries through the bell by the road. Listen to her before you face Razz. You can hear her again in the crown journal.'
     ],[['Open journal',()=>journal()],...save.chronicle.focus==='first'?[['Follow the road',close]]:[],voyage,chart,...s.moth?[]:[['Ask about the fleet',()=>journal(6)]],...journeys.ready()?[['The four witnesses',journeys.finale]]:[],['Return here on death',()=>{bind(0);finish('Return point · Lantern Mire')}],['Leave',close]])
   }else if(a.kind==='keeper')keeper(a.number)
   else if(a.kind==='kiln'){
     if(s.kiln)return hud.toast('The foundry bell is whole')
     if(!(s.met&1))return hud.toast('Speak to Rook at the western passage first')
     const mend=iron=>{if(iron)s.pin=false;else save.logs-=3;s.kiln=iron?'iron':'wood';save.ward++;skills.award('construction',80);finish('The bell tolls · +1 ward')}
     talk('The Bellfounder','The silent wheel',['The ropes are still taut. A single metal pin could hold the hub. A carpenter could replace the whole wheel.'],[['Fit the iron pin',()=>mend(true),!s.pin],['Use 3 logs',()=>mend(false),save.logs<3],['Leave',close]])
   }else if(a.kind==='chime'){
     if(!(s.met&2))return hud.toast('Find Siv at the eastern passage')
     if(s.chimes===3)return hud.toast('The choir sings again')
     const ok=melody[s.chimes]===a.number
     s.chimes=ok?s.chimes+1:0
     if(s.chimes===3){save.meals+=3;skills.award('magic',60)}
     finish(!ok?'The ice falls silent · Begin with Shell':s.chimes===3?'The choir answers · 3 meals':bells[a.number][0]+' · '+s.chimes+' of 3')
   }else if(a.kind==='cradle'){
     if(s.light)return hud.toast('The lantern has found its path')
     if(!(s.met&4)||!s.oracle)return hud.toast('Meet Pip and hunt a Blight Oracle')
     const spark=choice=>{s.light=choice;if(choice==='home')save.meals+=6;else save.ward+=3;skills.award('foraging',90);finish(choice==='home'?'A boy follows the glow · 6 meals':'The canopy wakes · 3 wards')}
     talk('The Last Lantern','One spark remains',['A small hand presses against the glass. Beyond it, hundreds of seedlings curl in the dark. There is enough light for one path.'],[['Guide Pip’s brother · 6 meals',()=>spark('home')],['Wake the glade · 3 wards',()=>spark('glade')]])
   }else if(a.kind==='altar'){
     if(s.ending)return journal(4)
     if(!(s.met&8)||!save.crowned||save.bosses!==15||(s.complete&7)!==7)return talk('The Hollow Sun','A circle of empty seats',['Bring the crown, the four fallen powers and the three village blessings. Sir Fen waits at the northern passage.'],[['Review journal',()=>journal(4)],['Leave',close]])
     const end=choice=>{
      s.ending=choice;s.complete|=8;s.track=5
      scene.userData.dawn=choice==='share'
      save.ward+=4;finish(choice==='share'?'Each village lights its own morning · +20% gathering yields':'The sun burns inside the crown · +15% spell damage')
      hud.reveal(choice==='share'?'Keeper of the Dawn':'Sovereign of the Sun')
     }
     talk('The Hollow Sun · Final choice','What makes a king?',[
      'Sage lifts the fallen heart of Razz. Four notes hang in the air. If you loose them, the villages will decide when to ring their bells. Bind them to the crown and no night will ever take the clubhouse again.',
      ...(save.undertow.done.trial?[save.undertow.done.trial.order==='Watch'?'Sir Fen lays his medal next to the heart. “Whatever you choose, leave them a way through the gate.”':'Siv reads the six names. From the heart comes a faint seventh note.']:[]),
      ...(save.koda.read?[save.koda.home==='boat'?'Ivo rings the fifth bell from the river. On the bank, Koda answers with a little brass bell.':save.koda.home==='camp'?'Koda lays the box at Sage’s feet. “Before you decide, I want you to see who lives here.”':'Koda finds your hand. “Do you think they can hear us, down on the boats?”']:[]),
      'This choice lasts for the rest of this save. Free play continues either way.'
     ],[['Share the dawn · +20% gathering',()=>end('share')],['Bind the sun · +15% magic',()=>end('bind')],['Decide later',close]])
   }
 }
 scene.userData.dawn=s.ending==='share'
 function kill(e){
   if(e.district!=null)return uplands.kill(e)
   if(e.coast!=null){
     guilds.kill(e)
     if(e.hall==null)coast.kill(e)
     return
   }
   if(e.ferry)return ferry.kill(e)
   if(e.dungeon){
     const state=save.depths[e.vault]
     state.fallen=(state.fallen||0)|(1<<e.guard)
     e.dead=Infinity
     persist();return
   }
   if(e.id==='ashknight'&&!s.kiln){s.pin=true;hud.toast('Recovered the foundry pin')}
   if(e.id==='thorncaller'&&!s.light){s.oracle=true;hud.toast('Found a lantern spark')}
   if(e.boss)s.track=e.boss
   persist()
 }
 chronicle.bind({show,btn,close,talk,journal})
 return {conversation:lens.frame,undertow:tides.story,get open(){return box.open},close,talk,interact,kill,toggle(){if(box.open)close();else journal()},update(dt,t){
    tides.update(t)
    uplands.update(dt,t)
    road.update(dt,t)
    drifts.update(dt,t)
    coast.update(dt,t)
    journeys.update(dt,t)
    chronicle.koda.update()
    guilds.update(dt,t)
    ferry.update(dt,t)
    for(const a of storySites){
     if(a.kind==='keeper')a.label='Speak with '+territories[a.number].npc
     if(a.kind==='altar')a.label=s.ending?'Remember the dawn':'Approach the sun altar'
    }
 }}
}
