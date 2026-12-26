import {dialog} from './ui.js'
import {gearCatalog} from './equipment.js'
import {socket,supplies} from './items.js'
import {regions,season,seasons,have,describe,label,craftsman,recipes,craft,recipe,mastery,shortage,exchange,
 crops,beds,farm,growTime,harvest,fieldStatus,people,capacity,invite,assign,working,jobs,jobSlots,happy,socialize,collect,settle,shift,granary,workTime,marketPeriod,exportMinimum,
 charter,cargo,exportOrder,routeCost,quote,deal,materials,runes,patterns,treatment,storage,trades,regional} from './settlement.js'

const tabs=['Residents','Farm','Craft','Equipment','Trade','Stores','Hall']
const art=id=>`<img src="art/home/${id==='Kitchen'?'':'atelier/'}${id}.webp" alt="">`
const headings={Residents:'Croft',Farm:'Allotment',Craft:'Loom',Equipment:'Smithhall',Trade:'Bazaar',Stores:'Strongbox',Hall:'Tea'}
const nav=(group,ids,current,caption=k=>k)=>`<div class="workTabs">${ids.map(k=>`<button data-${group}="${k}" aria-pressed="${k===current}">${caption(k)}</button>`).join('')}</div>`
const card=(name,info,buttons='',img='',extra='')=>`<div>${img}<span><strong>${name}</strong><small>${info}</small>${extra}</span>${buttons}</div>`
const rows=html=>`<div class="orders">${html}</div>`

