import {styleSlots,accessoryKey,cuts,unlocks} from '../../wardrobe.js'
import {gearCatalog} from '../../equipment.js'

const pigments={
  Garnet:'#a52937',Ember:'#df632f',Honey:'#e5ab42',Fern:'#629342',Jade:'#168365',Lagoon:'#148da4',
  Sapphire:'#3056c4',Iris:'#703dc1',Orchid:'#bd4483',Ivory:'#ebdfbe',Slate:'#667488',Ink:'#202234'
}

// Only the draft reaches the turntable until Apply. Gear remains in its sockets.
export function tailor(frame,{gear,equipment,look,show,close}){
  const find=s=>frame.querySelector(s)
  const slots=Object.keys(styleSlots)
  let slot='helmet',draft={...look},view='front'
  frame.dataset.mixing='true'
  frame.dataset.figure='true'
  find('.mixRack').innerHTML=`<button data-cancel>‹ Back to gear</button>
    <div class="switch">${slots.map(k=>`<button data-part="${k}">${styleSlots[k]}</button>`).join('')}</div>
    <div class="switch"><button data-cut="">Auto</button><button data-cut="match">Match robe</button></div>
    <div class="swatches"></div><small>Auto follows equipped gear. Match robe follows the outermost robe.</small>`
  find('.mixControls').innerHTML=`<h3>Mix &amp; dye</h3><div class="choices"></div>
    <div class="colorTitle">Dominant color <button data-dye="">Original colors</button></div>
    <div class="pigments">${Object.entries(pigments).map(([name,c])=>`<button title="${name}" aria-label="${name}" data-dye="${c}" style="--pigment:${c}"></button>`).join('')}</div>
    <label class="bespoke"><input aria-label="Custom dominant color" type="color"> Custom color <output></output></label>
    <small role="status"></small><div class="mixActions"><button data-clear>Reset all</button>
    <button data-save>${equipment?'Apply look':'Keep preview'}</button></div>`
  const allowed=(s,key)=>!equipment||equipment.canStyle(s,key)
  const level=(key,s=slot)=>Math.min(...unlocks(key,s).map(id=>equipment?.required(id)??gearCatalog[id].level))
  const icon=(key,s)=>s==='robe'?unlocks(key,s)[0]:key+'-'+s
  function list(){
    find('[data-cut="match"]').hidden=slot==='robe'
    const rack=find('.swatches')
    rack.scrollTo(0,0)
    rack.innerHTML=Object.keys(cuts).sort((a,b)=>level(a)-level(b)).map(key=>{
      const item=cuts[key],lock=!allowed(slot,key)
      return `<button data-cut="${key}" title="${item.name}" aria-label="${item.name}${lock?', locked':''}">
        <img alt="" src="art/armory/icon-${icon(key,slot)}.webp"><span>${item.name}</span>
        ${lock?`<i>Lv ${level(key)}${item.magic?' · M'+item.magic:''}</i>`:''}</button>`
    }).join('')
    const selected=rack.querySelector('[data-cut="'+draft[slot]+'"]')
    if(selected)selected.scrollIntoView({block:'nearest',inline:'nearest'})
  }
  function render(){
    const locked=slots.find(s=>!allowed(s,draft[s]))
    for(const [name,value] of Object.entries({part:slot,cut:draft[slot]||'',dye:draft.color||'',view})){
      for(const b of frame.querySelectorAll('[data-'+name+']'))b.setAttribute('aria-pressed',b.dataset[name]===value)
    }
    find('.choices').innerHTML=slots.map(s=>{
      const key=accessoryKey(gear,s,draft)
      return `<div><img src="art/armory/icon-${icon(key,s)}.webp" alt=""><span>${styleSlots[s]}</span><b>${cuts[key].name}</b></div>`
    }).join('')
    find('.bespoke input').value=draft.color||'#237c79'
    find('output').textContent=draft.color?.toUpperCase()||'Original'
    const item=cuts[draft[locked]]
    find('.mixControls small').textContent=locked?
      `${item.name} ${styleSlots[locked].toLowerCase()} · Requires hero level ${level(draft[locked],locked)}${item.magic?' and Magic '+item.magic:''}.`:
      equipment?'Cosmetic only · Stats and set bonuses stay the same.':'Preview only · Saves stay unchanged'
    find('[data-save]').disabled=!!locked
    show(gear,view,draft)
  }
  function click(b){
    const d=b.dataset
    if('cancel' in d)return close()
    if('save' in d)return close(draft)
    if('part' in d){slot=d.part;list()}
    if('view' in d)view=d.view
    if('cut' in d){if(d.cut)draft[slot]=d.cut;else delete draft[slot]}
    if('dye' in d){if(d.dye)draft.color=d.dye;else delete draft.color}
    if('clear' in d)draft={}
    render()
  }
  find('.bespoke input').oninput=e=>{draft.color=e.target.value;render()}
  list()
  render()
  find('[data-cancel]').focus({preventScroll:true})
  return {click,render}
}
