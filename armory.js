import {weapons,vestments,loadout} from './art/armory/catalog.js'
import {studio} from './art/armory/studio.js'

let viewer
const list={weapon:weapons,outfit:vestments}
export function armory(root,{gear,crowned=false,apply,back}){
  const current=loadout(gear)
  let slot='weapon',view='detail'
  const selected={weapon:current.weapon.id,outfit:current.outfit.id}
  const equipped={...selected}
  const button=(attr,id,label)=>`<button data-${attr}="${id}">${label}</button>`
  root.innerHTML=`<header class="forgeTitle">
    ${back?'<button data-back>‹ &nbsp; Pack</button>':'<span>Mudtopia</span>'}
    <h2 id="panelTitle">Armory</h2>
    <span>${apply?'Appearance':'Collection'}</span></header>
    <section class="atelier">
    <div class="rack">
      <div class="switch">${button('slot','weapon','Weapons')}${button('slot','outfit','Outfits')}</div>
      <div class="pieces"></div>
    </div>
    <div class="display">
      <div class="dial" aria-hidden="true"></div>
      <div class="model">Preparing preview…</div>
      <div class="switch perspectives">
        ${button('view','detail','Detail')}${button('view','whole','Full length')}${button('view','figure','On hero')}
        ${button('view','cloak','Embroidery')}${button('view','front','Front')}
      </div>
      <small>Drag to rotate &nbsp; · &nbsp; Scroll to zoom</small>
    </div>
    <div class="inscription">
      <div aria-live="polite" class="description"></div>
      ${apply?'<button data-equip></button><small>Appearance only · Keeps all spells</small>':'<small>Preview only · Saves stay unchanged</small>'}
    </div>
    </section>`
  const find=sel=>root.querySelector(sel)
  const stage=find('.model')
  let preview
  function draw(){
    const item=loadout(selected)[slot]
    root.style.setProperty('--stone','#'+item.color.toString(16).padStart(6,'0'))
    for(const key of ['slot','view','item']){
      for(const el of root.querySelectorAll('[data-'+key+']')){
        el.setAttribute('aria-pressed',el.dataset[key]===({slot,view,item:item.id})[key])
        if(key==='item')el.classList.toggle('worn',!!apply&&el.dataset.item===equipped[slot])
        if(key==='view'){
          const mode=el.dataset.view
          if(mode==='figure')el.textContent=slot==='outfit'?'Back':'On hero'
          else el.hidden=(slot==='outfit')!==['cloak','front'].includes(mode)
        }
      }
    }
    find('.description').innerHTML=`<span>${item.land}</span><h3>${item.name}</h3>
      <b>${item.kind}</b><p>${item.lore}</p>`
    if(apply){
      const equip=find('[data-equip]')
      equip.disabled=equipped[slot]===item.id
      equip.textContent=equip.disabled?'✓  Equipped':slot==='weapon'?'Equip weapon':'Equip outfit'
    }
    preview?.show(apply?{...equipped,[slot]:item.id}:selected,view,crowned)
  }
  function choose(category){
    slot=category
    view=slot==='weapon'?'detail':'figure'
    find('.pieces').innerHTML=list[slot].map(item=>button('item',item.id,
      `<img src="art/armory/icon-${item.id}.webp" alt=""><span>${item.name}<small>${item.kind}</small></span>`)).join('')
    for(const b of root.querySelectorAll('[data-item]'))b.onclick=()=>{selected[slot]=b.dataset.item;draw()}
    draw()
  }
  if(back)find('[data-back]').onclick=back
  for(const b of root.querySelectorAll('[data-slot]'))b.onclick=()=>choose(b.dataset.slot)
  for(const b of root.querySelectorAll('[data-view]'))b.onclick=()=>{view=b.dataset.view;draw()}
  if(apply)find('[data-equip]').onclick=()=>{
    equipped[slot]=selected[slot]
    apply({...equipped})
    draw()
  }
  choose(slot)
  viewer??=studio()
  viewer.then(v=>{
    if(!stage.isConnected)return
    preview=v
    stage.replaceChildren(v.canvas)
    const observer=new ResizeObserver(()=>{
      if(!stage.isConnected){observer.disconnect();return}
      v.resize(stage.clientWidth,stage.clientHeight)
    })
    observer.observe(stage)
    draw()
  }).catch(error=>{
    console.error(error)
    stage.textContent='Preview unavailable'
    viewer=null
  })
}
