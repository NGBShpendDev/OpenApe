import {styleSlot} from './wardrobe.js'
import {tailor} from './art/armory/tailor.js'
import {explain} from './items.js'
import {slotNames,baseSlot,sockets,targetSlot,orderByKey,setsFor} from './tide.js'
import {setPanel} from './market.js'
import {loadout} from './art/armory/catalog.js'
import {studio} from './art/armory/studio.js'
import {sound} from './foley.js'
import {gearCatalog,maxForge,ids,slots} from './equipment.js'

let viewer,observer
// A single turntable follows the player between the pack and the armory.
export function mountFigure(stage,show){
  viewer??=studio()
  viewer.then(v=>{
    if(!stage.isConnected||stage.closest('dialog')?.open===false)return
    observer?.disconnect()
    stage.replaceChildren(v.canvas)
    const resize=()=>{
      if(!stage.isConnected||stage.closest('dialog')?.open===false){watch.disconnect();return}
      v.resize(stage.clientWidth,stage.clientHeight)
    }
    const watch=new ResizeObserver(resize)
    observer=watch
    watch.observe(stage)
    resize()
    v.reset()
    show(v)
  }).catch(error=>{
    console.error(error)
    stage.textContent='Preview unavailable'
    viewer=null
  })
}
const list={...slots,ring2:slots.ring}
const sequence=Object.keys(slotNames)
export function cycleGear(data,slot,step){
  const gear=ids(data),items=list[slot]
  const i=items.findIndex(item=>item.id===gear[slot])
  gear[slot]=items[(i+step+items.length)%items.length].id
  return gear
}
const portrait=item=>`<img src="art/armory/icon-${item.id}.webp" alt="">`
export function gearHud(save,apply,equipment){
  const shortcut=document.getElementById('gearShortcut')
  let timer
  function update(gear,changed){
    const equipped=loadout(gear)
    shortcut.innerHTML=portrait(equipped.weapon)+portrait(equipped.outfit)+'<span id="portrait"><img alt="" src="art/ape.webp"></span><kbd>U</kbd>'
    shortcut.children[0].style.borderColor=gearCatalog[equipped.weapon.id].rarity.color
    shortcut.children[1].style.borderColor=gearCatalog[equipped.outfit.id].rarity.color
    shortcut.title=equipped.weapon.name+' · '+equipped.outfit.name+'\nU · Armory\n[ ] · Change weapon\nShift + [ ] · Change outfit'
    if(!changed)return
    const item=equipped[changed],notice=document.getElementById('gearNotice')
    notice.innerHTML=`<small>${changed==='helmet'?'Wizard hat':changed} equipped</small><strong>${item.name}</strong>`
    notice.hidden=false
    clearTimeout(timer)
    timer=setTimeout(()=>notice.hidden=true,1900)
    sound('take')
  }
  update(save.gear)
  return {
    apply(gear,slot){
      if(apply(gear,slot)===false)return false
      update(gear)
      return true
    },
    cycle(slot,step){
      let next=save.gear
      do next=cycleGear(next,slot,step)
      while(!equipment.canWear(next[slot])&&next[slot]!==save.gear[slot])
      if(next[slot]===save.gear[slot]){
        const notice=document.getElementById('gearNotice')
        notice.innerHTML='<small>No other usable '+slot+'</small><strong>U · View gear</strong>'
        notice.hidden=false
        clearTimeout(timer)
        timer=setTimeout(()=>notice.hidden=true,1900)
        return
      }
      if(apply(next,slot)===false)return
      update(next,slot)
    }
  }
}

