import {levelForXP} from './experience.js'

export const forms=['Hatchling','Juvenile','Adolescent','Adult','Elder','Legendary']
export const ages=[1,3,5,12,21,35]
export const stageAt=xp=>ages.filter(n=>levelForXP(xp)>=n).length-1
export const nature={
 fire:{trait:'Bold',food:'meals',foodName:'cooked meal',watch:'Standing guard',idle:'Scouting',ascend:'Solar phoenix'},
 ice:{trait:'Inquisitive',food:'fish',foodName:'fish',watch:'Listening',idle:'Seeking water',ascend:'Winter cathedral'},
 dark:{trait:'Protective',food:'herbs',foodName:'herb',watch:'Stalking',idle:'Patrolling',ascend:'Hollow eclipse'}
}
export const wardrobe={
 saddle:['Original','Dusk velvet','Sunweave'],armor:['Bare','Bronze','Star steel'],
 reins:['Loose','Leather','Gilt braid'],ornament:['None','Amber','Jade'],
 scales:['Natural','Moonstone','Obsidian'],horns:['Wild','Sabre','Stag'],
 markings:['Ancestral','Sunburst','Aurora']
}
const gains={pet:[1,5,1],feed:[2,4,2],favorite:[4,8,4],groom:[5,6,2],play:[4,5,3],train:[7,1,6],rest:[1,2,3]}
export const traits=['trust','affection','loyalty']
const int=(n,cap=100)=>Number.isFinite(n)?Math.min(cap,Math.max(0,Math.floor(n))):0
export function historyFor(save,id){
 const object=x=>x&&typeof x==='object'&&!Array.isArray(x)
 if(!object(save.dragonLives))save.dragonLives={}
 const all=save.dragonLives
 if(!object(all[id]))all[id]={}
 const d=all[id]
 for(const k of traits)d[k]=int(d[k])
 for(const k of ['mastery','linked'])d[k]=int(d[k],1e6)
 const kit=d.kit||{}
 d.kit={}
 for(const k in wardrobe)d.kit[k]=int(kit[k],2)
 const ready=d.ready||{}
 d.ready={}
 for(const k in gains)if(ready[k]>save.worldTime&&ready[k]<=save.worldTime+90)d.ready[k]=ready[k]
 return d
}
export function relate(d,k){
 const before=milestones(d)
 traits.forEach((key,i)=>d[key]=int(d[key]+gains[k][i]))
 return milestones(d).filter(m=>!before.includes(m))
}
export function milestones(d){
 const result=[]
 if(d.trust>=20)result.push('Talon grab')
 if(d.affection>=30)result.push('Soothing touch')
 if(d.loyalty>=40)result.push('Rapid assist')
 if(Math.min(...traits.map(k=>d[k]))>=60)result.push('Ascendant Concord')
 return result
}
export function unlock(d,stage,i){
 return i===0||i===1&&(stage>=1||d.trust>=10)||i===2&&stage>=3&&d.affection>=25
}
export function recordCast(d,stage,linked){
 d.mastery++
 if(linked)d.linked++
 const rank=+(d.mastery>=3)+ +(d.mastery>=9)+ +(d.mastery>=18)
 return {rank,rare:stage===5&&rank>=2&&linked&&d.linked%3===0&&milestones(d).includes('Ascendant Concord')}
}

// Plans only small excursions near a stationary rider. Never take over a
// scripted estate visit, a combat action, or a crossing over unsafe terrain.
export function instincts(kind,d){
 const type=nature[kind]
 let next=0,until=0,goal=null,focus=null,emotion='',end=0,watch=0
 return {
   mood:type.trait,
   react(label,t,duration=3){emotion=label;end=t+duration;goal=null;next=end+2},
   think(t,p,aim,canExplore,weather,floor,enemies,solids,life){
     if(!canExplore||life.resting){goal=focus=null;next=t+3}
     if(t>=until)goal=null
     if(canExplore&&!life.resting&&t>=watch){
       watch=t+.55;focus=null
       let range=kind==='dark'?19:kind==='fire'?14:10
       for(const e of enemies){
         if(e.dead||e.dungeon||Math.abs(e.pos.y-p.y)>5)continue
         const dist=Math.hypot(e.pos.x-p.x,e.pos.z-p.z)
         if(dist<range){range=dist;focus=e.pos}
       }
       if(focus)goal=null
       if(t>=next&&!focus){
         next=t+(kind==='ice'?6:9);until=t+(kind==='fire'?2.6:3.8)
         let best=-Infinity
         for(let i=0;i<8;i++){
           const a=i*Math.PI/4+t*.23,r=(kind==='dark'?2.8:4.2)-d.affection*.009
           const x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r,h=floor(x,z)
           if(h<-.15||Math.abs(h-p.y)>.65||Math.abs(floor((x+p.x)/2,(z+p.z)/2)-h)>.55||
             solids.some(o=>(o.x-x)**2+(o.z-z)**2<(o.r+1)**2))continue
           const ahead=aim.x*(x-p.x)+aim.z*(z-p.z)
           const score=kind==='fire'?ahead+h:kind==='ice'?-h:-ahead
           if(score>best){best=score;goal={x,z}}
         }
       }
     }
     this.mood=life.resting?'Recovering':t<end?emotion:focus?type.watch:life.hp<life.max*.4?'Wary':
       weather.rain>.5&&kind==='fire'?'Restless':weather.snow>.2&&kind==='ice'?'Delighted':
       weather.night>.6&&kind==='dark'?'Alert':goal?type.idle:d.affection>=30?'Devoted':type.trait
     this.look=focus||((goal||d.affection>=30)&&canExplore?p:null)
     return goal
   }
 }
}
