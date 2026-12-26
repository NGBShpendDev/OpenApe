import {artHud} from './branch-ui.js'
import {routes,windowSeconds} from './combat-links.js'
import {styles} from './styles.js'


const pathsByIcon={
 star:'M12 1 15 9 23 12 15 15 12 23 9 15 1 12 9 9Z M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 staff:'M4 21 17 8l-1-3 5-3 1 5-4 2M3 18l3 3M10 10l4 4',
 slash:'M2 18Q16 16 22 2Q21 20 2 18ZM6 22l11-4',
 spiral:'M4 20C-3 10 7 0 16 3S25 20 14 20 3 7 12 7 18 16 13 15L11 13',
 hammer:'M4 20 13 10M7 5l5-4 11 11-5 5zM3 14l7 7',
 cross:'M2 2l7 4 12 15M22 2l-7 4L3 21M3 15l6 6m6 0 6-6',
 sun:'M12 1v4m0 14v4M1 12h4m14 0h4M4 4l3 3m10 10 3 3M4 20l3-3M17 7l3-3M12 6a6 6 0 1 0 .1 0',
 water:'M12 2Q-5 22 12 22T12 2M8 14q0 4 4 4',
 flame:'M11 22Q-1 17 9 8l1 5Q15 7 12 2Q25 13 16 21L14 15Z',
 bolt:'M15 1 4 14h7l-2 9 11-13h-7z',
 ice:'M12 1v22M3 6l18 12M3 18 21 6M9 3l3 3 3-3M9 21l3-3 3 3M3 10l4-1-1-4M21 14l-4 1 1 4',
 peak:'M1 20 8 6l3 4 4-8 8 18ZM7 20l5-10 4 6 2-3',
 shield:'M12 2 3 5Q3 18 12 22 21 18 21 5ZM12 6v11M8 10h8',
 wall:'M4 21V10Q4 5 12 2 20 5 20 10V21M8 21V11L12 7l4 4v10M1 21h22',
 return:'M4 10 11 3M4 10l7 7M5 10Q22 5 20 21Q15 13 8 14',
 wave:'M2 18Q5 4 16 5Q22 6 21 12Q18 8 14 11Q11 15 21 18M3 21h18',
 heart:'M12 21C-8 8 7-1 12 8 17-1 32 8 12 21ZM12 10v6m-3-3h6',
 bell:'M3 18C9 15 2 4 12 4S15 15 21 18ZM10 21h4M12 1v3',
 wing:'M4 21Q2 9 22 3L18 10l-8 2 7 1-4 4H8l3 1Z',
 rise:'M4 13 12 3 20 13 12 9ZM7 19l5-6 5 6M12 15v7',
 swift:'M3 7h10L9 3l13 8-13 9 4-6H6M1 11h8M3 18h3',
 dive:'M3 4l9 6 9-6-9 18ZM12 3v4M3 12l3 6m12 0 3-6'
}
export const styleGlyph=name=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+pathsByIcon[name]+'"/></svg>'
export function createStyleHud(save,book,fighting,handle){
 const bar=document.getElementById('bar'),row=document.createElement('div')
 row.id='styleMeter'
 row.innerHTML='<button title="Cycle styles with B or Shift + B. Train with K."><kbd>B</kbd><span></span></button><button><kbd>Z</kbd><span></span><small></small></button><output></output>'
 const [cycle,ultimate,hint]=row.children
 const updateArts=artHud(row,ultimate,fighting,handle)
 const streakText=row.appendChild(document.createElement('span'))
 streakText.className='streak'
 for(let i=0;i<5;i++)bar.children[i].appendChild(document.createElement('span')).className='linkTime'
 bar.append(row)
 cycle.onclick=()=>{cycle.blur();handle('KeyB')}
 ultimate.onclick=()=>{ultimate.blur();handle('KeyZ')}
 let current=''
 function update(spellQueue,streak){
   const id=save.style,s=styles[id],z=fighting.duel?.apex()||book.moveFor(id,5)
   if(current!==z.name){
     current=z.name
     bar.style.setProperty('--style',s.color)
     cycle.querySelector('span').textContent=s.name
     ultimate.querySelector('span').textContent=z.name
     ultimate.title=z.description+' Build charge with hits and counters.'
     for(let i=0;i<5;i++){
       const b=bar.children[i],m=s.moves[i]
       b.classList.toggle('technique',id!=='magic')
       b.querySelector('svg')?.remove()
       if(id!=='magic')b.insertAdjacentHTML('afterbegin',styleGlyph(m.icon))
       b.setAttribute('aria-label',m.name+' · '+(i+1))
     }
   }
   updateArts()
   const value=fighting.charge+'%'
   ultimate.style.setProperty('--charge',value)
   ultimate.classList.toggle('primed',fighting.charge===100)
   ultimate.querySelector('small').textContent=fighting.charge===100?'Ready':value
   const score=streak?.hits>1?streak.hits+' hits · '+streak.total+' dmg':''
   if(streakText.textContent!==score)streakText.textContent=score
   const queued=spellQueue??fighting.queuedKey
   for(let i=0;i<6;i++)(i===5?ultimate:bar.children[i]).classList.toggle('queued',i===queued)
   const a=fighting.action
   const link=fighting.link
   const route=routes[id]
   const cue=link.stage===2?route.branches.map(b=>b.key+' '+b.name).join(' / '):
     link.stage===1?'→ '+link.keys[0]+' '+s.moves[link.keys[0]-1].name:link.name
   for(let i=0;i<5;i++){
     const b=bar.children[i],next=link.keys.includes(i+1)
     b.classList.toggle('linkNext',next)
     if(next)b.style.setProperty('--link-time',100*link.remaining/windowSeconds+'%')
   }
   const wind=fighting.duel?.chargeTime()
   hint.classList.toggle('charging',wind!=null)
   if(wind!=null)hint.style.setProperty('--wind',Math.min(100,100*wind)+'%')
   const text=queued!=null?'Next · '+(s.moves[queued]?.name||fighting.arts?.equipped(queued===7)?.name||'Art'):a?.m.ultimate?'':fighting.duel?.hint()||cue||fighting.hint()||a?.m.name||''
   hint.classList.toggle('linkChoice',link.stage===2)
   row.classList.toggle('inCombat',!!(text||score))
   if(hint.textContent!==text)hint.textContent=text
 }
 return {update}
}
