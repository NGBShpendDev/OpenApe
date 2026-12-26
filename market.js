import {marks} from './wallet.js'
import {gearCatalog,supplyPrices} from './equipment.js'
import {orders,orderByKey,setsFor,formatStats,targetSlot} from './tide.js'
import {sound} from './foley.js'

export const iconFor=id=>'<img alt="" src="art/armory/icon-'+id+'.webp">'
const coin=n=>'<span class="crowns">'+marks(n)+'</span>'
export function setPanel(item,gear){
 if(!item.set)return ''
 const set=orderByKey[item.set],count=setsFor(gear).find(s=>s.key===set.key)?.count||0
 const row=(n,text)=>'<div class="'+(count>=n?'attuned':'')+'"><b>'+n+'</b><span>'+text+'</span></div>'
 return '<section class="attunement"><strong>'+set.name+'<span>'+count+' / 7 pieces</span></strong>'+
   row(2,formatStats(set.pair))+row(4,set.power+' · '+set.effect+' every 8s')+row(6,formatStats(set.full))+'</section>'
}
const goods={logs:'Cypress logs',fish:'Fresh fish',herbs:'Marsh herbs',meals:'Cooked meals'}
const modes={buy:'Buy',sell:'Sell gear',supplies:'Sell supplies',recover:'Buy back'}
const types={all:'All gear',mage:'Mage',weapon:'Weapons',armor:'Armor',jewels:'Jewelry',outfit:'Outfits'}
const group=it=>['ring','amulet'].includes(it.slot)?'jewels':['weapon','outfit'].includes(it.slot)?it.slot:'armor'
export function market(root,save,bag,inspect,region=0,id){
 const local=orders[region]||orders[0]
 let mode='buy',filter='all',confirm=false
 const catalog=Object.values(gearCatalog)
 const owned=id=>Object.hasOwn(bag.owned,id)
 root.innerHTML=`<section class="exchange">
 <header><button data-exit>‹ Armory</button><h2 id="panelTitle">River Guild</h2><div class="purse"></div></header>
 <div class="shopfront"><strong>${local.land} &nbsp; / &nbsp; Armorer</strong>
 <span>${region?'15% off '+local.name+' gear at this stall':'Traveling merchant · Village stalls offer local discounts'}${save.undertow?.standards?.[region]==='Fleet'?' · Free Keels −10%':''}</span></div>
 <div class="shopTabs"></div><section class="shelves"><div><div class="stockFilter"></div><div class="stockList"></div></div>
 <div class="appraise"></div></section><div role="status"></div></section>`
 const box=root.querySelector('.exchange'),find=s=>box.querySelector(s)
 find('.shopfront').style.setProperty('--land','url(art/regions/'+local.land.toLowerCase().replaceAll(' ','-')+'.webp)')
 const tabs=(key,values,active)=>Object.entries(values).map(([k,v])=>`<button data-${key}="${k}" aria-pressed="${active===k}">${v}</button>`).join('')
 const rank=k=>mode==='recover'?bag.buyback.find(r=>r.id===k)?.rank:bag.owned[k]
 const cost=k=>mode==='supplies'?supplyPrices[k]:mode==='buy'?bag.price(k,region):bag.value(k,rank(k))
 const image=k=>goods[k]?'<img src="art/hud/'+k+'.png" alt="">':iconFor(k)
 const title=k=>goods[k]||gearCatalog[k].name+(rank(k)?' +'+rank(k):'')
 function stock(){
   if(mode==='supplies')return Object.keys(goods)
   if(mode==='recover')return [...new Set(bag.buyback.map(r=>r.id))]
   return catalog.filter(it=>(filter==='all'||group(it)===filter||filter==='mage'&&it.magic)&&(mode==='buy'?it.price:owned(it.id)))
     .sort((a,b)=>(Number(b.set===local.key)-Number(a.set===local.key))||a.level-b.level||a.price-b.price)
     .map(it=>it.id)
 }
 function draw(msg='',reset=false){
   const list=stock(),rack=find('.stockList'),scroll=rack.scrollTop
   if(!list.includes(id))id=list[0]
   find('.purse').innerHTML=coin(bag.gold)
   find('.shopTabs').innerHTML=tabs('mode',modes,mode)
   find('.stockFilter').innerHTML=mode==='recover'?'Last 8 sales · Original rank restored':mode==='supplies'?'Sell one unit at a time':tabs('type',types,filter)
   rack.innerHTML=list.map(k=>{
     const it=gearCatalog[k]
     const info=it?it.rarity.name+' · Lv. '+bag.required(k)+(it.magic?' · Magic '+it.magic:''):'In pack · '+(save[k]||0)
     const price=mode==='sell'?bag.sellBlock(k):mode!=='supplies'&&owned(k)?'Owned':bag.stored(k)?'In bank':''
     return `<button data-stock="${k}" style="--gem:${it?.rarity.color||'#eccd93'}" aria-pressed="${k===id}">
       ${image(k)}<span>${title(k)}<small>${info}</small></span><b>${price||coin(cost(k))}</b></button>`
   }).join('')||'<div class="vacant">No items here yet.</div>'
   if(!reset)rack.scrollTop=scroll
   find('[role=status]').textContent=msg
   const panel=find('.appraise'),item=gearCatalog[id]
   if(!id){panel.innerHTML='<div class="vacant">Select another tab to browse goods.</div>';return}
   const amount=cost(id),sale=mode==='sell'||mode==='supplies'
   const reason=mode==='supplies'?save[id]>0?'':'None in pack':mode==='sell'?bag.sellBlock(id):owned(id)?'Already owned':bag.stored(id)?'Withdraw from bank':amount>bag.gold?'Need '+(amount-bag.gold)+' more Mudmarks':''
   panel.style.setProperty('--gem',item?.rarity.color||'#e8c489')
   const preview=item?{...save.gear,[targetSlot(save.gear,item)]:id}:null
   const diff={}
   if(item){
     for(const [key,n] of Object.entries(bag.totals(preview,id,rank(id)))){
       const change=n-bag.stats[key]
       if(change)diff[key]=change
     }
   }
   panel.innerHTML=`<div class="gemstone">${image(id)}</div>
     <small>${item?item.rarity.name+' · '+item.kind+' · Level '+bag.required(id)+(item.magic?' · Magic '+item.magic:''):'Trade goods'}</small>
     <h3>${title(id)}</h3>
     ${item?'<div class="itemPower">'+(formatStats(bag.itemStats(id,rank(id)))||'Standard issue')+'</div>'+
      (Object.keys(diff).length?'<div class="tradeDelta">On swap &nbsp; '+Object.entries(diff).map(([k,n])=>'<span class="'+(n>0?'plus':'minus')+'">'+formatStats({[k]:n})+'</span>').join(' · ')+'</div>':'')+
      setPanel(item,preview):'<p>In your pack · '+save[id]+'</p>'}
     <div class="shopTools">${item?'<button data-look>Inspect</button>':''}
     <button data-trade ${reason?'disabled':''}>${reason||(confirm?'Confirm sale':sale?'Sell':'Buy')+' · '+marks(amount)}</button></div>`
   if(reset)rack.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
 }
 box.onclick=e=>{
   const b=e.target.closest('button')
   if(!b||b.disabled)return
   const d=b.dataset
   if('exit' in d)return inspect()
   if('look' in d)return inspect(id)
   if('trade' in d){
     if(mode==='sell'&&!confirm){confirm=true;draw('Confirm the sale below. Select another piece to cancel.');return}
     const name=title(id),amount=cost(id)
     confirm=false
     if(!bag.trade(mode,id,region))return draw('Trade unavailable')
     sound('take')
     draw((mode==='sell'||mode==='supplies'?'Sold ':'Bought ')+name+' · '+marks(amount))
     return
   }
   confirm=false
   if(d.mode){mode=d.mode;filter='all';id=null}
   if(d.type){filter=d.type;id=null}
   if(d.stock)id=d.stock
   draw('',!d.stock)
 }
 draw('',true)
}
