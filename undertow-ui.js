import {bindUndertow,choices,countLeaves,districts,payFor,rank,regionOf,routine} from './undertow.js'
import {provisions,testimonyLines,confidences,byId,campaign,cipher,commissions,company,ledgers,orders,people,personal,secrets,sideTales,tales,villagers} from './undertow-tales.js'
import {placeRegisters} from './undertow-world.js'
import {testimony} from './undertow-scenes.js'
import {clockLabel} from './calendar.js'
import {sound} from './foley.js'

const amount=(n,item)=>n+' '+(n===1?({herbs:'herb bundle',meals:'meal',logs:'log'})[item]||item:item)
const address=name=>districts[regionOf(name)]
const portrait=name=>'art/chronicle/t_'+people[name][0]+'.webp'
const landscapes=['lantern-mire','ashen-caldera','frostveil','lumenwild','eclipse-reach']
const near=(p,a)=>a&&Math.hypot(p.x-a.x,p.z-a.z)<(a.range||3.6)+.3
const tabs={story:'Crown',village:'Villages',friends:'People',houses:'Factions',leaves:'Lost leaves',log:'My leads'}
const titleOf=(q)=>campaign.includes(q)?'The Uncounted':personal.includes(q)?'Companion story':secrets.includes(q)?'Secret history':'River tale'
const readings={night:'19:00 – 05:00',dawn:'05:00 – 09:00'}
export function createUndertow(context){
 const {save,scene,hud,skills,persist,p,chronicle,show,close,talk,btn,court}=context
 const story=bindUndertow(save,{award:(id,n)=>skills.award(id,n),persist,inventory:skills.equipment?.inventory})
 const {u}=story,field=placeRegisters(context,story)
 const done=q=>u.done[q.id]
 const selected=()=>save.chronicle.focus
 const pending=()=>selected()?.startsWith('tide:')?byId[selected().slice(5)]:undefined
 const available=q=>!done(q)&&!story.lock(q)
 const liveAt=q=>field.actors[story.current(q)?.at]
 const localGift=q=>provisions[q.id]?.[done(q)?.option]
 const localLabel=q=>{
   const [label,item,n]=localGift(q)
   return label+' · '+amount(n,item)
 }
 const status=q=>done(q)?'Resolved':story.lock(q)?'Locked':u.active[q.id]?'Underway':'Offered'
 function label(q){
   const s=u.active[q.id],a=story.current(q)
   if(!a)return 'Resolved'
   if(a.at){
     const who=a.at
     return a.kind==='give'?'Bring '+amount(a.n,a.item)+' to '+who+' · '+Math.min(save[a.item],a.n)+'/'+a.n:
       (a.kind==='vote'?'Decide with ':a.kind==='start'?'Meet ':'Talk to ')+who+' · '+address(who)
   }
   if(a.kind==='watch')return ledgers[a.id][0]+' · '+readings[a.period]
   if(a.kind==='read')return 'Read '+ledgers[a.id][0]
   return (a.kind==='trade'?'Practise '+a.id:'Defeat '+a.name)+' · '+s.count+'/'+a.n
 }
 function goal(){
   if(selected()?.startsWith('leaf:')){
     const id=selected().slice(5),s=field.books[id]
     if(s)return ['Read the register',s.x,s.z,ledgers[id][3],ledgers[id][0]]
   }
   const q=pending()
   if(!q||!available(q))return
   const a=field.destination(story.current(q))
   if(a)return [label(q),a.x,a.z,titleOf(q),q.title]
 }
 function follow(id){
   chronicle.clear()
   save.story.roam=false
   save.chronicle.focus=id
   persist();close()
   hud.toast(id?'Following · '+(id.startsWith('friend:')?id.slice(7):goal()?.[4]||'River lead'):'Back to the Crown journal')
 }
 function echo(q,back){close();court.open(testimony(q,save),back)}
 function actionsAt(name){
   return tales.filter(q=>available(q)&&story.current(q).at===name).sort((a,b)=>Number(b===pending())-Number(a===pending()))
 }
 function greeting(name){
   const b=u.bonds[name],order=people[name][1],local=u.standards[regionOf(name)]
   const own=tales.filter(q=>q.by===name&&done(q)).at(-1)
   if(name==='Ivo'&&u.done.berth)return resolution(byId.berth).after
   if(own&&campaign.includes(own))return resolution(own).after
   if(name==='Pip'&&save.story.light)return save.story.light==='home'?'My brother saves you a seat by the fire.':'I visit his tree before the lamps go out.'
   if(name==='Rook'&&save.story.kiln)return save.story.kiln==='iron'?'Your iron pin still turns.':'Your wheel has a voice all its own.'
   if(u.promises[name])return company[name].lines[2]
   if(own)return resolution(own).after
   if(u.rep[order]<0)return 'I heard who you backed. Let’s keep this to business.'
   if(b.friendship>=3)return 'I kept a place for you. Sit down before somebody gives us another job.'
   if(local)return orders[local].name+' colours over our road. '+(local===order?'About time.':'I wonder what that will cost us.')
   return 'There’s more to a crossing than the fare.'
 }
 function resolution(q){return q.choices[done(q)?.option]||q.third}
 function append(name,lines,options){
   if(!people[name])return
   const offers=actionsAt(name),b=u.bonds[name]
   if(b.friendship||u.standards[regionOf(name)]||u.rep[people[name][1]]<0)lines.push(greeting(name))
   if(offers.length)options.push(['◆ '+offers[0].title,()=>encounter(offers[0])])
   options.push(['Talk with '+name+' · '+offers.length+' leads',()=>page('friends',name)])
 }
 function encounter(q,feedback=''){
   const a=story.current(q),name=a?.at
   if(!name||!near(p,liveAt(q))||!available(q))return page('log',q.id)
   const s=u.active[q.id],step=s?.step,opts=[]
   const lines=[a.text||testimonyLines[q.id]]
   if(feedback)lines.push(feedback)
   if(a.kind==='start'){
     if(story.branch(q).reason)lines.push(story.branch(q).reason)
     lines.push('First lead · '+describe(story.branch(q).steps[0])+'   /   '+payFor(q)+' Mudmarks and skill XP')
     opts.push(['Take this lead',()=>{if(story.start(q))follow('tide:'+q.id)}])
   }else{
     const act=i=>{
       if(!story.visit(q,step,name,i))return encounter(q,a.hint||'Check your supplies and standing.')
       sound('take')
       if(done(q)){
         const result=resolution(q)
         const resultPage=()=>page(campaign.includes(q)?'story':'log',q.id)
         const next=campaign[campaign.indexOf(q)+1]
         const buttons=[]
         if(campaign.includes(q))buttons.push(['Hear Sage’s bell echo',()=>echo(q,resultPage)])
         if(company[name]?.quest===q.id)buttons.push(['Invite '+name,()=>{story.invite(name);close();hud.toast(name+' joins your journey')}])
         if(campaign.includes(q)&&next&&available(next))buttons.push(['Find '+next.by,()=>follow('tide:'+next.id)])
         buttons.push(['Journal',resultPage],['Leave',close])
         const end=[result.after,'+'+payFor(q)+' Mudmarks · +'+payFor(q)+' XP · '+orders[result.order].name+' +3']
         if(localGift(q))end.push('Daily visit · People → '+name+' → '+localLabel(q))
         talk(name+' · '+orders[result.order].name,q.title,end,buttons,undefined,name)
       }else if(story.current(q).at===name)encounter(q)
       else follow('tide:'+q.id)
     }
     if(a.kind==='answer')a.options.forEach((o,i)=>opts.push([o,()=>act(i)]))
     else if(a.kind==='fork'){
       opts.push([a.text,()=>act(0)],[a.other+' · '+a.ally+' '+a.trust,()=>act(1),!story.knows(a.ally,a.trust)])
       lines.push('An ally can spare you a fight. Build trust with gifts or raise faction standing.')
     }else if(a.kind==='give')opts.push([label(q),()=>act(0),save[a.item]<a.n])
     else if(a.kind==='vote'){
       const aside=confidences[q.id]
       if(aside&&!feedback)opts.push([aside[0],()=>encounter(q,aside[1])])
       const ending=choices(u,q).length===3
       lines.push(address(name)+' · Your choice stands. The chosen order gains 3 standing and its rival loses 1.'+(ending?' Letting Razz decide raises all three standings.':''))
       if(q.third&&choices(u,q).length===2)lines.push('A third way opens after The margins sing and one companion story.')
       choices(u,q).forEach((c,i)=>opts.push([c.label+' · '+(i===2?'All three orders':orders[c.order].name),()=>act(i)]))
     }else opts.push([name==='Ivo'?'Hear him out':'I’ll remember that',()=>act(0)])
   }
   opts.push(['Ask about other matters',()=>page('friends',name)],['Later',close])
   talk(titleOf(q)+' · '+name,q.title,lines,opts,undefined,name)
 }
 function describe(a){
   if(a.at)return 'See '+a.at+' in '+address(a.at)
   if(a.kind==='hunt')return 'Defeat '+a.name
   if(a.kind==='trade')return a.id
   return ledgers[a.id][0]+' · '+ledgers[a.id][3]
 }
 function read(s){
   const {id}=s,[title,,,place,body,note]=ledgers[id]
   const result=story.record('book',id)
   if(selected()==='leaf:'+id){chronicle.clear();persist()}
   const q=pending(),a=q&&story.current(q)
   const lines=[body,note]
   if(result.first){sound('take');lines.push('New memory · +20 foraging XP')}
   if(cipher.includes(id))lines.push('Watermark · '+countLeaves(u)+' / 4'+(countLeaves(u)===4?'   ·   Ask Hett about the margins':''))
   if(a?.kind==='watch'&&a.id===id)lines.push('Come back at '+readings[a.period]+'. Use Esc → Pass time outside the journal.')
   if(result.changed.length)lines.push('Advanced · '+result.changed.join(' · '))
   talk(place+' · Lost histories',title,lines,[['Keep reading',()=>page('leaves',id)],['Close',close]])
 }
 function page(tab='story',key,notice=''){
   const ops={},lines=[],buttons=[]
   const action=(label,fn,off=false)=>{
     const id='t'+buttons.length
     ops[id]=fn;buttons.push(btn(label,id,off))
   }
   const pick=(id,label,caption,on=false)=>{
     const idKey='pick'+lines.length
     ops[idKey]=()=>page(tab,id)
     lines.push('<button data-act="'+idKey+'" aria-pressed="'+on+'">'+label+'<small>'+caption+'</small></button>')
   }
   const header=chronicle.nav('tides',ops)
   const nav=Object.entries(tabs).map(([id,name])=>{
     ops['river'+id]=()=>page(id)
     return '<button aria-pressed="'+(id===tab)+'" data-act="river'+id+'">'+name+'</button>'
   }).join('')
   let title,sub,copy='',name,region=0
   const text=s=>{copy+='<p>'+s+'</p>'}
   const objective=s=>{copy+='<div class="nextLead">'+s+'</div>'}
   if(tab==='friends'){
     name=key||u.partner||'Ivo'
     const b=u.bonds[name],[,order,item,thanks]=people[name],person=field.actors[name]
     const companion=company[name],here=near(p,person)
     region=regionOf(name)
     for(const k of Object.keys(people))pick(k,(u.partner===k?'◆ ':'')+k,address(k)+(company[k]?' · Companion':''),k===name)
     title=name;sub=address(name)+' · '+orders[order].name
     text('“'+greeting(name)+'”')
     copy+='<div class="tideBonds">'+Object.entries(b).map(([k,v])=>'<span>'+k+'<b>'+v+'</b></span>').join('')+'</div>'
     const job=person?.actor
     const doing=job?(u.partner===name?'In company':routine(save,region-1,job.shift,scene.userData.rain)):'On duty'
     objective(doing+' · '+clockLabel(save.worldTime)+' · Prefers '+item+' · '+save[item]+' carried')
     const offers=actionsAt(name)
     if(here){
       for(const q of offers)action(q.title,()=>encounter(q))
       for(const id of Object.keys(provisions)){
         const q=byId[id]
         if(q.by===name&&localGift(q))action(localLabel(q),()=>{
           if(story.collect(name,id))page(tab,name,'Come by tomorrow. I’ll keep a share for you.')
         },u.days['local:'+id]===story.today())
       }
       action('Offer '+amount(1,item),()=>{if(story.gift(name))page(tab,key||name,thanks)},u.days[name]===story.today()||save[item]<1)
       action('Ask for supplies',()=>{if(story.service(name))page(tab,name,'I set these aside for you.')},u.rep[order]<0||story.rankOf(name)<2||b.trust<1||u.days['aid'+name]===story.today())
       text('Offer a gift once a day. Supplies require 1 trust, nonnegative faction standing and 2 combined reputation and standing. Loyalty 4 triples the supplies. Excess provisions pay 5 Mudmarks each.')
     }else{
       action('Find '+name,()=>follow('friend:'+name))
       text('Visit in person to exchange gifts and hear '+offers.length+' leads.')
     }
     if(companion){
       text(companion.gift+'. '+(u.promises[name]?'Personal mission complete · Ability enhanced.':
         u.done[companion.quest]?'Travel together and reach friendship 3 to begin a personal mission.':'Earn an invitation through '+byId[companion.quest].title+'.'))
       if(u.partner===name)action('Send home',()=>{story.invite(null);page(tab,name)})
       else if(here&&u.done[companion.quest])action('Travel together',()=>{story.invite(name);page(tab,name)})
       action('Personal mission',()=>page('village',companion.mission))
     }
   }else if(tab==='leaves'){
     const id=key||Object.keys(ledgers).find(k=>!u.books[k])||'cost'
     for(const [k,[t,,,area]] of Object.entries(ledgers))pick(k,(u.books[k]?'✓ ':'◇ ')+t,area,id===k)
     const [t,,,area,body,note]=ledgers[id]
     title=t;sub=area+' · '+Object.keys(u.books).length+' / 12 kept'
     region=id==='lid'?4:Math.floor(Object.keys(ledgers).indexOf(id)/3)
     if(u.books[id]){text(body);text(note)}
     else text('Follow the glint of a brass lectern. Open its pages in person to keep a copy.')
     action('Track register',()=>follow('leaf:'+id))
     objective('Watermarks · '+countLeaves(u)+' / 4  ·  '+cipher.map(k=>u.books[k]?'✓ '+ledgers[k][0]:ledgers[k][3]).join(' · '))
     if(countLeaves(u)===4)action('Follow the margins',()=>page('village',u.done.cipher?'home':'cipher'))
   }else if(tab==='houses'&&(!key||orders[key])){
     const id=key||'Watch',o=orders[id]
     for(const [k,g] of Object.entries(orders))pick(k,g.name,rank(u.rep[k])+' · '+u.rep[k],k===id)
     title=o.name;sub=rank(u.rep[id])+' · Standing '+u.rep[id]
     text(o.vow);objective(o.gift)
     text('Finish all three commissions and earn 5 standing to pledge. Only your pledged order grants its boon. Falling below 5 suspends it. Gifts to members rebuild standing.')
     const districtsHeld=districts.filter((_,i)=>u.standards[i]===id)
     if(districtsHeld.length)text(districtsHeld.join(' · ')+' — '+({Fleet:'Stalls take another 10% off gear. Market opens at 14:00.',Choir:'Song wards shelter the streets from storms.',Watch:'Beacon fires clear the fog and mend wounds out of combat.'})[id])
     if(u.pledge===id)text(story.perk(id)?'Your oath is active.':'Your oath is suspended.')
     for(const q of commissions[id])action(q.title+' · '+status(q),()=>page(tab,q.id))
     action('Pledge allegiance',()=>{story.pledge(id);page(tab,id)},u.pledge===id||u.rep[id]<5||!done(commissions[id][2]))
   }else{
     const house=Object.keys(commissions).find(id=>commissions[id].includes(byId[key]))
     const all=tab==='story'?campaign:tab==='houses'?commissions[house]:
       tab==='log'?[...tales.filter(q=>u.active[q.id]),...tales.filter(done)]:[...villagers,...personal,...(countLeaves(u)===4?secrets:[])]
     const q=all.find(q=>q.id===key)||all.find(q=>q===pending())||all.find(available)||all[0]
     for(const row of all)pick(row.id,(done(row)?'✓ ':row===pending()?'◆ ':'')+row.title,row.by+' · '+status(row),q===row)
     if(!q){
       title='Your crossing';sub='No leads yet';text('Start with Ivo beside the skiff in Lantern Mire. Or find a glowing register anywhere along the four roads.')
       action('Find Ivo',()=>follow('tide:fare'))
     }else{
       name=q.by;region=regionOf(name);title=q.title
       sub=titleOf(q)+' · '+q.by+' · '+address(q.by)
       const now=story.current(q),locked=story.lock(q),s=u.active[q.id]
       if(done(q)){
         const r=resolution(q)
         text(r.after);objective(r.label+' · '+orders[r.order].name)
         if(localGift(q))text('Daily visit · '+q.by+' · '+localLabel(q))
         if(campaign.includes(q))action('Replay bell echo',()=>echo(q,()=>page(tab,q.id)))
       }else{
         text(q.lead)
         objective(locked||label(q))
         if(!locked){
           if(near(p,liveAt(q)))action('Speak with '+now.at,()=>encounter(q))
           action('Track lead',()=>follow('tide:'+q.id))
           if(now.kind==='watch')text('Use Esc → Pass time and return to the register.')
           if(story.branch(q).reason)text(story.branch(q).reason)
           if(s)text('Step '+(s.step+1)+' of '+(story.branch(q).steps.length+1)+' · '+payFor(q)+' Mudmarks and skill XP')
         }else if(campaign.includes(q))action('Return to Crown quests',()=>context.journal())
       }
       action('About '+q.by,()=>page('friends',q.by))
       if(house)action(orders[house].name,()=>page('houses',house))
     }
   }
   if(selected()||save.story.roam)action('Resume campaign',()=>follow(null))
   const image=name?'<img src="'+portrait(name)+'" alt="">':''
   const html='<div class="eyebrow">The Mudwater Crown · '+campaign.filter(done).length+' / 6 chapters · '+sideTales.filter(done).length+' / '+sideTales.length+' tales</div><h2>The Uncounted</h2>'+header+
    '<div class="tideTabs">'+nav+'</div><div class="tideSheet"><div class="tideList">'+lines.join('')+'</div><div class="tideDetail">'+
    '<div class="tideScene" style="background-image:linear-gradient(0deg,#101720,transparent),url(art/regions/'+landscapes[region]+'.webp)">'+image+'</div>'+
    '<div class="eyebrow">'+sub+'</div><h3>'+title+'</h3>'+(notice?'<strong>'+notice+'</strong>':'')+copy+'<footer>'+buttons.join('')+'</footer></div></div>'
   show(html,ops)
   const list=document.querySelector('.tideList'),item=list.querySelector('[aria-pressed=true]')
   if(item){list.scrollTop=item.offsetTop;list.scrollLeft=item.offsetLeft}
 }
 function objective(){
   if(selected()?.startsWith('friend:')){
     const name=selected().slice(7),actor=field.actors[name]
     if(actor)return ['Talk to '+name,actor.x,actor.z,'River folk',address(name)]
   }
   return goal()
 }
 return {story,read,append,page,objective,update:field.update}
}
