// Save IDs 0–5 stay in their original order. Both sides lead to mastery.
import {skillsXP,cap,levelForXP,progressAt,earned,rewardXP,mastery,honourCount} from './experience.js'
export {cap,threshold,levelForXP} from './experience.js'
import {roots as parents,accessible,equipUltimate,dragonId,trainingPlan,refundTalents} from './paths.js'
export {parents}
export const talentCount=parents.length
export const branches={
 magic:['Moonfire','Spellweave','Clear Mind','Sage','Spells cost 10% less mana.'],
 vitality:['Stoneheart','Renewal','Bulwark','Evergreen','Take 10% less damage after other reductions.'],
 fishing:['Seastrike','Riptide','Full Nets','Pearl Diver','Catch one more fish per cast.'],
 cooking:['Hearthfire','Flash Fry','Second Plate','Head Chef','Produce an extra meal per fish.'],
 woodcutting:['Deep Cut','Sawyer','Heartwood Haul','Forester','Gather one more log per tree.'],
 construction:['Ironwood','Joinery','Twin Wards','Architect','Craft two wards at a time at the keep.'],
 foraging:['Wildcraft','Quick Pick','Hedgerow','Herbalist','Gather an extra herb from every patch.'],
 taming:['Wild Run','Whisperer','Pack Leader','Wildheart','Taming costs one less food, down to one.'],
 dragon:['Wildfire','Soul Link','Second Wind','Skywarden','Your companion can use breath every 3.5 seconds instead of 5.']
}
export const skillNames=Object.keys(branches)
export const bonuses=[.1,.15,.15,0,0,.2,.15,0,0,0]
// Magic's first branch also gains cooldown refunds, faster casts and Starfall.
// Keep those payoffs intact and budget the passive spell damage separately.
const spellBonuses=[.08,.10,.10,0,0,.12]
export const talentBonus=(key,i)=>(key==='magic'?spellBonuses[i]:undefined)??bonuses[i]??0

export function progression(save,onChange){
 const data=save.skills??={}
 for(const key of skillNames){
   // Give an existing companion credit for its bond once.
   const bond=key==='dragon'?Math.min(100,Math.max(0,Number(save.dragon?.bond)||0)):0
   data[key]??={xp:Math.floor(bond*3),learned:[]}
 }
 const trade=k=>!['magic','vitality','dragon'].includes(k)
 const level=k=>levelForXP(data[k].xp)
 const has=(k,i=4)=>data[k].learned.includes(i)
 const points=k=>Math.max(0,earned(level(k))-data[k].learned.length)
 const tree=k=>k==='dragon'?dragonId(save.dragon?.element||'fire'):k
 const available=(k,i)=>accessible(tree(k),i,j=>has(k,j))
 const plan=(k,i)=>trainingPlan(tree(k),i,j=>has(k,j))
 function trainPath(k,i){
   const nodes=plan(k,i)
   if(!nodes.length||points(k)<nodes.length)return false
   data[k].learned.push(...nodes)
   if((i===18||i===19)&&(k==='dragon'||k==='magic'))data[k].ultimate=i
   onChange()
   return true
 }
 function learn(k,i){
   if(!available(k,i)||points(k)<=0||has(k,i))return false
   data[k].learned.push(i)
   if(i>=18&&(k==='dragon'||k==='magic'))data[k].ultimate=i
   onChange()
   return true
 }
 const progress=k=>progressAt(data[k].xp)
 function reward(k,xp){
   const rate=1+(has(k,3)?.25:0)+(has(k,9)?.5:0)+(trade(k)&&has(k,11)?.2:0)
   return rewardXP(data[k].xp,xp,skillsXP,rate)
 }
 function award(k,xp){
   const before=level(k)
   if(!Number.isFinite(xp)||xp<=0||before===cap)return 0
   data[k].xp+=reward(k,xp)
   onChange()
   return level(k)-before
 }
 const strength=k=>1+earned(level(k))*.02+mastery(level(k))+(k==='vitality'&&has(k,10)||k==='taming'&&has(k,18)?.15:0)+data[k].learned.reduce((v,i)=>v+talentBonus(k,i),0)
 const speed=k=>1+.05*honourCount(level(k))+(has(k,3)?.3:0)+(has(k,7)?.2:0)+(trade(k)&&has(k,10)?.15:0)
 return {plan,trainPath,refund:k=>refundTalents(data[k],onChange),equip:(k,i)=>(k==='dragon'||k==='magic')&&equipUltimate(data[k],i,onChange),data,level,reward,progress,has,points,available,learn,award,strength,speed}
}