export function settlementBook({save:s,skills,estate,clear,sound,persist,canDecorate,decorate,open}){
 const a=s.settlement,gear=skills.equipment
 let profession='Woodworking',slot='weapon',region=0,tab,stall,notice='',field=0,marketFilter='All'
 function draw(keepScroll=false){
   const f=estate.keep.facilities,local=canDecorate()
   settle(s,f)
   const actions=[]
   function button(label,fn,reason='',remote=false){
     const why=reason||(!local&&!remote?'At home':'')
     return `<button data-act="${actions.push(fn)-1}" ${why?'disabled':''}>${why||label}</button>`
   }
   const need=cost=>{const text=describe(shortage(s,cost));return text?'Need '+text:''}
   const stock=k=>`${label(k)} <b>${have(s,k)}</b>`
   const summary=list=>`<div class="townStock">${list.map(k=>'<span>'+stock(k)+'</span>').join('')}</div>`
   const project=(title,cost,gains,fn=()=>exchange(s,cost,gains))=>button(title,fn,need(cost))
   const count=a.workers.length,room=capacity(f),slots=beds(f)
   const rank=mastery(s,'Farming')
   let headline,sub,body,img=headings[tab]
   if(tab==='Residents'){
     const {rationCost:active,remaining,net}=granary(s,f)
     const outlook=!active?'No workers assigned':!remaining?'Supply the granary to resume work':net>=0?'Rations sustainable':remaining+' funded shift'+(remaining===1?'':'s')+' left'
     headline=`${count} / ${room} residents · ${a.repute} renown`
     sub=`${have(s,'provisions')} rations · ${active} needed in ${Math.ceil(shift-workTime(s)%shift)}s · ${a.treasury} Mudmark${a.treasury===1?'':'s'} due`
     const cost={meals:2,gold:10+10*count}
     const reason=count===6?'Full village':count>=room?'Add housing':a.repute<count?'Host a gathering':need(cost)
     body=rows(card(people[count]?'Invite '+people[count]:'All households settled',`${describe(cost)} · ${count} renown · brings 4 rations`,button('Welcome',()=>invite(s,f),reason),art('Manor'))+
       card('Granary · '+outlook,'1 meal supplies 4 rations. Each worker pays 1 Mudmark every two shifts. Gatherings add 1 per worker per shift.',
        project('Supply',{meals:1},{provisions:4})+button('Collect',()=>collect(s),a.treasury?'':'Empty'),art('Strongbox')))
     body+=`<p>Place a Rose cottage for two residents, Highgarden manor for three, or a four-poster for one. Each workplace supports one job. Hosts earn renown in the Hall.</p>`
     if(active)body+=`<p>Each shift uses ${active} rations and produces ${active+net}. Shifts run during active play.</p>`
     if(count)body+=rows(a.workers.map((j,i)=>card(people[i]+' · '+j,i>=room?'Needs housing':working(s,f,i)?jobs[j][2]:j==='Idle'?'Choose a job':'Restore workplace',
       `<select aria-label="${people[i]}’s job" data-worker="${i}" ${local?'':'disabled'}>${['Idle',...Object.keys(jobs)].map(k=>`<option ${j===k?'selected':''} ${k!=='Idle'&&j!==k&&jobSlots(f,k)<=a.workers.filter(v=>v===k).length?'disabled':''}>${k}</option>`).join('')}</select>`)).join(''))
     body+=`<details ${count?'':'open'}><summary>Workplaces and yields every two minutes</summary>${rows(Object.entries(jobs).map(([j,[id,alt,gain]])=>card(j,gain,`<b>${jobSlots(f,j)} placed</b>`,art(id),`<b>${estate.keep.make(id).name}${alt?' or '+estate.keep.make(alt).name:''}</b>`)).join(''))}</details>`
   }else if(tab==='Farm'){
     img='Rosewalk';headline='Farming · Rank '+rank
     sub=`${slots} / 8 beds · ${seasonName()} favours ${Object.values(crops).find(c=>c[3]===season(s))[0]}`
     field=Math.min(field,Math.max(slots-1,0))
     body=summary(['herbs','compost','fine',...Object.keys(crops)])
     body+=`<p>Place raised crop beds in Build, or build herb beds for two plots. Each seed costs one herb. Compost or the right season improves yield. Combine both to earn prize produce. Rank 5 increases barley and flax yields. Later ranks also shorten growth.</p>`
     if(slots){
       body+=nav('field',Array.from({length:slots},(_,i)=>i),field,i=>'Bed '+(i+1)+' · '+fieldStatus(s,a.fields[i]).stage)
       const v=a.fields[field]||{},state=fieldStatus(s,v),action=k=>()=>farm(s,f,field,k)
       const compost=state.growth<1&&v.dug&&!v.fed?project('Compost',{compost:1},{},action('feed')):''
       const expected=v.crop?harvest(s,v):null
       body+=rows(card(v.crop?label(v.crop):'Bed '+(field+1),[state.stage,v.fed?'Enriched':'',v.suited?'In season':'',state.seconds?state.seconds+'s remaining':''].filter(Boolean).join(' · '),
         compost+(!v.dug?button('Till soil',action('till')):!v.crop?'':v.water==null?button('Water',action('water')):state.growth===1?button('Harvest',action('harvest')):''),art('Allotment'),
         v.crop?`<b>${expected.grade} · ${describe(expected.gains)}</b><progress value="${state.growth}" max="1"></progress>`:''))
       if(v.dug&&!v.crop)body+=rows(Object.entries(crops).map(([k,[name,level,,best]])=>card(name,seasons[best]+' · '+growTime(s,k)+'s',button('Plant',action(k),level>rank?'Rank '+level:need({herbs:1})))).join(''))
     }
     body+='<p>Close the book to grow crops. Use Pass time in the pause menu to advance to the next harvest.</p>'
   }else if(tab==='Craft'){
     const [id,hint]=craftsman[profession],level=mastery(s,profession)
     img=id;headline=profession+' · Rank '+level
     sub=hint+' · '+(level===10?'Mastered':(a.xp[profession]||0)+' / '+(30*level**2)+' XP')+' · +20 XP per craft'
     body=nav('profession',Object.keys(recipes),profession)
     const list=recipes[profession].map((_,i)=>recipe(s,f,profession,i))
     body+=summary([...new Set(list.flatMap(j=>Object.keys(j.cost)))])
     body+=rows(list.map(({key,cost,gains,reason,step,progress},i)=>card(describe(gains),describe(cost),
       button('Craft',()=>craft(s,f,profession,i),reason), '',`<b>In stock · ${have(s,key)}${step?(progress>=12?' · Bonus included':' · Extra unit in '+Math.ceil((12-progress+step)/step)+' batches'):''}</b>`)).join(''))
     body+='<p>Multi-item recipes earn one extra unit every six batches at rank 3 and every four at rank 6. Tools work automatically in the field.</p>'
   }else if(tab==='Equipment'){
     const item=s.inventory.worn[socket[slot]],work=item.artisan||{},id=item.template_id,plan=gear.plan(id)
     headline=(work.legendary?patterns[slot][0]+' · ':'')+gearCatalog[id].name+' +'+(item.rank||0)
     sub=[materials[work.material]?.[0]||'Original',runes[work.rune]?.[0]||'Unenchanted',work.legendary?'Legendary':'Equipped'].join(' · ')
     body=nav('slot',['weapon','outfit'],slot,label)+'<p>Reforging replaces the material. Enchanting replaces the rune. Both bind this item to you. Smithing and tailoring ranks 2 and 5 improve material bonuses.</p>'
     body+=rows((plan?card('Upgrade to +'+plan.rank,describe(plan.cost),button('Upgrade',()=>gear.forge(id,plan.rank),need(plan.cost))):'')+
       [...Object.keys(materials),...Object.keys(runes),'plan','legend'].map(k=>{
         const job=treatment(s,f,slot,k)
         return card(job.title,describe(job.cost),button(k==='legend'?'Forge legendary':k==='plan'?'Study':runes[k]?'Enchant':'Reforge',()=>treatment(s,f,slot,k,true),job.reason))
       }).join(''))
   }else if(tab==='Trade'){
     const here=stall===region,remote=local||here
     headline=regions[region];sub=`${here?'At the stall':a.routes[region]?'Route open':'Preview · charter a caravan'} · New orders in ${Math.ceil(marketPeriod-workTime(s)%marketPeriod)}s`
     body=nav('region',regions.map((_,i)=>i),region,i=>regions[i])
     if(!a.routes[region]&&!here)body+=rows(card('Open a permanent route',routeCost(region)+' Mudmarks · 2 cured timber',button('Charter',()=>charter(s,f,region),!f.Bazaar?'Place market stall':need({gold:routeCost(region),boards:2}))))
     if(local&&f.Bazaar){
       const order=a.exportOrder
       body+=`<details ${order?'open':''}><summary>Merchant exports · ${a.shipments} shipped</summary>
         <p>Each assigned merchant sells one unit per shift when the bid meets the listed minimum. Proceeds go to the treasury.</p>
         ${order?rows(card(label(order.good)+' → '+regions[order.region],'Minimum '+exportMinimum(order.region,order.good)+' Mudmarks',button('Stop',()=>exportOrder(s,f,order.region,order.good)))):''}
         ${a.routes[region]?'<select aria-label="Export product" data-export><option value="">Choose recurring export…</option>'+Object.keys(cargo).map(k=>'<option value="'+k+'">'+label(k)+' · '+exportMinimum(region,k)+' minimum</option>').join('')+'</select>':''}</details>`
     }
     body+=nav('goods',['All','In stock','High demand'],marketFilter)
     body+='<p>Orders move prices with stock. Green marks a local speciality. Gold marks high demand. One unit returns toward normal stock every four minutes of active play.</p>'
     const goods=Object.keys(cargo).map(k=>[k,quote(s,region,k)]).filter(([k,q])=>marketFilter==='All'||(marketFilter==='In stock'?have(s,k):q.fair))
     goods.sort((a,b)=>Number(b[1].fair)-Number(a[1].fair)||Number(b[1].local)-Number(a[1].local))
     body+=rows(goods.map(([k,q])=>{
       const access=remote&&(here||a.routes[region])
       return card(label(k),`Merchant ${q.stock} · Yours ${have(s,k)}`,
         button('Buy · '+q.buy,()=>deal(s,region,k,true,here),!access?'Buy · '+q.buy:!q.stock?'Sold out':s.gold<q.buy?'Buy · '+q.buy:'',here)+
         button('Sell · '+q.sell,()=>deal(s,region,k,false,here),!access||!have(s,k)?'Sell · '+q.sell:q.stock===15?'Full':'',here),'',
         (q.fair?'<b>High demand</b>':'')+(q.local?'<em>Local speciality</em>':''))
     }).join('')||'<p>No goods in this selection.</p>')
   }else if(tab==='Stores'){
     headline='Estate stores';sub='Bulk goods stay at Cypress Rise. Strongboxes share one vault.'
     body=summary(Object.keys(a.stock).filter(k=>have(s,k)).sort())
     body+=rows(supplies.map(k=>card(label(k),`Pack ${have(s,k)} · Vault ${a.vault[k]||0}`,f.Strongbox||f.Chest?
       button('Store',()=>storage(s,f,k,false),have(s,k)?'':'Empty')+button('Take',()=>storage(s,f,k,true),a.vault[k]?'':'Empty'):'Place a chest')).join(''))
     body+='<h3>Field guide</h3>'+rows(Object.entries(trades).map(([kind,[tool,k]])=>card(label(kind)+' · Rank '+mastery(s,kind),label(k)+' · '+label(tool)+(have(s,tool)?' equipped':' available from Craft'))).join(''))
     body+='<p>Mine amber spikes near the road north of home. Seek violet geodes farther afield. Perfect timing and skilled tool use bring star crystals. Regional finds include '+regions.slice(1).map((r,i)=>r+' · '+label(regional[i+1])).join(', ')+'.</p>'
   }else{
     headline='Hospitality';sub=`${a.repute} renown · ${happy(s)?'Guests are celebrating':'Ready for guests'}`
     const display=k=>{
       if(a.exhibit===k)return false
       if(!exchange(s,k?{[k]:1}:{},a.exhibit?{[a.exhibit]:1}:{}))return false
       a.exhibit=k;return true
     }
     body=rows(card('Host a gathering','A festival supper or 3 meals earns renown and adds 1 Mudmark per worker for 3 shifts.',button('Host',()=>socialize(s,f),happy(s)?'Celebrating':!(f.Tea||f.Trestle||f.Banquet)?'Place tea service':!have(s,'feast')?need({meals:3}):''),art('Tea'))+
       card('Trophy room',a.exhibit?label(a.exhibit)+' displayed · +1 renown per gathering':'Exhibit a rare good for bonus renown. Replaced goods return to stores.',
       !f.Showcase?'Place star cup':(['crystal','bannerSilk',''].map(k=>k===a.exhibit?'':button(k?label(k):'Clear',()=>display(k),k?need({[k]:1}):'')).join('')),art('Showcase'))+
       card('House lights','Candelabra, palace lamps and sunstone fireplaces',button(a.lamps?'Extinguish':'Light',()=>{a.lamps=!a.lamps;return true}),art('Firefly'))+
       card('Dragon landings',estate.keep.roosts.length+' platforms · Stand on a platform and press E to ride a grown dragon.','',''+art('Eyrie')))
   }
   function seasonName(){return seasons[season(s)]}
   const y=keepScroll?document.querySelector('#system').scrollTop:0
   const box=dialog('Settlement',`<section class="estate town">
     <div class="townTop"><strong>${seasonName()} · ${s.gold} Mudmarks</strong>${local?'<button data-studio>Estate studio ↗</button>':'<span>Visit Cypress Rise on foot to manage your estate</span>'}</div>
     <nav>${tabs.map(k=>`<button data-townpage="${k}" aria-pressed="${tab===k}">${k}</button>`).join('')}</nav>
     <div class="townHero">${art(img)}<div><h3>${headline}</h3><p>${sub}</p></div></div>
     <div class="townResult" role="status">${notice}</div>${body}</section>`,stall==null?open:null,'Cypress Rise')
   box.scrollTop=y
   const bind=(id,fn)=>box.querySelectorAll('[data-'+id+']').forEach(b=>b.onclick=()=>{notice='';fn(b.dataset[id])})
   function commit(result){
     if(result){gear.refresh();sound('take');notice=typeof result==='string'?result:'Settlement updated';if(!persist())notice='Local storage unavailable'}
     else notice='Check supplies and workplace'
     draw(true)
   }
   bind('act',i=>commit(actions[i]()))
   bind('townpage',k=>{tab=k;draw()})
   bind('field',i=>{field=+i;draw()})
   bind('profession',k=>{profession=k;draw()})
   bind('slot',k=>{slot=k;draw()})
   bind('region',i=>{region=+i;draw()})
   bind('goods',k=>{marketFilter=k;draw()})
   const select=box.querySelector('[data-export]')
   if(select)select.onchange=()=>commit(exportOrder(s,f,region,select.value))
   bind('studio',()=>{box.close();decorate()})
   for(const b of box.querySelectorAll('[data-worker]'))b.onchange=()=>commit(assign(s,f,+b.dataset.worker,b.value))
 }
 return (page,regionId,bed)=>{
   if(bed!=null)field=bed
   clear();notice='';stall=regionId;region=regionId||0
   if(Object.hasOwn(recipes,page)){profession=page;tab='Craft'}
   else tab=tabs.includes(page)?page:'Hall'
   draw()
 }
}
