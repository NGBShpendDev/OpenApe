import {nature,traits,wardrobe,historyFor,relate,unlock,forms,ages,stageAt,milestones} from './dragon-lives.js'
import {elementOf} from './dragon-elements.js'
import {threshold,cap} from './experience.js'

export function sanctuary(save,element,life,train,earn,persist,respond){
 const id=element.id,d=historyFor(save,id)
 const stage=()=>stageAt(save.skills.dragon.xp)
 const residents=()=>[id,...Object.keys(save.dragonStable||{}).filter(k=>k!==id&&['fire','ice','dark','cinder'].includes(k)&&save.dragonStable[k])]
 const get=k=>k===id?d:historyFor(save,k)
 function tend(k,action){
   if(!residents().includes(k)||!['favorite','groom','play','train','rest'].includes(action))return
   const a=get(k),food=nature[k==='cinder'?'fire':k].food
   if(a.ready[action]>save.worldTime)return
   if(action==='favorite'){
     if(!(save[food]>=1))return
     save[food]--
   }
   a.ready[action]=save.worldTime+(action==='rest'?80:action==='train'?65:32)
   const learned=relate(a,action)
   const xp=action==='train'?35:action==='rest'?5:15
   if(k===id){
     if(action==='rest')life.heal(life.max)
     if(action==='favorite')life.feed()
     respond(action)
     train(xp);earn(action==='rest'?1:4)
   }else{
     const record=save.dragonStable[k]
     record.xp=Math.min(threshold(cap),(record.xp||0)+xp)
   }
   persist()
   return learned.length?'Unlocked '+learned.join(', '):elementOf({element:k}).name+' · +'+xp+' training XP'
 }
 function equip(slot,i){
   if(!Object.hasOwn(wardrobe,slot)||!Number.isInteger(i)||i<0||i>2||!unlock(d,stage(),i))return
   d.kit[slot]=i;persist()
 }
 return {d,stage,residents,get,tend,equip}
}

export function sanctuaryPanel(area,save,dragon,estate=false){
 const house=dragon.sanctuary,current=dragon.element.id
 function show(id,message=''){
   const active=current===id,d=house.get(id),e=elementOf({element:id}),type=nature[id==='cinder'?'fire':id]
   const stage=stageAt((active?save.skills.dragon:save.dragonStable[id]).xp)
   const btn=([k,label])=>{
     const wait=Math.ceil((d.ready[k]||0)-save.worldTime)
     return '<button data-care="'+k+'" '+(wait>0||k==='favorite'&&!save[type.food]?'disabled':'')+'>'+label+(wait>0?' · '+wait+'s':'')+'</button>'
   }
   area.innerHTML=`<div class="wyrm" style="--accent:${e.tint}">
    ${estate?'<nav>'+house.residents().map(k=>'<button data-resident="'+k+'" aria-pressed="'+(k===id)+'">'+elementOf({element:k}).type+(k==='cinder'?' · Marsh':'')+'</button>').join('')+'</nav>':''}
    <header><img src="${e.portrait}" alt=""><div><b>${e.name} · ${forms[stage]}</b><br>${type.trait} · ${active?dragon.mind.mood:'At rest'}<br>${ages[stage+1]?'Lv. '+ages[stage+1]+' → '+forms[stage+1]:'Final form'}</div></header>
    ${traits.map(k=>'<label>'+k+'<progress max="100" value="'+d[k]+'"></progress>'+d[k]+'</label>').join('')}
    <small>20 trust · Talon grab &nbsp; / &nbsp; 30 affection · Healing pets &nbsp; / &nbsp; 40 loyalty · Faster assists</small>
    ${estate?'<nav>'+[['favorite','Feed '+type.foodName+' ('+save[type.food]+')'],['groom','Groom'],['play','Play'],['train','Train'],['rest',active?'Rest & heal':'Rest']].map(btn).join('')+'</nav>':'<small>Visit the estate den for grooming, games, training and a favorite '+type.foodName+'.</small>'}
    <output aria-live="polite">${message||milestones(d).join(' · ')}</output>
    ${active?'<div class="wyrmKit">'+Object.entries(wardrobe).map(([key,names])=>'<label>'+key+'<select data-kit="'+key+'">'+names.map((name,i)=>'<option value="'+i+'" '+(d.kit[key]===i?'selected ':'')+(unlock(d,stage,i)?'':'disabled')+'>'+name+'</option>').join('')+'</select></label>').join('')+'</div><small>Second looks unlock at juvenile or 10 trust. Third looks require adult and 25 affection.</small>':''}
    <b>${type.ascend} · ${d.mastery} ultimates</b>
    <small>Mastery rises at 3, 9 and 18 hits. Legendary dragons with 60 in each trait and 9 ultimate hits ascend every third landed Concord (${d.linked%3}/3).</small>
    <small>X + A/D · evade or roll above 6 m. Hold Z + A/D to strafe. B · grab at 2–7 m. Chain two different attacks within 6s, then strike with F. Glide through rising motes for lift.</small>
   </div>`
   for(const b of area.querySelectorAll('[data-resident]'))b.onclick=()=>show(b.dataset.resident)
   for(const b of area.querySelectorAll('[data-care]'))b.onclick=()=>show(id,house.tend(id,b.dataset.care))
   for(const s of area.querySelectorAll('select'))s.onchange=()=>house.equip(s.dataset.kit,+s.value)
 }
 show(current)
}
