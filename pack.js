import {mountFigure} from './armory.js'
import {explain,tradeable} from './items.js'
import {icon} from './ui.js'
import {marks,wallet} from './wallet.js'
import {styleSlot} from './wardrobe.js'
import {gearCatalog} from './equipment.js'
import {targetSlot,formatStats} from './tide.js'

const number=n=>n.toLocaleString('en-US')
const coin='<img class="mint" src="art/hud/mudmark.webp" alt="">'
const cash=n=>coin+number(n)
const currency={id:'mudmarks',name:'Mudmarks',rarity:'legendary'}
const art=t=>{
 if(t.gear)return '<img alt="" src="art/armory/icon-'+t.id+'.webp">'
 if(t.id==='mudmarks')return coin
 if(t.category==='container'||['token','tonic','scale','buckler','pearls'].includes(t.id))return '<img alt="" src="art/hud/'+t.id+'.webp">'
 if(['logs','herbs','fish','meals','ward'].includes(t.id))return '<img alt="" src="art/hud/'+t.id+'.png">'
 return icon('slots')
}
const categories={All:()=>true,Gear:t=>t.gear||t.equip_slot!=='none',Supplies:t=>['material','consumable'].includes(t.category),Bags:t=>t.category==='container',Other:t=>['quest_item','junk'].includes(t.category)}
const used=list=>list.filter(Boolean).length+' / '+list.length
const safe=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export function packPanel(root,{equipment:e,p,save,persist,inspect,eat,loot,apply}){
 const {inventory:inv,rewards}=e,{state,items}=inv
 const {bags,bank,pack,worn}=state
 const purse=wallet(save)
 // Keep the figure mounted between stack selections so rotation and zoom survive.
 const fitting=document.createElement('section')
 fitting.className='fitting'
 fitting.innerHTML='<div class="figureStatus"></div><div class="mannequin"></div><button class="tryGear"></button>'
 const stage=fitting.querySelector('.mannequin'),toggle=fitting.querySelector('button')
 let viewer,trying,look
 const desktop=matchMedia('(min-width: 1060px)')
 function showFigure(){
   if(!desktop.matches||!stage.isConnected)return
   if(!viewer){
     if(!stage.childNodes.length){
       stage.textContent='Loading gear…'
       mountFigure(stage,v=>{viewer=v;showFigure()})
     }
     return
   }
   if(stage.clientWidth&&stage.clientHeight)viewer.resize(stage.clientWidth,stage.clientHeight)
   const style={...e.look}
   if(trying)delete style[styleSlot(gearCatalog[selected?.x.template_id]?.slot)]
   viewer.show(trying?look:save.gear,'front',save.crowned,0,null,e.owned,style)
 }
 function updateFigure(){
   const item=gearCatalog[selected?.x.template_id]
   const slot=item&&targetSlot(save.gear,item)
   look=item?{...save.gear,[slot]:item.id}:null
   trying=!!look
   function refresh(){
     const label=trying?'Preview':'Equipped'
     fitting.querySelector('.figureStatus').textContent=label+'  ·  Lv. '+e.level()
     toggle.textContent=look?(trying?'Show equipped':'Try on'):'Open armory'
     toggle.setAttribute('aria-label',look?toggle.textContent+' · '+item.name:toggle.textContent)
     showFigure()
   }
   toggle.onclick=()=>{if(!look)return inspect(save.gear.weapon);trying=!trying;refresh()}
   refresh()
 }
 // A narrow layout has no third column. Only load 3D when it becomes visible.
 const watcher=new ResizeObserver(()=>{
   if(!root.isConnected){watcher.disconnect();return}
   if(desktop.matches&&stage.isConnected&&stage.clientWidth)showFigure()
 })
 watcher.observe(root)
 let page=loot?'Loot':'Pack',selected=null,amount=1,filter='All',bankPage=0,confirm=''
 function render(message=''){
   const piles=rewards.nearby(p)
   const actions=[]
   const sheet=root.parentElement
   for(const el of sheet.querySelectorAll('[data-supply]'))el.textContent=save[el.dataset.supply]
   sheet.querySelector('[data-purse]').textContent=number(save.gold)
   const feed=sheet.querySelector('[data-dragon=N]')
   if(feed)feed.disabled=!save.meals
   function button(label,fn,attrs=''){
     return '<button type="button" data-pack-action="'+(actions.push(fn)-1)+'" '+attrs+'>'+label+'</button>'
   }
   function go(k){
     page=k;selected=null;filter='All';bankPage=0;confirm=''
     render()
   }
   function act(fn,success='Saved',fail='Free a slot first.'){
     return ()=>{
       const before=save.gold
       const result=fn()
       confirm=''
       if(!result)return render(fail)
       selected=null
       const saved=persist()
       const change=save.gold-before
       const text=typeof success==='function'?success(result):success
       render(text+(change?'  ·  '+(change>0?'+':'−')+marks(Math.abs(change)):'')+(saved===false?' · Could not save':''))
     }
   }
   function verify(label,key,fn){
     if(confirm!==key)return button(label,()=>{confirm=key;render()},'class="sell"')
     return '<div class="verify">'+button('Confirm · '+label,fn,'data-confirm class="sell"')+button('Cancel',()=>{confirm='';render()})+'</div>'
   }
   const total=piles.length+state.unclaimed.length+e.pending.length
   const tabs=['Pack','Bags','Bank','Loot','Wallet'].map((k,i)=>button(icon(['pack','slots','home','skills','journal'][i])+k+(k==='Loot'&&total?' <b>'+total+'</b>':''),()=>go(k),
     'data-storage="'+k+'" aria-pressed="'+(page===k)+'"')).join('')
   function grid(list,title,source='pack'){
     const rows=list.map((x,i)=>({x,i})).filter(({x})=>filter==='All'||x&&categories[filter](items[x.template_id]))
     const pages=Math.max(1,Math.ceil(rows.length/28))
     const banked=source==='bank'
     if(banked)bankPage=Math.min(bankPage,pages-1)
     const offset=banked?bankPage*28:0
     const cells=rows.slice(offset,offset+28).map(({x,i})=>{
       if(!x)return '<span class="emptySlot" aria-hidden="true"></span>'
       const t=items[x.template_id]
       return button(art(t)+(x.quantity>1?'<b>'+x.quantity+'</b>':'')+(x.rank?'<b>+'+x.rank+'</b>':'')+(x.is_bound?'<i title="Bound">◆</i>':''),
         ()=>{selected={x,list,i,source};amount=x.quantity;confirm='';render()},
         'title="'+t.name+'" aria-label="'+t.name+' × '+x.quantity+'" data-stack="'+t.id+'" class="'+t.rarity+'" aria-pressed="'+(x===selected?.x)+'"')
     }).join('')
     const turn=d=>()=>{bankPage+=d;selected=null;render()}
     const pager=banked&&pages>1?'<div class="bankTurn">'+button('‹',turn(-1),'aria-label="Previous page" '+(!bankPage?'disabled':''))+' '+(bankPage+1)+' / '+pages+' '+button('›',turn(1),'aria-label="Next page" '+(bankPage===pages-1?'disabled':''))+'</div>':''
     return '<h4>'+title+' <small>'+used(list)+'</small>'+pager+'</h4>'+(cells?'<div class="packGrid" data-grid="'+source+'">'+cells+'</div>':'<p>No matching items.</p>')
   }
   function detail(){
     if(!selected){
       const wornItems=Object.values(worn).map(x=>items[x.template_id])
       const slots=inv.carried().flat()
       const text=page==='Bank'?'Select a stack to withdraw. Banked goods stay out of crafting and sales.':
         slots.some(Boolean)?'Select an item to equip, store or sell.':'Gather supplies or defeat a monster to fill your pack.'
       return '<div class="kitArt"><img alt="" src="art/hud/expedition.webp"></div><h3>'+(page==='Bank'?'River vault':'Field kit')+'</h3><p>'+text+'</p>'+
         '<h4>Equipped <small>'+wornItems.length+' pieces</small></h4><div class="wornStrip">'+wornItems.map(t=>button(art(t),()=>t.gear?inspect(t.id):act(()=>e.equip('off_hand',null),'Buckler removed')(),'title="'+(t.gear?t.name:'Remove buckler')+'" aria-label="'+(t.gear?t.name:'Remove buckler')+'"')).join('')+'</div>'
     }
     const {list,i,x,source}=selected,id=x.template_id,t=items[id],gate=e.check(id)
     const quantity=n=>()=>{amount=Math.max(1,Math.min(x.quantity,n));confirm='';render()}
     const qty=x.quantity>1?'<div class="stackCount">'+button('1',quantity(1),'aria-label="Select one"')+button('−',quantity(amount-1),'aria-label="Decrease"')+'<b>'+amount+' / '+x.quantity+'</b>'+button('+',quantity(amount+1),'aria-label="Increase"')+button('Max',quantity(x.quantity))+'</div>':''
     let controls='',compare=''
     const moved=label=>n=>label+' '+n+(n<amount?' · Remaining stack kept in place':'')
     if(source==='bank')controls=button('Withdraw',act(()=>inv.withdraw(i,amount),moved('Withdrawn')),'class="prime"')
     else{
       if(t.gear){
         const item=gearCatalog[id],slot=targetSlot(save.gear,item),next={...save.gear,[slot]:id}
         const delta=Object.fromEntries(Object.entries(e.totals(next)).map(([k,n])=>[k,n-e.stats[k]]).filter(([,n])=>n))
         compare='<p class="delta">On equip · '+(formatStats(delta)||'Same stats')+'</p>'
         controls+=button('Equip',act(()=>apply(next,slot),'Equipped','Free space for displaced equipment.'),'class="prime" '+(gate.ok?'':'disabled'))+button('Compare',()=>inspect(id))
       }
       if(id==='meals')controls+=button('Eat · Q',eat,'class="prime"')
       if(id==='tonic')controls+=button('Use',act(()=>e.use(id,x),'Wards prepared'),'class="prime" '+(gate.ok?'':'disabled'))
       if(id==='buckler')controls+=button('Equip',act(()=>e.equip('off_hand',id,x),'Buckler equipped','Switch to a one-handed weapon first.'),'class="prime"')
       if(t.category==='container')bags.forEach((b,j)=>{
         controls+=button((b?'Replace':'Fit')+' bag '+(j+1),act(()=>inv.bagSwap(j,list,i),'Bag fitted','Empty incompatible slots before swapping.'),gate.ok?'':'disabled')
       })
       controls+=button('Deposit',act(()=>inv.deposit(list,i,amount),moved('Deposited')),'data-deposit')
       bags.forEach((b,j)=>{
         if(!b)return
         const bag=items[b.item.template_id]
         if(b.slots===list)controls+=button('Withdraw',act(()=>inv.retrieve(j,i,amount),moved('Withdrawn')))
         else if(!bag.accepts||bag.accepts.some(k=>[t.category,t.tag].includes(k)))controls+=button('To '+bag.name,act(()=>inv.store(list,i,j,amount),moved('Stored')))
       })
       if(!t.gear&&t.base_value&&tradeable(t,x))controls+=verify('Sell '+amount+' · '+cash(t.base_value*amount),'stack',act(()=>e.sellSupply(id,x,amount),'Sold '+amount+' × '+t.name))
       if(t.gear&&!e.sellBlock(id))controls+=verify('Sell · '+cash(e.value(id,x.rank||0)),'gear',act(()=>e.trade('sell',id),'Sold · Recover at River Guild'))
     }
     const binding=x.is_bound?'Bound':t.bind_rule==='bind_on_equip'?'Binds on equip':'Tradable'
     return '<div class="stackInspect '+t.rarity+'"><div class="itemArt">'+art(t)+'</div><small>'+t.rarity+' · '+t.category.replace('_',' ')+'</small><h3>'+t.name+(x.rank?' +'+x.rank:'')+'</h3><p>'+t.description+'</p>'+compare+
       '<div class="stackValue">'+binding+'<span>'+(x.is_bound||!t.base_value?'':cash(t.gear?e.value(id,x.rank||0):t.base_value)+' each')+'</span></div>'+
       (gate.ok?'':'<p class="packGate">'+explain(gate)+'</p>')+qty+'<div class="stackActions">'+controls+'</div></div>'
   }
   function receipt(){
     const history=purse.entries.map(row=>'<div class="ledgerRow"><span>'+safe(row.source)+'</span><b class="'+(row.amount>0?'credit':'debit')+'">'+(row.amount>0?'+':'−')+number(Math.abs(row.amount))+'</b><small>'+number(row.balance)+'</small></div>').join('')
     return '<div class="packBody ledger"><div class="packDetail"><img class="treasury" alt="" src="art/hud/treasury.webp"><h3>'+marks(save.gold)+'</h3><p>Gold of the Mudwater Crown</p><div class="tally">Earned <b>'+cash(purse.earned)+'</b></div><div class="tally">Spent <b>'+cash(purse.spent)+'</b></div></div>'+
       '<section><h4>Recent activity <small>Last 16</small></h4>'+(history?'<div class="ledgerRow headings"><span>Source</span><span>Change</span><span>Balance</span></div>'+history:'<p>Hunt monsters, open vault chests, finish quests or sell items to earn Mudmarks. Spend them on equipment and larger bags.</p>')+'</section></div>'
   }
   function lootView(){
     const take=(pile,index)=>act(()=>rewards.take(p,pile?.id,index),'Collected','Pack full or drop expired.')
     let html='<h4>Nearby · 12 m'+(piles.length?button('Loot nearby',take(),'class="prime" data-area-loot'):'')+'</h4>'
     const row=(id,n,fn)=>{const t=id==='mudmarks'?currency:items[id];return button(art(t)+'<span>'+t.name+' × '+n+'</span><b>Take ›</b>',fn,'class="lootLine '+t.rarity+'"')}
     for(const pile of piles){
       html+='<div class="packRow"><b>'+({ground:'Ground',corpse:'Remains',chest:'Vault chest'}[pile.kind])+' · '+Math.round(Math.hypot(pile.x-p.x,pile.z-p.z))+' m</b>'+button('Take all',take(pile))+'</div>'
       pile.rows.forEach((r,i)=>html+=row(r.id,r.quantity,take(pile,i)))
     }
     if(state.unclaimed.length||e.pending.length)html+='<h4>Uncollected rewards</h4>'
     for(const r of state.unclaimed)html+=row(r.id,r.quantity,act(()=>e.claim(r),'Collected'))
     for(const id of e.pending)html+=row(id,1,act(()=>e.collect(id),'Collected'))
     if(!total)html+='<div class="noLoot">'+icon('skills')+'<h3>No loot in reach</h3><p>Look for gold lights near fallen enemies and open vaults.<br>Ground drops last two minutes. Use Shift U to check again.</p></div>'
     return html
   }
   function storageView(){
     const storage=page==='Bank'
     const sort=()=>{for(const list of storage?[bank]:inv.carried())inv.sort(list);return true}
     const filters=Object.keys(categories).map(k=>button(k,()=>{selected=null;filter=k;bankPage=0;confirm='';render()},'aria-pressed="'+(k===filter)+'"')).join('')
     let lists='<div class="packFilters">'+filters+button('Sort',act(sort,'Stacks sorted'),'data-sort title="Group and merge stacks"')+'</div>'
     lists+=storage?grid(bank,'River bank','bank'):grid(pack,'Backpack')
     let tools=button('Bank all materials',act(()=>inv.depositMaterials(),n=>'Deposited '+n+' materials','No carried materials or bank full.'))
     const junk=e.junk()
     if(junk)tools+=verify('Sell junk · '+cash(junk),'junk',act(()=>e.junk(true),'Sold junk'))
     if(!storage)bags.forEach((b,i)=>{
       if(b)lists+=grid(b.slots,items[b.item.template_id].name,'bag'+i)
     })
     if(page==='Bags'){
       lists+='<h4>Bag harness</h4>'+bags.map((b,i)=>'<div class="packRow">'+(i+1)+' · '+(b?items[b.item.template_id].name+button('Remove',act(()=>inv.bagSwap(i),'Removed','Empty this bag and free a pack slot.')):'Empty')+'</div>').join('')
     }
     const shop=page==='Bags'&&!selected?'<h4>River outfitter</h4><p>Buy a bag, then select it in your pack to fit it.</p>'+Object.values(items).filter(t=>t.category==='container').map(t=>button(art(t)+'<span>'+t.name+'<small>'+t.description+(e.check(t.id).ok?'':' · '+explain(e.check(t.id)))+'</small></span><b>'+cash(t.base_value)+'</b>',act(()=>e.buyBag(t.id),'Select the bag to fit it.','Pack full or not enough Mudmarks.'),'class="lootLine" '+(save.gold<t.base_value?'disabled':''))).join(''):''
     return '<div class="packBody"><section>'+lists+'<div class="quickTrade">'+tools+'</div></section><aside class="packDetail">'+(shop||detail())+'</aside></div>'
   }
   const body=page==='Wallet'?receipt():page==='Loot'?lootView():storageView()
   root.dataset.storage=page
   root.innerHTML='<header><nav aria-label="Inventory">'+tabs+'</nav>'+button(cash(save.gold)+' <span>Mudmarks</span>',()=>go('Wallet'),'class="balance" aria-label="'+marks(save.gold)+' · Open wallet"')+'</header><output aria-live="polite">'+message+'</output>'+body
   const bodyGrid=root.querySelector('.packBody')
   if(bodyGrid&&page!=='Wallet'){
     bodyGrid.prepend(fitting)
     updateFigure()
   }
   for(const b of root.querySelectorAll('[data-pack-action]'))b.onclick=actions[b.dataset.packAction]
 }
 render()
}
