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
 let tab='Rooms'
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
     return `<button class="blueprint" data-project="${id}" ${!here||reason&&!owned?'disabled':''}>
      ${portrait(id)}<span><strong>${name}</strong><small>${description}</small>
      <span class="quote"><span>${title}</span><b>${label}</b></span></span></button>`
   }).join('')
   const box=dialog('Cypress Rise',`<section class="estate">
    <div class="sitePlan">${portrait(shells[n]||'Keep')}<div><h3>${next?'Build '+next.toLowerCase():'Crown keep complete'}</h3>
    <p>Nell · “${hint}”</p></div>
    ${here?`<button data-start ${save.logs<cost?'disabled':''}>${next?(n?'Upgrade':'Build'):'Craft ward'} · ${inventory({logs:cost})}</button>`:
    '<button data-mark>Track plot · '+Math.round(Math.hypot(p.x,p.z-32))+' m</button>'}</div>
    <div class="materials"><span>${tiers[n]} · ${data.built.length} / ${plans.length} projects</span>${inventory({logs:save.logs,herbs:save.herbs,fish:save.fish,meals:save.meals,pearls:save.pearls})}</div>
    <nav>${['Rooms','Yard','Decor','Legacy'].map(key=>'<button data-room="'+key+'" aria-pressed="'+(key===tab)+'">'+key+'</button>').join('')}</nav>
    <div class="blueprints">${cards}</div>
    <footer>${canDecorate()?'<button data-decorate>Decorate · Shift I</button>':''}${here&&n?'<button data-survey>Survey grounds</button>':''}<span>${here?'Use E beside furnishings. Store and place projects again for free.':'Walk or fly to the plot south of Lantern Mire. Dismount by the board to build.'}</span></footer>
   </section>`,null,'Nell · Master carpenter')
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
    ${['fetch','train'].map((k,i)=>'<button data-drill="'+k+'" '+(remaining(k)>0?'disabled':'')+'>'+(i?'Target drill · 45 dragon XP':'Play fetch · 8 bond')+(remaining(k)>0?' · '+remaining(k)+'s':'')+'</button>').join('')}</section>`,null,'Cypress Rise')
   for(const button of box.querySelectorAll('[data-drill]'))button.onclick=()=>{
     const kind=button.dataset.drill,fetch=kind==='fetch'
     box.close()
     estate.play(kind,p,()=>{
       data.ready[kind]=save.worldTime+65
       dragon.train(fetch?15:45)
       hud.toast(fetch?'Perfect catch · +15 dragon XP':'Three bullseyes · +45 dragon XP')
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
         save.pearls++;data.ready.Arcade=save.worldTime+90;label.textContent='Five matched · +1 river pearl'
       }else label.textContent='Five matched · Next prize in '+remaining('Arcade')+'s'
       start.hidden=false;enable(false)
     }else next()
     persist()
   }
 }
 function interact(key){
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
     const [stock,count,delay,skill]=chores[key]
     if(key==='Kitchen'){
       if(save.fish<2)return hud.toast('Catch two fish for the pot')
       save.fish-=2
     }
     if(stock)save[stock]+=count
     data.ready[key]=save.worldTime+delay
     gain(skill,30,(stock?'+'+count+' '+stock:'Field guide studied')+' · +30 '+skill+' XP')
   }
   fx.emit(p,0xffcc72,1.36);sound('take')
 }
 return {open,interact,remaining}
}
