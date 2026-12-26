import {grips,disciplines,specializations} from './duel-kit.js'
const {round}=Math
const finishes=['LLL','HLL','drive','wheel','retreat','HH','dive','perfect','counter','echo']
const powers={L:19,LL:22,LLL:42,H:36,HL:28,HLL:49,HH:63,LH:33,drive:61,wheel:46,retreat:44,air:28,dive:61,charge:67,perfect:92,evade:37,punish:45,counter:79,signature:53,echo:37}
const elements={L:'water',LL:'lightning',HL:'water',wheel:'water',LH:'ice',air:'ice',counter:'ice',retreat:'ice',drive:'lightning',punish:'lightning'}
const ultimates={magic:[3,2],staff:[5,2],warden:[2,2],sky:[4,2],elements:[3,2]}
export function buildMove(id,r,data,timed=false){
 const {arm,style}=data,s=disciplines[id],passive=style.picks[0]
 const weapon=r==='signature'||r==='echo',ultimate=r==='apex'||r==='crown',second=r==='crown'
 const finish=finishes.includes(r),sweep=r==='wheel'||r==='LLL'||r==='dive'
 const heavy=finish||['H','charge','LH','punish'].includes(r)||ultimate||weapon
 const [length,shape,rate]=grips[arm[1]]
 const remote=id==='magic'||id==='elements'
 const tempo=weapon?rate:s.tempo
 const contact=ultimate?(second?.72:.53):tempo*(weapon?.29:heavy?.235:.126)
 const n=ultimate?ultimates[id][+second]:r==='echo'?2:1
 const beats=Array.from({length:n},(_,i)=>contact+i*(n===2&&ultimate?.34:.151))
 const form=r==='dive'?'dive':r==='LH'?'rise':ultimate&&id==='sky'&&second?'comet':
   weapon?shape==='line'?'thrust':arm[1]==='glaive'?'spin':'smash':
   sweep?'spin':heavy?'smash':id==='warden'?'bash':id==='sky'?'wing':'cut'
 const study=style.xp>=8?style.picks[1]:-1
 const special=(r==='evade'&&study===0)||(r==='perfect'&&study===1&&timed)
 const area=special&&id==='elements'&&study===1?'ring':weapon?shape:ultimate?(id==='magic'&&second?'line':'ring'):sweep||r==='counter'?'ring':
   r==='drive'||r==='retreat'||id==='magic'?'line':id==='elements'?'splash':'cone'
 const reach=weapon?length:ultimate?(area==='line'?16:second?6:7):sweep?4.8:r==='counter'?5.2:
   s.reach+(passive===0?(id==='magic'?4:id==='staff'?.7:0):0)+(r==='retreat'?4:0)
 const cost=ultimate?0:weapon?16:['LLL','HLL','counter','punish'].includes(r)?0:heavy?10:0
 const travel=weapon?(arm[1]==='pike'?3:.6):r==='retreat'?-1.8:remote||ultimate?0:
   r==='drive'||r==='evade'||r==='counter'?3.5:id==='sky'?2.25:.92
 const name=special?specializations[id][study].split(' · ')[0]:weapon?arm[0]+(r==='echo'?' II':''):s.names[r]
 let power=ultimate?round((second?234:192)/n):powers[r]
 if(id==='warden'&&passive===1&&r==='counter'||id==='sky'&&passive===1&&r==='dive')power*=1.3
 const element=r==='crown'&&id==='sky'?'fire':special&&id==='elements'?(study===1?'lightning':'water'):weapon?arm[2]:id==='elements'?elements[r]||'fire':s.element
 return {name,duel:true,route:r,form,contact,beats,ultimate,weapon,area,heavy,finish,element,special,
   duration:beats.at(-1)+(ultimate?.49:tempo*(heavy?.32:.229)),reach,travel,cost,
   power:round(power*(timed?1.16:1)),radius:id==='elements'&&passive===0?3:2,
   crush:['HH','perfect','counter','charge','dive','crown'].includes(r)||weapon&&['axe','hammer'].includes(arm[1])}
}
