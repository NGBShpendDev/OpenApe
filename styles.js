// Timing is in simulation seconds. Animation, root travel and impact all
// read the same move. The sixth slot is a charged ultimate, bound to Z.
import {accessible,chosen,equipUltimate,ultimates,roots,trainingPlan,refundTalents} from './paths.js'
import {styleXP,levelForXP,earned,rewardXP,mastery,honourCount} from './experience.js'
import {spells} from './magic.js'
const move=(name,form,icon,power,cost,cd,contact,duration,reach,description,extra={})=>
  ({name,form,icon,power,cost,cd,contact,duration,reach,description,...extra})
const ultimate=(name,form,icon,power,contact,duration,reach,description,extra={})=>
  move(name,form,icon,power,0,0,contact,duration,reach,description,{ultimate:true,...extra})

export const styles={
 magic:{
  name:'Arcane',title:'The Orrery',color:'#95eaff',icon:'star',resource:'mana',
  chain:'1 → 2 → 3 → 5',hint:'Detonate a mark, siphon health and spend three charges on Stormcall.',
  moves:[...spells,ultimate('Astral Crown','orrery','star',182,.96,1.5,30,'Collapse a ring of stars into a 7 m blast. Mark every survivor.',{radius:7,remote:true})]
 },
 staff:{
  name:'Staff',title:'Iron Reed',color:'#ffc478',icon:'staff',resource:'stamina',
  chain:'2 → 1 → 1 → 3',hint:'Close the gap. Two light hits prime a double-damage sweep for 2s.',
  moves:[
   move('Reed Cut','cut','slash',22,0,.31,.14,.35,3.5,'Alternate cuts. The third strike spins through nearby enemies for double damage.'),
   move('Vault Step','thrust','staff',35,12,2.4,.29,.49,11,'Lunge up to 8 m and thrust. Stops at terrain and walls.',{travel:8}),
   move('Thresh','spin','spiral',46,15,3.6,.31,.61,4.7,'Sweep in all directions. Spend two cuts for double damage.'),
   move('Bell Breaker','smash','hammer',61,18,4.2,.42,.72,4.5,'Drive the staff down. Interrupt ordinary foes for 1s.'),
   move('Split Bamboo','cross','cross',42,22,6,.18,.73,5,'Cut across the target and reverse into a second strike.',{beats:[.18,.49]}),
   ultimate('Hundredfold','wheel','sun',56,.33,1.63,6,'Spin through four widening strikes, then crush the ground.',{beats:[.33,.56,.79,1.18]})
  ],
  talents:[
   ['Grip','staff','All Staff strikes deal 12% more damage.'],
   ['Long Reach','slash','Cuts, sweeps and heavy strikes reach 1 m farther.'],
   ['Harvest','spiral','A primed Thresh returns 20 stamina and heals 12 health.'],
   ['Spring Heel','swift','Vault Step costs no stamina and recovers in 1.5s.'],
   ['Iron Echo','hammer','Bell Breaker primes Thresh immediately on hit.'],
   ['Millstone','sun','Hundredfold’s final slam deals double damage and interrupts lesser foes.']
  ]
 },
 elements:{
  name:'Elements',title:'Tide & Cinder',color:'#ff9876',icon:'flame',resource:'mana',
  chain:'1 → 3 → 4',hint:'Soak an enemy, freeze it with Hail and ignite the ice for a steam explosion.',
  moves:[
   move('Undertow','wave','water',21,4,.5,.22,.45,26,'Soak enemies within 3 m of your target for 5s.',{radius:3}),
   move('Forked Sky','fork','bolt',44,15,3,.28,.56,26,'Lightning strikes one foe. Soaked targets take 50% more and conduct the hit to nearby enemies.'),
   move('Hail','hail','ice',36,14,4,.38,.66,26,'Freeze soaked foes in a 4 m radius for 3s. Bosses slow instead.',{radius:4}),
   move('Flash Boil','flame','flame',61,21,4.4,.39,.69,26,'Scald a 5 m area. Steam deals 50% extra to wet foes or double to ice.',{radius:5}),
   move('Fault Line','fault','peak',68,23,6,.46,.75,20,'Raise a 4 m wide ridge of stone that interrupts ordinary enemies in its path.'),
   ultimate('Worldsplitter','volcano','peak',76,.48,1.85,28,'A frozen eye, a pillar of fire and a thunderclap engulf an 8 m area.',{beats:[.48,.9,1.38],radius:8,remote:true})
  ],
  talents:[
   ['Confluence','water','All elemental strikes deal 12% more damage.'],
   ['High Tide','wave','Undertow soaks for 8s and covers a 5 m radius.'],
   ['Storm Net','bolt','Forked Sky arcs out to 10 m from a soaked foe instead of 6 m.'],
   ['Permafrost','ice','Hail also freezes dry targets for 1.5s.'],
   ['Backdraft','flame','Reacting with water or ice refunds 12 mana per Flash Boil.'],
   ['Aftershock','peak','Worldsplitter’s last strike deals double damage and freezes survivors.']
  ]
 },
 warden:{
  name:'Warden',title:'Oath of Glass',color:'#88f6c1',icon:'shield',resource:'stamina',
  chain:'2 → block → 3',hint:'Catch an incoming blow in your guard or parry with X. Riposte within 3s.',
  moves:[
   move('Shield Edge','bash','shield',25,0,.45,.19,.44,4,'Bash with the staff guard. A hit restores 5 stamina.'),
   move('Stillwater','guard','wall',0,13,3.4,.08,.36,0,'Raise a ward for 1.6s. Block one strike to prime Riposte.'),
   move('Riposte','return','return',46,12,2.5,.24,.52,24,'Reflect a lance of light. A primed counter triples damage and consumes the opening.'),
   move('Vigil','heal','heart',0,18,8,.36,.66,0,'Restore 16 health. A primed counter doubles healing and is consumed.'),
   move('Toll','toll','bell',56,19,5,.41,.72,6,'Send out a stunning bell wave. Hitting an enemy refreshes Stillwater.'),
   ultimate('Cathedral','dome','wall',180,.87,1.63,9,'Raise a sanctuary, strike nearby foes and gain a fresh guard for 5s.')
  ],
  talents:[
   ['Iron Vow','shield','All Warden strikes deal 12% more damage.'],
   ['Patience','wall','Stillwater lasts 2.5s.'],
   ['Rebuke','return','Guarding a blow also deals 35 damage to the attacker.'],
   ['Open Palm','heart','Vigil costs 8 stamina and restores 8 extra health.'],
   ['Reprisal','bell','A primed Riposte sends half damage to other enemies within 5 m.'],
   ['Sanctum','star','Cathedral also heals 35 health and primes Riposte.']
  ]
 },
 sky:{
  name:'Sky',title:'Heron Flight',color:'#d0aeff',icon:'wing',resource:'stamina',
  chain:'2 → 1 → 3 → 4',hint:'Launch, strike in the air and use a second lift. Dive before landing to spend your air hits.',
  moves:[
   move('Wingbeat','wing','wing',26,0,.34,.16,.36,5,'Cut a crescent. In the air, strike harder and briefly lift on contact.'),
   move('Updraft','rise','rise',31,12,2,.17,.41,6,'Leap into the air and launch a rising wave.'),
   move('Cloudstep','glide','swift',39,11,2.6,.26,.44,12,'Rush up to 8 m toward a foe. Gain height for a diving finish.',{travel:8}),
   move('Kingfisher','dive','dive',50,16,3.8,.31,.68,6,'Dive into a shockwave. Each air hit adds 40% damage, up to three.'),
   move('Gale Wheel','gale','spiral',28,22,5,.17,.65,7,'Send two spirals across the ground and rise on the wind.',{beats:[.17,.43]}),
   ultimate('Heavenfall','comet','dive',214,1.14,1.74,9,'Soar above the fight, turn in the air and dive into a 9 m crater.',{travel:8})
  ],
  talents:[
   ['Pinion','wing','All Sky strikes deal 12% more damage.'],
   ['Long Wing','rise','Updraft grants a higher launch and costs no stamina.'],
   ['Tailwind','swift','Cloudstep travels up to 11 m and recharges in 1.6s.'],
   ['Hunter','slash','Airborne Wingbeats deal a further 40% damage.'],
   ['Downburst','dive','Diving with two or more air hits restores 15 health.'],
   ['Thunderhead','star','Heavenfall sends a second pulse for 90 damage on landing.']
  ]
 }
}
export const schools=Object.keys(styles)
export const tint=id=>parseInt(styles[id].color.slice(1),16)
export const milestones=styleXP
export const paths=roots
export function createSchools(save,skills,persist){
 const data=save.schools??={}
 for(const id of schools.slice(1))data[id]??={xp:0,learned:[]}
 if(!schools.includes(save.style))save.style='magic'
 const learned=id=>id==='magic'?save.skills.magic.learned:data[id].learned
 const has=(id,index)=>learned(id).includes(index)
 const level=id=>id==='magic'?skills.level(id):levelForXP(data[id].xp,styleXP)
 const rank=id=>level(id)-1
 const points=id=>id==='magic'
   ?skills.points('magic')
   :Math.max(0,earned(level(id))-learned(id).length)
 const open=(id,n)=>accessible(id,n,i=>has(id,i))
 const plan=(id,n)=>trainingPlan(id,n,i=>has(id,i))
 function trainPath(id,n){
   if(!schools.includes(id)||id==='magic')return false
   const list=plan(id,n)
   if(!list.length||points(id)<list.length)return false
   learned(id).push(...list)
   if(n===18||n===19)data[id].ultimate=n
   persist();return true
 }
 function train(id,n){
   if(id==='magic'||!Number.isInteger(n)||n<0||n>=paths.length||has(id,n)||points(id)<=0||!open(id,n))return false
   data[id].learned.push(n)
   if(n>=18)data[id].ultimate=n
   persist();return true
 }
 function earn(id,xp){
   if(!schools.includes(id)||!Number.isFinite(xp)||xp<=0)return false
   if(id==='magic')return !!skills.award?.('magic',xp)
   const gain=rewardXP(data[id].xp,xp,styleXP)
   if(!gain)return false
   const old=rank(id)
   data[id].xp+=gain
   persist()
   return rank(id)>old
 }
 function trainingBonus(id){
   // Magic scales through its existing levels. Additional technique talents
   // keep the other disciplines competitive as the campaign progresses.
   // Staff commits to close range and spends two cuts building Thresh.
   return Math.max(0,Math.min(6,learned(id).length)-1)*(id==='staff'?12:10)
 }
 const record=id=>id==='magic'?save.skills.magic:data[id]
 const equipped=id=>chosen(record(id))
 const equip=(id,n)=>schools.includes(id)&&equipUltimate(record(id),n,persist)
 function moveFor(id,i){
   const m={...styles[id].moves[i]}
   const variant=m.ultimate&&equipped(id)
   if(variant){
     const [name,icon,description,power,radius]=ultimates[id][variant-18]
     Object.assign(m,{variant,name,icon,description,power,radius})
     if(!m.remote)m.reach=radius
   }
   if(id==='magic')return m
   if(has(id,0)){
     const bonus=12+trainingBonus(id)*(m.ultimate?.4:1)
     m.power=Math.round(m.power*(100+bonus)/100)
   }
   if(id==='staff'){
     if(has(id,1)&&[0,2,3].includes(i))m.reach++
     if(i===1&&has(id,3)){m.cost=0;m.cd=1.5}
   }
   if(id==='elements'&&i===0&&has(id,1))m.radius=5
   if(id==='warden'&&i===3&&has(id,3))m.cost=8
   if(id==='sky'){
     if(i===1&&has(id,1))m.cost=0
     if(i===2&&has(id,2)){m.travel=11;m.reach=15;m.cd=1.6}
   }
   const trait=n=>has(id,n)
   switch(m.form){
     case 'cut':if(trait(6))m.power*=1.2;break
     case 'cross':if(trait(7))m.cost-=10;if(trait(13))m.cd-=2;if(trait(17))m.power*=1.25;break
     case 'thrust':if(trait(8)){m.travel+=3;m.reach+=3}break
     case 'smash':if(trait(9))m.reach+=2;if(trait(15))m.power*=1.4;break
     case 'spin':if(trait(12))m.reach+=2;break
     case 'wave':if(trait(6))m.cost=0;break
     case 'fault':if(trait(7))m.cd-=2;if(trait(11))m.power*=1.3;if(trait(17))m.reach+=8;break
     case 'hail':if(trait(8))m.radius+=2;break
     case 'flame':if(trait(9))m.cost-=8;if(trait(13))m.radius+=2;break
     case 'fork':if(trait(10))m.power*=1.25;break
     case 'bash':if(trait(6))m.reach+=1.5;if(trait(10))m.power*=1.3;break
     case 'heal':if(trait(7))m.cd-=3;break
     case 'return':if(trait(8))m.cost=0;if(trait(12))m.power*=1.25;break
     case 'toll':if(trait(9))m.reach+=3;break
     case 'guard':if(trait(13))m.cost=0;break
     case 'wing':if(trait(6))m.reach+=2;break
     case 'glide':if(trait(7))m.cost=0;if(trait(12))m.power*=1.35;break
     case 'rise':if(trait(8))m.power*=1.3;break
     case 'dive':if(trait(10))m.cost=0;if(trait(16))m.reach+=3;break
     case 'gale':if(trait(9))m.reach+=3;if(trait(13))m.cd-=2;if(trait(17))m.power*=1.3;break
   }
   const lv=level(id)
   m.power=Math.round(m.power*(1+mastery(lv)))
   m.cd/=1+.05*honourCount(lv)
   return m
 }
 return {equip,equipped,data,has,rank,level,points,open,train,plan,trainPath,refund:id=>refundTalents(record(id),persist),earn,moveFor,learned,trainingBonus}
}
