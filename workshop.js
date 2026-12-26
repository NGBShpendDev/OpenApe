import {styleSlots,accessoryKey,cuts} from './wardrobe.js'
import {patterns} from './settlement.js'
import {gearCatalog,recipes,synergy,maxForge} from './equipment.js'
import {targetSlot,slotNames} from './tide.js'
import {sound} from './foley.js'

const img=id=>`<img src="art/armory/icon-${id}.webp" alt="">`
const labels={logs:'Logs',herbs:'Herbs',fish:'Fish',meals:'Meals',ward:'Wards'}
const units={damage:'% damage',guard:'% resist',mana:' mana/s',health:' health',stamina:' stamina/s'}
const format=(key,n)=>(n>0?'+':'')+n+units[key]
const formatAll=stats=>Object.entries(stats).map(([k,n])=>format(k,n)).join(' · ')
const filters={all:'All',owned:'Owned',weapon:'Weapons',outfit:'Robes',armor:'Armor',jewels:'Jewelry',craft:'Recipes'}
const eligible=(item,f,bag)=>f==='all'||f===item.slot||f==='armor'&&['helmet','chest','gloves','boots'].includes(item.slot)||f==='jewels'&&['ring','amulet'].includes(item.slot)||f==='craft'&&item.id in recipes||f==='owned'&&Object.hasOwn(bag.owned,item.id)

