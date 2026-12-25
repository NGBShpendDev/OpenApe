import {disciplinePage} from './styles-ui.js'
import {bookNav} from './ui.js'
import {magicTraits,spellbook} from './magic.js'
import {createEquipment} from './equipment.js'
import {bonuses,branches,cap,parents,progression,skillNames as names,talentCount,threshold} from './talents.js'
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
const positions=[[8,47],[24,24],[40,24],[24,70],[40,70],[56,47],[72,24],[72,70],[90,24],[90,70]]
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
const icon = id => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[id]}"/></svg>`

export function createSkills(save, onChange) {
  const rules=progression(save,onChange)
  const equipment=createEquipment(save,rules,onChange)
  const {data,level,progress,has,points,available,learn,speed}=rules
  function blessing(k){
    const {complete=0,ending}=save.story || {}
    let extra=0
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
  let key = 'magic', selected = 0
  const panel = document.createElement('dialog')
  panel.id = 'artBook'
  panel.setAttribute('aria-label','Skill atlas')
  document.body.append(panel)
  const close = () => panel.close()
  function toggle() {
    if (panel.open) return close()
    draw()
    panel.showModal()
    panel.scrollTop=0
  }
  function focus(k){
    if(page?.active)page.close()
    key=k
    selected=parents.findIndex((_,i)=>!has(key,i)&&available(key,i))
    if(selected<0)selected=talentCount-1
    if(panel.open)draw()
    else toggle()
  }
  let page
  function bindStyles(book,fighting){
    page=disciplinePage(panel,save,book,fighting,{
      has,power,speed,
      talents:magicTraits.map((desc,i)=>[arts.magic[3+i],['star','flame','bolt','swift','heart','sun'][i],
        (bonuses[i]?'+'+Math.round(100*bonuses[i])+'% spell damage. ':i===4?arts.magic[2]+' ':'')+desc]),
      progress:()=>[data.magic.xp,threshold(level('magic')+1)],
      available:i=>available('magic',i),
      train:i=>learn('magic',i)
    })
  }
  function draw() {
    if(page?.active){page.draw();bookNav(panel,'KeyK');return}
    panel.classList.remove('disciplines')
    panel.dataset.art=key
    const a = arts[key], l = level(key), spent = data[key].learned.length
    const [xp,next] = progress(key)
    const own = i => has(key,i)
    const state = i => own(i) ? 'learned' : available(key,i) && points(key)>0 ? 'ready' : 'locked'
    const magic=key==='magic'
    panel.classList.toggle('magic',magic)
    const symbols=magic?['magic','flame','bolt','swift','soul','star']:[key,'tier','magic','swift','study','mastery']
    symbols.push('flame','swift','mastery','study')
    const describe = i => {
      if(i===6)return '+15% '+a[0]+'.'
      if(i===7)return '+20% '+a[1]+'.'
      if(i===8)return branches[key][4]
      if(i===9)return '+50% '+title(key)+' XP from every activity.'

      if(magic&&i===3)return magicTraits[i]
      const base=i===3 ? `+30% ${a[1]} and +25% ${title(key)} XP.` : i===4 ? a[2] : `+${Math.round(bonuses[i]*100)}% ${a[0]}.`
      return magic?base+' '+magicTraits[i]:base
    }
    const ready = state(selected)==='ready'
    let hint = 'Learn · 1 point'
    if (own(selected)) hint = 'Learned'
    else if (!available(key,selected)) hint = 'Requires ' + parents[selected].map(i=>a[i+3]).join(' or ')
    else if (!points(key)) hint = 'Reach level ' + (l+1)
    const total = names.reduce((sum,k)=>sum+data[k].learned.length,0)
    panel.innerHTML = `
      <div class="ab-header"><h2>Skill atlas</h2><span>${total} / ${names.length*talentCount} talents</span>${key==='dragon'?'<button data-roost>Dragon roost</button>':''}${page?'<button data-styles>Fighting styles</button>':''}
        <button data-dismiss aria-label="Close skills">${icon('close')}</button></div>
      <div class="ab-body"><nav aria-label="Skills">${names.map(k=>`
        <button data-art="${k}" aria-pressed="${k===key}" aria-label="${title(k)}, level ${level(k)}, ${points(k)} points">
          ${icon(k)} <span>${title(k)}</span>${points(k)?'<i></i>':''}<b>${level(k)}</b>
        </button>`).join('')}</nav>
      <div class="ab-pages">
        <div class="ab-info"><h3>${title(key)} <small>Lv. ${l}</small></h3>
          <span>${l===cap ? 'Max level' : xp+' / '+next+' XP'}</span>
          <div class="ab-line"><div style="width:${l===cap?100:100*xp/next}%"></div></div>
          <small>+${Math.round(100*(power(key)-1))}% ${a[0]}</small>
          <small>${spent===talentCount ? 'Mastered' : points(key)+' point'+(points(key)===1?'':'s')+' available'}</small>
        </div>
        <div class="ab-chart"><div class="ab-sky"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          ${parents.map((from,i)=>from.map(j=>{
            const [x,y] = positions[j], [u,v] = positions[i], mid = (x+u)/2
            return `<path class="${own(j)&&own(i)?'lit':own(j)?'gold':''}" d="M${x} ${y} C${mid} ${y} ${mid} ${v} ${u} ${v}"/>`
          }).join('')).join('')}</svg>
          ${positions.map(([x,y],i)=>`<button data-knot="${i}" class="${state(i)}" aria-label="${a[i+3]}, ${state(i)}" aria-pressed="${selected===i}" style="--x:${x}%;--y:${y}%">
            <span>${icon(symbols[i])}</span><b>${a[i+3]}</b>
          </button>`).join('')}
        </div>
        </div>
        <div class="ab-detail" aria-live="polite"><div><strong>${a[selected+3]}</strong><p>${describe(selected)}</p></div>
          <button data-learn ${ready?'':'disabled'}>${hint}</button></div>
      </div>${magic?spellbook({has,power,speed},selected):''}</div>`
    bookNav(panel,'KeyK')
  }

  panel.addEventListener('click', event => {
    const btn = event.target.closest('button')
    if (!btn || btn.closest('.bookNav')) return
    const {art,knot} = btn.dataset
    if (btn.hasAttribute('data-dismiss')) return close()
    if(page?.active||btn.hasAttribute('data-styles')){
      if(page.click(btn)){
        draw()
        panel.querySelector('[data-school][aria-pressed=true]')?.focus({preventScroll:true})
      }
      return
    }
    if(btn.hasAttribute('data-roost'))return document.querySelector('#actions [data-key="KeyO"]').click()
    if (art) {
      key = art
      selected = parents.findIndex((_,i)=>!has(key,i)&&available(key,i))
      if (selected<0) selected=talentCount-1
    } else if (knot!=null) selected = Number(knot)
    else if (btn.hasAttribute('data-learn')) learn(key,selected)
    draw()
    panel.querySelector(art ? '[data-art="'+art+'"]' : '[data-knot="'+selected+'"]').focus({preventScroll:true})
  })
  panel.addEventListener('cancel', e=>{e.preventDefault(); close()})
  return {equipment,reward:rules.reward,focus,bindStyles,award,level,progress,power,speed,has,points,learn,toggle,close,get open(){return panel.open}}
}
