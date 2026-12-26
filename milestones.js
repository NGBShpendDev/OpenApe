// A landed action counts once, even if it strikes multiple targets or beats.
export const echoes={
 magic:{name:'Starshower',power:22,radius:4,mana:8,effect:'returns 8 mana'},
 staff:{name:'Reed Quake',power:26,radius:4,stamina:12,effect:'returns 12 stamina'},
 elements:{name:'Hailburst',power:16,radius:4,freeze:1.2,effect:'freezes foes for 1.2s'},
 warden:{name:'Dawn Ward',power:16,radius:5,hp:10,effect:'heals 10 HP'},
 sky:{name:'Thunderwing',power:30,radius:5,stamina:6,effect:'returns 6 stamina'}
}
export function createEchoes(){
 const counts=new Map()
 return {
   reset:()=>counts.clear(),
   hint(id){
     const count=counts.get(id)
     return count?echoes[id].name+' · '+count.hits+'/'+count.goal:''
   },
   land(id,level,finisher){
     if(level<3||!echoes[id])return
     const next=(counts.get(id)?.hits||0)+1
     const empowered=level>=7&&!!finisher,goal=level>=99?2:3
     if(next<goal&&!empowered){
       counts.set(id,{hits:next,goal})
       return
     }
     counts.delete(id)
     const move=echoes[id]
     return {...move,empowered,power:move.power*(empowered?1.5:1),radius:move.radius+(level>=21?2:0)}
   }
 }
}
export function rewardsFor(id){
 const move=echoes[id]
 const speed={magic:'cast speed',vitality:'health regeneration',dragon:'bond growth'}[id]||'work speed'
 const [first,second,third]=id==='dragon'
   ?['+10 travel XP per 60 m','Breath hits heal 5 dragon HP','Petting heals 10 dragon HP']
   :id==='vitality'
   ?['Perfect dodges grant +15 XP','Parries restore 10 more stamina','+2 stamina regeneration per second']
   :['+10 base XP per job','Perfect work grants another pearl','Jobs restore 10 more stamina']
 return [
   [3,move?move.name:first],
   [5,move?'Art II · Branch echoes · Signature paths':'Art II · Four skill points'],
   [7,move?'Combo finishers trigger a 50% stronger echo':second],
   [10,'Art III · Wider reach and an extra strike'],
   [12,move?'+4 charge per hit or counter':third],
   [21,move?'All talents affordable · +2 m echo radius':id==='dragon'?'All talents affordable · full size':'All talents affordable'],
   ...[25,50,75,99].map((lv,i)=>[lv,(lv===99?(move?'Echo every 2 hits · ':'Master · '):'')+'+'+((i+1)*5)+'% '+(move&&id!=='magic'?'cooldown recovery':speed)])
 ]
}
