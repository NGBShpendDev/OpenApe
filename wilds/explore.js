import {forecast} from '../calendar.js'
import {height} from '../world.js'
import {coasts} from '../shoals.js'
import {transact} from '../wallet.js'
import {shrines,aligned,isles,seals,relics,names,strike,happenings,moment} from './regions.js'
import {landscape} from './landscape.js'

const trades=[
 ['Trade 2 herbs for a silk purse', 'herbs',2,22,'foraging'],
 ['Brace the wheel with 2 logs','logs',2,30,'construction'],
 ['Bring a fish to the feast','fish',1,18,'cooking'],
 ['Quench the star in the tide',null,0,32,'vitality'],
 ['Bow and let her pass',null,0,25,'taming'],
 ['Bring herbs for the pot','herbs',1,12,'foraging'],
 ['Douse the embers',null,0,45,'vitality']
]
const greetings=[
 'Silk takes the scent of everything packed beside it. Have you anything sweet?',
 'The last squall split a wheel. Two good lengths of wood would see us home.',
 'A lantern for each safe return. There’s room at the table if you bring a fish.',
 'A silver heart still ticks inside the stone. Cool it before the shell cracks.',
 'She lowers her antlers. The smallest sound will send her back into the wood.',
 'There’s a storm coming. Give me herbs and I’ll wrap you something for the road.',
 'The grass is burning toward the houses. The produce stall has a full water bucket. Hurry back before the wind turns.'
]
export function driftRoutes({scene,world,realm,p,save,skills,talk,finish,close,teleport,hud,persist,canTravel,fx}){
 const state=save.drift??={steps:[],opened:0,paid:[]}
 const leave=['Leave',close]
 const site=(i,part,[x,z,y],label,extra={})=>{
   const s={type:'story',kind:'drift',part,i,x,z,y:y??height(x,z),label,range:3.55,...extra}
   realm.sites.push(s)
   return s
 }
 const cells=[]
 for(const a of isles){
   const {i,x,z}=a,at=(u,v,y)=>[x+u,z+v,y]
   const dock=site(i,'dock',at(0,57),'Read the tide log')
   const bells=seals.map(([u,v],j)=>site(i,'seal',at(u,v),'Strike the '+names[j],{j}))
   const coffer=site(i,'cache',at(...relics[i]),'Examine the reliquary')
   const extra=[]
   if(i===0)extra.push(site(i,'lift',at(0,0),'Ride the updraft'),site(i,'down',at(0,0,32),'Descend on the wind'))
   if([3,4,6].includes(i)){
     extra.push(site(i,'in',at(-20,-26),'Follow the cold draft'),site(i,'out',at(-20,-58),'Slip through the rock'))
   }
   cells.push({a,x,z,dock,bells,coffer,extra})
   for(const high of [false,true]){
     const c=coasts[i],r=high?1067:444,id=i+8*Number(high)
     const [x,z]=c.at(r)
     const inn=site(i,high?'smith':'inn',c.at(r,9),high?'Work the anvil':'Sit at the tidehouse')
     const trip=high?null:site(i,'trip',c.at(r,-3.8),'Read the unmarked sail')
     const market=site(i,'market',c.at(r,-10),'Browse the produce',{id})
     const event=site(i,'event',c.at(r-19),'',{id,disabled:true,range:4})
     cells.push({a,x,z,r,c,high,inn,trip,event,market})
   }
 }
 for(const shrine of shrines){
   const {x,z,i}=shrine
   site(i,'shrine',[x,z+3],shrine.title,{shrine})
   cells.push({x,z,a:isles[i],shrine})
 }
 const view=landscape({scene,world,cells,p,state,save})
 function go(pos,title){
   if(!canTravel()){close();hud.toast('Travel on foot, out of combat');return}
   teleport(pos[0],pos[1])
   if(pos[2]!=null)p.y=pos[2]
   finish(title)
 }
 function interact(s){
   const {i,part}=s,a=isles[i],c=coasts[i],bit=1<<i,progress=state.steps[i]||0
   const song=a.order.map(j=>names[j]).join('  ·  ')
   const info=progress===3?a.hint:'Three carved stones answer in turn. The rail bears the inscription “'+song+'”.'
   const say=(title,lines,choices=[])=>talk(a.name,title,lines,[...choices,leave])
   if(part==='shrine'){
     const {j,x,z,other,title,riddle,tale,skill}=s.shrine
     const awake=aligned(j,forecast(save.worldTime,x,z)),taken=state.shrines&1<<j
     const choices=[i,other].map(id=>{
       const d=isles[id]
       return ['Follow the current · '+d.name,()=>go([d.x,d.z+54],d.name)]
     })
     if(!taken)choices.unshift(['Touch the carving · '+skill,()=>{
       if(!aligned(j,forecast(save.worldTime,x,z))||state.shrines&1<<j)return close()
       state.shrines=(state.shrines||0)|1<<j
       skills.award(skill,120);transact(save,45,title);fx.emit(p,a.color,2)
       finish(title+' · 120 '+skill+' XP · 45 Mudmarks')
     },!awake])
     return say(title,[tale,taken?'The stone holds your handprint.':riddle,'The green sails will bring you back to a coastal town.'],choices)
   }
   if(part==='trip')return say('A boat without a bell',[a.tale,'An oarsman offers a crossing. Return by the green sail on the southern beach.'],[
     ['Cross to '+a.name,()=>go([a.x,a.z+54],a.name)]])
   if(part==='dock')return say('Tide log',[a.tale,info],[
     ['Return to '+c.name,()=>go(c.at(444),c.name)]])
   if(part==='seal'){
     if(progress===3)return say('A chord held in stone',[info])
     const n=strike(state,a,s.j)
     fx.emit(p,n>progress?a.color:0xcf9472,2)
     if(n===3){persist();return say('The third note',[a.hint])}
     return finish((n>progress?'The note holds':'The harmony breaks')+' · '+n+'/3  ·  '+song)
   }
   if(part==='cache'){
     if(state.opened&bit)return say('An empty reliquary',[a.tale])
     if(progress<3)return say('Three empty sockets',[info])
     state.opened|=bit
     const all=state.opened===255,reward=all?300:85
     transact(save,reward,a.name);save.ward+=all?3:1;skills.award('vitality',95)
     fx.emit(p,a.color,3)
     return finish((all?'All eight songs · 3 wards':'Reliquary · 1 ward')+' · '+reward+' Mudmarks')
   }
   if(part==='lift'||part==='down')return go([a.x,a.z+2,part==='lift'?32:undefined],part==='lift'?'The hanging gardens':'Windchime Reach')
   if(part==='in'||part==='out')return go([a.x-20,a.z-(part==='in'?55:24)],part==='in'?'The buried road':'Daylight')
   if(part==='event'){
     const {turn,kind}=moment(save.worldTime,s.id),[label,item,cost,gold,skill]=trades[kind]
     const dry=kind===6&&(state.bucket?.turn!==turn||state.bucket?.id!==s.id)
     if(dry)return say(happenings[kind],[greetings[kind]])
     return say(happenings[kind],[kind===6?'Water hisses on the charred roots. One more pass should do it.':greetings[kind],gold+' Mudmarks · '+skill+' experience'],[[label,()=>{
       if(turn!==moment(save.worldTime,s.id).turn||state.paid[s.id]===turn||item&&save[item]<cost)return close()
       if(item)save[item]-=cost
       if(kind===6)delete state.bucket
       state.paid[s.id]=turn
       transact(save,gold,happenings[kind]);skills.award(skill,48)
       if(kind===5||kind===2)save.meals++
       fx.emit(p,a.color,2)
       finish(happenings[kind]+' · +'+gold+' Mudmarks'+(kind===5||kind===2?' · +1 meal':''))
     },!!item&&save[item]<cost]])
   }
   const smith=part==='smith',inn=part==='inn'
   const item=smith?'ward':inn?'meals':'herbs',price=smith?18:inn?8:5
   const aid=[]
   if(part==='market'){
     const {turn,kind}=moment(save.worldTime,s.id)
     if(kind===6&&state.paid[s.id]!==turn)aid.push(['Take a bucket to the fire',()=>{
       state.bucket={id:s.id,turn}
       finish('Water bucket · follow the smoke down the inward road')
     }])
   }
   return talk(c.name,smith?'Roadside smithy':inn?'The Green Sail':'Market day',
     [inn?a.tale+' Follow the green sail on the inward road.':smith?'A bound ward takes two logs and a little brass.':'Packed in salt to keep through the crossing.'],
     [...aid,[(smith?'Forge a ward · 2 logs':inn?'Pack a hot meal':'Buy an herb')+' · '+price+' Mudmarks',()=>{
       if(smith&&save.logs<2||!transact(save,-price,c.name+' · '+item))return close()
       if(smith){save.logs-=2;skills.award('construction',20)}
       save[item]++
       finish('+1 '+item+' · −'+price+' Mudmarks')
     },save.gold<price||smith&&save.logs<2],leave])
 }
 return {interact,update:view}
}
