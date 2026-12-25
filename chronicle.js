import {glow} from './scene.js'
import {territories} from './frontier.js'
import {gearCatalog,signature} from './equipment.js'
import {preferences} from './ui.js'
import {sound} from './foley.js'
import {initRoad,inscriptions,routes,notes,recordHunt,minutes,recap} from './roadbook.js'

const regions=['Lantern Mire',...territories.map(a=>a.name)]
const vista=i=>'art/regions/'+regions[i].toLowerCase().replaceAll(' ','-')+'.webp'
const portrait=id=>'<img alt="" src="art/chronicle/'+id+'.webp">'
const total=mask=>mask.toString(2).split('1').length-1
const gift=kind=>kind==='kin'?'Village time · +1 health per second outside combat':'Road time · +4 stamina per second while recovering on foot'
const coords=[[4,4],[-166,5],[166,-5],[-5,166],[5,-166]]
const tasks=['Speak with Ivo · E','Gather herbs · E','Defeat a foe · T to lock on']
export function createChronicle({save,fresh,model,world,scene,realm,p,persist,hud,fx,floor,combat}){
 const c=initRoad(save,fresh),{sites,enemies}=realm
 if(c.focus==='race')c.focus=null
 // Saga creates the island populations before binding the journal.
 let foes,species
 const dist=a=>Math.hypot(a.x-p.x,a.z-p.z)
 const nearest=list=>list.reduce((a,b)=>!a||dist(b)<dist(a)?b:a,null)
 const dialSites=coords.map(([x,z],i)=>{
  const dial=model.clone(),orb=glow(0x47ffcc,2.3,.62)
  scene.add(dial)
  dial.position.set(x,floor(x,z)-.07,z)
  orb.position.y=1.91;dial.add(orb)
  const site={type:'dial',label:'Read the star dial',range:3.3,x,z,i,dial,orb}
  sites.push(site);world.solids.push({x,z,r:.68})
  return site
 })
 const echo=glow(0xffe49b,3.2,.95)
 scene.add(echo)
 const signal=document.createElement('div')
 signal.id='dangerArc'
 signal.hidden=true
 signal.innerHTML='<i></i><span></span>'
 document.getElementById('overlay').append(signal)
 let run,show,btn,close,journal,talk,riposte=0
 function pin(focus){
  if(focus!=='race')run=null
  c.focus=focus;save.story.roam=false;persist();close()
 }
 function credit(bit){
  if(c.first&bit)return
  c.first|=bit
  if(c.first===7){
   if(c.focus==='first')c.focus=null
   save.gold+=25;save.ward++
   hud.reveal('First light · 25 gold & a ward')
  }
  persist()
 }
 function kill(e){
  if(foes.includes(e))c.defeats[e.name]=(c.defeats[e.name]||0)+1
  if(c.focus==='hunt:'+e.name)c.focus=null
  credit(4)
  if(!run)return
  const result=recordHunt(c,run,e.name)
  if(!result)return
  save.gold+=result.gold
  hud.reveal((result.record?'New record':'Contract complete')+' · '+minutes(result.seconds)+' · +'+result.gold+' gold')
  cancel()
 }
 function cancel(){
  run=null
  if(c.focus==='race')c.focus=null
  persist()
 }
 function death(e){
  if(run)cancel()
  c.loss={name:e.name,id:e.id,x:p.x,z:p.z}
  c.focus='echo'
  riposte=0;persist()
  hud.toast(e.name+' · '+(notes[e.id]||'Recover your light where you fell.'))
 }
 function objective(){
  if(!c.focus)return
  if(c.focus==='echo'&&c.loss){
   const {x,z}=c.loss
   if((x>800)!==(p.x>800))return
   return ['Recover your light',x,z,'Last stand',c.loss.name]
  }
  if(p.x>800)return
  if(c.focus==='first'){
   const n=tasks.findIndex((_,i)=>!(c.first&1<<i))
   const a=n===0?sites.find(s=>s.kind==='guide'):n===1?nearest(sites.filter(s=>s.type==='foraging'&&s.bush?.visible)):nearest(foes.filter(e=>!e.dead&&e.name==='Mire Widow').map(e=>e.pos))
   if(n>=0&&a)return [tasks[n],a.x,a.z,'Prologue  ·  '+total(c.first)+' / 3','First light']
  }
  if(c.focus==='dial'){
   const a=nearest(dialSites.filter(s=>!(c.dials&1<<s.i)))||dialSites[0]
   return [c.dials===31?'Choose a gift':'Align the star dial',a.x,a.z,'The lost hours  ·  '+total(c.dials)+' / 5',regions[a.i]]
  }
  const race=c.focus==='race'&&run
  const name=race?routes[run.index][3][run.step]:c.focus.slice(5)
  const matches=foes.filter(e=>e.name===name)
  const e=nearest(matches.filter(e=>!e.dead).map(e=>e.pos))||nearest(matches)
  if(!e)return
  return [name,e.x,e.z,race?'Contract  ·  '+minutes(Math.ceil(routes[run.index][1]-run.elapsed)):'Bestiary',race?routes[run.index][0]+' · '+run.step+'/'+routes[run.index][3].length:'Field study']
 }
 function tick(dt,t){
  if(run&&(run.elapsed+=dt)>=routes[run.index][1]){cancel();hud.toast('Time expired · Retry from Journal → Contracts')}
  if(!echo.visible&&!c.loss)return
  echo.visible=!!c.loss&&dist(c.loss)<52
  if(echo.visible){
   const {x,z}=c.loss
   echo.position.set(x,floor(x,z)+1.1,z)
   if(dist(c.loss)<2.6&&Math.abs(p.y-echo.position.y)<3){
    c.loss=null
    if(c.focus==='echo')c.focus=null
    echo.visible=false
    persist();hud.toast('Light reclaimed · 3 seconds of protection')
    if(!preferences.motion)fx.emit(p,0xffde94,1.8,18)
    return true
   }
  }
 }
 function survey(t,yaw){
  for(const s of dialSites){
   s.dial.visible=dist(s)<(preferences.low?38:68)
   if(!s.dial.visible)continue
   const found=c.dials&1<<s.i
   s.dial.rotation.y=preferences.motion?.4:.32*t
   s.orb.material.opacity=found?.18:preferences.motion?.6:.56+.21*Math.sin(t*3)
  }
  let threat
  for(const e of enemies)if(e.wind>0&&!e.dead&&(!threat||e.wind<threat.wind)&&combat.threatened(e,p))threat=e
  signal.hidden=!threat&&riposte<=t
  if(signal.hidden)return
  signal.classList.toggle('counter',!threat)
  if(threat){
   signal.style.setProperty('--angle',Math.atan2(threat.pos.x-p.x,p.z-threat.pos.z)-yaw+'rad')
   signal.style.setProperty('--left',100*threat.wind/threat.duration+'%')
  }
  signal.lastChild.textContent=threat?threat.telegraph+' · '+threat.wind.toFixed(1)+'s':'Counter · '+(riposte-t).toFixed(1)+'s'
 }
 function align(i,error=false){
  const [title,riddle,answer,line]=inscriptions[i]
  if(c.dials&1<<i){
   if(c.dials===31&&!c.gift)return ending()
   return talk('The lost hours · '+regions[i],title,[line],[[c.gift?'Read the record':'Track next dial',()=>c.gift?pages('hours'):pin('dial')],['Leave',close]])
  }
  talk('Star dial · '+regions[i],title,[riddle,...error?['The hands slip back. Try another direction.']:[]],
   ['North','East','South','West'].map(d=>[d,()=>{
    if(d!==answer)return align(i,true)
    c.dials|=1<<i;save.gold+=12;persist();sound('take')
    talk('Memory '+total(c.dials)+' of 5 · +12 gold',title,[line],[[c.dials===31?'Turn back the wheel':'Track next dial',()=>c.dials===31?ending():pin('dial')],['Leave',close]])
   }]))
 }
 function ending(){
  const choose=kind=>{
   c.gift=kind
   if(c.focus==='dial')c.focus=null
   persist();close();sound('take');hud.reveal(gift(kind))
  }
  talk('The lost hours · Final choice','One more minute',['A boy and an old man lean over the glass together. “Where would you spend it?” the boy asks.','This blessing is permanent.'],['kin','road'].map(k=>[gift(k),()=>choose(k)]))
 }
 const tabs={quests:'Quests',first:'First light',hours:'Lost hours',beasts:'Bestiary',races:'Contracts',letters:'Chronicle'}
 function nav(tab,ops){
  return '<div class="roadTabs">'+Object.entries(tabs).map(([id,label])=>{
   ops[id]=()=>id==='quests'?journal():pages(id)
   return '<button data-act="'+id+'" aria-pressed="'+(id===tab)+'">'+label+'</button>'
  }).join('')+'</div>'
 }
 function pages(tab,index=0){
  const ops={unpin:()=>pin(null),echo:()=>pin('echo')}
  const header='<div class="eyebrow">The borrowed sun</div><h2>'+tabs[tab]+'</h2>'+nav(tab,ops)
  let body='',panel='',list='',region=0,img='',title='',tag='',footer=''
  const option=(name,i,detail)=>{
   ops['item'+i]=()=>pages(tab,i)
   return '<button data-act="item'+i+'" aria-pressed="'+(index===i)+'">'+name+'<small>'+detail+'</small></button>'
  }
  if(tab==='first'){
   img=portrait('t_dabney');title='A seat in the boat';tag='Lantern Mire  ·  '+total(c.first)+' / 3'
   panel='“Take a handful of marsh herbs for the crossing,” Ivo says. “And do something about those teeth by the north road.”'
   body=tasks.map((label,i)=>'<p>'+(c.first&1<<i?'✓  ':'◇  ')+label+' · '+['Follow the gold compass mark to the ferry.','Tap E again in the gold band for a better harvest.','Use 1 to strike. Roll with F just before impact, then counter within 3 seconds for 50% more damage.'][i]+'</p>').join('')
   footer=btn(c.first===7?'Claimed · 25 gold & a ward':'Track · 25 gold & a ward','follow',c.first===7)
   ops.follow=()=>pin('first')
  }else if(tab==='hours'){
   list=inscriptions.map(([name],i)=>option(regions[i],i,c.dials&1<<i?name:'Unaligned')).join('')
   region=index;title=inscriptions[index][0];tag=total(c.dials)+' / 5  ·  The clockmaker’s letters'
   panel=c.dials&1<<index?inscriptions[index][3]:'Seek the brass star dial on the village road. Set its hands by the inscription to recover a minute of stolen sunlight.'
   body='<p>'+(c.gift?gift(c.gift):'Each dial grants 12 gold. Align all five to choose a permanent blessing.')+'</p>'
   ops.follow=()=>c.dials===31?ending():pin('dial')
   if(!c.gift)footer=btn(c.dials===31?'Choose blessing':'Track nearest dial','follow')
  }else if(tab==='beasts'){
   const count=e=>c.defeats[e.name]||((e.seal&save.seals)||(e.boss&&save.bosses&1<<(e.boss-1))?1:0)
   list=species.map((e,i)=>option(e.name.split(',')[0],i,count(e)?count(e)+' slain':'Unstudied')).join('')
   const e=species[index],item=gearCatalog[signature(e)]
   img=portrait(e.id);title=e.name;tag=(e.boss?'Sovereign':e.seal?'Guardian':'Field notes')+' · '+species.filter(count).length+' / '+species.length+' studied'
   panel=notes[e.id]
   body='<p>'+e.max+' base health · '+(item?'Signature drop · '+item.name:e.max>=180?'14 gold · Elite loot':'6 gold · Field loot')+'</p>'
   const gone=!!((e.seal||e.boss)&&count(e))
   footer=btn(gone?'Defeated':'Track '+title.split(',')[0],'follow',gone)
   ops.follow=()=>pin('hunt:'+e.name)
   region=e.boss||e.element||0
  }else if(tab==='races'){
   list=routes.map(([name],i)=>option(name,i,c.times[i]?'Best · '+minutes(c.times[i]):'No time yet')).join('')
   const [name,limit,gold,order]=routes[index]
   title=name;region=index%5;tag=minutes(limit)+' limit  ·  '+gold+' gold'
   panel=order.join('  →  ')
   img=portrait(foes.find(e=>e.name===order[0]).id)
   body='<p>Defeat the marked foes in order. Take no health damage for 50% extra gold. Menus pause the timer. Falling, leaving the game or changing tracks ends the run.</p>'
   if(run)body+='<p>Active · '+routes[run.index][0]+' · '+run.step+' slain · '+minutes(run.elapsed)+'</p>'
   footer=btn(run?'Abandon contract':'Accept contract','follow',!run&&p.x>800)
   ops.follow=()=>{if(run){cancel();return pages(tab,index)}run={index,elapsed:0,step:0,clean:true};pin('race')}
  }else{
   title='Letters from home';tag=save.story.ending?'Epilogue':'Your story so far'
   panel='The people you meet remember the choices you make.'
   body=recap(save).map(([name,text])=>'<p><strong>'+name+'</strong>  ·  '+text+'</p>').join('')
   if(c.loss){
    body='<p>Last stand · '+c.loss.name+'<br>'+(notes[c.loss.id]||'')+' Return to the light to gain three seconds of protection.</p>'+body
    footer=btn('Track last stand','echo')
   }
  }
  if(c.focus)footer+=' '+btn('Resume campaign','unpin')
  show(header+'<div class="roadLeaf">'+(list?'<div class="roadIndex">'+list+'</div>':'')+'<div class="roadText" style="--land:url('+vista(region)+')">'+img+'<div class="eyebrow">'+tag+'</div><h3>'+title+'</h3><p>'+panel+'</p>'+body+'<footer>'+footer+'</footer></div></div>',ops)
 }
 return {nav,align,credit,tick,kill,death,survey,objective,bind(api){
    foes=enemies.filter(e=>!e.dungeon&&!e.captain&&notes[e.id])
    species=[...new Map(foes.map(e=>[e.name,e])).values()]
    ;({show,btn,close,journal,talk}=api)
  },
  clear(){if(run)cancel();c.focus=null},
  hit(){if(run)run.clean=false},
  prime(t){riposte=t+3},
  counter(t){if(t>=riposte)return false;riposte=0;return true},
  reset(){riposte=0}
 }
}
