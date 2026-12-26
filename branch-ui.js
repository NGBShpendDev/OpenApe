import {pairing,pairWindow} from './art-pairs.js'
import {arts,branchMove,effects,gates,isCombat,stages} from './branch-arts.js'

export function branchCard(loadout,id,selected,level,own,nodes,other,knot){
 if(!loadout||!arts[id])return ''
 const field=!isCombat(id),key=field?9:8
 const current=loadout.equipped(field,id)
 const side=selected==='root'?(current?.source===id?current.side:0):['left','middle','right'].indexOf(selected)
 const m=branchMove(id,side,level),gate=gates[side]
 const active=current?.source===id&&current.side===side
 const learned=own(gate)
 const pair=pairing(m)
 const partner=pair&&(field?arts[pair.style][pair.side]:arts[pair.field][pair.lane])
 const equipped=pair&&active&&pairing(loadout.equipped(!field)||{})===pair
 return `<section class="branchCard ${['left','middle','right'][side]}">
   <div class="treeLabel">${field?'Field art':'Style art'} <em>Key ${key}</em></div>
   <h4>${m.name} <b>${learned?stages[m.rank-1]:''}</b></h4>
   <div class="artSpec">${m.description} · ${m.cost} ${m.resource} · ${+m.cd.toFixed(2)}s</div>
   <p>${effects[m.effect]}</p>
   <p class="${m.rank>=2?'earned':''}"><b>Lv. 5</b> ${effects[m.evolution]}${m.path?' <b>Echo</b> · '+m.path.text:''}</p>
   <p class="${m.rank===3?'earned':''}"><b>Lv. 10</b> Wider strike and a final hit at 60% power.</p>
   ${pair?`<p class="${equipped?'earned':''}"><b>${pair.name}</b> · Pair with ${partner.name} on the same foe within ${pairWindow}s. ${pair.text}</p>`:''}
   ${other?'':!learned&&knot===gate?`<p>Learn ${nodes[gate][0]} to unlock this art.</p>`:!learned?`<button data-jump="${gate}">Unlock through ${nodes[gate][0]} ›</button>`:
      `<button data-bind-art="${side}" ${active?'disabled':''}>${active?'✓ Equipped':'Equip'} · ${key}</button>`}
 </section>`
}

export function artHud(row,ultimate,fighting,handle){
 const slots=[0,1].map(slot=>{
   const button=document.createElement('button')
   button.className='artHotkey'
   button.innerHTML='<kbd>'+(slot+8)+'</kbd><span></span><small></small>'
   button.onclick=()=>{button.blur();handle('Digit'+(8+slot))}
   row.insertBefore(button,ultimate)
   return button
 })
 return ()=>{
   for(const [slot,b] of slots.entries()){
     const m=fighting.arts?.equipped(slot===1)
     b.hidden=!m
     if(!m)continue
     const name=m.name+' '+stages[m.rank-1]
     if(b.dataset.art!==name){
       b.dataset.art=name
       b.title=name+' · '+m.cost+' '+m.resource+' · '+m.effects.map(k=>effects[k]).join(' ')
       b.setAttribute('aria-label',name+', key '+(slot+8))
       b.style.setProperty('--art','#'+m.color.toString(16).padStart(6,'0'))
       b.children[1].textContent=m.name
     }
     const cd=fighting.artCooldown(slot)
     const link=!cd&&fighting.pairFor(m)
     b.classList.toggle('pairReady',!!link)
     const label=link?link.name:m.name
     if(b.children[1].textContent!==label)b.children[1].textContent=label
     const status=cd?String(Math.ceil(cd)):stages[m.rank-1]
     if(b.children[2].textContent!==status)b.children[2].textContent=status
     const progress=Math.max(0,Math.round(100*(1-cd/m.cd)))+'%'
     if(b.style.getPropertyValue('--progress')!==progress)b.style.setProperty('--progress',progress)
     b.classList.toggle('recovering',cd>0)
     b.classList.toggle('queued',fighting.queuedKey===slot+6)
   }
 }
}
