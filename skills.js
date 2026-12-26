import {branchCard} from './branch-ui.js'
import {arts as branchArts,gates,isCombat} from './branch-arts.js'
import {positions,branchesFor,lane,drawTree,plate,masteryTalent} from './skill-map.js'
import {charmPower} from './marches.js'
import {portBonus} from './ports.js'
import {styleGlyph} from './styles-ui.js'
import {schools,styles} from './styles.js'
import {skillsXP,styleXP,levelForXP,progressAt} from './experience.js'
import {echoes,rewardsFor} from './milestones.js'
import {chosen,linksFor,dragonId,ultimates,mastered,masteryNode,conjunctive,pathNodes,dragonNodes} from './paths.js'
import {elements,elementOf} from './dragon-elements.js'
import {fieldNodes,trainingNotes} from './field-talents.js'
import {routes,windowSeconds} from './combat-links.js'
import {bookNav} from './ui.js'
import {magicTraits,spellbook,spellNotes} from './magic.js'
import {createEquipment} from './equipment.js'
import {talentBonus,branches,parents,progression,skillNames as names,talentCount} from './talents.js'
const arts = {
  dragon: ['breath damage','bond growth','Petting restores 12 health.', 'Kindred', 'Hot Breath', 'Fang', 'Affinity', 'Comfort', 'Skyfire'],
  magic: ['spell damage', 'cast speed', 'Spells cost 25% less mana.', 'Spark', 'Witchfire', 'Spellstorm', 'Quickdraw', 'Still Mind', 'Starfall'],
  vitality: ['maximum health', 'health regeneration', 'Take 15% less damage.', 'Heartbeat', 'Ironblood', 'Old Growth', 'Second Wind', 'Barkskin', 'Undying'],
  fishing: ['fish yield', 'fishing speed', 'Catch one extra fish each time.', 'First Cast', 'Deep Hook', 'River Net', 'Nimble Line', 'Twin Hooks', 'Tidecaller'],
  cooking: ['healing from meals', 'cooking speed', 'Cook one extra meal per batch.', 'Kindling', 'Slow Simmer', 'Rich Broth', 'Hot Coals', 'Shared Pot', 'Royal Feast'],
  woodcutting: ['log yield', 'chopping speed', 'Gather one extra log per cut.', 'First Cut', 'Steel Edge', 'Heartwood', 'Swift Swing', 'Split Grain', 'Timberlord'],
  construction: ['build speed', 'build speed', 'Save one log per build. Minimum cost is one.', 'Footings', 'Oak Frame', 'Iron Nails', 'Quick Set', 'Salvage', 'Masterwork'],
  foraging: ['herb yield', 'foraging speed', 'Gather one extra herb per harvest.', 'Keen Eye', 'Root Lore', 'Moonleaf', 'Light Step', 'Twin Bloom', 'Wildheart'],
  taming: ['mount speed', 'taming speed', 'Taming costs one less item. Minimum cost is one.', 'Trust', 'Long Stride', 'Gale Rider', 'Gentle Call', 'Kinship', 'Beastlord']
}
for(const k of names)arts[k].push(...branches[k].slice(0,4))
const title = s => s[0].toUpperCase() + s.slice(1)
const skies={magic:'eclipse-reach',sky:'frostveil',elements:'ashen-caldera',fire:'ashen-caldera',ice:'frostveil',dark:'eclipse-reach',fishing:'frostveil',vitality:'lumenwild',warden:'lumenwild',foraging:'lumenwild',cooking:'ashen-caldera',taming:'lumenwild'}
const icons = {
  dragon:'M3 18l5-7-3-6 7 4 7-6-1 8 4 4-5 4-6-2-4 5zM13 12l2 1M7 11l-5 1',
  magic:'M12 2l2.5 7L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-3z M5 2v4M3 4h4m12 14v4m-2-2h4',
  vitality:'M12 21C9 18 2 13 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 5-7 10-10 13zM5 12h4l2-3 2 6 2-3h4',
  fishing:'M17 7C13 4 7 6 2 12c5 6 11 8 15 5l5 1-2-6 2-6z M9 7q-4 5 0 10M6 12h.3M15 10l-3 2 3 2',
  cooking:'M3 12h18q-1 7-6 7H9q-5 0-6-7z M8 21h8M7 9c2-3-3-3 0-6m5 6c2-3-3-3 0-7m5 7c2-3-3-3 0-6',
  woodcutting:'M14 3l7 6-2 2-7-6zM14 7L2 20l2 2L16 9M17 10l-2 6q4 0 7-4l-3-2M13 5L8 7q0-3 3-5z',
  construction:'M2 12L12 3l10 9M5 10v11h14V10M10 21v-7h4v7M15 6V4h3v5',
  foraging:'M5 19Q-2 7 21 3q-1 20-16 16zM2 22l15-15M7 17l7-1M11 13V9',
  taming:'M12 11c-4 0-11 12-3 9l3-1 3 1c8 3 1-9-3-9z M10 6a2 3 0 1 1 0-.1 M18 6a2 3 0 1 1 0-.1 M5 11a1.5 2.5 0 1 1 0-.1 M22 11a1.5 2.5 0 1 1 0-.1',
  mastery:'M3 7l5 4 4-8 4 8 5-4-2 10H5zM6 20h12m-6-9v2',
  study:'M12 6Q8 3 2 4v14q6-1 10 2 4-3 10-2V4q-6-1-10 2zM12 6v14M5 9l4 1M5 13l4 1M15 10l4-1M15 14l4-1',
  swift:'M21 3Q8 0 6 15l-3 6 6-6q10-1 11-7l-5 1zM7 16l6-6',
  tier:'M4 16l8-8 8 8M6 20l6-6 6 6M9 6l3-3 3 3',
  close:'M5 5l14 14M5 19L19 5',
  flame:'M12 2c1 7-8 8-4 13-3-1-3-4-3-4C0 24 23 26 20 12l-2-4-2 4Q17 6 12 2ZM12 13q-7 8 0 9 6-1 0-9Z',
  bolt:'M13 2L4 14h7l-1 8L21 9h-8zM3 7l3-3M18 20l3-4',
  soul:'M12 2Q-4 20 12 22Q28 20 12 2ZM12 9l-3 6 3 3 3-3z',
  star:'M8 9l2.1 4.9L15 16l-4.9 2.1L8 23l-2-4.9L1 16l5-2.1zM13 11l9-9M16 13l5-4M11 8l4-5'
}
const icon = id => !icons[id]?styleGlyph(id):`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[id]}"/></svg>`