export function armory(root,{gear,crowned=false,apply,back,equipment,inspect,manage,shop,region=0,baseHealth=100,manaRate=9}){
  let slot=gearCatalog[inspect]?targetSlot(gear,gearCatalog[inspect]):'weapon',view='front',preview
  const equipped=ids(gear)
  let selected={...equipped}
  if(inspect)selected[slot]=inspect
  const button=(attr,id,label)=>`<button data-${attr}="${id}">${label}</button>`
  root.innerHTML=`<header class="forgeTitle">
    ${back?'<button data-back>‹ &nbsp; Pack</button>':'<span>Mudtopia</span>'}
    <h2 id="panelTitle">Armory</h2>${manage?'<button data-manage>Workshop ›</button>':'<span>Collection</span>'}
    </header>
    <section class="atelier">
    <div class="rack">
      <div class="outfitSlots"></div>
      <div class="catalogLabel"></div>
      <div class="pieces"></div>
    </div>
    <div class="mixRack"></div>
    <div class="display">
      <div class="dial" aria-hidden="true"></div>
      <div class="model">Preparing preview…</div>
      <span class="position"></span>
      <button class="compare" aria-pressed="false" hidden>Hold C to compare</button>
      <button class="turn" data-step="-1" aria-label="Previous item">‹</button>
      <button class="turn" data-step="1" aria-label="Next item">›</button>
      <div class="switch perspectives">
        ${button('view','front','Front')}${button('view','figure','Back')}
        ${button('view','detail','Detail')}${button('view','whole','Full length')}
        ${button('view','cloak','Embroidery')}${button('view','piece','Detail')}
      </div>
      <small>Drag to rotate &nbsp; · &nbsp; Scroll to zoom &nbsp; · &nbsp; Double-click to reset</small>
    </div>
    <div class="inscription">
      <div class="wearing"></div>
      <div aria-live="polite" class="description"></div>
      <div class="commit">${apply?'<button data-equip></button><small></small>':'<small>Preview only · Saves stay unchanged</small>'}</div>
    </div>
    <div class="mixControls"></div>
    </section>
    <div class="gearKeys">${shop?'<button data-market>River Guild &nbsp; <span class="crowns">'+equipment.gold+' Mudmarks</span></button>':''}<span><kbd>←</kbd><kbd>→</kbd> Browse</span><span><kbd>↑</kbd><kbd>↓</kbd> Switch slot</span>
      ${apply?'<span><kbd>Enter</kbd> Equip</span><span><kbd>Esc</kbd> Close</span>':''}</div>`
  const find=sel=>root.querySelector(sel)
  const stage=find('.model')
  const compare=find('.compare')
  let fullSet=false,mixer,look=equipment?.look||{}
  function previewLook(){
    if(fullSet)return {color:look.color}
    const style={...look}
    if(view==='piece'||selected[slot]!==equipped[slot])delete style[styleSlot(slot)]
    return style
  }
  function mix(){
    compareWithWorn(false)
    const data=apply?equipped:selection()
    mixer=tailor(frame,{gear:data,equipment,look,
      show:(gear,mode,draft)=>preview?.show(gear,mode,crowned,0,null,equipment?.owned,draft),
      close(draft){
        if(draft){
          if(apply&&apply({...equipped,look:draft},'look')===false)return
          look=equipment?.look||draft
          if(apply)selected={...equipped}
          else selected={...data}
          slot=selected.chest?'chest':'outfit'
          view='front'
        }
        delete frame.dataset.mixing
        mixer=null
        if(draft)choose(slot)
        else draw()
        find('[data-mix]').focus({preventScroll:true})
      }
    })
  }
  function selection(){
    const data=apply?{...equipped,[slot]:selected[slot]}:{...selected}
    if(fullSet){
      const set=gearCatalog[selected[slot]].set
      for(const k of ['helmet','chest','gloves','boots','ring','amulet','weapon'])data[k]=set+'-'+k
      if(data.ring2===data.ring)delete data.ring2
    }else if(data.ring&&data.ring===data.ring2){
      delete data[slot==='ring'?'ring2':'ring']
    }
    return data
  }
  function compareWithWorn(held){
    if(compare.hidden||held===(compare.getAttribute('aria-pressed')==='true'))return
    compare.setAttribute('aria-pressed',held)
    compare.textContent=held?'Showing equipped':'Hold C to compare'
    preview?.show(held?equipped:selection(),view,crowned,0,slot,equipment?.owned,held?look:previewLook())
  }
  function draw(step=0){
    const data=selection()
    const item=gearCatalog[data[slot]],items=list[slot]
    const index=items.findIndex(row=>row.id===item.id)
    const frame=find('.atelier')
    find('.catalogLabel').textContent=slotNames[slot]+'   ·   '+items.length
    find('.outfitSlots').innerHTML=sequence.map(k=>{
      const piece=gearCatalog[equipped[k]]
      const icon=piece||gearCatalog[list[k][0].id]
      return `<button data-slot="${k}" title="${slotNames[k]} · ${piece?.name||'Empty'}" class="${piece?'':'vacantSlot'}" style="--gem:${icon.rarity.color}">
        ${portrait(icon)}<span>${slotNames[k]}</span></button>`
    }).join('')+'<button data-mix><i aria-hidden="true"></i>Mix &amp; dye</button>'
    frame.style.setProperty('--stone',item.rarity.color)
    frame.style.setProperty('--vista','url(art/regions/'+item.land.toLowerCase().replaceAll(' ','-')+'.webp)')
    find('.position').textContent=fullSet?'Full set':String(index+1).padStart(2,'0')+' / '+String(items.length).padStart(2,'0')
    frame.dataset.figure=['front','figure'].includes(view)
    for(const key of ['slot','view','item']){
      for(const el of frame.querySelectorAll('[data-'+key+']')){
        el.setAttribute('aria-pressed',el.dataset[key]===({slot,view,item:item.id})[key])
        if(key==='item')el.classList.toggle('worn',!!apply&&el.dataset.item===equipped[slot])
        if(key==='view'){
          const mode=el.dataset.view
          el.hidden=mode==='piece'?!sockets.includes(slot)&&slot!=='outfit':mode==='cloak'?!['outfit','chest'].includes(slot):['detail','whole'].includes(mode)&&slot!=='weapon'
        }
      }
    }
    const worn=gearCatalog[equipped[slot]]
    const rank=equipment?.owned[item.id]||0
    const required=equipment?.required(item.id)??item.level
    const owned=!apply||Object.hasOwn(equipment.owned,item.id)
    const locked=apply&&required>equipment.level()
    const broken=apply?equipment.active.filter(s=>!setsFor(data).some(n=>n.key===s.key&&n.count>=4)):[]
    const clash=item.slot==='ring'&&equipped[slot==='ring'?'ring2':'ring']===item.id
    if(apply)find('.wearing').innerHTML=!worn?'<div class="bare">Empty slot &nbsp; · &nbsp; Hero level '+equipment.level()+'</div>':`<button data-worn="${slot}" style="--worn:${worn.rarity.color}">
        ${portrait(worn)}<span><small>Equipped · ${worn.rarity.name}</small>${worn.name}${suffix(worn.id)}</span></button>`
    find('.description').innerHTML=`<div class="provenance"><b>${item.rarity.name}</b><span class="${locked?'need':''}">Lv. ${required}${item.magic?' · Magic '+item.magic:''}</span></div>
      <h3>${fullSet?orderByKey[item.set].name:item.name+suffix(item.id)}</h3><div class="origin">${fullSet?'Full set preview':item.kind} · ${item.land}</div>
      ${apply?compareStats(equipment.stats,equipment.totals(data),slot,baseHealth,manaRate):''}
      ${item.set?setPanel(item,data):'<p>'+item.lore+'</p>'}
      ${broken.length?'<div class="lostPower">Loses '+broken.map(s=>s.power).join(' · ')+'</div>':''}
      ${item.set?'<button data-try aria-pressed="'+fullSet+'">'+(fullSet?'Return to single item':'Preview '+orderByKey[item.set].name+' set')+'</button>':''}`
    if(apply){
      const equip=find('[data-equip]')
      const same=equipped[slot]===item.id
      const remove=same&&sockets.includes(slot)
      equip.disabled=fullSet||clash||same&&!remove||!equipment.canWear(item.id)
      compare.setAttribute('aria-pressed',false)
      compare.textContent='Hold C to compare'
      compare.hidden=same&&!fullSet
      equip.textContent=fullSet?'Preview only':clash?'Worn on other hand':remove?'Unequip':same?'✓  Equipped':!owned?'Not collected':locked?'Requires level '+required:'Equip '+(slot==='helmet'?'wizard hat':baseSlot(slot))
      const source=item.source.startsWith('Craft ')?item.source:'Drops from '+item.source
      const info=find('.commit small')
      info.textContent=!owned?source:locked?'Collected · Hero level '+equipment.level():
        required!==item.level?'Legacy gear · Level requirement waived':item.tier===0?item.source:
        rank===maxForge?'Fully reinforced · Extras grant a ward':'Reinforcement '+rank+' / '+maxForge+' · Upgrade in the workshop'
      if(owned&&!equipment.canWear(item.id)){
        info.textContent=explain(equipment.check(item.id))
        if(!locked)equip.textContent='Requirements unmet'
      }
      if(look[styleSlot(slot)]&&!equip.disabled)info.textContent='Mix & dye controls the visible style for this slot.'
      if(fullSet)info.textContent='Return to a single item to equip or buy it.'
      if(!fullSet&&!owned&&shop&&item.price){
        const buy=document.createElement('button')
        buy.dataset.purchase=item.id
        buy.textContent='Visit merchant · '+equipment.price(item.id,region)+' Mudmarks'
        info.append(buy)
      }
    }
    const active=find('.pieces [aria-pressed=true]'),scroller=find('.pieces')
    if(active&&scroller.scrollWidth>scroller.clientWidth){
      const d=active.getBoundingClientRect().left-scroller.getBoundingClientRect().left
      if(d<0)scroller.scrollLeft+=d
      else if(d+active.offsetWidth>scroller.clientWidth)scroller.scrollLeft+=d+active.offsetWidth-scroller.clientWidth
    }
    if(active&&scroller.scrollHeight>scroller.clientHeight){
      const d=active.getBoundingClientRect().top-scroller.getBoundingClientRect().top
      if(d<0)scroller.scrollTop+=d
      else if(d+active.offsetHeight>scroller.clientHeight)scroller.scrollTop+=d+active.offsetHeight-scroller.clientHeight
    }
    preview?.show(data,view,crowned,step,slot,equipment?.owned,previewLook())
  }
  function suffix(id){
    return equipment?.owned[id]?' +'+equipment.owned[id]:''
  }
  function choose(category){
    fullSet=false
    slot=category
    if(!selected[slot]){
      const free=it=>!Object.values(equipped).includes(it.id)
      selected[slot]=list[slot].find(it=>equipment?.canWear(it.id)&&free(it))?.id||list[slot].find(free)?.id||list[slot][0].id
    }
    if(!['front','figure'].includes(view))view=slot==='outfit'?'figure':'front'
    find('.pieces').innerHTML=list[slot].map(({id})=>{
      const item=gearCatalog[id],color=item.rarity.color
      const missing=apply&&!Object.hasOwn(equipment.owned,id)
      const level=equipment?.required(id)??item.level
      const state=missing?'Uncollected':apply&&equipment.level()<level?'Locked':''
      return `<button data-item="${id}" style="--gem:${color}" class="${missing?'missing':''}" title="${item.name} · ${item.source}">
        ${portrait(item)}<span>${item.name}${suffix(id)}<small>${item.rarity.name} · Lv. ${level}</small></span>
        ${state?'<i aria-label="'+state+'">'+(missing?'◇':'◆')+'</i>':''}</button>`
    }).join('')
    draw()
  }
  function step(direction){
    fullSet=false
    const i=list[slot].findIndex(it=>it.id===selected[slot])
    selected[slot]=list[slot][(i+direction+list[slot].length)%list[slot].length].id
    draw(direction)
  }
  function wear(){
    if(!apply||find('[data-equip]').disabled)return
    const next=selection()
    if(equipped[slot]===selected[slot])delete next[slot]
    if(!apply(next,slot)){find('.commit small').textContent='Free a pack slot before swapping gear.';return}
    if(next[slot])equipped[slot]=next[slot]
    else delete equipped[slot]
    sound('take')
    draw()
    focusItem()
  }
  if(back)find('[data-back]').onclick=back
  if(shop)find('[data-market]').onclick=()=>shop(selected[slot])
  if(manage)find('[data-manage]').onclick=()=>manage(selected[slot])
  const frame=find('.atelier')
  compare.onpointerdown=e=>{
    compare.setPointerCapture(e.pointerId)
    compareWithWorn(true)
  }
  compare.onlostpointercapture=compare.onblur=()=>compareWithWorn(false)
  const focusItem=()=>find('[data-item][aria-pressed=true]').focus({preventScroll:true})
  frame.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    if(mixer)return mixer.click(b)
    if(b.hasAttribute('data-mix'))return mix()
    const {slot:category,item,step:delta,view:mode,worn}=b.dataset
    if(b.dataset.purchase)return shop(b.dataset.purchase)
    if(b.hasAttribute('data-try')){
      fullSet=!fullSet
      if(!['front','figure'].includes(view))view='front'
      draw(1)
      return
    }
    if(category)choose(category)
    if(worn){selected[worn]=equipped[worn];choose(worn)}
    if(item&&(fullSet||item!==selected[slot])){
      fullSet=false
      const dir=list[slot].findIndex(it=>it.id===item)-list[slot].findIndex(it=>it.id===selected[slot])
      selected[slot]=item
      draw(Math.sign(dir))
    }
    if(delta){step(Number(delta));focusItem()}
    if(mode){view=mode;draw()}
    if(b.hasAttribute('data-equip'))wear()
  }
  frame.tabIndex=-1
  frame.onkeyup=e=>{
    if(e.code==='KeyC'||e.target===compare&&['Space','Enter'].includes(e.code))compareWithWorn(false)
  }
  frame.onfocusout=e=>{if(!frame.contains(e.relatedTarget))compareWithWorn(false)}
  frame.onkeydown=e=>{
    if(mixer)return
    if(e.altKey||e.ctrlKey||e.metaKey)return
    if(e.code==='KeyC'||e.target===compare&&['Space','Enter'].includes(e.code)){
      e.preventDefault()
      compareWithWorn(true)
      return
    }
    if(['ArrowLeft','ArrowRight','BracketLeft','BracketRight'].includes(e.code))step(e.code.endsWith('Left')?-1:1)
    else if(['ArrowUp','ArrowDown'].includes(e.code))choose(sequence[(sequence.indexOf(slot)+(e.code==='ArrowUp'?-1:1)+sequence.length)%sequence.length])
    else if(e.key==='Enter'&&(e.target===frame||e.target.matches('[data-item]')))wear()
    else return
    e.preventDefault()
    focusItem()
  }
  choose(slot)
  frame.focus({preventScroll:true})
  mountFigure(stage,v=>{preview=v;if(mixer)mixer.render();else draw()})
}

// Values reflect the whole loadout after exchanging only the selected slot.
function compareStats(worn,next,slot,health,mana){
  const rows=[
    ['damage','Hero damage',100,'%'],
    ['health','Max health',health,''],
    ['guard','Damage resist',0,'%'],
    ['mana','Mana / sec',mana,''],
    ['stamina','Stamina / sec',18,'']
  ]
  // An outfit swap can change damage when a matching set is made or broken.
  const table=rows.filter(([key])=>next[key]!==worn[key]||key!==(['weapon','gloves','ring','ring2','amulet'].includes(slot)?'health':'damage'))
  return '<div class="statTable"><div><span>Loadout</span><span>Now</span><span>New</span><span title="Change" aria-label="Change">Δ</span></div>'+
    table.map(([key,label,base,unit])=>{
      const diff=next[key]-worn[key]
      const arrow=diff>0?'+'+diff:diff<0?'−'+Math.abs(diff):'—'
      const tone=diff>0?'gain':diff<0?'loss':''
      return `<div class="${tone}" data-stat="${key}"><span>${label}</span><span>${base+worn[key]}${unit}</span><b>${base+next[key]}${unit}</b><em>${arrow}</em></div>`
    }).join('')+'</div>'
}
