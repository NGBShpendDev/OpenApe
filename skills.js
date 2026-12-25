import {disciplinePage} from './styles-ui.js'
import {bookNav} from './ui.js'
import {magicTraits,spellbook} from './magic.js'
// The six talents per art are the focus, two power knots, two practice
// knots, and a mastery shared by the two paths. Points stay in their art.
const arts = {
  magic: ['spell damage', 'cast speed', 'Spells cost 25% less mana.', 'Spark', 'Witchfire', 'Spellstorm', 'Quickdraw', 'Still Mind', 'Starfall'],
  vitality: ['maximum health', 'health regeneration', 'Take 15% less damage.', 'Heartbeat', 'Ironblood', 'Old Growth', 'Second Wind', 'Barkskin', 'Undying'],
  fishing: ['fish yield', 'fishing speed', 'Catch one extra fish each time.', 'First Cast', 'Deep Hook', 'River Net', 'Nimble Line', 'Twin Hooks', 'Tidecaller'],
  cooking: ['healing from meals', 'cooking speed', 'Cook one extra meal per batch.', 'Kindling', 'Slow Simmer', 'Rich Broth', 'Hot Coals', 'Shared Pot', 'Royal Feast'],
  woodcutting: ['log yield', 'chopping speed', 'Gather one extra log per cut.', 'First Cut', 'Steel Edge', 'Heartwood', 'Swift Swing', 'Split Grain', 'Timberlord'],
  construction: ['build speed', 'build speed', 'Save one log per build. Minimum cost is one.', 'Footings', 'Oak Frame', 'Iron Nails', 'Quick Set', 'Salvage', 'Masterwork'],
  foraging: ['herb yield', 'foraging speed', 'Gather one extra herb per harvest.', 'Keen Eye', 'Root Lore', 'Moonleaf', 'Light Step', 'Twin Bloom', 'Wildheart'],
  taming: ['mount speed', 'taming speed', 'Taming costs one less item. Minimum cost is one.', 'Trust', 'Long Stride', 'Gale Rider', 'Gentle Call', 'Kinship', 'Beastlord']
}
const names = Object.keys(arts)
const title = s => s[0].toUpperCase() + s.slice(1)
const parents = [[], [0], [1], [0], [3], [2,4]]
const positions = [[50,12], [27,37], [27,63], [73,37], [73,63], [50,86]]
const bonuses = [.1,.15,.15,0,0,.2]
const cap = 21
const threshold = level => 12.5 * (level - 1) * (level + 2)
const icons = {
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
  const data = save.skills ??= {}
  for (const key of names) data[key] ??= {xp:0, learned:[]}
  function level(key) {
    let l = 1
    while (l < cap && data[key].xp >= threshold(l+1)) l++
    return l
  }
  const has = (key, i=4) => data[key].learned.includes(i)
  const points = k => Math.min(6,level(k)-1) - data[k].learned.length
  const available = (k,i) => !parents[i].length || parents[i].some(j => has(k,j))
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
  const power = k => blessing(k) + 1 + (level(k)-1)*.02 + data[k].learned.reduce((v,i)=>v+bonuses[i],0)
  const speed = k => has(k,3) ? 1.3 : 1
  function award(k,xp) {
    const before = level(k)
    if (!Number.isFinite(xp) || xp <= 0 || before === cap) return 0
    data[k].xp = Math.min(threshold(cap),data[k].xp + Math.round(xp * (has(k,3) ? 1.25 : 1)))
    onChange()
    if (panel.open) draw()
    return level(k)-before
  }
  let key = 'magic', selected = 0
  const panel = document.createElement('dialog')
  panel.id = 'artBook'
  panel.setAttribute('aria-label','Skill tree')
  document.body.append(panel)
  const close = () => panel.close()
  function toggle() {
    if (panel.open) return close()
    draw()
    panel.showModal()
    panel.scrollTop=0
  }
  let page
  function bindStyles(book,fighting){
    page=disciplinePage(panel,save,book,fighting,{
      has,power,speed,
      talents:magicTraits.map((desc,i)=>[arts.magic[3+i],['star','flame','bolt','swift','heart','sun'][i],
        (bonuses[i]?'+'+Math.round(100*bonuses[i])+'% spell damage. ':i===4?arts.magic[2]+' ':'')+desc]),
      progress:()=>[data.magic.xp,threshold(level('magic')+1)],
      available:i=>available('magic',i),
      train:i=>{
        if(points('magic')>0&&!has('magic',i)&&available('magic',i)){
          data.magic.learned.push(i);onChange()
        }
      }
    })
  }
  function draw() {
    if(page?.active){page.draw();bookNav(panel,'KeyK');return}
    panel.classList.remove('disciplines')
    const a = arts[key], l = level(key), spent = data[key].learned.length
    const xp = data[key].xp - threshold(l), next = threshold(l+1)-threshold(l)
    const own = i => has(key,i)
    const state = i => own(i) ? 'learned' : available(key,i) && points(key)>0 ? 'ready' : 'locked'
    const magic=key==='magic'
    panel.classList.toggle('magic',magic)
    const symbols=magic?['magic','flame','bolt','swift','soul','star']:[key,'tier','magic','swift','study','mastery']
    const describe = i => {
      if(magic&&i===3)return magicTraits[i]
      const base=i===3 ? `+30% ${a[1]} and +25% ${title(key)} XP.` : i===4 ? a[2] : `+${bonuses[i]*100}% ${a[0]}.`
      return magic?base+' '+magicTraits[i]:base
    }
    const ready = state(selected)==='ready'
    let hint = 'Learn · 1 point'
    if (own(selected)) hint = 'Learned'
    else if (!available(key,selected)) hint = 'Requires ' + parents[selected].map(i=>a[i+3]).join(' or ')
    else if (!points(key)) hint = 'Reach level ' + (l+1)
    const total = names.reduce((sum,k)=>sum+data[k].learned.length,0)
    panel.innerHTML = `
      <div class="ab-header"><h2>Skill tree</h2><span>${total} / 48 talents</span>${page?'<button data-styles>Fighting styles</button>':''}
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
          <small>${spent===6 ? 'Mastered' : points(key)+' point'+(points(key)===1?'':'s')+' available'}</small>
        </div>
        <div class="ab-sky"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          ${parents.map((from,i)=>from.map(j=>{
            const [x,y] = positions[j], [u,v] = positions[i], mid = (y+v)/2
            return `<path class="${own(j)&&own(i)?'lit':own(j)?'gold':''}" d="M${x} ${y} C${x} ${mid} ${u} ${mid} ${u} ${v}"/>`
          }).join('')).join('')}</svg>
          ${positions.map(([x,y],i)=>`<button data-knot="${i}" class="${state(i)}" aria-pressed="${selected===i}" style="left:${x}%;top:${y}%">
            <span>${icon(symbols[i])}</span><b>${a[i+3]}</b>
          </button>`).join('')}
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
    if (art) {
      key = art
      selected = parents.findIndex((_,i)=>!has(key,i)&&available(key,i))
      if (selected<0) selected=5
    } else if (knot!=null) selected = Number(knot)
    else if (btn.hasAttribute('data-learn') && points(key)>0 && !has(key,selected) && available(key,selected)) {
      data[key].learned.push(selected)
      onChange()
    }
    draw()
    panel.querySelector(art ? '[data-art="'+art+'"]' : '[data-knot="'+selected+'"]').focus({preventScroll:true})
  })
  panel.addEventListener('cancel', e=>{e.preventDefault(); close()})
  return {bindStyles,award,level,power,speed,has,points,toggle,close,get open(){return panel.open}}
}
