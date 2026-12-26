import {readRoute,heading as compassHeading,stones,surveyed,lengthLabel,marchAt,discoveries} from './outlands.js'
import {surfaceLimit} from './biomes.js'
import {packPanel} from './pack.js'
import {tiers,homeCost} from './homestead.js'
import {roost} from './roost.js'
import {elementOf} from './dragon-elements.js'
import {styles,schools} from './styles.js'
import {growth} from './dragon-growth.js'
import {bindGuide,guideContent,icon,bookNav} from './ui.js'
import {spells,manaCost,spellNotes,cooldown,damageFor} from './magic.js'
import {major} from './battlecraft.js'
import {landmarks,beasts} from './realm.js'
import {driftAt} from './wilds/regions.js'
import {coastAt} from './shoals.js'
import {progress,toggleGuide} from './fieldwork.js'
import {schools as elementalSchools} from './resonance.js'
import {objective,tracking,pageNames,territories} from './frontier.js'
import {districts,record} from './marches.js'
import {ports,portState} from './ports.js'
import {interior,vaults,villageAt,depthIndex,vaultGoal} from './depths.js'
import {drawAtlas} from './atlas.js'
import {createMinimap} from './minimap.js'
import {glyph,cue} from './glyphs.js'
import {armory,gearHud} from './armory.js'
import {market} from './market.js'
import {workshop} from './workshop.js'
import {loadout} from './art/armory/catalog.js'
import {handheld,touchText} from './device.js'
const $=id=>document.getElementById(id)
const tau=Math.PI*2
const dist=(a,x,z)=>Math.hypot(a.x-x,a.z-z)
const panel=$('panel'),sheet=$('sheet')
const actions=[
 ...spells.map((s,i)=>[s.name,String(i+1),'x_'+s.icon,(s.frame%4*100/3)+'% '+(Math.floor(s.frame/4)*100/3)+'%']),
 ['Eat meal','Q','m_heal','33.33% 33.33%']
]
const supplies=[['logs','Cypress logs','Cut cypresses'],['herbs','Marsh herbs','Pick blue mushrooms'],['fish','Fresh fish','Fish by the skiff'],['meals','Cooked meals','Eat with Q'],['ward','Camp wards','Absorb one hit'],['pearls','River pearls','Trade with Ivo’s lamps'],['kills','Enemies slain','Lifetime total']]
const portrait=key=>key==='pearls'?icon('skills'):key==='kills'?icon('play'):'<img alt="" src="art/hud/'+key+'.png">'
export function createHud(save,skills,p,handle,equip,book,enemies=[],sites=[],persist){
 const dial=$('dial').getContext('2d')
 const map=createMinimap($('minimap'),p,enemies,sites.filter(s=>s.type==='merchant'),sites,save,persist)
 const gear=gearHud(save,equip,skills.equipment)
 let inspection
 const stock=supplies.filter(([key])=>key!=='kills'&&key!=='meals'&&key!=='pearls')
 $('provisions').innerHTML=stock.map(([key,name])=>'<span title="'+name+' · I">'+portrait(key)+'<span class="srOnly">'+name+'</span><b></b></span>').join('')
 const amounts=$('provisions').querySelectorAll('b')
 $('provisions').insertAdjacentHTML('beforeend','<span id="hudMint" title="Mudmarks · I"><img src="art/hud/mudmark.webp" alt="Mudmarks"><b></b></span>')
 const mint=$('hudMint').querySelector('b')
 let lastCoins=-1
 let ceremony,current,travel,waypoints=readRoute(save)
 function setRoute(points){
   waypoints=points
   save.waypoints=points
   persist()
 }
 const display=$('distance')
 display.onclick=()=>handle('KeyM')
 $('questMap').onclick=()=>{$('questMap').blur();handle('KeyM')}
 function toast(msg,duration=2800){
  msg=touchText(msg)
  const log=$('toast'),row=document.createElement('div')
  if(log.lastElementChild?.textContent===msg)log.lastElementChild.remove()
  if(log.childElementCount>=3)log.firstElementChild.remove()
  row.textContent=msg
  log.append(row)
  setTimeout(()=>row.remove(),duration)
  return row
 }
 function reveal(msg){
  clearTimeout(ceremony);$('reveal').textContent=msg
  ceremony=setTimeout(()=>$('reveal').textContent='',3800)
 }
 $('bar').innerHTML=actions.map(([name,k,icon,pos],i)=>'<button data-key="'+(i===5?'KeyQ':'Digit'+k)+'" style="--icon:url(art/'+icon+'.jpg);--pos:'+pos+';--cd:0%" title="'+name+' · '+k+'"><kbd>'+k+'</kbd>'+(i===5?'<b></b>':'')+'</button>').join('')
 const tooltip=document.createElement('aside')
 tooltip.id='spellTip'
 tooltip.hidden=true
 $('bar').append(tooltip)
 for(const [i,button] of [...$('bar').querySelectorAll('button')].entries()){
   const show=()=>{
     if(i<5&&save.style!=='magic'){
       const m=book.moveFor(save.style,i)
       const damage=Math.round(m.power*(1+skills.equipment.stats.damage/100))
       tooltip.innerHTML='<strong>'+m.name+'</strong><small>'+(damage?damage+' damage · ':'')+m.cost+' '+styles[save.style].resource+' · '+m.cd+'s cooldown</small>'+m.description
       tooltip.hidden=false
       return
     }
     const s=spells[i]
     const detail=s?damageFor(skills,i)+' damage · '+manaCost(skills,i)+' mana · '+Number(cooldown(skills,i).toFixed(2))+'s cooldown':save.meals+' in pack'
     tooltip.innerHTML='<strong>'+actions[i][0]+'</strong><small>'+detail+'</small>'+(s?spellNotes(skills)[i]:'Restore up to '+Math.round((skills.has('vitality',19)?88:44)*skills.power('cooking'))+' health. Cook fish at a campfire to restock.')
     tooltip.hidden=false
   }
   button.removeAttribute('title')
   button.onpointerenter=button.onfocus=show
   button.onpointerleave=button.onblur=()=>tooltip.hidden=true
 }
 $('overlay').querySelectorAll('[data-key]').forEach(btn=>btn.onclick=()=>{btn.blur();handle(btn.dataset.key)})
 $('close').onclick=()=>panel.close()
 let route
 const quest=()=>p.underway?p.underway.route():depthIndex(p.x)>=0?vaultGoal(save,depthIndex(p.x)):route?.()??objective(save,tracking(save))
 const story=save.story??={},arrow=$('guideArrow'),guide=$('guideToggle'),roam=$('roamToggle')
 let bearing=0
 guide.onclick=()=>{
   if(story.roam&&!waypoints.length&&p.x<=surfaceLimit){
     const closest=stones.filter(a=>!surveyed(save,a)).sort((a,b)=>dist(p,a.x,a.z)-dist(p,b.x,b.z))[0]
     if(!closest)return handle('KeyM')
     story.arrow=true;setRoute([[closest.x,closest.z]]);toast('Marked · '+closest.name)
   }else{story.arrow=story.arrow===false;persist()}
   compass(bearing);guide.blur()
 }
 roam.onclick=()=>{
   toggleGuide(save)
   persist();compass(bearing);roam.blur()
 }
 function compass(yaw){
  bearing=yaw
  const free=!p.underway&&!!story.roam,enabled=story.arrow!==false
  const inside=depthIndex(p.x)
  if(inside<0&&waypoints.length&&dist(p,...waypoints[0])<4){
    setRoute(waypoints.slice(1));toast(waypoints.length?'Waypoint reached · Next stop marked':'Waypoint reached')
  }
  const pin=inside<0&&waypoints[0],leading=Boolean(pin&&free)
  const scout=free&&!pin&&inside<0
  guide.disabled=free&&inside>=0
  guide.setAttribute('aria-pressed',String(enabled&&!guide.disabled&&!scout))
  roam.setAttribute('aria-pressed',String(free))
  guide.textContent=scout?(discoveries(save)<24?'Scout':'Atlas'):enabled&&!guide.disabled?'Arrow on':'Arrow off'
  guide.title=scout?'Pin the nearest unsurveyed landmark':'Toggle direction arrow'
  roam.textContent=free?'Resume quest':'Explore'
  const [title,x,z,category,heading]=quest()
  const town=villageAt(p.x,p.z),chapter=inside>=12?11:inside>=4?10:inside>=0?7:tracking(save)
  $('quest').querySelector('.eyebrow').textContent=free?(handheld?'Fieldwork':'Fieldwork · Journal [J]'):category||['Crown quest','Ashen Caldera','Frostveil','Lumenwild','Eclipse Reach','Royal hunts','Expedition','Hidden vaults','Ferry route','Outer islands','Island guilds','High road'][chapter]
  $('quest').querySelector('strong').textContent=free?'Hunts '+progress(save,'hunts')+' · Trades '+progress(save,'trades'):heading?heading:chapter===5?(save.story?.ending==='share'?'Keeper of the Dawn':save.story?.ending==='bind'?'Sovereign of the Sun':'King Ape of Mudtopia'):pageNames[chapter]
  const island=driftAt(p.x,p.z),region=!island&&marchAt(p.x,p.z),shore=coastAt(p.x,p.z)
  const [gx,gz]=leading?pin:[x,z]
  const pinText=pin?'Waypoint · '+compassHeading(pin[0]-p.x,pin[1]-p.z)+' · '+lengthLabel(dist(p,...pin))+(waypoints.length>1?'  +'+(waypoints.length-1):''):''
  $('objective').textContent=touchText(free?(island?((save.drift?.opened&1<<island.i)?'Reliquary opened':(save.drift?.steps?.[island.i]||0)+' / 3 stones singing'):region?discoveries(save,region.points)+' / 3 surveyed in '+region.name:'High road · '+discoveries(save)+' / 24 surveyed'):title+'  ·  '+lengthLabel(dist(p,x,z)))
  arrow.hidden=scout||guide.disabled||!enabled||dist(p,gx,gz)<3
  arrow.classList.toggle('teal',leading)
  if(!arrow.hidden)arrow.style.transform='rotate('+(Math.atan2(gx-p.x,p.z-gz)-yaw)+'rad)'
  const district=region&&districts[region.i]
  $('region').textContent=p.underway?.name||island?.name||(district&&dist(p,...district.home)<26?district.village:region?.name)||(shore&&dist(p,...shore.camp)<27?ports[shore.i].village:shore?.name)||(inside>=0?interior(inside).name:town>=0?vaults[town].village:Math.hypot(p.x,p.z)>152?territories[Math.abs(p.x)>Math.abs(p.z)?(p.x<0?0:1):(p.z>0?2:3)].name:landmarks.reduce((a,b)=>dist(p,...b.slice(1))<dist(p,...a.slice(1))?b:a)[0])
  const g=dial.createLinearGradient(0,0,900,0)
  for(const [s,c] of [[0,'#fff1ce00'],[.2,'#ffeaca'],[.8,'#ffeaca'],[1,'#fff1ce00']])g.addColorStop(s,c)
  dial.clearRect(0,0,900,104);dial.fillStyle=g;dial.fillRect(0,66,900,2)
  dial.textAlign='center'
  for(let i=0;i<72;i++){
   const angle=tau*i/72-yaw,dx=450+Math.atan2(Math.sin(angle),Math.cos(angle))*350
   if(dx<0||dx>900)continue
   const major=i%9===0
   if(major){dial.font=i%18?'600 20px Cinzel':'600 32px Cinzel';dial.fillText(['N','NE','E','SE','S','SW','W','NW'][i/9],dx,42)}
   dial.fillRect(dx-1,major?50:58,2,major?16:8)
  }
  dial.fillStyle='#fff1cf';dial.beginPath();dial.moveTo(442,86);dial.lineTo(450,72);dial.lineTo(458,86);dial.fill()
  function mark(x,z,color){
   const a=Math.atan2(x-p.x,p.z-z)-yaw
   const u=450+Math.max(-410,Math.min(410,Math.atan2(Math.sin(a),Math.cos(a))*350))
   dial.save();dial.translate(u,67);dial.rotate(Math.PI/4);dial.fillStyle='#32281c';dial.fillRect(-11,-11,22,22)
   dial.strokeStyle=color;dial.lineWidth=3;dial.strokeRect(-11,-11,22,22);dial.fillStyle=color;dial.fillRect(-5,-5,10,10);dial.restore()
  }
  mark(x,z,'#ffce75')
  display.hidden=!pin
  display.textContent=pin?'◆  '+pinText:''
  if(pin)mark(...pin,'#7efbe7')
  map(yaw,x,z,pin)
 }
 function prompt(label,progress=0,k='E'){
  const a=$('prompt');a.hidden=!label
  if(label&&handheld){
    // Safari cancels a tap when its target is replaced, so only redraw changes.
    a.dataset.code=({Space:'Space',Esc:'Escape',7:'Digit7'})[k]||'Key'+k
    const html=touchText(label)+'<i></i>'
    if(a.dataset.html!==html){a.dataset.html=html;a.innerHTML=html}
    a.lastElementChild.style.width=progress*100+'%'
    return
  }
  if(label&&document.body.classList.contains('usingPad')){
    k=glyph(({E:'□',R:'△',Space:'✕',Esc:'○',7:'L2+Create'})[k]||k)
    label=label.replaceAll('Tap E',glyph('Tap □')).replaceAll('C to drop',glyph('○ to drop')).replace('Space rise  ·  C descend',glyph('✕ rise  ·  ○ descend')).replace('<kbd>7</kbd>',glyph('<kbd>L2+Create</kbd>'))
  }
  if(label)a.innerHTML='<kbd>'+k+'</kbd>'+label+'<i style="width:'+progress*100+'%"></i>'
 }
 const ailment=document.createElement('strong')
 $('target').append(ailment)
 const timers=spells.map((s,i)=>{
   const button=$('bar').children[i]
   button.setAttribute('aria-label',s.name+' · '+(i+1))
   return button.appendChild(document.createElement('output'))
 })
 const posture=document.createElement('b')
 posture.id='bossPressure'
 $('target').append(posture)
 function target(e,time){
  const chilled=e?.frozen>time
  ailment.textContent=chilled||e?.charged>time?
    (chilled?(e.boss||e.seal?'Slowed':'Frozen')+' · Shatter':'Marked · Detonate')+' ['+cue(2)+']  '+((chilled?e.frozen:e.charged)-time).toFixed(1)+'s':''
  if(save.style!=='magic'){
    const wet=e?.soaked>time
    ailment.textContent=chilled||wet?(chilled?(e.boss||e.seal?'Slowed':'Frozen'):'Soaked')+
      (save.style==='elements'?(chilled?' · Shatter ['+cue(4)+']':' · Hail ['+cue(3)+']'):'')+'  '+((chilled?e.frozen:e.soaked)-time).toFixed(1)+'s':''
  }
  if(e?.burn&&!ailment.textContent)ailment.textContent='Burning  '+Math.max(0,e.burn.until-time).toFixed(1)+'s'
  ailment.classList.toggle('ice',chilled)
  $('overlay').classList.toggle('inCombat',!!e)
  const a=$('target');a.hidden=!e;a.classList.toggle('boss',!!(e?.boss||e?.seal||e?.captain))
  if(e){a.firstChild.firstChild.textContent=(e.locked?'◇  ':'')+e.name+(e.phase>1?'   ·   '+['','I','II','III','IV'][e.phase]:'')
    const vitality=a.querySelector('output')||a.firstChild.appendChild(document.createElement('output'))
    vitality.textContent='  '+Math.ceil(e.hp/e.max*100)+'%'
    const warning=a.querySelector('small')
    const cast=e.attack,open=e.openUntil>time
    const cracked=e.brokenUntil>time
    const big=major(e)
    posture.hidden=!big
    if(big){
      const pct=cracked?100*(e.brokenUntil-time)/2.35:e.fracture||0
      posture.style.setProperty('--fracture',pct+'%')
      posture.classList.toggle('broken',cracked)
      const rank=e.trial?e.trial.name+' · '+e.trialTime.toFixed(1)+'s   /   ':''
      posture.textContent=rank+(cracked?'Broken':e.braceUntil>time?'Braced':'Break '+Math.floor(pct)+'%')
    }
    const incoming=e.wind/((e.tempo||1)*(e.trial?.tempo||1)*(e.frozen>time?.46:1))
    if(e.linkUntil>time&&e.bondStep===2)ailment.textContent='Twin strike · Attack now  '+(e.linkUntil-time).toFixed(1)+'s'
    else if(e.linkUntil>time&&!ailment.textContent&&e.bondStep===1)ailment.textContent='Call dragon · '+cue('L')
    else if(!ailment.textContent&&e.roam?.searching)ailment.textContent='Searching · Stay out of sight'
    if(!ailment.textContent&&e.family)ailment.textContent=e.guardTime>time?'Braced · Flank or wait':e.shell>0?'Armour '+e.shell+' · Heavy attacks break it':e.injured?'Limping · Weak to '+elementalSchools[e.family.weak]:'Weak to '+elementalSchools[e.family.weak]+' · Resists '+elementalSchools[e.family.resist]
    a.dataset.phases=e.boss?4:e.sovereign?3:e.seal?2:0
    warning.classList.toggle('exposed',open)
    const count=cast?.beat?'  '+cast.beat+'/'+cast.total:''
    warning.textContent=e.rally?'Rally · Interrupt   '+e.rally.left.toFixed(1)+'s':e.wind>0?(e.telegraph||'Incoming strike')+count+(cast?.low?' · Jump':'')+'  ·  '+incoming.toFixed(1)+'s':
      cracked?'Guard broken · +50% damage':open?'Exposed   ·   +25% damage':e.risingUntil>time?'◆  '+(e.phase===4?'Last stand':e.phase===3?'Phase III':e.phase===2?'Phase II':'Awakening')+'  ◆':''
    warning.style.setProperty('--wind',100*(e.rally?1-e.rally.left/1.75:open?Math.min(1,(e.openUntil-time)/(cracked?2.35:1.6)):1-e.wind/(e.duration||1))+'%')
    a.querySelector('i').style.width=100*e.hp/e.max+'%'}
 }
 function stats(hp,mp,st,cd,combo=0,remaining=0,seconds=[],fighting){
  const style=styles[save.style],tech=save.style!=='magic'
  if(tech)combo=0
  const storm=$("bar").children[4];storm.classList.toggle("charged",combo>=3)
  const charge=storm.querySelector("em")||storm.appendChild(document.createElement("em"));charge.textContent=combo?'◆'.repeat(combo)+'◇'.repeat(3-combo):''
  charge.style.setProperty('--chain',remaining*100+'%')
  for(const [k,n] of [['health',hp],['mana',mp],['stamina',st]]){
    const value=Math.max(0,Math.min(n,100)),meter=$(k)
    meter.style.width=value+'%'
    const max=k==='health'?100*skills.power('vitality'):100
    const amount=String(Math.ceil(value*max/100-1e-6))
    const limit=String(Math.round(max))
    if(meter.nextElementSibling.dataset.max!==limit)meter.nextElementSibling.dataset.max=limit
    if(k==='health')meter.parentNode.classList.toggle('critical',value<=25)
    if(meter.nextElementSibling.textContent!==amount)meter.nextElementSibling.textContent=amount
  }
  if(lastCoins!==save.gold){
    const next=save.gold
    mint.textContent=next>=10000?(next/1000).toFixed(1)+'k':next
    mint.parentElement.title=next.toLocaleString('en-US')+' Mudmarks · I'
    if(lastCoins>=0&&next>lastCoins&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      mint.parentElement.animate([{filter:'brightness(2.2)',transform:'scale(1.22)'},{filter:'none',transform:'scale(1)'}],500)
    }
    lastCoins=next
  }
  stock.forEach(([key],i)=>{
    if(amounts[i].textContent!==String(save[key]))amounts[i].textContent=save[key]
  })
  const available=schools.slice(1).reduce((sum,id)=>sum+book.points(id),0)+Object.keys(save.skills).reduce((sum,key)=>sum+skills.points(key),0)
  const training=$('actions').querySelector('[data-key="KeyK"]')
  if(training.dataset.points!==String(available||''))training.dataset.points=available||''
  $('bar').querySelector('b').textContent=save.meals
  cd.forEach((n,i)=>{
    const btn=$('bar').children[i]
    const move=tech?book.moveFor(save.style,i):null
    const price=tech?move.cost:manaCost(skills,i)
    const remaining=tech?fighting.cooldown(i):seconds[i]
    if(tech)n=Math.min(1,remaining/move.cd)
    btn.style.setProperty('--cd',n*100+'%')
    btn.classList.toggle('dry',(style.resource==='mana'?mp:st)<price)
    timers[i].textContent=remaining>.15&&i!==0?remaining.toFixed(1):''
  })
 }
 let tradeGoods
 function open(code,dragon,preview){
  const loot=code==='Loot'
  if(loot)code='KeyI'
  const local=sites.find(s=>s.type==='merchant'&&s.region&&dist(p,s.x,s.z)<s.range)?.region||0
  const wasOpen=panel.open&&current===code
  if(panel.open)panel.close()
  if(wasOpen&&!loot)return
  current=code
  if(code==='Market'){
    market(sheet,save,skills.equipment,id=>{inspection=id;open('KeyU')},dragon??local,inspection)
    const supplies=document.createElement('button')
    supplies.textContent='Trade goods ›';supplies.className='regionalGoods'
    supplies.onclick=()=>{panel.close();tradeGoods(local)}
    sheet.querySelector('.shopfront').append(supplies)
    inspection=null
    bookNav(panel,'KeyI')
    panel.showModal()
    panel.scrollTop=0
    return
  }
  if(code==='Workshop'){
    workshop(sheet,save,skills.equipment,gear.apply,id=>{inspection=id;open('KeyU')},()=>open('KeyI'),inspection)
    inspection=null
    bookNav(panel,'KeyI')
    panel.showModal()
    panel.scrollTop=0
    return
  }
  if(code==='KeyO'){
    roost(sheet,{save,dragon,skills,handle,panel})
    bookNav(panel,code)
    panel.showModal()
    panel.scrollTop=0
    return
  }
  if(code==='KeyU'){
    armory(sheet,{region:local,gear:save.gear,crowned:save.crowned,apply:gear.apply,back:()=>open('KeyI'),
      shop:id=>{inspection=id;open('Market')},
      manage:id=>{inspection=id;open('Workshop')},
      equipment:skills.equipment,inspect:inspection,baseHealth:Math.round(100*skills.power('vitality'))-skills.equipment.stats.health,
      manaRate:save.story.moth?12:9})
    inspection=null
    bookNav(panel,'KeyI')
    panel.showModal()
    sheet.querySelector('.atelier').focus({preventScroll:true})
    panel.scrollTop=0
    return
  }
  const title={KeyM:'Atlas of Mudtopia',KeyI:'Travel pack',KeyH:'Field guide'}[code]
  sheet.innerHTML='<div class="eyebrow">Mudtopia &nbsp; ✧ &nbsp; '+(save.crowned?'King Ape':'Crown seeker')+'</div><h2 id="panelTitle">'+title+'</h2>'
  if(code==='KeyM'){
   drawAtlas(sheet,p,save,preview?.goal||quest(),waypoints,setRoute,sites,index=>{
     if(!travel(index))return false
     panel.close();return true
   },preview&&(()=>{panel.close();preview.back()}))
  }else if(code==='KeyI'){
   const stock=supplies.map(([key,name,tip])=>'<div>'+portrait(key)+'<span>'+name+'<small>'+tip+'</small></span><b data-supply="'+key+'">'+save[key]+'</b></div>').join('')
   const mounts=beasts.map((b,i)=>{
     const owned=save.tamed.includes(i),cost=Math.max(1,b.cost-Number(skills.has('taming'))-Number(skills.has('taming',8)))
     const label=owned?(save.selected===i?'Selected · R':'Summon'):Math.min(save[b.food],cost)+' / '+cost+' '+b.food
     return '<button data-beast="'+i+'" '+(owned?'':'disabled')+'><span>'+b.name+'<small>'+b.mode+' · '+['Lantern Mire','Fisher’s Bend','Owlwatch'][i]+'</small></span><b>'+label+'</b></button>'
   }).join('')
   const cost=homeCost(save.house,skills.has('construction'))
   sheet.innerHTML+='<div class="supplies">'+stock+'</div><h3 class="eyebrow">Companions · '+save.tamed.length+' / 3</h3><div class="mountList">'+mounts+'</div>'+
   '<button class="homestead">'+icon('home')+'<span>Cypress Rise · '+tiers[save.house]+'<small>House plans & yard · Shift H</small></span><b>'+save.logs+' / '+cost+' logs ›</b></button>'
   const charms=districts.filter(d=>record(save,d.i).taken)
   if(charms.length)sheet.insertAdjacentHTML('beforeend','<h3 class="eyebrow">High road charms · '+charms.length+' / 8 active</h3><div class="charmCollection">'+charms.map(d=>'<div><img src="art/marches/'+d.i+'.webp" alt=""><span>'+d.relic+'<small>'+d.gift+' · '+d.village+'</small></span></div>').join('')+'</div>')
   const relics=ports.filter(d=>portState(save,d.i).taken)
   if(relics.length)sheet.insertAdjacentHTML('beforeend','<h3 class="eyebrow">Island relics · '+relics.length+' / 8 active</h3><div class="portCollection">'+relics.map(d=>'<div><img src="art/ports/relic'+d.i+'.webp" alt=""><span>'+d.relic+'<small>'+d.gift+' · '+d.village+'</small></span></div>').join('')+'</div>')
   sheet.querySelector('.homestead').onclick=()=>{panel.close();handle('Home')}
   const {weapon,outfit}=loadout(save.gear)
   sheet.querySelector('h2').insertAdjacentHTML('afterend',`<button class="openForge"><img src="art/armory/icon-${weapon.id}.webp" alt="">
     <span>Armory &nbsp; <kbd>U</kbd><small>${weapon.name} · ${outfit.name}</small></span><b>›</b></button>`)
   const d=save.dragon,starter=elementOf(d)
   sheet.querySelector('.openForge').insertAdjacentHTML('afterend',`<section class="cinder">
    <img src="${starter.portrait}" alt="">
    <div><strong>${starter.name}</strong> · ${starter.type} · ${growth(save.skills.dragon.xp).size} · Lv. ${skills.level('dragon')}
    <small>Bond ${Math.floor(d.bond)} / 100 · ${d.bond===100?'Space to rise · C to land':'Explore, share meals and win battles'}</small>
    <small>${starter.ability}${starter.id==='ice'?' · Slows guardians and bosses':''}</small>
    <progress max="100" value="${d.bond}"></progress>
    <div><button data-dragon="O">Roost · O</button><button data-dragon="P">Pet · P</button><button data-dragon="N" ${save.meals?'':'disabled'}>Feed · N</button>
    <button data-dragon="L">${starter.attack} · L</button><button data-dragon="Y" ${d.bond<100?'disabled':''}>Ride · Y</button></div>
    </div></section>`)
   for(const btn of sheet.querySelectorAll('[data-dragon]'))btn.onclick=()=>{panel.close();handle('Key'+btn.dataset.dragon)}
   sheet.querySelector('.openForge').onclick=()=>open('KeyU')
   sheet.querySelector('.openForge').insertAdjacentHTML('afterend',`<button class="openForge openWorkshop">
     <img src="art/armory/icon-tideglass.webp" alt=""><span>Gear workshop<small>Craft · Reinforce · Save loadouts</small></span><b>›</b></button>`)
   sheet.querySelector('.openWorkshop').onclick=()=>open('Workshop')
   sheet.querySelector('.openWorkshop').insertAdjacentHTML('afterend',`<button class="openForge openMarket">
     <img src="art/armory/icon-reed-helmet.webp" alt=""><span>River Guild · <span data-purse>${save.gold}</span> Mudmarks<small>Buy gear · Sell supplies · Buy back</small></span><b>›</b></button>`)
   sheet.querySelector('.openMarket').onclick=()=>open('Market')
   sheet.querySelector('h2').insertAdjacentHTML('afterend','<section class="fieldPack"></section>')
   const links=document.createElement('div')
   links.className='packLinks'
   links.append(...sheet.querySelectorAll('.openForge'))
   sheet.querySelector('.fieldPack').after(links)
   packPanel(sheet.querySelector('.fieldPack'),{equipment:skills.equipment,p,save,persist,loot,apply:gear.apply,
     inspect:id=>{inspection=id;open('KeyU')},eat:()=>{panel.close();handle('KeyQ')}})
   for(const btn of sheet.querySelectorAll('[data-beast]'))btn.onclick=()=>{handle('mount'+btn.dataset.beast);panel.close()}
  }else{
   sheet.innerHTML+=guideContent()
   bindGuide(sheet)
  }
  bookNav(panel,code)
  panel.showModal()
  panel.scrollTop=0
 }
 const powers=document.createElement('div')
 powers.id='setPowers'
 $('overlay').append(powers)
 let lastPowers=''
 function setPowers(t,ready,shield){
   const content=skills.equipment.active.map(set=>{
     const wait=Math.ceil((ready.get(set.key)||0)-t)
     const shell=set.key==='rime'&&shield>t
     const label=shell?'Shield · '+Math.ceil(shield-t)+'s':wait>0?wait+'s':'Ready'
     return `<span style="--aura:#${set.color.toString(16).padStart(6,'0')}">${set.power}<b>${label}</b></span>`
   }).join('')
   if(content!==lastPowers){powers.innerHTML=content;lastPowers=content}
 }
 return {setTradeGoods:fn=>tradeGoods=fn,route:fn=>route=fn,setRoute,travel:fn=>travel=fn,pinHome:()=>setRoute([[0,32]]),setPowers,open,toast,stats,reveal,prompt,target,compass,cycleGear:gear.cycle,inspectDrop:id=>inspection=id}
}
