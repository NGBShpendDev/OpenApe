// Keys here use the player-facing 1–5 numbering. Only confirmed hits advance
// an opening. The follow-up is committed on input, before its windup begins.
export const windowSeconds=2.4
export const routes={
 magic:{open:[1,4],branches:[
   {key:2,name:'Starfire',text:'Fireburst deals 25% more damage, including shatters.',power:1.25},
   {key:3,name:'Moonwell',text:'Siphon returns 18 extra mana and halves the remaining ice cooldown.',mana:18}
 ]},
 staff:{open:[2,1],branches:[
   {key:4,name:'Iron Root',text:'A heavier slam primes a double sweep. Follow with 3.',power:1.2},
   {key:5,name:'Scissor Cut',text:'Both cuts hit 25% harder. Each hit returns 8 stamina.',power:1.25,stamina:8}
 ]},
 elements:{open:[1,2],branches:[
   {key:3,name:'Stormglass',text:'Hail freezes dry foes too and refreshes Forked Sky.'},
   {key:5,name:'Fulgurite',text:'Fault Line widens to 6 m and hits 30% harder.',power:1.3}
 ]},
 warden:{open:['Block',3],branches:[
   {key:1,name:'Mercy',text:'Shield Edge restores 15 health on contact.',heal:15},
   {key:5,name:'Belfry',text:'Toll reaches 8 m and grants 1.6s of guard on hit.',radius:2}
 ]},
 sky:{open:[2,1],branches:[
   {key:4,name:'Osprey',text:'Dive in an 8 m radius and refresh Updraft.',radius:2},
   {key:5,name:'Tailspin',text:'Both sweeps hit 30% harder. The last hit lifts you again.',power:1.3}
 ]}
}
export function createLinks(){
 let id,stage=0,until=0,version=0,name='',showUntil=0
 function clear(){
   stage=0;name='';version++
 }
 function update(time,air){
   if(stage&&(time>=until||id==='sky'&&!air))clear()
   if(name&&time>=showUntil)name=''
 }
 function start(school,key,time){
   const route=routes[school]
   const branch=id===school&&stage===2&&time<until?route.branches.find(b=>b.key===key):undefined
   if(branch)stage=0
   return {school,key,branch,version}
 }
 function confirm(ticket,time){
   if(!ticket||ticket.version!==version||ticket.spent)return
   ticket.spent=true
   const {school,key,branch}=ticket
   if(branch){
     name=branch.name;showUntil=time+1.08
     stage=0
     return branch
   }
   const {open}=routes[school]
   stage=id===school&&stage===1&&key===open[1]&&time<until?2:key===open[0]?1:0
   id=school
   name=''
   until=time+windowSeconds
 }
 function state(time){
   if(!stage)return {stage,name,keys:[],remaining:0}
   const route=routes[id]
   const keys=stage===1?[route.open[1]]:route.branches.map(b=>b.key)
   return {stage,keys,name,remaining:Math.max(0,until-time)}
 }
 // A fast caster may have launched the third spell before the second
 // projectile arrived. Resolve in impact order without delaying the cast.
 function spellImpact(ticket,time){
   if(ticket?.school!=='magic'||ticket.version!==version||ticket.spent)return
   if(!ticket.branch)ticket.branch=start('magic',ticket.key,time).branch
   return ticket.branch
 }
 return {clear,update,start,confirm,state,spellImpact,valid:ticket=>ticket?.version===version}
}
