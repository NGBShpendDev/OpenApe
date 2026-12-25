import {surfaceLimit} from './biomes.js'
import {trails,witness,nextPosts,headings,aligned,inscribe,countMarks,turn,initial,readPuzzle} from './pilgrimage.js'
import {vaults,depthIndex,layout,dungeonFoes} from './depths.js'
import {territories} from './frontier.js'
import {sound,prepareGate} from './foley.js'
import {transact} from './wallet.js'
import {preferences} from './ui.js'

// A changing die plate, echo slots, seed shoots and two coupled compass needles.
function instrument(i,n){
 const medallion=(x,y,on,art)=>'<g transform="translate('+x+' '+y+')" class="'+(on?'lit':'')+'"><circle r="28"/><circle r="23" stroke-width="0.7"/>'+art+'</g>'
 const mark=label=>'<text y="5">'+label+'</text>'
 let art=''
 if(i===0)art=[2,4,5,7].map((v,j)=>medallion(60+j*80,44,n&1<<j,mark(v))).join('')
 if(i===1)art=[0,1,2].map(j=>medallion(84+j*96,44,n.length>j,mark(['Oar','Cradle','Hearth'][n[j]]||'·'))).join('')
 if(i===2)art=[0,1,2].map(j=>medallion(84+j*96,44,n&1<<j,'<path d="M0 15V-4Q-16 -4 -13 -13Q0 -14 0 -4M0 2Q1 -10 14 -8Q14 2 0 2M-8 13Q0 9 8 13"/>')).join('')
 if(i===3)art=[n%4,n>>2].map((d,j)=>medallion(120+j*120,48,!d,'<text y="-32">N</text><path transform="rotate('+d*90+')" d="M0 -'+(j?13:21)+'L5 1L0 12L-5 1Z"/>')).join('')
 return '<svg class="puzzleDial" viewBox="0 0 360 88" aria-hidden="true"><path d="M8 44H352M14 40L10 44L14 48M346 40L350 44L346 48"/>'+art+'</svg>'
}

