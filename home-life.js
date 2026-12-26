import {sanctuaryPanel} from './dragon-sanctuary.js'
import {activities} from './settlement.js'
import {settlementBook} from './settlement-ui.js'
import {extraTabs,guildBar,guildPage} from './construction-ui.js'
import {fittings,jobFor,specialized,enqueue,queuePlan,projectXP} from './construction.js'
import {dialog} from './ui.js'
import {tiers,shells,plans,quote,toggle} from './homestead.js'

const portrait=id=>'<img src="art/home/'+id+'.webp" alt="">'
const inventory=price=>Object.entries(price).map(([key,n])=>n+' '+(n===1?({logs:'log',herbs:'herb',pearls:'pearl',meals:'meal'}[key]||key):key)).join(' · ')||'Free'
const chores={
 Garden:['herbs',4,90,'foraging'],Apiary:['ward',1,180,'construction'],Orchard:['meals',2,120,'foraging'],
 Fountain:['pearls',1,240,'construction'],Kitchen:['meals',4,0,'cooking'],Library:[null,0,120,'construction']
}
export function homeLife({decorate,canDecorate,save,p,hud,skills,estate,dragon,rest,rideOn,persist,gain,begin,homeCost,local,clear,sound,fx}){
 const data=save.homestead
 let tab='Rooms',section='Materials',batch=1
 const c=save.construction,improvement=k=>c.upgrades[k]||0
 const book=settlementBook({save,skills,estate,clear,sound,persist,canDecorate,decorate,open})
 const atBench=()=>estate.keep.station(p)?.key==='Joiner'
 function open(){
   clear()
   const here=local(),n=save.house,cost=homeCost(),next=tiers[n+1],discount=skills.has('construction')
   const hint=[
     'Start with the cypresses near the fire. I’ll put in a hearth and a bed with the first walls.',
     'Stone walls can carry two wings. Leave the center aisle clear for your dragon.',
     'Through the side arches you can add a nest and a games room. A keep will give us a lookout.',
     save.crowned?'Stand on the sun disk inside and press E for the lift. The royal colors are yours to hang.':'Press E on the sun disk in the hall to reach the gallery and the towers.'
   ][n]
   const cards=plans.filter(item=>item.tab===tab).map(item=>{
     const {name,id,description}=item,{price,reason}=quote(save,item,discount)
     const owned=reason==='Built',hidden=data.hidden.includes(id)
     const title=owned?(hidden?'In storage':'In place'):inventory(price)
     const label=!owned&&reason?reason:!here?'At plot':owned?(hidden?'Place':'Store'):'Build'
     const queued=c.queue.includes(id),tier=improvement(id)
     const benefit=tier?fittings[id][1]+' per tier · '+(tier===1?'1 improvement':'2 improvements'):description
     return `<div class="planUnit"><button class="blueprint" data-project="${id}" ${!here||reason&&!owned?'disabled':''}>
      ${portrait(id)}<span><strong>${name}${tier===1?' II':tier===2?' III':''}</strong><small>${benefit}</small>
      <span class="quote"><span>${title}${owned?'':' · '+skills.reward('construction',projectXP(save,item))+' XP'}</span><b>${label}</b></span></span></button>
      ${owned?'':'<button class="queuePlus" data-add="'+id+'" title="'+(queued?'Remove from queue':'Add to queue')+'" aria-label="'+(queued?'Unqueue ':'Queue ')+name+'">'+(queued?'✓':'+')+'</button>'}</div>`
   }).join('')
   const box=dialog('Cypress Rise',`<section class="estate">
    ${guildBar(save,skills)}
    <button data-town>Settlement <span>Fields · Trades · Residents · Market ›</span></button>
    ${extraTabs.includes(tab)?'':`<div class="sitePlan">${portrait(shells[n]||'Keep')}<div><h3>${next?'Build '+next.toLowerCase():'Crown keep complete'}</h3>
    <p>Nell · “${hint}”</p></div>
    ${here?`<button data-start ${save.logs<cost?'disabled':''}>${next?(n?'Upgrade':'Build'):'Craft ward'} · ${inventory({logs:cost})}</button>`:
    '<button data-mark>Track plot · '+Math.round(Math.hypot(p.x,p.z-32))+' m</button>'}</div>`}
    <div class="materials"><span>${tiers[n]} · ${data.built.length} / ${plans.length} projects</span>${inventory({logs:save.logs,herbs:save.herbs,fish:save.fish,meals:save.meals,pearls:save.pearls})}</div>
    <nav>${['Rooms','Yard','Decor','Legacy',...extraTabs].map(key=>'<button data-room="'+key+'" aria-pressed="'+(key===tab)+'">'+key+(key==='Queue'?' · '+c.queue.length:'')+'</button>').join('')}</nav>
    ${extraTabs.includes(tab)?guildPage(tab,save,skills,here,atBench(),section,batch):'<div class="blueprints">'+cards+'</div>'}
    <footer>${canDecorate()?'<button data-decorate>Decorate · Shift I</button>':''}${here&&n?'<button data-survey>Survey grounds</button>':''}<span>${here?'Tap E on gold for bonus XP. Move or press Esc to cancel a job.':'Walk or fly to the plot south of Lantern Mire. Dismount by the board to build.'}</span></footer>
   </section>`,null,'Nell · Master carpenter')
   const bind=(attr,fn)=>{
     for(const b of box.querySelectorAll('[data-'+attr+']'))b.onclick=()=>fn(b.dataset[attr])
   }
   const redraw=()=>{const y=box.scrollTop;persist();open();box.scrollTop=y}
   bind('town',()=>book('Residents'))
   bind('skills',()=>{box.close();skills.focus('construction')})
   bind('section',key=>{section=key;open()})
   bind('batch',n=>{batch=Number(n);open()})
   bind('trade',key=>{c.trade=key;sound('take');redraw()})
   bind('add',id=>{
     if(c.queue.includes(id))c.queue.splice(c.queue.indexOf(id),1)
     else if(!enqueue(save,id)){tab='Queue';open();return}
     redraw()
   })
   bind('drop',i=>{c.queue.splice(Number(i),1);redraw()})
   bind('raise',i=>{const j=Number(i);if(j>0)c.queue.splice(j-1,0,...c.queue.splice(j,1));redraw()})
   bind('run',()=>{
     const first=queuePlan(save,discount).rows[0]
     if(!local()||!first||first.reason)return
     box.close();begin(first.item,null,true)
   })
   for(const b of box.querySelectorAll('[data-job]'))b.onclick=()=>{
     const {job,key}=b.dataset
     const recipe=jobFor(save,job,job==='order'?Number(key):key,batch)
     if(!recipe||recipe.reason||!local()&&!atBench())return
     box.close();begin(null,recipe)
   }
   box.querySelector('[data-decorate]')?.addEventListener('click',()=>{box.close();decorate()})
   box.querySelector('[data-mark]')?.addEventListener('click',()=>{box.close();hud.pinHome();hud.toast('Cypress Rise marked · Follow the teal compass marker')})
   box.querySelector('[data-survey]')?.addEventListener('click',()=>{box.close();estate.survey();hud.toast('Surveying Cypress Rise · Move to return')})
   box.querySelector('[data-start]')?.addEventListener('click',()=>{box.close();begin()})
   for(const btn of box.querySelectorAll('[data-room]'))btn.onclick=()=>{tab=btn.dataset.room;open()}
   for(const btn of box.querySelectorAll('[data-project]'))btn.onclick=()=>{
     if(!local())return
     const item=plans.find(o=>o.id===btn.dataset.project)
     if(data.built.includes(item.id)){
       const y=box.scrollTop
       toggle(save,item.id);estate.refresh();persist();sound('take');open();box.scrollTop=y
     }else{box.close();begin(item)}
   }
 }
 const remaining=id=>Math.ceil((data.ready[id]||0)-save.worldTime)
 const wait=id=>remaining(id)>0&&hud.toast('Ready again in '+remaining(id)+' seconds')
 function den(){
   clear()
   const box=dialog('Dragon den',`<section class="den">${portrait('Roost')}
    <p>Bond ${Math.floor(save.dragon.bond)} / 100 · Stay in the den until the exercise ends.</p>
    ${['fetch','train'].map((k,i)=>'<button data-drill="'+k+'" '+(remaining(k)>0?'disabled':'')+'>'+(i?'Target drill · '+(45+20*improvement('Roost'))+' dragon XP':'Play fetch · 8 bond')+(remaining(k)>0?' · '+remaining(k)+'s':'')+'</button>').join('')}</section>`,null,'Cypress Rise')
   const sanctuary=document.createElement('div')
   box.querySelector('.den').append(sanctuary)
   sanctuaryPanel(sanctuary,save,dragon,true)
   for(const button of box.querySelectorAll('[data-drill]'))button.onclick=()=>{
     const kind=button.dataset.drill,fetch=kind==='fetch'
     box.close()
     estate.play(kind,p,()=>{
       data.ready[kind]=save.worldTime+65
       const xp=(fetch?15:45)+20*improvement('Roost')
       dragon.relate(fetch?'play':'train')
       dragon.train(xp)
       hud.toast((fetch?'Perfect catch':'Three bullseyes')+' · +'+xp+' dragon XP')
       dragon.earn(fetch?8:3);persist();sound('take')
     })
   }
 }
 function arcade(){
   clear()
   const colors=['Coral','Sky','Leaf','Violet']
   const box=dialog('Lantern Echo',`<section class="echo"><p>Repeat the lights in order. Match five to earn a pearl. Best streak · ${data.best}</p>
    <div class="pads">${colors.map((c,i)=>'<button data-pad="'+i+'">'+(i+1)+' · '+c+'</button>').join('')}</div>
    <strong aria-live="polite"></strong><button data-repeat>Play sequence</button></section>` ,null,'Game lounge')
   const area=box.querySelector('.echo'),label=area.querySelector('strong'),pads=[...area.querySelectorAll('[data-pad]')],start=area.querySelector('[data-repeat]')
   let seq=[],at=0,timer
   function enable(on){for(const pad of pads)pad.disabled=!on}
   function show(i){
     if(!box.open||!area.isConnected)return
     if(i===seq.length){at=0;label.textContent='Your turn · '+seq.length+' lights';enable(true);return}
     const pad=pads[seq[i]]
     pad.classList.add('lit');label.textContent=(i+1)+' · '+colors[seq[i]];sound('take')
     timer=setTimeout(()=>{pad.classList.remove('lit');timer=setTimeout(()=>show(i+1),190)},460)
   }
   function next(){
     enable(false);start.hidden=true
     seq.push(Math.floor(Math.random()*4));label.textContent='Watch the lights'
     timer=setTimeout(()=>show(0),650)
   }
   box.addEventListener('close',()=>clearTimeout(timer),{once:true})
   start.onclick=()=>{seq=[Math.floor(Math.random()*4),Math.floor(Math.random()*4)];next()}
   enable(false)
   for(const [i,pad] of pads.entries())pad.onclick=()=>{
     if(i!==seq[at++]){
       label.textContent='Missed light '+at+' · Try again';start.hidden=false;enable(false);return
     }
     sound('take');label.textContent=at+' / '+seq.length
     if(at!==seq.length)return
     data.best=Math.max(data.best,seq.length)
     if(at===5){
       if(remaining('Arcade')<=0){
         const amount=1+improvement('Arcade')
         save.pearls+=amount;data.ready.Arcade=save.worldTime+90;label.textContent='Five matched · +'+amount+' river pearls'
       }else label.textContent='Five matched · Next prize in '+remaining('Arcade')+'s'
       start.hidden=false;enable(false)
     }else next()
     persist()
   }
 }
 function yieldAt(key){
   const [stock,n,delay,skill]=chores[key],count=n+improvement(key)*(key==='Garden'?2:1)
   if(stock)save[stock]+=count
   const faster=specialized(save,'Stewardship')&&['Garden','Apiary','Orchard','Fountain'].includes(key)
   data.ready[key]=save.worldTime+delay*(faster?.75:1)
   const msg=stock?'+'+count+' '+stock:'Field guide studied'
   gain(skill,30+(key==='Library'?25*improvement(key):0),msg)
   return msg
 }
 function interact(key,field){
   if(key==='Eyrie')return rideOn(3)
   if(key==='FourPoster')return rest()
   if(activities[key])return book(activities[key],undefined,field)
   if(key==='Joiner'){tab='Workshop';section='Materials';return open()}
   if(['Vesper','Meridian','Mill'].includes(key)){
     if(remaining(key)>0){wait(key);return}
     let msg
     if(key==='Vesper'){
       const ready=['Garden','Apiary','Orchard','Fountain'].filter(k=>estate.keep.position(k)&&remaining(k)<=0)
       if(!ready.length)return hud.toast('No harvest ready · Build or restore yard projects first')
       msg=ready.map(yieldAt).join(' · ')
     }else if(key==='Mill'){
       c.parts.planks+=2;data.ready.Mill=save.worldTime+120;msg='+2 planks · Workshop'
     }else{
       save.pearls+=2;data.ready.Meridian=save.worldTime+240;msg='+2 river pearls'
     }
     persist();sound('take');fx.emit(p,0xcaffda,2);hud.toast(msg);return
   }
   if(key==='Builder')return open()
   if(key==='Bed')return rest()
   if(key==='Hearth'){
     clear()
     const bound=save.spawn?.[0]===0&&save.spawn?.[1]===30
     const box=dialog('At the hearth','<section class="den">'+portrait('Hearth')+'<p>Rest to restore your health, mana and stamina. Your return point is where you wake after a defeat or reload.</p><button data-rest>Rest by the fire</button><button data-bind '+(bound?'disabled':'')+'>'+(bound?'Home is your return point':'Set Cypress Rise as return point')+'</button></section>',null,'Cypress Rise')
     box.querySelector('[data-rest]').onclick=()=>{box.close();rest()}
     box.querySelector('[data-bind]').onclick=()=>{save.spawn=[0,30];persist();box.close();sound('take');hud.toast('Return point set · Cypress Rise')}
     return
   }
   if(key==='Forge'){clear();return hud.open('Workshop')}
   if(key==='Beacon')return rideOn(3)
   if(key==='Arcade')return arcade()
   if(key==='Roost')return estate.busy?hud.toast('Exercise in progress'):den()
   if(remaining(key)>0){wait(key);return}
   if(key==='Banquet'){
     if(!save.meals)return hud.toast('Cook a meal first')
     save.meals--;data.ready[key]=save.worldTime+60
     dragon.life.feed();dragon.train(25);dragon.earn(10);persist()
     hud.toast('Supper shared · +25 dragon XP')
   }else{
     if(!chores[key])return
     if(key==='Kitchen'){
       if(save.fish<2)return hud.toast('Catch two fish for the pot')
       save.fish-=2
     }
     yieldAt(key)
   }
   fx.emit(p,0xffcc72,1.36);sound('take')
 }
 return {open,interact,remaining,market:region=>book('Trade',region)}
}
