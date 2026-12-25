import {plans} from './homestead.js'
import {ranks,rankFor,specialties,crafts,fittings,orders,describe,jobFor,queuePlan} from './construction.js'

const portrait=id=>'<img alt="" src="art/home/'+id+'.webp">'
const perk=id=>'<img alt="" src="art/home/atelier/'+id+'.webp">'
export const extraTabs=['Queue','Workshop','Guild']
export function guildBar(save,skills){
 const l=skills.level('construction'),[xp,goal]=skills.progress('construction')
 const state=save.construction
 return `<button class="guildBar" data-skills title="Open the Construction skill tree">
   <span>Construction <strong>${l}</strong> · ${rankFor(l)[1]}</span>
   <span><progress value="${goal?xp:1}" max="${goal||1}"></progress>${goal?xp+' / '+goal+' XP':'Mastered'}</span>
   <span>${l>=75?'All specialties':state.trade||'No specialty'} · ${skills.points('construction')} points ↗</span>
   </button>`
}
export function guildPage(tab,save,skills,here,bench,section,batch){
 const c=save.construction,l=skills.level('construction'),discount=skills.has('construction')
 const xp=n=>skills.reward('construction',n)
 if(tab==='Queue'){
   const q=queuePlan(save,discount),first=q.rows[0]
   return `<div class="jobHead"><div><h3>Build queue · ${q.rows.length} / 6</h3>
    <p>${q.rows.length?'Total · '+describe(q.total):'Use + on a project to plan it. Prerequisites go first.'}</p>
    ${Object.keys(q.shortage).length?'<p class="shortfall">Still needed · '+describe(q.shortage)+'</p>':''}</div>
    <button data-run ${!first||first.reason||!here?'disabled':''}>${!here?'Visit the board':first?.reason||'Build in order'}</button></div>
    <div class="orders">${q.rows.map(({item,price,reason},i)=>`<div>${portrait(item.id)}<span><strong>${i+1} · ${item.name}</strong><small>${describe(price)||'Free'} · ${reason||'Ready'}</small></span>
    <button data-raise="${i}" ${i?'':'disabled'} aria-label="Move ${item.name} earlier">↑</button>
    <button data-drop="${i}" aria-label="Remove ${item.name}">×</button></div>`).join('')}</div>
    <p>Costs come out at completion. Move or press Esc to pause. The next build waits if you run short.</p>`
 }
 if(tab==='Guild'){
   const next=ranks.find(([min])=>min>l)
   return `<div class="jobHead"><div><h3>${rankFor(l)[1]} · Level ${l}</h3>
   <p>${next?'Next at '+next[0]+' · '+next[2]:rankFor(l)[2]}</p></div>
   <span>${c.orders} orders · ${c.seen.length} designs · Best streak ${c.best}</span></div>
   <p>Get XP for each new catalog design you save. Hit all three gold marks with E for a perfect streak. ${l>=75?'All three specialties are active.':'Switch specialties freely from level 5.'}</p>
   <div class="guildPaths">${Object.entries(specialties).map(([key,text])=>`<button data-trade="${key}" ${l<5||l>=75?'disabled':''} aria-pressed="${l>=75||c.trade===key}"><strong>${key}</strong><small>${text}</small></button>`).join('')}</div>
   <div class="blueprints">${[[3,'Joiner','Joiner’s bench','Work on your own grounds'],[7,'Vesper','Harvest bell','Collect ready yard harvests together'],[10,'Mill','River mill','Collect two planks every two minutes'],[15,'Meridian','Celestial globe','Read the stars for two pearls']].map(([n,id,title,text])=>`<div class="blueprint">${perk(id)}<span><strong>${title}</strong><small>${text}</small><b>${l>=n?'Unlocked · Studio → Build':'Construction '+n}</b></span></div>`).join('')}</div>
   <details class="rankList"><summary>All Construction ranks · 1–99</summary>${ranks.map(([at,name,perk])=>`<div class="${at<=l?'achieved':''}"><strong>${at} · ${name}</strong><span>${perk}</span></div>`).join('')}</details>`
 }
 const can=here||bench
 const jobButton=j=>`<button data-job="${j.kind}" data-key="${j.key}" ${j.reason||!can?'disabled':''}>${j.reason||(!can?'Visit board':j.kind==='order'?'Fill order':j.kind==='upgrade'?'Improve':'Craft')}</button>`
 const row=(j,img,info)=>`<div>${img}<span><strong>${j.name}</strong><small>${info}</small><b>${describe(j.cost)} · ${xp(j.xp)} XP</b></span>${jobButton(j)}</div>`
 let list
 if(section==='Materials'){
   list=`<p>Turn carried supplies into building materials. They stay with your estate.</p><div class="batches">Batches ${[1,3,5].map(n=>'<button data-batch="'+n+'" aria-pressed="'+(batch===n)+'">'+n+'×</button>').join('')}</div>`
   list+='<div class="orders">'+Object.keys(crafts).map((key,i)=>{
     const j=jobFor(save,'craft',key,batch)
     return row(j,perk(['Joiner','Vesper','Meridian'][i]),'Makes '+describe(j.gains))
   }).join('')+'</div>'
 }else if(section==='Orders'){
   list='<p>Fill an order to rotate the board. More villages send work as you level up.</p><div class="orders">'+orders(save).map(k=>{
     const j=jobFor(save,'order',k)
     return row(j,portrait(['GardenGate','Hall','Library','Lights','Forge','Keep','Sanctum','Treasury'][k]),j.place+' · Receive '+describe(j.gains))
   }).join('')+'</div>'
 }else{
   list='<p>Each improvement stacks with the last. Upgrades stay with stored projects.</p><div class="orders">'+Object.entries(fittings).map(([key,[name,text]])=>{
     const j=jobFor(save,'upgrade',key),img=portrait(key)
     return j?row(j,img,text):'<div>'+img+'<span><strong>'+name+' III</strong><small>'+text+' per improvement</small></span><b>Max level</b></div>'
   }).join('')+'</div>'
 }
 return `<div class="jobHead"><strong>${describe(c.parts)}</strong><span>Completed orders · ${c.orders}</span></div>
   <div class="workTabs">${['Materials','Orders','Upgrades'].map(k=>'<button data-section="'+k+'" aria-pressed="'+(section===k)+'">'+k+'</button>').join('')}</div>${list}`
}