export function createSkills(save, onChange) {
  const rules=progression(save,onChange)
  const equipment=createEquipment(save,rules,onChange)
  const {data,level,progress,has,points,available,learn,speed}=rules
  function blessing(k){
    const {complete=0,ending}=save.story || {}
    let extra=portBonus(save,k)+charmPower(save,k)
    if(k==='magic'&&save.depths?.[0]?.taken)extra+=.08
    if(k==='vitality'&&save.depths?.[1]?.taken)extra+=.1
    if(k==='foraging'&&save.depths?.[2]?.taken)extra+=.25
    if(k==='taming'&&save.depths?.[3]?.taken)extra+=.12
    if(k==='magic' && (complete&1)) extra+=.12
    if(k==='vitality' && (complete&2)) extra+=.12
    if(k==='taming' && (complete&4)) extra+=.18
    if(ending==='share' && ['woodcutting','foraging','fishing'].includes(k)) extra+=.2
    if(ending==='bind' && k==='magic') extra+=.15
    return extra
  }
  function power(k){
    const base=blessing(k)+rules.strength(k)
    if(k==='magic')return base*(1+equipment.stats.damage/100)
    if(k==='vitality')return base+equipment.stats.health/100
    return base
  }
  function award(k,xp){
    const levels=rules.award(k,xp)
    if(panel.open)draw()
    return levels
  }
  let key='magic',selected=0,school=null,book,fighting,preview=null,confirmRefund=false
  const panel=document.createElement('dialog')
  panel.id='artBook'
  panel.setAttribute('aria-label','Skill atlas')
  document.body.append(panel)
  const close=()=>panel.close()
  const current=()=>dragonId(elementOf(save.dragon).id)
  function toggle(){
    if(panel.open)return close()
    confirmRefund=false
    draw()
    panel.showModal()
    panel.scrollTop=0
  }
  function focus(k){
    choose(k)
    if(panel.open)draw()
    else toggle()
  }
  function choose(k,id=null){
    key=k;school=id;preview=null;confirmRefund=false
    selected=parents.findIndex((_,i)=>id?!book.has(id,i)&&book.open(id,i):!has(k,i)&&available(k,i))
    if(selected<0)selected=0
  }
  function bindStyles(b,f){book=b;fighting=f}
  function baseNodes(k){
    const a=arts[k],magic=k==='magic'
    const symbols=magic?['magic','flame','bolt','swift','soul','star']:[k,'tier','magic','swift','study','mastery']
    symbols.push('flame','swift','mastery','study')
    return symbols.map((symbol,i)=>{
      let text
      if(i===6)text='+15% '+a[0]+'.'
      else if(i===7)text='+20% '+a[1]+'.'
      else if(i===8)text=branches[k][4]
      else if(i===9)text='+50% '+title(k)+' XP from every activity.'
      else{
        text=i===3?(magic?'':'+30% '+a[1]+' and +25% '+title(k)+' XP.'):i===4?a[2]:'+'+Math.round(talentBonus(k,i)*100)+'% '+a[0]+'.'
        if(magic)text+=' '+magicTraits[i]
      }
      return [a[i+3],symbol,text]
    })
  }
  function techniques(id){
    const s=styles[id],route=routes[id],notes=id==='magic'?spellNotes({has,power,speed}):[]
    return `<div class="techniques">
      <div class="sequence"><b>${s.chain}</b><p>${s.hint}</p></div>
      <div class="linkGuide"><b>${route.open.join(' → ')} → Choose</b>
       ${route.branches.map(b=>`<p><kbd>${b.key}</kbd> <strong>${b.name}</strong> · ${b.text}</p>`).join('')}
       <small>Link within ${windowSeconds}s. Taking damage breaks the chain.${id==='sky'?' Stay airborne.':id==='warden'?' A timed X parry counts as a block.':''}</small></div>
      ${s.moves.map((_,i)=>{const m=book.moveFor(id,i)
        return `<div class="move"><kbd>${i===5?'Z':i+1}</kbd><div><b>${m.name}</b><p>${m.description||notes[i]}</p></div></div>`
      }).join('')}</div>`
  }
  function draw(){
    const dragon=!school&&key==='dragon',id=school||(dragon?preview||current():key)
    const style=school&&school!=='magic',k=school||key
    const other=dragon&&id!==current()
    const record=other?save.dragonStable?.[id]||{learned:[]}:style?book.data[id]:data[k]
    const hasNode=i=>record.learned.includes(i)
    const own=i=>i===masteryNode?mastered(hasNode):hasNode(i)
    const can=i=>!other&&(style?book.open(id,i):available(k,i))
    const pts=other?0:style?book.points(id):points(k)
    const curve=style?styleXP:skillsXP
    const totalXP=record.xp||0
    const l=levelForXP(totalXP,curve)
    const [xp,next]=progressAt(totalXP,curve)
    const milestones=rewardsFor(k)
    const up=milestones.find(([n])=>n>l)
    const echo=echoes[k]
    const base=style?styles[id].talents:baseNodes(k)
    if(dragon){
      const names={
        fire:['Kindred','Hot Breath','Fang','Affinity','Comfort','Skyfire','Wildfire','Soul Link','Second Wind','Skywarden'],
        ice:['Snow Kin','Cold Breath','Icicle','Frost Bond','Warmth','Icefall','Blizzard','Rime Link','Polar Wind','Icewarden'],
        dark:['Omen','Night Breath','Fang','Twilight','Solace','Eclipse','Nightfall','Soul Link','Dark Wind','Veilkeeper']
      }
      base.forEach((node,i)=>node[0]=names[id][i])
      base[6][1]={fire:'flame',ice:'ice',dark:'soul'}[id]
    }
    const nodes=base.concat(dragon?dragonNodes[id]:pathNodes[id]||fieldNodes(k),ultimates[id]||[],[masteryTalent(k)])
    const ult=chosen(record),active=ult!=null?nodes[ult][0]:dragon?'Untrained':styles[id]?.moves[5].name
    const state=i=>own(i)?'learned':can(i)&&pts?'ready':'locked'
    const [name,,text]=nodes[selected]
    const artSide=gates.indexOf(selected)
    const plateImage=artSide<0?'skills/'+plate(id,selected):'branch-arts/'+id+'-'+artSide
    const edges=linksFor(id)
    const plan=other?[]:style?book.plan(id,selected):rules.plan(k,selected)
    const cost=plan.length,goal=record.learned.length+cost+1
    const mastery=selected===masteryNode
    const action=cost>1||mastery?'Train route · '+cost+(cost===1?' pt':' pts'):'Learn · 1 point'
    const required='Lv. '+goal+' · '+(curve[goal-1]-totalXP).toLocaleString()+' XP left'
    const ultimate=!mastery&&selected>=18&&ultimates[id]
    const lanes=branchesFor(id),path=lanes[lane(selected)]
    const requiresBoth=conjunctive(id,selected)
    const need=requiresBoth?edges[selected].map(i=>nodes[i][0]).join(' + '):''
    const color=dragon?elements[id].tint:styles[id]?.color||['#ffc58e','#aceace','#86e4ff'][names.indexOf(k)%3]
    const label=dragon?elements[id].name:school?styles[id].title:title(k)
    const totalLevel=names.reduce((n,key)=>n+level(key),0)+schools.slice(1).reduce((n,key)=>n+(book?.level(key)||1),0)
    const inactive=Object.keys(elements).filter(e=>e!==current()).reduce((sum,e)=>sum+(save.dragonStable?.[e]?.learned.length||0),0)
    const total=inactive+names.reduce((sum,n)=>sum+data[n].learned.length,0)+schools.slice(1).reduce((sum,n)=>sum+(book?.learned(n).length||0),0)
    const bound=fighting?.arts?.equipped(!isCombat(id),id)
    const nav=school?schools:names
    const list=nav.map(n=>{
      const value=school?book.points(n):points(n)
      const levelText=school?book.level(n):level(n)
      const name=school?styles[n].name:title(n)
      return `<button data-${school?'school':'art'}="${n}" aria-pressed="${n===k}" title="${name} · ${value} available" aria-label="${name}, ${levelText}, ${value} points">
        ${school?styleGlyph(styles[n].icon):icon(n)}<span>${name}</span>${value?'<i>'+value+'</i>':''}<b>${levelText}</b></button>`
    }).join('')
    const help=school&&style?'Land hits, counters and combos. Your first six talents increase attack power.':trainingNotes[k]
    const history=panel.querySelector('.treeList')?.scrollLeft||0
    const details=panel.querySelector('.loreScroll')?.scrollTop||0
    const same=panel.dataset.tree===id
    panel.classList.toggle('disciplines',!!school)
    panel.style.setProperty('--accent',color)
    panel.dataset.tree=id
    panel.style.setProperty('--sky','url(art/regions/'+(skies[id]||'lantern-mire')+'.webp)')
    panel.innerHTML=`
      <header class="treeHead"><h2>${label}</h2><span title="Sum of the active disciplines, counting Magic once.">${total} / ${(names.length+schools.length-1+Object.keys(elements).length-1)*talentCount} talents &nbsp; · &nbsp; Total level ${totalLevel}</span>
       ${dragon?`<div class="bloodlines">${Object.values(elements).map(e=>`<button data-line="${e.id}" aria-pressed="${e.id===id}">${e.type}${e.id===current()?' ◆':''}</button>`).join('')}</div><button data-roost>Roost</button>`:''}
       ${book?'<button data-training>Tidecourt</button><button data-styles>'+icon(school?'study':'cross')+(school?'All skills':'Fighting styles')+'</button>':''}
       <button data-dismiss aria-label="Close skills">${icon('close')}</button></header>
      <div class="treeList" aria-label="${school?'Fighting styles':'Disciplines'}">${list}</div>
      <section class="skillLayout">
       <div class="branchBoard">
        <div class="branchTitles">${['left','middle','right'].map(side=>{
          const members=positions.map((_,i)=>i).filter(i=>lane(i)===side&&i!==masteryNode)
          return `<button class="${side}" data-jump="${side==='left'?18:side==='right'?19:20}"><span>${lanes[side]}</span> <small>${members.filter(own).length}/${members.length}</small></button>`
        }).join('')}</div>
        <div class="artSelectors">${gates.map((gate,j)=>`<button data-jump="${gate}" class="${['left','middle','right'][j]} ${own(gate)?'unlocked':''}">${bound?.source===id&&bound.side===j?'◆ ':own(gate)?'✓ ':'◇ '}${branchArts[id][j].name}</button>`).join('')}</div>
        <div class="branchMap">${drawTree({id,edges,own,plan,state,nodes,selected,ult,icon})}</div>
        <div class="mapKey"><span>✓ Learned</span><span>＋ Available</span><span>∧ Both required</span><span>◆ Equipped</span></div>
        <div class="treeStats">
         <div class="treeRank">${other?'Preview · Lv. '+l:'Level '+l}</div>
         <div class="xpGauge">
          <span>${next?xp+' / '+next+' XP':'Mastered'}</span>
          <div><i style="width:${next?100*xp/next:100}%"></i></div>
         </div>
         <div class="pointBalance">${icon('magic')}${pts} <span>skill point${pts===1?'':'s'}</span></div>
         ${other||!record.learned.length?'':'<button data-refund>'+(confirmRefund?'Refund '+record.learned.length+' pts?':'Reset · Free')+'</button>'}
        </div>
       </div>
       <aside class="treeLore">
        <div class="inspector ${state(selected)} ${lane(selected)}" aria-live="polite">
         <div class="skillPlate"><img src="art/${plateImage}.webp" alt=""><h3>${name}</h3></div>
         <div class="treeLabel">${path}${ultimate?' · Ultimate':mastery?' · Mastery':''}<em>${other?'Preview':own(selected)?'✓ Learned':mastery?'Free bonus':cost>1?'Route · '+cost+' pts':'1 point'}</em></div>
         <p>${text}</p>
         ${requiresBoth&&!own(selected)?'<small class="bothParents">Requires '+need+'</small>':''}
         ${cost>1?'<small class="routePlan">'+plan.map(i=>nodes[i][0]).join(' → ')+'</small>':''}
         ${other?'<small>Choose '+elements[id].name+' on the title screen to train.</small>':ultimate&&own(selected)?
          `<button data-ult="${selected}" ${ult===selected?'disabled':''}>${ult===selected?'Equipped':'Equip ultimate'}</button>`:
          `<button ${cost>1||mastery?'data-plan':'data-learn'} ${!cost||pts<cost?'disabled':''}>${own(selected)?mastery?'Mastery active':'Learned':pts<cost?required:action}</button>`}
        </div>
        <div class="loreScroll">
         ${school?`<button data-equip ${save.style===school?'disabled':''}>${save.style===school?'Equipped':'Equip '+styles[school].name}</button>`:''}
         ${branchCard(fighting?.arts,id,lane(selected),l,own,nodes,other,selected)}
         <details class="trainingSteps">
           <summary><span>${totalXP.toLocaleString()} XP earned · ${record.learned.length}/20 talents</span>
             <strong>${up?'Lv. '+up[0]+' · '+up[1]:'Level 99 · Mastered'}</strong>
             <small>${up?(curve[up[0]-1]-totalXP).toLocaleString()+' XP to unlock · ':''}All milestones</small>
           </summary>
           ${milestones.map(([n,desc])=>`<div class="${n<=l?'done':''}"><b>${n}</b><span>${desc}</span><i>${n<=l?'✓':curve[n-1].toLocaleString()+' XP'}</i></div>`).join('')}
         </details>
         ${echo?`<div class="echoNote"><b>${echo.name} · ${l>=3?'Active':'Level 3'}</b>
          <p>Every ${l>=99?'second':'third'} landed attack bursts for ${echo.power} base damage within ${echo.radius+(l>=21?2:0)} m and ${echo.effect}.</p></div>`:''}
         ${active?`<div class="special"><div class="treeLabel">${dragon?'Dragon':'Style'} ultimate <kbd>${dragon?'6':'Z'}</kbd></div>
           <strong>${active}</strong><p>${dragon?'Dragon attacks build charge.':'Hits and counters build charge.'} Select a branch title to inspect its reward.</p>
           ${[18,19].map(i=>`<button data-jump="${i}">${icon(nodes[i][1])}${nodes[i][0]}<span>${ult===i?'◆':own(i)?'✓':'›'}</span></button>`).join('')}
           ${!dragon&&ult!=null?'<button data-ult="">Restore '+styles[id].moves[5].name+'</button>':''}</div>`:''}
         ${dragon?'<img class="lineArt" src="'+elements[id].portrait+'" alt="'+label+'">':''}
         <div class="treeNotes"><div class="treeLabel">Training</div><p>${help}</p>
          ${!school&&!other?'<p>+'+Math.round(100*(power(k)-1))+'% '+arts[k][0]+'</p>':''}</div>
         ${school?techniques(id):k==='magic'?spellbook({has,power,speed},selected):''}
        </div>
       </aside>
      </section>`
    bookNav(panel,'KeyK')
    panel.querySelector('.treeList').scrollLeft=history
    if(same)panel.querySelector('.loreScroll').scrollTop=details
  }
  panel.addEventListener('click',event=>{
    const btn=event.target.closest('button')
    if(!btn||btn.closest('.bookNav'))return
    const {art,knot,school:id,jump,line,ult}=btn.dataset
    const refund=btn.hasAttribute('data-refund')
    const confirmed=refund&&confirmRefund
    confirmRefund=refund&&!confirmed
    if(btn.hasAttribute('data-training')){close();fighting.openBook?.(school||save.style);return}
    if(btn.hasAttribute('data-dismiss'))return close()
    if(btn.hasAttribute('data-roost'))return document.querySelector('#actions [data-key="KeyO"]').click()
    if(btn.hasAttribute('data-bind-art')){
      fighting.arts.equip(panel.dataset.tree,Number(btn.dataset.bindArt))
    }else if(refund){
      if(confirmed){
        if(school&&school!=='magic')book.refund(school)
        else rules.refund(school||key)
      }
    }else if(btn.hasAttribute('data-plan')){
      if(school&&school!=='magic')book.trainPath(school,selected)
      else rules.trainPath(school||key,selected)
    }else if(btn.hasAttribute('data-styles'))choose(key,school?null:save.style)
    else if(art)choose(art)
    else if(id)choose(key,id)
    else if(line){preview=line;selected=0}
    else if(btn.hasAttribute('data-mastery'))selected=masteryNode
    else if(knot!=null||jump!=null)selected=Number(knot??jump)
    else if(btn.hasAttribute('data-equip')){
      if(!fighting.equip(school)){btn.textContent='Finish your move first';return}
    }else if(ult!=null){
      const n=ult===''?null:Number(ult)
      const discipline=save.disciplines?.[school||key]
      if(discipline)discipline.picks[2]=-1
      if(school)book.equip(school,n)
      else rules.equip(key,n)
    }else if(btn.hasAttribute('data-learn')){
      if(school&&school!=='magic')book.train(school,selected)
      else learn(school||key,selected)
    }else return
    draw()
    if(jump!=null||knot!=null||btn.hasAttribute('data-mastery'))panel.querySelector('.loreScroll').scrollTop=0
    const tab=panel.querySelector('.treeList [aria-pressed=true]')
    const row=tab.parentElement
    if(tab.offsetLeft<row.scrollLeft||tab.offsetLeft+tab.offsetWidth>row.scrollLeft+row.clientWidth)row.scrollLeft=tab.offsetLeft
    const focus=art||id?tab:panel.querySelector('.gem[aria-pressed=true]')
    focus.focus({preventScroll:true})
    if(jump!=null||art||id||line||btn.hasAttribute('data-styles'))panel.scrollTop=0
    if(jump!=null&&gates.includes(Number(jump))&&panel.scrollHeight>panel.clientHeight){
      panel.querySelector('.inspector').scrollIntoView({block:'start'})
    }
  })
  panel.addEventListener('keydown',e=>{
    if(!e.target.classList.contains('gem'))return
    if(e.code==='Enter'){
      e.preventDefault()
      if(!e.repeat)panel.querySelector('.inspector button:enabled')?.click()
      return
    }
    if(!e.code.startsWith('Arrow'))return
    const [x,y]=positions[selected],axis=['ArrowLeft','ArrowRight'].includes(e.code)?0:1
    const sign=['ArrowLeft','ArrowUp'].includes(e.code)?-1:1
    let best=Infinity,next
    positions.forEach(([a,b],i)=>{
      const delta=[a-x,b-y],forward=sign*delta[axis]
      const cost=forward+Math.abs(delta[1-axis])*1.6
      if(forward>0&&cost<best){best=cost;next=i}
    })
    e.preventDefault()
    if(next!=null)panel.querySelectorAll('.gem')[next].click()
  })
  panel.addEventListener('cancel',e=>{e.preventDefault();close()})
  return {equipment,reward:rules.reward,focus,bindStyles,award,level,progress,power,speed,has,points,learn,toggle,close,get open(){return panel.open}}
}
