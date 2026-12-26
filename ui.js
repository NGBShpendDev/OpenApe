import {marchAt,discoveries,passages} from './outlands.js'
import {elementOf} from './dragon-elements.js'
import {styles} from './styles.js'
import {levelForXP} from './talents.js'
import {audioEnabled,toggleAudio} from './foley.js'
import {difficulties,difficultyOf} from './challenge.js'
import {passTime} from './settlement.js'
import {clockLabel,waitChoices,forecast} from './calendar.js'
import {coastAt} from './shoals.js'
import {checkpoints} from './frontier.js'
import {handheld} from './device.js'
import {glyph} from './glyphs.js'

const glyphs={
 dragon:'M2 16l6-6-3-7 8 5 7-5-2 8 4 5-5 3-7-2-4 4zM12 12l3 1m-1 5 1 3M7 10l-5-1',
 autoplay:'M20 8a9 9 0 1 0 1 6M20 3v5h-5M10 8l6 4-6 4z',
 play:'M4 3l4 1 11 12-3 3L4 7zM14 20l6-6m-2 4 4 4M3 21l5-5m-4-2 6 6m-3-4 3-3m4-6 3-3 4-1-1 4-4 4',
 slots:'M3 6l9-4 9 4-9 4zM3 11l9 4 9-4M3 16l9 5 9-5',
 guide:'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2zM12 6v15M5 9l4 1M5 13l4 1M15 10l4-1M15 14l4-1',
 settings:'M10 2h4l.6 2.8 2 .9 2.5-1.4 2 3.5-2 2 .3 2.2 2.6 1.5-1.3 4-3-.2-1.5 1.4.1 2.7-4.3.6-1-2.6-2.3-.7-2.3 1.4-2.9-3 1.3-2.6-.7-2.1-2.4-1.2.9-4 3-.1 1.6-1.5L7 3.3z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
 silent:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m-6 0 6-6',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 exit:'M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6',
 journal:'M6 3h14v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM4 19q0-2 2-2h14M9 3v14m4-14v7l2-2 2 2V3',
 map:'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15M15 6v15',
 skills:'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3zM4 2v4M2 4h4m12 16h4m-2-2v4',
 pack:'M9 5q0-6 6 0M5 10q0-5 5-5h4q5 0 5 5v11H5zM5 10l5 3m4 0 5-3M10 12h4v4h-4zM5 13H2v6h3m14 0h3v-6h-3',
 pause:'M3 6h18M3 12h18M3 18h18',
 home:'M2 12L12 3l10 9M5 10v11h14V10M10 21v-7h4v7',
 shield:'M12 2L3 5v6q1 7 9 11 8-4 9-11V5zM12 6v11M8 10h8',
 herbs:'M4 19Q0 5 21 3q-2 20-17 16zm-2 3L16 9M8 16h6m-3-3V9',
 logs:'M4 13l11-10q6-1 6 6L10 20M11 17a4 4 0 1 1-8 0 4 4 0 1 1 8 0M7 16v2m3-5 8-7',
 fish:'M16 8Q8 2 2 12q6 10 14 4l6 2-2-6 2-6zM9 7q-4 5 0 10M6 12h.4M15 10l-3 2 3 2',
 meals:'M3 12h18q-1 7-6 7H9q-5 0-6-7z M8 21h8M7 9c2-3-3-3 0-6m5 6c2-3-3-3 0-7m5 7c2-3-3-3 0-6',
 arrow:'M3 12h18m-7-7 7 7-7 7',
 back:'M21 12H3m7 7-7-7 7-7'
}
export const icon=id=>`<svg class="glyph" aria-hidden="true" viewBox="0 0 24 24"><path d="${glyphs[id]}"/></svg>`
export const menuKeys=[['KeyJ','Journal'],['KeyM','Map'],['KeyK','Skills'],['KeyO','Dragon'],['KeyI','Pack'],['KeyH','Guide'],['Pause','Menu']]
export const menuButtons=()=>menuKeys.map(([key,label])=>`<button data-key="${key}">${icon(key==='Pause'?'pause':label.toLowerCase())}<span>${label}</span><kbd>${key==='Pause'?'Esc':key.slice(-1)}</kbd></button>`).join('')
export const saveKey=slot=>slot===1?'openape.mudtopia.1':'openape.mudtopia.slot.'+slot
export const returnPoint=save=>save.spawn?.[0]===0&&save.spawn?.[1]===30?'Cypress Rise':marchAt(save.spawn?.[0],save.spawn?.[1])?.name||coastAt(save.spawn?.[0],save.spawn?.[1])?.name||checkpoints.find(([,x,z])=>Math.hypot(x-save.spawn?.[0],z-save.spawn?.[1])<6)?.[0]||'Lantern Mire'
export const preferences={sensitivity:100,motion:matchMedia('(prefers-reduced-motion: reduce)').matches,compact:false,low:handheld,focus:true,vibration:true,invertLook:false,music:true,musicVolume:70,ambience:true}
try{Object.assign(preferences,JSON.parse(localStorage.getItem('openape.interface')))}catch{}
const url=new URL(location.href)
if(url.searchParams.has('low'))preferences.low=url.searchParams.get('low')==='1'
function apply(){
 document.body.classList.toggle('reduced',preferences.motion)
 document.body.classList.toggle('combatFocus',preferences.focus)
 document.body.classList.toggle('compact',preferences.compact)
}
apply()
const box=document.getElementById('system')
let pauseWatcher
export function dialog(title,html,back,caption='Mudtopia'){
 pauseWatcher?.disconnect()
 box.innerHTML=`<button class="dismiss" aria-label="${back?'Back':'Close'}">${back?icon('back'):'×'}</button>
 <div class="eyebrow">${caption}</div><h2 id="systemTitle">${title}</h2>${html}`
 box.querySelector('.dismiss').onclick=back||(()=>box.close())
 box.oncancel=e=>{if(back){e.preventDefault();back()}}
 if(!box.open)box.showModal()
 box.onkeydown=event=>{
   const list=box.querySelector('.pauseList')
   if(event.code==='F2'&&box.querySelector('#enterPhoto')){
     event.preventDefault();event.stopPropagation();box.querySelector('#enterPhoto').click();return
   }
   const shortcut=box.querySelector('[data-route="'+event.code+'"]')
   if(shortcut&&!event.repeat){event.preventDefault();event.stopPropagation();shortcut.click();return}
   if(!list||!['ArrowUp','ArrowDown'].includes(event.code))return
   event.preventDefault()
   const buttons=[...list.children],index=buttons.indexOf(document.activeElement)
   buttons[(index+(event.code==='ArrowUp'?-1:1)+buttons.length)%buttons.length].focus()
 }
 box.scrollTop=0
 box.querySelector('button:not(.dismiss),input')?.focus({preventScroll:true})
 return box
}
export function settings(back){
 const toggle=(key,name,value)=>`<label>${name}<input type="checkbox" role="switch" name="${key}" ${value?'checked':''}></label>`
 dialog('Settings',`<form id="options">
 ${toggle('sound','All sound',audioEnabled())}
 ${toggle('music','Music',preferences.music)}
 <label>Music volume <span><input type="range" min="10" max="100" step="10" name="musicVolume" value="${preferences.musicVolume}"><output>${preferences.musicVolume}%</output></span></label>
 ${toggle('ambience','Wildlife and weather calls',preferences.ambience)}
 <label>Camera speed <span><input type="range" min="40" max="200" step="10" name="sensitivity" value="${preferences.sensitivity}"><output>${preferences.sensitivity}%</output></span></label>
 ${toggle('motion','Reduce motion',preferences.motion)}
 ${toggle('compact','Compact HUD',preferences.compact)}
 ${toggle('focus','Reduce clutter in combat',preferences.focus)}
 ${toggle('vibration','Controller vibration',preferences.vibration)}
 ${toggle('invertLook','Invert controller look',preferences.invertLook)}
 ${toggle('low','Performance graphics',preferences.low)}
 </form><p>${back?'Graphics changes apply next time you enter the world. ':''}Performance mode reduces shadows, reflections and foliage.</p>`,back)
 const form=box.querySelector('form')
 form.oninput=({target})=>{
   if(target.name==='sound'){toggleAudio();return}
   if(target.type==='range'){
     preferences[target.name]=Number(target.value)
     target.nextElementSibling.textContent=target.value+'%'
   }else preferences[target.name]=target.checked
   if(target.name==='low'){
     url.searchParams.set('low',preferences.low?'1':'0')
     history.replaceState(null,'',url)
   }
   apply()
   try{localStorage.setItem('openape.interface',JSON.stringify(preferences))}catch{}
 }
}
const topics=[
 ...handheld?[['Touch',[
 ['Move / sprint','Left thumb / push past the ring'],['Look / zoom','Drag the right side / pinch'],['Attack','Hold Attack or tap the world'],['Use a spell or technique','Tap its round button'],['Interact, talk, climb or gather','Tap the gold prompt'],['Dodge / jump','Dodge / Jump'],['Guard / parry','Hold Guard / tap just before a hit'],['Aim, or slide while sprinting','Aim'],['Lock on','Lock'],['Mounts, dragon, Koda, rest and home','More'],['Fly','Rise / Dive / push past the ring to surge'],['Eat','Tap the meal button'],['Atlas','Tap the minimap']
 ],'Keep one thumb on Attack and slide it to turn while you fight. Turn the phone sideways for the widest view. Settings → Camera speed changes how far a drag turns.']]:[],
 ['Controller',[
 ['Move / look','Left / right stick'],['Toggle sprint or surge','L3 while moving'],['Jump or rise / dodge','✕ / ○'],['Interact / ride or dismount','□ / △'],['Guard or parry / lock on','L1 / R3'],['Switch locked target','Flick right stick'],['Primary attack / light strike','Hold R2 / R1'],['Aim / abilities 2 · 3 · 4 · 5','Hold L2 / add □ · △ · ○ · ✕'],['Heavy / weapon art','L2 + R1 / L2 + L1'],['Style ultimate / switch style','L2 + R2 / L2 + ←'],['Style art / field art','L2 + R3 / L2 + L3'],['Heal / pack / map / skills','↑ / ↓ / ← / →'],['Dragon ride / breath / ultimate','Hold L2 + ↓ / → / ↑'],['Companion command','L2 + Create'],['Dragon rise / dive / strafe','✕ / ○ / hold L2'],['Fire / volley / dive strike','R2 / □ / R1'],['Aerial dodge / talon grab','L1 / L2 + □'],['Swim up / dive or drop','✕ / ○'],['Journal / pause','Create / Options'],['Navigate / confirm / back','D-pad / ✕ / ○'],['Cycle focus / scroll','L1 or R1 / right stick'],['Title · choose dragon','L1 or R1'],['Skill details · focus action','□'],['Practice · light / heavy / art','R1 / R2 / □'],['Practice · next / reset / exit','△ / ↓ / Options']
 ],'Pair a DualSense in Windows Bluetooth settings, return to Chrome and press a button to wake it. Xbox pads work too and change these symbols to match. Use Settings to tune camera speed, invert the look axis or turn off vibration. Hold L2 before pressing a second button. Enter names, codes and feedback with the keyboard.'],

 ['Exploration',[
 ['Move','W A S D'],['Sprint / jump','Shift / Space'],['Look / zoom','Drag or arrows / wheel'],['Interact / cancel work','E / Esc'],['Journal / atlas','J / M'],['Broken Choir · dungeons and world hunts','Shift M'],['Skills / pack / armory','K / I / U'],['Cycle weapon','[ or ]'],['Cycle outfit','Shift + [ or ]'],['Guide / sound','H / V'],['Pause / resume','Esc']
 ],'Use Arrow on the quest panel to toggle directions. Choose Explore to follow waypoints. See J → Fieldwork for repeatable gear and skill rewards throughout the story. Choose Scout for the nearest unsurveyed landmark or use the atlas to mark your own route. Open J → Trails to find the four witnesses. Each trail leads to a hidden chamber off a shrine aisle. Follow the sandbars beyond the villages to eight islands. Read each camp log to unlock travel in J → The Unwritten Coast. Ask Ivo about The Fifth Ferry. Tap E in the gold band during a trade to earn a river pearl.'],
 ['Combat',[
 ['Move list / training','K → Tidecourt'],['Light / heavy / weapon art',', / . / ;'],['Koda · tactics','J → Koda → Companion'],['Bellstorm / investigate / greet','7'],['Style / talents','B / K'],['Style / dragon ultimate','Z / 6'],['Style art / field art','8 / 9'],['Tidecourt move book','Backslash'],['Arc Bolt','Click or hold 1'],['Fireburst','2'],['Soul Siphon','3'],['Glacial Lock','4'],['Stormcall','5'],['Lock target','T or tap right-click'],['Aim on foot','Hold right-click or C'],['Toggle HUD','Backquote'],['Parry / guard / dodge','X / Hold X / F'],['Twin strike','Hit → dragon L → hit'],['Boss rematches','J → Echo trials'],['Eat a meal','Q']
 ],'Vary attacks and parry to break a boss’s guard for +50% damage. Strike a healing enemy to interrupt Rally. Approach from behind for a +40% ambush. Press B to cycle styles. Train in K → Fighting styles. Hits and counters charge Z separately for each style. Land Z with a trained dragon ultimate for 25 dragon charge. Cast 6 at full charge within 5s for Concord (+20% damage and a follow-up based on your opening style and dragon). Preview all 15 combinations in O → Concord. With Arcane, follow Arc Bolt with Fireburst for 50% extra damage, or shatter ice with fire for double damage. Land three hits to empower Stormcall. Parry just before impact.'],
 ['Camp & mounts',[
 ['Pack, bags & bank','I'],['Nearby loot','Shift U'],['Gather / fish / cook','E near a site'],['Build / craft wards','E at Cypress Rise'],['House plans & yard','Shift H or Home'],['Settlement, crops and trade','Home → Settlement'],['Decorate on your plot','Shift I'],['Sun lift in the keep','E on the disk'],['Rest at home','G'],['Tame','E near a beast'],['Summon / dismount','R'],['Choose companion','I'],['Fly up / down','Space / C'],['Dragon roost','O'],['Pet / feed dragon','P / N'],['Breath / ride','L / Y']
 ],'Open the roost with O to check bond, set combat behavior and train Dragon talents. Earn XP through care, travel and combat. At 30 bond it assists in combat. At 100 you can fly together. Gather blue mushrooms and feed the Mosshorn two herbs. Fish by the skiff east of camp. Cook at the campfire or save fish for the Tideback. Cut cypresses and bring three logs south to build your first home.'],
 ['Parkour',[
 ['Mire trails / mastery','Shift + J'],['Climb or swing','Jump and hold Space at a marked cypress'],['Dive / surface','C / Space'],['Sit or stand','End'],['Precision walk','Hold C while moving'],['Quickstep','Shift + F'],['Fast descent','Hold C while falling'],['Carve a slide','Steer with movement keys'],['Slide leap','Space during a slide'],['Short / full jump','Tap / hold Space'],['Slide','Tap C at a sprint'],['Shimmy','Move along a ledge'],['Koda’s Windstep','After meeting Koda, tap Space again in air'],['Vault a low obstacle','Sprint straight at it'],['Wall run','Sprint alongside a wall'],['Kick off the wall','Space'],['Catch a ledge','Sprint or jump toward it'],['Hang','Release direction on catch'],['Pull up','Keep moving in or tap Space'],['Drop','C or move away']
 ],'Look south from the Lantern Mire starting point. Sprint straight over the stone marked with a glowing arrow and keep going. The ape will run along the wall, catch the far ledge and pull up.'],
 ['Gear',[
 ['River Guild','I → River Guild'],['Merchant stalls','E by a gold coin'],['Inspect a pickup','U or click its card'],['Browse gear','← / →'],['Switch slot','↑ / ↓'],['Compare appearance','Hold C'],['Equip selection','Enter'],['Cycle weapons','[ or ]'],['Cycle outfits','Shift + [ or ]']
 ],'Hunt for regional sets or trade Mudmarks with Maela west of spawn. Village stalls discount local gear by 15%. Equip two or six matching pieces for stats and four for a combat power. Rings must be different. Bosses drop a signature item and a regional piece. Crystals fly to you. Duplicates reinforce gear up to +3.'],
 ['Flight',[
 ['Ride at 100 bond / dismount','Y'],['Take off / climb','Space'],['Fly / bank','W / A or D'],['Surge','Shift'],['Brake to hover','S'],['Dive / land','C'],['Elemental shot','L or click'],['Aerial attack · 2–44 m','E'],['Dive strike from 4 m','F'],['Hide / show HUD','G']
 ],'Dive to build speed, then pull up with Space. Release the controls to coast and recover stamina. Face an enemy and watch for the targeting ring. Use E for a burning line with Fire, a wide fan of freezing spears with Ice or a drain on up to three nearby enemies with Dark. Dive strikes land you in the fight.']
,['Atlas',[
 ['Open atlas','M'],['Minimap range','Scroll on the minimap'],['Find a place','Search by name'],['Zoom','Wheel or + / −'],['Pan','Drag or arrow keys'],['Mark a waypoint','Click or Enter at centre'],['Add up to five stops','Shift + click or Add stop'],['Travel','M → Travel'],['Survey a landmark','E']
 ],'Follow any island beacon outwards to the high road. Survey the brass orrery to unlock a passage. Visit all three landmarks in a region for two wards. Meet the villagers by the orrery or open J → Tales of the High Road. Enter the arch at each pass to solve its inscriptions and claim a rare charm. While exploring, the arrow follows your first waypoint. Each new stop advances automatically.'],
 ['Challenges',[
 ['Endless Mire, sky races, feats, difficulty','Pause → Challenges'],['End a run or race','Pause → End this run'],['Creature mastery','J → Bestiary'],['Music and wildlife volume','Settings'],['Back up or move a journey','Title → Save Slots'],['Defend the Last Bell with a friend','Clubhouse → Last stand']
 ],'Dodge late or parry to slow every foe for a moment. The first strike in that window deals 40% more damage. In the Endless Mire, pick a gift between waves and face a champion every fifth wave. Reach 100 bond to fly a sky race, then chase the pale wisp of your best run. Defeat a creature often enough and you deal more damage to its kind.']
]
export function guideContent(){
 return '<input type="search" class="guideSearch" aria-label="Search controls" placeholder="Search controls and tips" maxlength="48"><div class="guideTabs">'+topics.map(([title],i)=>`<button data-topic="${i}">${title}</button>`).join('')+'</div><div class="guidePage"></div>'
}
export function bindGuide(root){
 const opening=()=>document.body.classList.contains('usingPad')?handheld?1:0:handheld?0:1
 const buttons=root.querySelectorAll('[data-topic]')
 function show(i){
   const [,rows,tip]=topics[i]
   buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
   root.querySelector('.guidePage').innerHTML=(i?String:glyph)(rows.map(([a,b])=>`<div>${a}<b>${b}</b></div>`).join('')+'<p>'+tip+'</p>')
 }
 const search=root.querySelector('.guideSearch')
 search.oninput=()=>{
   const q=search.value.toLowerCase().trim()
   if(!q)return show(opening())
   buttons.forEach(b=>b.setAttribute('aria-pressed',false))
   root.querySelector('.guidePage').innerHTML=topics.map(([name,rows,tip],i)=>{
     const matches=rows.filter(row=>row.join(' ').toLowerCase().includes(q))
     const note=tip.toLowerCase().includes(q)
     if(!matches.length&&!note&&!name.toLowerCase().includes(q))return ''
     return '<button data-result="'+i+'">'+name+' ›</button>'+matches.map(([a,b])=>'<div>'+a+'<b>'+b+'</b></div>').join('')+(note?'<p>'+tip+'</p>':'')
   }).join('')||'<p>No matching controls. Try “mount” or “map”.</p>'
   for(const b of root.querySelectorAll('[data-result]'))b.onclick=()=>buttons[+b.dataset.result].click()
 }
 buttons.forEach((b,i)=>b.onclick=()=>{search.value='';show(i)})
 show(opening())
}
export function pause(save,slot,persist,trial=false,position,startAutoplay,photo,room=null,extras=null){
 const resume=()=>box.close()
 const again=()=>pause(save,slot,persist,trial,position,startAutoplay,photo,room,extras)
 const saved=persist()
 const companion=elementOf(save.dragon)
 const level=levelForXP(save.skills?.dragon?.xp||0)
 const style=styles[save.style]||styles.magic
 const ways=passages(save).length
 dialog(room?'Clubhouse':'Game paused',`<p>${room?'The room stays live · Temporary progress':trial?'Free flight · Progress is temporary':`Slot 0${slot} &nbsp; · &nbsp; ${saved?'Saved in this browser':'Local save unavailable'}`}</p>
 <div class="pauseList">
 <button class="primary" id="resume">${icon('play')}Resume<kbd>Esc</kbd></button>
 ${menuKeys.slice(0,-1).map(([key,label])=>`<button data-route="${key}">${icon(label.toLowerCase())}${label==='Skills'?'Skill atlas':label}<kbd>${key.slice(-1)}</kbd></button>`).join('')}
 ${startAutoplay?`<button id="startAutoplay">${icon('autoplay')}<span>Start Autoplay<small>${save.crowned?'Royal hunts':'Crown journey'} · ${saved?'Saves to slot 0'+slot:'Progress is temporary'}</small></span></button>`:''}
 ${position?'<button id="waitUntil">'+icon('autoplay')+'Pass time</button>':''}
 ${photo?'<button id="enterPhoto">'+icon('map')+'Photo mode<kbd>F2</kbd></button>':''}
 ${!extras||room?'':extras.mire.active?`<button id="retireMire">${icon('skills')}<span>End this run<small>Keep the reward for cleared waves</small></span></button>`:
   `<button id="challenges">${icon('skills')}<span>Challenges<small>${trial?'Sky races':'Survival, sky races, feats and difficulty'}</small></span></button>`}
 <button id="optionsButton">${icon('settings')}Settings</button>
 ${document.querySelector('script[src="/dock-feedback.js"]')?'<button type="button" data-dock-feedback="menu">'+icon('journal')+'Feedback</button>':''}
 <button id="leave">${icon('home')}Return to title</button>
 </div>
 <div class="pauseHero"></div>
 <aside class="pauseParty">
  <div class="eyebrow">${extras?.title()||'Journey'}</div>
  <h3><span></span></h3><div class="pausedGoal"></div>
  <button data-route="KeyK"><img class="styleIcon" alt=""><span>Fighting style<b>${style.name}</b></span><small id="pausedLevel"></small></button>
  <button data-route="KeyO"><img src="${companion.portrait}" alt=""><span>${companion.type} dragon<b>${companion.name}</b></span><small>Lv. ${level}</small></button>
  <button class="pauseAtlas" data-route="KeyM"><img alt="" src="art/hud/expedition.webp"><span>High road<b>${discoveries(save)} / 24 surveyed</b></span><small>${ways} passage${ways===1?'':'s'}</small></button>
  <div class="pauseWealth"><span><img alt="" src="art/hud/mudmark.webp">Mudmarks &nbsp; ${Number(save.gold)||0}</span><span><img alt="" src="art/hud/pearls.webp">River pearls &nbsp; ${Number(save.pearls)||0}</span></div>
 </aside>`,null,document.getElementById('region').textContent)
 const stage=box.querySelector('.pauseHero')
 pauseWatcher=new ResizeObserver(()=>{
   if(!stage.clientWidth)return
   pauseWatcher.disconnect()
   import('./armory.js').then(({mountFigure})=>{
     if(box.open&&stage.isConnected)mountFigure(stage,v=>v.show(save.gear,'front',save.crowned,0,null,save.equipment?.owned,save.equipment?.look))
   })
 })
 pauseWatcher.observe(stage)
 box.querySelector('.styleIcon').src='art/armory/icon-'+(save.gear?.weapon||'mire')+'.webp'
 box.querySelector('.pauseParty h3 span').textContent=document.querySelector('#questJournal strong').textContent
 box.querySelector('.pausedGoal').textContent=document.getElementById('objective').textContent
 box.querySelector('#pausedLevel').textContent='Hero Lv. '+document.getElementById('level').textContent
 for(const btn of box.querySelectorAll('[data-route]'))btn.onclick=()=>{
   resume()
   document.querySelector('#actions [data-key="'+btn.dataset.route+'"]').click()
   if(btn.closest('.pauseParty')&&btn.dataset.route==='KeyK'){
     const tree=document.getElementById('artBook')
     if(!tree.classList.contains('disciplines'))tree.querySelector('[data-styles]').click()
     tree.querySelector('[data-school="'+save.style+'"]')?.click()
   }
 }
 box.querySelector('#resume').onclick=resume
 if(photo)box.querySelector('#enterPhoto').onclick=()=>{resume();photo()}
 if(startAutoplay)box.querySelector('#startAutoplay').onclick=()=>{resume();startAutoplay()}
 if(position)box.querySelector('#waitUntil').onclick=()=>{
   const {x,z}=position,t=save.worldTime,choices=waitChoices(t,x,z)
   dialog('Pass time',`<p>Seasons, weather and crops advance. Work shifts, market orders, combat and recovery stay paused.</p>
     <div class="pauseList">${choices.map(({name,time,label},i)=>`<button data-wait="${i}"><span>${name}<small>${label}</small></span>${clockLabel(time)}</button>`).join('')}</div>`,
     again,clockLabel(t)+' · '+forecast(t,x,z).label)
   for(const b of box.querySelectorAll('[data-wait]'))b.onclick=()=>{
     passTime(save,choices[Number(b.dataset.wait)].time)
     persist();resume()
   }
 }
 box.querySelector('#optionsButton').onclick=()=>settings(again)
 const open=(id,run)=>{const b=box.querySelector(id);if(b)b.onclick=run}
 open('#retireMire',()=>{resume();extras.mire.retire()})
 open('#challenges',()=>trial?extras.races.offer(again):challenges(save,persist,extras,again))
 box.querySelector('#leave').onclick=()=>{
   if(room)return room.leave()
   if(trial){const url=new URL(location.href);url.searchParams.delete('flight');location.replace(url);return}
   dialog('Return to title?',`<p>${saved?'Progress is saved. You’ll return at '+returnPoint(save)+' with full health.':'Saving is unavailable. Leaving will lose unsaved progress.'}</p>
   <div class="pauseList"><button id="stay">Stay here</button><button id="confirmLeave">Return to title</button></div>`,again)
   box.querySelector('#stay').onclick=again
   box.querySelector('#confirmLeave').onclick=()=>location.reload()
 }
}