export function createJourneys({save,p,sites,chronicle,talk,finish,close,teleport,hud,skills,fx,persist,canTravel,bearing}){
 const posts=trails.map((_,i)=>sites.filter(s=>s.kind==='trace'&&s.district===i))
 const residents=trails.map(d=>sites.find(s=>s.actor?.name===d.voice))
 const guide=sites.find(s=>s.kind==='guide')
 const wings=vaults.map((_,i)=>layout(i))
 const state=i=>witness(save,i)
 const c=save.chronicle
 const focus=i=>'trail:'+i
 const all=()=>trails.every((_,i)=>state(i).done)
 const dist=a=>Math.hypot(a.x-p.x,a.z-p.z)
 const leave=['Leave',close]
 let ember=0,listening,clock=0
 function track(i){
   chronicle.clear()
   c.focus=focus(i);save.story.roam=false;persist();close()
 }
 function goal(i){
   const s=state(i),d=trails[i],v=vaults[i],inside=depthIndex(p.x)
   const dest=(msg,a)=>[msg,a.x,a.z,'Side quest · '+v.village,d.name]
   if(inside>=0&&(inside!==i||s.solved||s.marks!==7)){
     if(inside===i&&s.solved&&Math.abs(p.x-wings[i].wing.x)<6&&p.z>wings[i].wing.door){
       return dest('Take the dragon passage',sites.find(a=>a.kind==='guardian'&&a.district===i))
     }
     const exit=sites.find(a=>inside<4?a.kind==='vaultExit'&&a.vault===inside:a.kind==='port'&&a.part==='exit'&&a.port===inside-4)
     return exit?dest('Take the exit',exit):undefined
   }
   if(s.solved)return dest('Return to '+d.voice,residents[i])
   if(!s.started)return dest('Meet '+d.voice,residents[i])
   if(s.marks!==7){
     const waiting=i===0&&s.marks&&ember<=clock
     const js=waiting?[countMarks(s.marks)-1]:nextPosts(i,s)
     const a=js.map(j=>posts[i][j]).sort((u,v)=>dist(u)-dist(v))[0]
     if(i===1&&listening)return dest('Stand still · '+Math.ceil(listening.left)+'s',listening.post)
     const label=d.labels[a.j]
     const action=i===0?(waiting?'Relight · ':s.marks?Math.ceil(ember-clock)+'s · ':'Ignite · ')+label:
       i===1?'Listen · '+label:i===2?(s.seed?'Plant · ':'Gather · ')+label:label+' · Face '+headings[a.j]
     return dest(action,a)
   }
   if(inside!==i)return dest('Enter '+v.name,{x:v.gate[0],z:v.gate[1]})
   const {cx,wing,shrines}=wings[i],side=wing.side>0?1:0,[x,z]=shrines[side]
   const a=save.depths[i]
   if(s.open&&Math.abs(p.x-wing.x)<6&&p.z>wing.door-2)return dest('Read the guardian',{x:wing.x,z:wing.z+1})
   if(Math.abs(p.x-cx)<6&&Math.abs(p.z-z)>4)return dest('Find the '+v.wing[side]+' aisle',{x:cx,z})
   if(!(a.fallen&wing.bit)){
     const foe=dungeonFoes[i*3+side]
     return dest('Defeat the '+v.wing[side]+' sentinel',{x:foe[2],z:foe[3]})
   }
   if(!(a.lit&wing.bit))return dest('Awaken '+v.wing[side],{x,z})
   return dest((s.open?'Enter ':'Unseal ')+d.hall,{x:wing.x,z:wing.door+(s.open?2:-1)})
 }
 function objective(){
   const i=Number(c.focus.slice(6))
   if(i===4&&all()&&!save.legacy&&p.x<surfaceLimit)return ['Speak with Ivo',guide.x,guide.z,'The four witnesses','A place at the table']
   if(trails[i]&&!state(i).done)return goal(i)
 }
 function completePost(post){
   const {district:i,j}=post,s=state(i),d=trails[i]
   if(!inscribe(i,s,j))return
   if(i===0&&s.marks!==7)ember=clock+24
   if(s.marks===7){save.depths[i].known=true;hud.reveal(d.hall+' · Passage located')}
   if(!preferences.motion)fx.emit(p,territories[i].color,2,18)
   sound('relic');persist()
   hud.toast(d.scraps[j]+' · '+countMarks(s.marks)+'/3',5000)
 }
 function trace(post){
   const {district:i,j}=post,s=state(i),d=trails[i]
   if(!s.started)return offer(i)
   if(i===0&&s.marks!==7&&s.marks&&ember<=clock){
     if(j!==countMarks(s.marks)-1)return hud.toast('Relight '+d.labels[countMarks(s.marks)-1])
     ember=clock+24;sound('take');hud.toast('Ember rekindled · 24 seconds');return
   }
   if(!nextPosts(i,s).includes(j)){
     if(s.marks&1<<j)return talk(d.name,d.labels[j],[d.scraps[j]],s.done?[leave]:[['Track next step',()=>track(i)],leave])
     return hud.toast(d.task)
   }
   if(i===1&&listening?.post===post)return
   if(i===1){listening={post,x:p.x,z:p.z,left:3};hud.toast('Listen · Stand still for three seconds');return}
   if(i===3&&!aligned(j,bearing()))return hud.toast('Turn your view to '+headings[j]+' on the compass')
   completePost(post)
 }
 function offer(i){
   const s=state(i),d=trails[i]
   if(s.done)return talk(d.voice,d.name,[d.ending,'The guardian passage is open at the '+d.labels[0]+'.'],[leave])
   if(s.solved)return talk(d.voice,d.name,[d.ending,'Reward · 85 Mudmarks and 150 '+d.trade+' XP.'],[['Share the discovery',()=>{
     if(s.done)return
     s.done=true;transact(save,85,d.name)
     if(c.focus===focus(i))c.focus=all()?focus(4):null
     skills.award(d.trade,150);finish(d.name+' · +85 Mudmarks · +150 '+d.trade+' XP')
     hud.reveal(all()?'Four witnesses · Return to Ivo':'Passage opened · '+d.labels[0])
   }],leave])
   talk(d.voice+' · '+vaults[i].village,d.name,[d.plea,d.task,'Find the hidden room in '+vaults[i].name+' and bring the record home.'],[
     [s.started?'Track this story':'Accept quest',()=>{s.started=true;track(i);hud.toast(d.task,6000)}],leave])
 }
 function passage(i,inside){
   const d=trails[i],{wing}=layout(i),a=inside?posts[i][0]:wing
   const go=()=>{
     if(!canTravel())return hud.toast('Leave combat before taking the passage')
     teleport(a.x,a.z+(inside?2.4:-2));close();sound('roll');hud.reveal(inside?d.labels[0]:d.hall)
   }
   const label=inside?d.labels[0]:d.hall
   talk(d.name,'Dragon passage',['Travel directly to '+label+'. Your return shrine stays the same.'],[[label,go,!canTravel()],leave])
 }
 function unlock(i){
   const s=state(i),d=trails[i],{wing}=layout(i)
   if(s.open)return
   if(s.marks!==7)return offer(i)
   if(!(save.depths[i].lit&wing.bit))return hud.toast('Awaken '+vaults[i].wing[wing.side>0?1:0]+' first')
   s.open=true;persist();sound('gate');hud.reveal(d.hall)
 }
 function puzzle(i,n=initial(i),hint=false,wrong=false){
   const d=trails[i],s=state(i)
   if(!s.open)return
   if(s.solved)return passage(i,true)
   const move=j=>{
     if(s.solved)return
     const r=turn(i,n,j)
     if(!r.solved){sound('take');return puzzle(i,r.value,hint,r.wrong)}
     s.solved=true;save.ward+=2
     if(!preferences.motion)fx.seal(p,territories[i].color,3)
     persist();sound('relic')
     talk(d.hall,'The record opens',[d.scraps.join(' '),'Two wards recovered. Bring the record to '+d.voice+'.'],[
       ['Take the passage',()=>passage(i,true),!canTravel()],leave])
   }
   const lines=[d.puzzle]
   if(i===1)lines.push('First · Cradle     Second · Oar     Last · Hearth')
   lines.push('<span class="lockRead" style="--glint:'+territories[i].css+'">'+instrument(i,n)+(wrong?'The echo fades. Try again.':readPuzzle(i,n))+'</span>')
   if(hint)lines.push(d.hint)
   const first=talk(d.hall,d.name,lines,[...d.keys.map((label,j)=>[label,()=>move(j)]),['Reset',()=>puzzle(i)],['Hint',()=>puzzle(i,n,true)],leave])
   if(i===0)d.keys.forEach((_,j)=>first.parentElement.children[j].setAttribute('aria-pressed',String(!!(n&1<<j))))
 }
 function finale(){
   function choose(key){
     if(!all()||save.legacy)return
     save.legacy=key
     if(c.focus===focus(4))c.focus=null
     finish(key==='roads'?'Open roads · 25% less sprint cost':'Open table · Meals restore 15 more HP')
     hud.reveal('The four witnesses')
   }
   return talk('Lantern Mire · Ivo','A place at the table',[
     'Eleven children. A boat full of cups. Saplings walking two by two. And a clerk who gave us an hour to get them all aboard.',
     '“I kept the passenger list,” Ivo says. “I never wrote down the people who made the crossing possible. Where shall we put their names?”',
     'Choose a permanent memorial. Roadstones cut sprint cost by 25%. The long table adds 15 HP to every meal.'
   ],[['Carve the roadstones',()=>choose('roads')],['Set the long table',()=>choose('table')],leave])
 }
 function update(dt,t){
   clock=t
   if(p.x>surfaceLimit)prepareGate()
   if(listening){
     const l=listening
     if(Math.hypot(p.x-l.x,p.z-l.z)>.38||dist(l.post)>3.75){
       listening=null;hud.toast('Ripples break the echo · Try again')
     }else if((l.left-=dt)<=0){listening=null;completePost(l.post)}
   }
   for(const row of posts)for(const a of row){
     const {district:i,j}=a,s=state(i),d=trails[i]
     const distance=dist(a)
     if(distance>15)continue
     if(!(s.seen&1<<j)&&Math.abs(p.y)<22){
       s.seen=(s.seen||0)|1<<j
       persist()
       if(!s.started)hud.toast('Discovered · '+d.labels[j]+'  /  J → Trails',3400)
     }
     if(distance>7)continue
     a.label=!s.started?d.name:s.done&&!j?'Dragon passage · '+d.hall:
      i===0&&s.marks!==7&&j===countMarks(s.marks)-1&&ember<=clock?'Relight the ember':
      s.marks&1<<j&&!(i===2&&!j&&!s.seed&&s.marks!==7)?'Recall · '+d.labels[j]:
      i===1&&listening?.post===a?'Listening · '+Math.ceil(listening.left)+'s':
      i===3?(aligned(j,bearing())?'Aligned · ':'Face ')+headings[j]:d.labels[j]
   }
 }
 return {objective,offer,update,finale,ready:()=>all()&&!save.legacy,goal,posts,
   interact(a){
     if(a.kind==='trace'){
       if(state(a.district).done&&!a.j)passage(a.district,false)
       else trace(a)
     }else if(a.kind==='archive')unlock(a.district)
     else if(a.kind==='guardian')puzzle(a.district)
     else return false
     return true
   }}
}
