import {accord} from './concord-mastery.js'
import {sanctuaryPanel} from './dragon-sanctuary.js'
import {concords} from './concord.js'
import {styles,schools} from './styles.js'
import {elements} from './dragon-elements.js'
import {icon} from './ui.js'
import {talentCount} from './talents.js'
import {sizes} from './dragon-growth.js'

// The world pauses in a book. Commands return to the world so that the
// player sees care, attacks and mounting, with the same checks as hotkeys.
export function roost(sheet,{save,dragon,skills,handle,panel}){
 const {name,type,portrait,attack,tint,shade}=dragon.element
 const current=dragon.concord??concords[save.style||'magic'][dragon.kind]
 const bond=Math.floor(save.dragon.bond)
 const [xp,next]=skills.progress('dragon'),points=skills.points('dragon')
 const wait=dragon.recovery
 const {size,metres}=dragon.growth
 const reward=amount=>next?'+'+skills.reward('dragon',amount)+' XP':'Max level'
 const action=(key,title,hint,disabled=false)=>`<button data-command="${key}" ${disabled?'disabled':''}><kbd>${key}</kbd>
   <span>${title}<small>${hint}</small></span></button>`
 const track=(label,value,max,caption)=>`<div class="roostTrack"><div><b>${label}</b><span>${caption}</span></div>
   <progress aria-label="${label}" value="${value}" max="${max}"></progress></div>`
 sheet.innerHTML=`<article class="roost" style="--hue:${tint};--shade:${shade}">
   <section class="roostPlate">
     <div class="plateTitle">${icon('dragon')} Dragon roost</div>
     <div class="astrolabe" aria-hidden="true"></div>
     <img src="${portrait}" alt="${type} dragon">
     <div class="plateCaption"><span>${type} &nbsp; ✦ &nbsp; ${size}</span><h2 id="panelTitle">${name}</h2>
       <div>${attack} &nbsp; · &nbsp; ${dragon.breathDamage()} damage</div>
       <div>${dragon.element.ability}${type==='Ice'?' · Slows bosses and guardians':''}</div>
       <button class="concordOpen" aria-expanded="false" aria-controls="concordBook">Concord · ${current.name} ›</button></div>
   </section>
   <section class="roostPage">
    <div class="folioLine">Companion <span>Dragon Lv. ${skills.level('dragon')}</span></div>
    <details class="sanctum"><summary>Growth, bond & outfitting · ${dragon.mind.mood}</summary><div></div></details>
    ${track('Bond',bond,100,bond+' / 100')}
    <ol class="bondPath">${[['Companion',0],['Assist',30],['Flight',100]].map(([name,at])=>`<li class="${bond>=at?'reached':''}">${name}<small>${at} bond</small></li>`).join('')}</ol>
    ${track('Training',next?xp:1,next||1,next?xp+' / '+next+' XP':'Max level')}
    <ol class="dragonSize" aria-label="Dragon growth">${sizes.map(([label,level])=>`<li aria-current="${label===size}">${label}<small>Lv. ${level}</small></li>`).join('')}</ol>
    <p><b>${size} · ${metres.toFixed(1)} m</b> at rest. Each dragon grows with its own XP from care, travel, flight, hits and victories.</p>
    <button class="studyDragon">${icon('skills')}<span>Train talents<small>${save.skills.dragon.learned.length} / ${talentCount} learned · ${points} available</small></span>${icon('arrow')}</button>
    <div class="folioLine">Commands <span>${save.meals} meal${save.meals===1?'':'s'}</span></div>
    <div class="roostOrders">
     ${action('P','Pet',wait.pet?'Ready in '+wait.pet+'s':reward(20)+(skills.has('dragon',4)?' · Heal 12':''),wait.pet)}
     ${action('N','Feed',wait.feed?'Ready in '+wait.feed+'s':reward(40)+' · 1 meal',wait.feed||!save.meals)}
     ${action('L','Breath',wait.breath?'Ready in '+wait.breath+'s':'Target within 30 m',wait.breath)}
     ${action('Y',bond<100?'Ride':'Ride / dismount',bond<100?'Needs 100 bond':'Space ↑ · C ↓',bond<100)}
    </div>
    ${dragon.ultimate?'<button class="orderUltimate" '+(dragon.charge<100?'disabled':'')+'><kbd>6</kbd> '+(dragon.concord?.name??dragon.ultimate[0])+' · '+dragon.charge+'%</button>':''}
    <button class="assistMode" aria-pressed="${!save.dragonManual}"><i></i><span>Combat assist<small></small></span></button>
   </section>
   <section id="concordBook" class="roostPage" hidden>
    <div class="folioLine">Concord <span>15 pairings</span></div>
    <p>Train a dragon ultimate in <b>K</b>. Land <b>Z</b> for 25 charge and press <b>6</b> at full charge within 5s. Your dragon hits 20% harder, then follows up with the style that landed <b>Z</b>.</p>
    <div class="concordTabs" aria-label="Preview dragon type">${Object.entries(elements).map(([k,e])=>
       `<button data-preview="${k}" style="--ink:${e.tint}">${e.type}</button>`).join('')}</div>
    <ol aria-live="polite"></ol>
    <button class="concordBack">‹ Back to commands</button>
   </section></article>`
 const open=sheet.querySelector('.concordOpen'),guide=sheet.querySelector('#concordBook')
 const commands=sheet.querySelector('.roostPage')
 sanctuaryPanel(commands.querySelector('.sanctum div'),save,dragon)
 const tabs=guide.querySelectorAll('[data-preview]')
 const plate=sheet.querySelector('.roostPlate')
 const caption=plate.querySelector('.plateCaption')
 const details=caption.querySelectorAll('div')
 const original=Array.from(details,d=>d.textContent)
 function portraitOf(e,browsing){
   const image=plate.querySelector('img')
   image.src=e.portrait;image.alt=e.type+' dragon'
   plate.style.setProperty('--hue',e.tint)
   plate.style.setProperty('--shade',e.shade)
   caption.querySelector('span').textContent=e.type+' · '+(browsing?(e.id===dragon.kind?'Equipped':'Preview'):size)
   caption.querySelector('h2').textContent=e.name
   details[0].textContent=browsing?e.attack:original[0]
   details[1].textContent=browsing?e.ability:original[1]
   open.textContent=browsing?'‹ Back to commands':'Concord · '+current.name+' ›'
 }
 function preview(kind){
   portraitOf(elements[kind],true)
   for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.preview===kind))
   guide.style.setProperty('--ink',elements[kind].tint)
   guide.querySelector('ol').innerHTML=schools.map(id=>{
     const c=concords[id][kind]
     const status=c===current?(dragon.concord?'Linked':'Selected'):''
     return `<li${status?' class="selected"':''}><b>${styles[id].name} ${status?' · '+status:''}</b>
      <strong>${c.name}</strong><small>${c.description}<br>${accord(save,c).label}</small></li>`
   }).join('')
 }
 for(const tab of tabs)tab.onclick=()=>preview(tab.dataset.preview)
 function showGuide(show){
   open.setAttribute('aria-expanded',String(show))
   guide.hidden=!show;commands.hidden=show
   if(show){
     preview(dragon.kind)
     guide.querySelector('[aria-pressed=true]').focus({preventScroll:true})
     guide.scrollIntoView({block:'nearest'})
   }else{portraitOf(dragon.element,false);open.focus()}
 }
 open.onclick=()=>showGuide(guide.hidden)
 guide.querySelector('.concordBack').onclick=()=>showGuide(false)
 const order=sheet.querySelector('.orderUltimate')
 if(order)order.onclick=()=>{panel.close();handle('Digit6')}
 const assist=sheet.querySelector('.assistMode')
 const behavior=()=>{
   assist.setAttribute('aria-pressed',String(!save.dragonManual))
   assist.querySelector('small').textContent=save.dragonManual?'Off · Use L to command breath':bond<30?'On · Begins at 30 bond':'On · Follows your attacks'
 }
 behavior()
 assist.onclick=()=>{dragon.toggleAssist();behavior()}
 sheet.querySelector('.studyDragon').onclick=()=>{panel.close();skills.focus('dragon')}
 for(const button of sheet.querySelectorAll('[data-command]')){
   button.onclick=()=>{panel.close();handle('Key'+button.dataset.command)}
 }
}