export function workshop(root,save,bag,apply,inspect,back,id='tideglass'){
 let filter='all'
 root.innerHTML=`<section class="workshop">
   <header><button data-pack>‹ Pack</button><h2 id="panelTitle">Gear workshop</h2><small></small></header>
   <div class="bench"><div class="collection"><nav aria-label="Filter collection"></nav>
   <div class="gearGrid"></div><section class="savedSets"></section></div>
   <section class="pattern"></section></div>
   <div role="status"></div></section>`
 const box=root.querySelector('.workshop'),find=s=>box.querySelector(s)
 const rank=i=>bag.owned[i]?' +'+bag.owned[i]:''
 const worn=item=>Object.values(save.gear).includes(item.id)
 const owned=i=>Object.hasOwn(bag.owned,i)
 const items=Object.values(gearCatalog)
 function draw(message=''){
   const list=items.filter(item=>eligible(item,filter,bag))
   if(!list.some(item=>item.id===id))id=list[0].id
   const item=gearCatalog[id],job=bag.plan(id)
   const legendary=bag.inventory.find(id,[Object.values(save.inventory.worn),...bag.inventory.carried()])?.artisan?.legendary
   const preview={...save.gear,[targetSlot(save.gear,item)]:id}
   const next=bag.totals(preview),bonus=synergy(preview)
   find('header small').textContent=Object.keys(bag.owned).length+' / '+items.length+' collected'
   find('nav').innerHTML=Object.entries(filters).map(([f,name])=>
     `<button data-filter="${f}" aria-pressed="${filter===f}">${name}</button>`).join('')
   find('.gearGrid').innerHTML=list.map(it=>{
     const k=it.id
     const state=worn(it)?'Equipped':!owned(k)?k in recipes?'Recipe':'Uncollected':!bag.canWear(k)?'Level '+bag.required(k):it.rarity.name
     return `<button data-piece="${k}" style="--jewel:${it.rarity.color}" aria-pressed="${id===k}" title="${it.name} · ${state}">
       ${img(k)}<span>${it.name}${rank(k)}</span><small>${state}</small></button>`
   }).join('')
   find('.savedSets').innerHTML='<h3>Saved loadouts</h3>'+bag.presets.map((pair,i)=>{
     const look=bag.presetLooks[i]
     const same=pair&&[...Object.keys(styleSlots),'color'].every(k=>look[k]===bag.look[k])&&Object.keys(slotNames).every(s=>pair[s]===save.gear[s])
     const custom=Object.keys(styleSlots).filter(k=>look[k]).map(k=>cuts[accessoryKey(pair,k,look)].name+' '+styleSlots[k].toLowerCase())
     if(look.color)custom.push(`<i style="display:inline-block;width:10px;height:10px;border:1px solid #ebcf95;background:${look.color}"></i> ${look.color.toUpperCase()}`)
     return `<div><b>0${i+1}</b>${pair?img(pair.weapon)+img(pair.outfit):''}
       <span>${pair?gearCatalog[pair.weapon].name+' · '+gearCatalog[pair.outfit].name+' · '+Object.keys(pair).length+' pieces':'Empty loadout'}${pair&&custom.length?'<small>'+custom.join(' · ')+'</small>':''}</span>
       <button data-store="${i}" ${same?'disabled':''}>${pair?'Overwrite':'Save worn'}</button>
       ${pair?`<button data-wear="${i}" ${same?'disabled':''}>${same?'Active':'Wear'}</button>`:''}</div>`
   }).join('')
   const changes=Object.keys(next).map(k=>{
     const diff=next[k]-bag.stats[k]
     return diff?`<span class="${diff<0?'loss':'gain'}">${format(k,diff)}</span>`:''
   }).join('')
   const cost=job?Object.entries(job.cost).map(([key,n])=>
     `<span class="${save[key]>=n?'':'loss'}">${labels[key]} <b>${save[key]||0} / ${n}</b></span>`).join(''):''
   find('.pattern').style.setProperty('--jewel',item.rarity.color)
   find('.pattern').innerHTML=`<div class="sample">${img(id)}</div>
     <small>${legendary?"Legendary":item.rarity.name} · ${item.kind} · Level ${bag.required(id)}</small>
     <h3>${legendary?patterns[item.slot][0]+" · ":""}${item.name}${rank(id)}</h3>
     <p>${formatAll(bag.itemStats(id))||'Standard issue'}</p>
     ${bonus?`<p class="gain">${bonus.name} · ${formatAll(bonus.stats)}</p>`:id in recipes?'<p>Pair Duskflight with Tideglass or Stormbell for a set bonus.</p>':''}
     ${changes?`<div class="compareGear">If equipped ${changes}</div>`:''}
     ${job?`<div class="stock">${cost}</div>
       <button class="make" data-rank="${job.rank}" ${job.ready?'':'disabled'}>${job.rank?'Reinforce to +'+job.rank+' · '+(item.slot==='weapon'?'+2% damage':'+4 health'):'Craft '+item.name}</button>`:
       `<p>${owned(id)?'Fully reinforced · +'+maxForge:'Found on '+item.source}</p>`}
     <div class="tools"><button data-inspect>Inspect in 3D</button>
     ${owned(id)?`<button data-put ${worn(item)||!bag.canWear(id)?'disabled':''}>${worn(item)?'Equipped':bag.canWear(id)?'Equip':'Needs level '+bag.required(id)}</button>`:''}</div>`
   find('[role=status]').textContent=message
 }
 box.onclick=e=>{
   const b=e.target.closest('button')
   if(!b||b.disabled)return
   const d=b.dataset
   if('pack' in d)return back()
   if('inspect' in d)return inspect(id)
   if('filter' in d){filter=d.filter;draw();return}
   if('piece' in d){id=d.piece;draw();return}
   const item=gearCatalog[id]
   let msg=''
   if('rank' in d&&bag.forge(id,Number(d.rank)))msg=(Number(d.rank)?'Reinforced ':'Crafted ')+item.name+rank(id)
   if('put' in d&&apply({...save.gear,[targetSlot(save.gear,item)]:id},targetSlot(save.gear,item)))msg='Equipped '+item.name
   if('store' in d&&bag.remember(Number(d.store)))msg='Saved current gear to loadout 0'+(1+Number(d.store))
   if('wear' in d&&apply(bag.presets[d.wear],'pair'))msg='Equipped loadout 0'+(1+Number(d.wear))
   if(msg)sound('take')
   draw(msg)
 }
 draw()
}
