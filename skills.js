import {portBonus} from './ports.js'
import {styleGlyph} from './styles-ui.js'
import {schools,styles,milestones} from './styles.js'
import {chosen,linksFor,dragonId,ultimates,conjunctive,routesByTree,pathNodes,dragonNodes} from './paths.js'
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
const positions=[[50,88],[36,76],[30,60],[64,76],[70,60],[50,55],[41,39],[59,39],[41,21],[59,21],
 [14,68],[86,68],[7,49],[93,49],[23,42],[77,42],[14,27],[86,27],[23,10],[77,10]]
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
    let extra=portBonus(save,k)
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
  let key='magic',selected=0,school=null,book,fighting,preview=null
  const panel=document.createElement('dialog')
  panel.id='artBook'
  panel.setAttribute('aria-label','Skill atlas')
  document.body.append(panel)
  const close=()=>panel.close()
  const current=()=>dragonId(elementOf(save.dragon).id)
  function toggle(){
    if(panel.open)return close()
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
    key=k;school=id;preview=null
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
    const own=i=>record.learned.includes(i)
    const can=i=>!other&&(style?book.open(id,i):available(k,i))
    const pts=other?0:style?book.points(id):points(k)
    const l=style?book.rank(id):level(k)
    const [xp,next]=style?[record.xp,milestones[l+1]]:progress(k)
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
    const nodes=base.concat(dragon?dragonNodes[id]:pathNodes[id]||fieldNodes(k),ultimates[id]||[])
    const ult=chosen(record),active=ult!=null?nodes[ult][0]:dragon?'Untrained':styles[id]?.moves[5].name
    const state=i=>own(i)?'learned':can(i)&&pts?'ready':'locked'
    const [name,symbol,text]=nodes[selected]
    const edges=linksFor(id)
    const missing=edges[selected].filter(i=>!own(i))
    const needed=can(selected)||other?'':missing.map(i=>nodes[i][0]).join(conjunctive(id,selected)?' + ':' or ')
    const locked=state(selected)!=='ready'
    const ultimate=selected>=18&&ultimates[id]
    const path=selected<10?'Foundation':routesByTree[id][selected%2]
    const color=dragon?elements[id].tint:styles[id]?.color||['#ffc58e','#aceace','#86e4ff'][names.indexOf(k)%3]
    const label=dragon?elements[id].name:school?styles[id].title:title(k)
    const route=new Set()
    function trace(i){for(const j of edges[i]){route.add(j+'-'+i);trace(j)}}
    trace(selected)
    const inactive=Object.keys(elements).filter(e=>e!==current()).reduce((sum,e)=>sum+(save.dragonStable?.[e]?.learned.length||0),0)
    const total=inactive+names.reduce((sum,n)=>sum+data[n].learned.length,0)+schools.slice(1).reduce((sum,n)=>sum+(book?.learned(n).length||0),0)
    const nav=school?schools:names
    const list=nav.map(n=>{
      const value=school?book.points(n):points(n)
      const levelText=school?book.rank(n):level(n)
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
    panel.innerHTML=`
      <header class="treeHead"><h2>Skill atlas</h2><span>${total} / ${(names.length+schools.length-1+Object.keys(elements).length-1)*talentCount} talents learned</span>
       ${dragon?'<button data-roost>Roost</button>':''}
       ${book?'<button data-styles>'+icon(school?'study':'cross')+(school?'All skills':'Fighting styles')+'</button>':''}
       <button data-dismiss aria-label="Close skills">${icon('close')}</button></header>
      <section class="treeLayout">
       <div class="treeRail"><div class="treeLabel">${school?'Fighting styles':'Disciplines'}</div><div class="treeList">${list}</div>
        <div class="treeKey"><span>Learned</span><span>Available</span><span>Locked</span></div></div>
       <div class="treeMain">
        <div class="treeHeading"><div><h3>${label}</h3>
         ${dragon?`<div class="bloodlines">${Object.values(elements).map(e=>`<button data-line="${e.id}" aria-pressed="${e.id===id}">${e.type}${e.id===current()?' ◆':''}</button>`).join('')}</div>`:''}</div>
         <div class="treeRank">${other?'Preview':(style?'Rank ':'Level ')+l}<span>${other?'Inactive dragon':next?xp+' / '+next+' XP':'Mastered'}</span></div>
         <div class="treeXP"><i style="width:${other?0:next?100*xp/next:100}%"></i></div>
        </div>
        <div class="constellation"><div class="armillary"></div>
         <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
         ${edges.map((previous,i)=>previous.map(j=>{
           const [x,y]=positions[j],[u,v]=positions[i],mid=(y+v)/2
           const curve=j===5&&i>9?'Q'+u+' '+(y-12)+' '+u+' '+v:'C'+x+' '+mid+' '+u+' '+mid+' '+u+' '+v
           return `<path class="${own(j)&&own(i)?'lit':route.has(j+'-'+i)?'trace':own(j)?'near':''}" d="M${x} ${y} ${curve}"/>`
         }).join('')).join('')}</svg>
         ${positions.map(([x,y],i)=>`<button data-knot="${i}" class="${state(i)} ${i>=18?'summit':''}" aria-pressed="${selected===i}" aria-label="${nodes[i][0]}, ${state(i)}" title="${nodes[i][0]} · ${nodes[i][2]}" style="--x:${x}%;--y:${y}%">
          <span>${icon(nodes[i][1])}</span><b>${nodes[i][0]}</b>${ult===i?'<i>◆</i>':''}</button>`).join('')}
        </div>
        <div class="treeFooter"><span>${routesByTree[id][0]}</span><b>${record.learned.length} / 20</b><span>${routesByTree[id][1]}</span></div>
       </div>
       <aside class="treeLore">
        <div class="inspector" aria-live="polite">
         <div class="treeLabel">${path} ${ultimate?' · Ultimate':''}<em>${other?'Preview':pts+' pt'+(pts===1?'':'s')}</em></div>
         <h3>${icon(symbol)}${name}</h3><p>${text}</p>
         ${needed&&!own(selected)?'<small>Requires '+needed+'</small>':''}
         ${other?'<small>Choose '+elements[id].name+' on the title screen to train.</small>':ultimate&&own(selected)?
          `<button data-ult="${selected}" ${ult===selected?'disabled':''}>${ult===selected?'Equipped':'Equip ultimate'}</button>`:
          `<button data-learn ${locked?'disabled':''}>${own(selected)?'Learned':needed?'Locked':pts?'Learn · 1 point':'Earn '+(style?'rank ':'level ')+(l+1)}</button>`}
        </div>
        <div class="loreScroll">
         ${school?`<button data-equip ${save.style===school?'disabled':''}>${save.style===school?'Equipped':'Equip '+styles[school].name}</button>`:''}
         ${active?`<div class="special"><div class="treeLabel">${dragon?'Dragon':'Style'} ultimate <kbd>${dragon?'6':'Z'}</kbd></div>
           <strong>${active}</strong><p>${dragon?'Dragon attacks build charge.':'Hits and counters build charge.'} Select a diamond to inspect each path.</p>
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
    if(btn.hasAttribute('data-dismiss'))return close()
    if(btn.hasAttribute('data-roost'))return document.querySelector('#actions [data-key="KeyO"]').click()
    if(btn.hasAttribute('data-styles'))choose(key,school?null:save.style)
    else if(art)choose(art)
    else if(id)choose(key,id)
    else if(line){preview=line;selected=0}
    else if(knot!=null||jump!=null)selected=Number(knot??jump)
    else if(btn.hasAttribute('data-equip')){
      if(!fighting.equip(school)){btn.textContent='Finish your move first';return}
    }else if(ult!=null){
      const n=ult===''?null:Number(ult)
      if(school)book.equip(school,n)
      else rules.equip(key,n)
    }else if(btn.hasAttribute('data-learn')){
      if(school&&school!=='magic')book.train(school,selected)
      else learn(school||key,selected)
    }else return
    draw()
    const tab=panel.querySelector('.treeList [aria-pressed=true]')
    const row=tab.parentElement
    if(tab.offsetLeft<row.scrollLeft||tab.offsetLeft+tab.offsetWidth>row.scrollLeft+row.clientWidth)row.scrollLeft=tab.offsetLeft
    const focus=art||id?tab:panel.querySelector('[data-knot="'+selected+'"]')
    focus.focus({preventScroll:true})
    if(jump!=null||art||id||line||btn.hasAttribute('data-styles'))panel.scrollTop=0
  })
  panel.addEventListener('keydown',e=>{
    if(e.target.dataset.knot==null)return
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
    if(next!=null)panel.querySelector('[data-knot="'+next+'"]').click()
  })
  panel.addEventListener('cancel',e=>{e.preventDefault();close()})
  return {equipment,reward:rules.reward,focus,bindStyles,award,level,progress,power,speed,has,points,learn,toggle,close,get open(){return panel.open}}
}