function challenges(save,persist,extras,back){
 const here=()=>challenges(save,persist,extras,back),medals=Object.values(save.sky||{}).filter(r=>r?.medal===3).length
 dialog('Challenges',`<div class="pauseList">
  <button id="endlessMire">${icon('skills')}<span>The Endless Mire<small>${save.endless?.waves?'Best · Wave '+Number(save.endless.waves):'Survive as many waves as you can'}</small></span></button>
  <button id="skyRaces">${icon('dragon')}<span>Sky races<small>${medals?medals+' / 5 gold':'Five dragon courses'}</small></span></button>
  <button id="featsButton">${icon('journal')}<span>Feats & titles<small>${extras.title()||'Earn a title'}</small></span></button>
  <button id="difficulty">${icon('settings')}<span>Difficulty<small>${difficultyOf(save).name}</small></span></button>
 </div>`,back)
 box.querySelector('#endlessMire').onclick=()=>extras.mire.offer(here)
 box.querySelector('#skyRaces').onclick=()=>extras.races.offer(here)
 box.querySelector('#featsButton').onclick=()=>extras.feats(here)
 box.querySelector('#difficulty').onclick=()=>{
   dialog('Difficulty','<p>Change this whenever you like. Echo trials always use Adventure.</p><div class="pauseList">'+Object.entries(difficulties).map(([key,d])=>
     `<button data-difficulty="${key}" aria-pressed="${difficultyOf(save)===d}"><span>${d.name}<small>${d.note}</small></span></button>`).join('')+'</div>',here)
   for(const b of box.querySelectorAll('[data-difficulty]'))b.onclick=()=>{save.difficulty=b.dataset.difficulty;persist();here()}
 }
}
export function bookNav(panel,active){
 panel.querySelector('.bookNav')?.remove()
 const nav=document.createElement('div')
 nav.setAttribute('role','navigation')
 nav.className='bookNav'
 nav.setAttribute('aria-label','Game menus')
 nav.innerHTML=menuButtons()
 for(const button of nav.children){
   if(button.dataset.key===active){
     button.setAttribute('aria-current','page')
     button.autofocus=true
   }
   button.onclick=()=>document.querySelector('#actions [data-key="'+button.dataset.key+'"]').click()
 }
 nav.onkeydown=event=>{
   if(!['ArrowLeft','ArrowRight'].includes(event.code))return
   event.preventDefault()
   const buttons=[...nav.children],index=buttons.indexOf(event.target)
   buttons[(index+(event.code==='ArrowLeft'?-1:1)+buttons.length)%buttons.length].focus()
 }
 panel.prepend(nav)
}
