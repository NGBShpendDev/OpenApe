// Three branches fan out from a common starting technique. Index 20 is
// a derived mastery, never a purchase. The 20 persisted IDs stay stable.
export const roots=[
 [],[0],[1],[0],[3],[0],[5],[5],[6],[7],
 [1],[3],[10,2],[11,4],[2,10],[4,11],[12,14],[13,15],[10,12],[11,13]
]
export const masteryNode=20
export const mastered=owns=>owns(8)&&owns(9)
export const conjunctive=(id,i)=>i===16||i===17||i===masteryNode
// Extra diagonal links allow hybrid builds to change branches partway down.
const crossings={
 magic:{14:6,15:7},staff:{14:6},elements:{15:7},
 warden:{2:5,4:5},sky:{2:5,15:7},fire:{4:5,14:6},
 ice:{2:5,4:5,14:6,15:7},dark:{2:5,14:6,15:7}
}
function prerequisites(id,i){
 if(i===masteryNode)return [8,9]
 const cross=crossings[id]?.[i]
 return cross==null?roots[i]:[...roots[i],cross]
}
export const linksFor=id=>roots.map((_,i)=>prerequisites(id,i)).concat([[8,9]])
export function accessible(id,i,owns){
 if(!Number.isInteger(i)||!roots[i])return false
 const from=prerequisites(id,i)
 return !from.length||(conjunctive(id,i)?from.every(owns):from.some(owns))
}
// Enumerate prerequisite bundles before choosing the cheapest. Shared
// dependencies on branches that require both parents are only paid once.
export function trainingPlan(id,target,owns){
 if(!Number.isInteger(target)||(!roots[target]&&target!==masteryNode))return []
 function paths(i){
   if(i!==masteryNode&&owns(i))return [[]]
   const parents=prerequisites(id,i)
   if(!parents.length)return [[i]]
   let candidates
   if(conjunctive(id,i)){
     candidates=parents.reduce((plans,parent)=>{
       const choices=paths(parent)
       return plans.flatMap(a=>choices.map(b=>[...new Set([...a,...b])]))
     },[[]])
   }else candidates=parents.flatMap(paths)
   return i===masteryNode?candidates:candidates.map(plan=>[...plan,i])
 }
 return paths(target).sort((a,b)=>a.length-b.length)[0]
}
export function refundTalents(record,persist){
 if(!record?.learned.length)return false
 record.learned.length=0
 delete record.ultimate
 persist()
 return true
}
export const dragonId=id=>id==='cinder'?'fire':id
export const routesByTree={
 magic:['Nova','Moonwell'], staff:['Bamboo storm','Iron mountain'], elements:['Monsoon','Eruption'],
 warden:['Retribution','Sanctuary'],sky:['Falcon','Tempest'],
 fire:['Wildfire','Rebirth'],ice:['Shatter','Glacier'],dark:['Hunger','Veil'],
 vitality:['Vanguard','Renewal'],cooking:['Banquet','Remedies'],fishing:['Deepwater','Pearl diving'],
 foraging:['Bloom','Apothecary'],woodcutting:['Timber','Heartwood'],construction:['Masonry','Stewardship'],taming:['Outrider','Beastkeeper']
}
// Ultimate variants use the style's existing contact frames and rig.
export const ultimates={
 magic:[
  ['Sun Burial','sun','Collapse a 5 m star for 295 power. Deal 50% more to marked targets.',295,5],
  ['Moon Prison','ice','Freeze a 10 m circle, mark survivors and restore 40 mana.',145,10]],
 staff:[
  ['Reed Cyclone','spiral','Four 9 m sweeps. Every hit wave that connects restores 8 stamina.',47,9],
  ['Quake Bell','hammer','Three soft blows set up a crushing sixfold slam that stuns lesser foes.',36,6]],
 elements:[
  ['White Squall','ice','Three waves in 11 m leave survivors soaked and frozen.',65,11],
  ['Caldera','peak','Three volcanic hits in 6 m. The final eruption scorches survivors for 4s.',89,6]],
 warden:[
  ['Last Judgment','return','Radiate 260 power in 8 m. Deal 50% more with a primed Riposte.',260,8],
  ['Mercy Gate','wall','Strike in 11 m, restore 45 health and gain a 10s guard.',120,11]],
 sky:[
  ['Raptor Dive','dive','Strike a 6 m circle for 290 power plus 30% per air hit.',290,6],
  ['Storm Choir','wing','Sweep a 13 m crater, restore 50 stamina and refresh all Sky techniques.',158,13]],
 fire:[
  ['Ashen Sun','sun','Ignite a 9 m circle for triple breath damage. Burns linger for 6s.',3,9],
  ['Phoenix Song','flame','Sear a 6 m circle for double breath damage. Restore full dragon HP and 40 hero HP.',2,6]],
 ice:[
  ['Glass Avalanche','peak','Strike in 8 m for triple breath damage. Double it against already frozen foes.',3,8],
  ['Winter Palace','ice','Freeze an 11 m circle for 6s and grant 6s of 30% damage reduction. Elites slow instead.',2,11]],
 dark:[
  ['Devour Light','soul','Drain a 5 m circle for quadruple breath damage. Double the hit below half health.',4,5],
  ['Midnight Pact','star','Drain a 12 m circle for double breath damage. Restore all mana and stamina.',2,12]]
}
export const ultNodes=[18,19]
export function chosen(data){
 return ultNodes.includes(data.ultimate)&&data.learned.includes(data.ultimate)?data.ultimate:null
}
export function equipUltimate(data,index,persist){
 if(index!==null&&(!ultNodes.includes(index)||!data.learned.includes(index)))return false
 if(index===null)delete data.ultimate
 else data.ultimate=index
 persist()
 return true
}
export const pathNodes={
 magic:[
  ['Conjunction','star','Marks last 3s longer.'],['Wellspring','soul','Soul Siphon restores 12 extra health.'],
  ['Blast Lens','flame','Fireburst deals 20% more damage.'],['Cold Orbit','ice','Glacial Lock freezes ordinary enemies for 2s longer.'],
  ['Blue Giant','bolt','Stormcall chains to two additional targets.'],['Silver Thread','swift','Soul Siphon recharges 2s sooner.'],
  ['Falling Skies','sun','Empowered Stormcall drops a star, even without Starfall trained. Its impact deals 60% more damage.'],['Clarity','study','Arc Bolt costs no mana.']],
 staff:[
  ['Red Reed','staff','Reed Cut deals 20% more damage.'],['Knotwork','cross','Split Bamboo costs 10 less stamina.'],
  ['Hook Step','swift','Vault Step travels and reaches 3 m farther.'],['Deep Bell','hammer','Bell Breaker reaches 2 m farther.'],
  ['Flourish','slash','The third cut restores 12 stamina.'],['Iron Root','shield','Bell Breaker restores 8 health on hit.'],
  ['Full Circle','spiral','Thresh sweeps 2 m farther.'],['Reverse','return','Split Bamboo recharges 2s sooner.'],
  ['Harvest Moon','sun','Primed Thresh deals another 35% damage.'],['Fracture','peak','Bell Breaker deals 40% more damage.'],
  ['River Bend','water','Vault Step refreshes Thresh on hit.'],['Twin Scars','cross','Split Bamboo deals 25% more damage.']],
 elements:[
  ['Rain Caller','water','Undertow costs no mana.'],['Coal Vein','peak','Fault Line recharges 2s sooner.'],
  ['Rime Field','ice','Hail covers 2 extra metres.'],['Hot Spring','flame','Flash Boil costs 8 less mana.'],
  ['Static Mist','bolt','Forked Sky deals 25% more damage.'],['Magma','peak','Fault Line deals 30% more damage.'],
  ['Undercurrent','wave','Undertow restores 6 mana on hit.'],['Blowout','flame','Flash Boil gains 2 m of radius.'],
  ['Deep Winter','ice','Hail freezes soaked foes for 5s.'],['Steam Bath','heart','Reacting Flash Boil heals 12 health.'],
  ['Thunderhead','bolt','Conducting lightning refreshes Hail.'],['Lava Flow','peak','Fault Line reaches 8 m farther.']],
 warden:[
  ['Brass Rim','shield','Shield Edge reaches 1.5 m farther.'],['Quiet Mind','heart','Vigil recharges 3s sooner.'],
  ['Rippling Vow','return','Riposte costs no stamina.'],['Vesper','bell','Toll reaches 3 m farther.'],
  ['Challenge','shield','Shield Edge deals 30% more damage.'],['Alms','heart','Vigil restores 12 more health.'],
  ['Wrath','return','Riposte deals 25% more damage.'],['Pilgrim','swift','Stillwater costs no stamina.'],
  ['Verdict','hammer','Rebuke deals 65 damage instead of 35.'],['Absolution','wall','Blocking a strike heals 10 health.'],
  ['Bell Tower','bell','A primed Riposte refreshes Toll on hit.'],['Evening Star','star','Toll refreshes Vigil on hit.']],
 sky:[
  ['Swift Talon','wing','Wingbeat reaches 2 m farther.'],['Airfoil','swift','Cloudstep costs no stamina.'],
  ['Osprey','rise','Updraft deals 30% more damage.'],['Wind Harp','spiral','Gale Wheel reaches 3 m farther.'],
  ['Plummet','dive','Kingfisher costs no stamina.'],['Featherlight','wing','Airborne Wingbeat restores 10 stamina.'],
  ['Crosswind','slash','Cloudstep deals 35% more damage.'],['Halo','spiral','Gale Wheel recharges 2s sooner.'],
  ['Hunting Cry','dive','Kingfisher gains 60% per air hit instead of 40%.'],['Second Sky','rise','Updraft refreshes Cloudstep on hit.'],
  ['Eagle Eye','star','Kingfisher gains 3 m of radius.'],['Wind Song','spiral','Gale Wheel deals 30% more damage.']]
}
export const dragonNodes={
 fire:[
  ['Slow Ember','flame','Burn lasts 1.5s longer.'],['Coal Scales','shield','Take 20% less dragon damage.'],
  ['Searing Fang','flame','Burn ticks deal 15% of damage instead of 10%.'],['Hearth','heart','Petting also heals 25 dragon HP.'],
  ['Fuel','bolt','Direct hits gain 30% damage against burning foes.'],['Cauterize','heart','Direct hits heal 6 dragon HP.'],
  ['Firestorm','sun','Double ultimate charge from hitting burning foes.'],['Rekindle','return','Feeding also restores 20 hero HP.']],
 ice:[
  ['Cold Snap','ice','Freeze ordinary foes for an extra second.'],['Ice Armor','wall','Take 25% less dragon damage.'],
  ['Splinter','peak','Direct hits gain 40% damage against frozen foes.'],['Snow Rest','heart','Petting also heals 30 dragon HP.'],
  ['Frostbite','ice','Elites slow for 1.8s instead of 1.2s.'],['Ice Mirror','shield','Direct hits grant 1s of 30% hero damage reduction.'],
  ['Hailstorm','star','Double ultimate charge from hitting frozen foes.'],['Snowmelt','water','Feeding restores 35 hero HP.']],
 dark:[
  ['Blood Moon','soul','Drain 45% of damage instead of 35%.'],['Shadowhide','shield','Take 15% less dragon damage.'],
  ['Cull','slash','Direct hits gain 35% damage against wounded foes below half health.'],['Night Bloom','heart','Petting also heals 20 dragon HP.'],
  ['Shared Vein','heart','Your dragon heals for 20% of direct damage dealt.'],['Dream Eater','soul','Direct hits restore 8 mana.'],
  ['Night Hunt','star','Double ultimate charge against foes below half health.'],['Black Feast','flame','Feeding restores 45 hero HP.']]
}
