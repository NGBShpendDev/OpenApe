import {routes,windowSeconds} from './combat-links.js'
import {schools,styles,milestones,paths} from './styles.js'
import {spellNotes} from './magic.js'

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
const glyph=name=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+pathsByIcon[name]+'"/></svg>'
const slots=[[50,12],[26,36],[26,62],[74,36],[74,62],[50,85]]
export function disciplinePage(panel,save,book,fighting,magic){
 let id=null,n=0
 const select=k=>{
   id=k
   n=paths.findIndex((_,i)=>!book.has(id,i)&&can(i))
   if(n<0)n=5
 }
 const can=i=>id==='magic'?magic.available(i):book.open(id,i)
 function draw(){
   const s=styles[id],own=i=>book.has(id,i),points=book.points(id)
   const learned=book.learned(id).length,rank=book.rank(id)
   const talents=s.talents||magic.talents
   const notes=id==='magic'?spellNotes(magic):[]
   const progress=id==='magic'?magic.progress():[book.data[id].xp,milestones[rank+1]]
   const [xp,next]=progress
   const ready=can(n)&&points>0&&!own(n)
   const hint=own(n)?'Learned':!can(n)?'Requires '+paths[n].map(i=>talents[i][0]).join(id==='magic'?' or ':' + '):ready?'Learn · 1 point':'Earn more XP'
   panel.classList.add('magic','disciplines')
   panel.style.setProperty('--accent',s.color)
   panel.innerHTML=`
    <div class="ab-header"><h2>Fighting styles</h2><button data-styles>All skills</button><button data-dismiss aria-label="Close skills">✕</button></div>
    <div class="ab-body">
      <nav aria-label="Fighting styles">${schools.map(k=>`<button data-school="${k}" aria-pressed="${id===k}" aria-label="${styles[k].name}" style="--tint:${styles[k].color}">
        ${glyph(styles[k].icon)}<span>${styles[k].name}<small>${save.style===k?'Equipped':book.learned(k).length+' / 6 talents'}</small></span>${book.points(k)?'<i></i>':''}</button>`).join('')}</nav>
      <div class="ab-pages">
        <div class="ab-info"><h3>${s.title}</h3><span>${rank===6?'Max rank':xp+' / '+next+' XP'}</span>
        <div class="ab-line"><div style="width:${rank===6?100:100*xp/next}%"></div></div>
        <small>${learned} / 6 talents${id!=='magic'&&learned>1?' · +'+book.trainingBonus(id)+'% training':''}</small><small>${points} point${points===1?'':'s'} available</small></div>
        <div class="ab-sky"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          ${paths.map((from,i)=>from.map(j=>{
            const [x,y]=slots[j],[u,v]=slots[i],mid=(y+v)/2
            return `<path class="${own(j)&&own(i)?'lit':own(j)?'gold':''}" d="M${x} ${y} C${x} ${mid} ${u} ${mid} ${u} ${v}"/>`
          }).join('')).join('')}</svg>
          ${slots.map(([x,y],i)=>`<button data-knot="${i}" class="${own(i)?'learned':can(i)&&points?'ready':'locked'}" aria-pressed="${n===i}" style="left:${x}%;top:${y}%">
             <span>${glyph(talents[i][1])}</span><b>${talents[i][0]}</b></button>`).join('')}
        </div>
        <div class="ab-detail" aria-live="polite"><div><strong>${talents[n][0]}</strong><p>${talents[n][2]}</p></div>
          <button data-learn ${ready?'':'disabled'}>${hint}</button></div>
      </div>
      <aside class="techniques">
        <button data-equip ${save.style===id?'disabled':''}>${save.style===id?'Equipped':'Equip '+s.name}</button>
        <div class="sequence"><b>${s.chain}</b><p>${s.hint}</p></div>
        <div class="linkGuide"><b>${routes[id].open.join(' → ')} → Choose</b>
        ${routes[id].branches.map(b=>`<p><kbd>${b.key}</kbd> <strong>${b.name}</strong> · ${b.text}</p>`).join('')}
        <small>Choose within ${windowSeconds}s of each hit. Taking damage breaks the chain.${id==='sky'?' Stay airborne.':id==='warden'?' A timed X parry also works.':''}</small></div>
        ${s.moves.map((m,i)=>`<div class="move"><kbd>${m.ultimate?'Z':i+1}</kbd><div><b>${m.name}</b>
        <p>${m.description||notes[i]}</p></div></div>`).join('')}
        <small>${id==='magic'?'Defeat enemies for Magic XP.':'Earn XP on hit. Each talent after the first adds 10% base damage and 4% ultimate damage.'} Combos and counters fill Z faster.</small>
      </aside>
    </div>`
 }
 function click(btn){
   if(btn.hasAttribute('data-styles')){if(id)id=null;else select(save.style)}
   else if(btn.dataset.school)select(btn.dataset.school)
   else if(btn.dataset.knot!=null)n=Number(btn.dataset.knot)
   else if(btn.hasAttribute('data-learn')){
     if(id==='magic')magic.train(n)
     else book.train(id,n)
   }else if(btn.hasAttribute('data-equip')&&!fighting.equip(id)){
     btn.textContent='Finish your move first'
     return false
   }
   return true
 }
 return {draw,click,close(){id=null},get active(){return !!id}}
}

export function createStyleHud(save,book,fighting,handle){
 const bar=document.getElementById('bar'),row=document.createElement('div')
 row.id='styleMeter'
 row.innerHTML='<button title="Cycle styles with B or Shift + B. Train with K."><kbd>B</kbd><span></span></button><button><kbd>Z</kbd><span></span><small></small></button><output></output>'
 const [cycle,ultimate,hint]=row.children
 const streakText=row.appendChild(document.createElement('span'))
 streakText.className='streak'
 for(let i=0;i<5;i++)bar.children[i].appendChild(document.createElement('span')).className='linkTime'
 bar.append(row)
 cycle.onclick=()=>{cycle.blur();handle('KeyB')}
 ultimate.onclick=()=>{ultimate.blur();handle('KeyZ')}
 let current=''
 function update(spellQueue,streak){
   const id=save.style,s=styles[id],z=s.moves[5]
   if(current!==id){
     current=id
     bar.style.setProperty('--style',s.color)
     cycle.querySelector('span').textContent=s.name
     ultimate.querySelector('span').textContent=z.name
     ultimate.title=z.description+' Build charge with hits and counters.'
     for(let i=0;i<5;i++){
       const b=bar.children[i],m=s.moves[i]
       b.classList.toggle('technique',id!=='magic')
       b.querySelector('svg')?.remove()
       if(id!=='magic')b.insertAdjacentHTML('afterbegin',glyph(m.icon))
       b.setAttribute('aria-label',m.name+' · '+(i+1))
     }
   }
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
   const text=queued!=null?'Next · '+s.moves[queued].name:a?.m.ultimate?'':cue||fighting.hint()||a?.m.name||''
   hint.classList.toggle('linkChoice',link.stage===2)
   row.classList.toggle('inCombat',!!(text||score))
   if(hint.textContent!==text)hint.textContent=text
 }
 return {update}
}
