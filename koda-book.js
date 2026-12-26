import {bond,memories} from './koda-bond.js'

export function companionBook({k,save,buddy,show,close,btn,persist,chronicle,back}){
 function draw(selected=0){
   const ops={back,leave:close},nav=chronicle.nav('koda',ops)
   const b=bond(k),mode=k.mode||'assist'
   const list=[
     [1,'Tide spark',b.power+' damage every '+b.interval+'s'+(b.level>=5?' · Arcs to a second foe':' · Chain at Lv 5'),'spark'],
     [2,'Shellguard','Blocks a hit every '+b.ward+'s','guard'],
     [3,'Spring water','Heals '+b.heal+' HP below '+(mode==='guard'?68:46)+'% · 26s','heal'],
     [4,'Bellstorm','7 in battle · '+b.storm+' damage + chain · 17s','storm']
   ]
   const actions=list.map(([lv,title,detail,id])=>{
     const locked=b.level<lv
     const state=locked?'Lv '+lv:k.stay||mode==='peace'?'Off':buddy.timer[id]>0?Math.ceil(buddy.timer[id])+'s':'Ready'
     return `<div class="kbSkill"><em>${state}</em><b>${title}</b><small>${detail}</small></div>`
   }).join('')
   const modes=[['assist','Assist'],['guard','Protect'],['peace','Peaceful']].map(([id,name])=>{
     ops[id]=()=>{k.mode=id;buddy.cancel();persist();draw(selected)}
     return `<button data-act="${id}" aria-pressed="${mode===id}">${name}</button>`
   }).join('')
   const places=memories.map(([npc,region],i)=>{
     ops['place'+i]=()=>draw(i)
     return `<button data-act="place${i}" aria-pressed="${i===selected}">${k.places&1<<i?'◆ ':''}${region}</button>`
   }).join('')
   const [npc,,title,text,item,n]=memories[selected],found=k.places&1<<selected
   const pin='koda:'+selected,tracking=save.chronicle.focus===pin
   ops.track=()=>{
     chronicle.clear()
     if(!tracking){k.stay=false;save.story.roam=false;save.chronicle.focus=pin}
     persist();close()
   }
   ops.travel=()=>{k.stay=!k.stay;buddy.cancel();persist();draw(selected)}
   show(`<div class="eyebrow">Swamp Origins &nbsp; / &nbsp; Companion</div><h2>Koda 7623</h2>${nav}
    <div class="kbLayout">
     <div class="kbHero"><img src="art/koda/storm.png" alt="Koda casting">
       <div class="kbLevel"><b>Level ${b.level}</b><span>${b.next?b.xp+' / '+b.next+' XP':'Mastered'}</span>
       <progress aria-label="Koda experience" value="${b.progress}" max="1"></progress>
       <small>Win fights, finish trades and recover memories together.</small></div>
     </div>
     <div class="kbKit"><div class="kbTabs">${modes}</div>
     <p>${mode==='peace'?'Travel together with combat abilities off.':mode==='guard'?'Koda attacks less often and heals earlier.':'Koda targets engaged foes and favors your lock.'}</p>
     ${actions}</div>
    </div>
    <div class="kbTabs kbRoad">${places}</div>
    <div class="kbMemory">${found?'':btn(tracking?'Stop tracking':'Track '+npc,'track')}<b>${title}</b>
    <p>${found?text:'Press 7 near '+npc+' on foot for 45 XP and '+n+' '+(item==='ward'?'ward'+(n>1?'s':''):item)+'.'}</p></div>
    <footer class="kbBottom">${btn('Swamp Origins','back')+btn(k.stay?'Call Koda':'Wait at camp','travel')+btn('Leave','leave')}
    <small>Stand still in safety and press 7 to greet Koda.</small></footer>`,ops)
 }
 draw()
}
