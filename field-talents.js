import {mastered} from './paths.js'
// Each trade can turn a perfect tap into a different set of supplies.
const trades={
 fishing:['Shoal','Tidewatch','Dredge','Netter','Shell Bed','Dock Cook','Sandbar','Reel In','Leviathan','Moon Pearl','fish','herbs','meals'],
 foraging:['Sprout','Dew','Spore','Reed Bed','Rootstock','Balm','Scion','Nectar','Overgrowth','Panacea','herbs','logs','meals'],
 cooking:['Simmer','Brine','Seconds','Steep','Spice','Stock','Hotpot','Steam','Kingsmeal','Elixir','meals','herbs','fish'],
 construction:['Lintel','Plumb Line','Keystone','Mortar','Scaffold','Boarding','Rampart','Bellows','Citadel','Stronghold','ward','logs','meals'],
 woodcutting:['Sawtooth','Sapwood','Coppice','Wedge','Thicket','Sap','Ring Count','Rasp','Old Oak','Amber','logs','herbs','ward'],
 taming:['Spur','Saddle','Ration','Bridle','Trail','Bait','Canter','Reins','Stampede','Menagerie','meals','herbs','fish']
}
export const trainingNotes={
 vitality:'Survive combat and defeat enemies.',magic:'Land spells, chain combos and complete hunts.',
 dragon:'Pet, feed, travel or fight together.',cooking:'Cook fish at a campfire.',woodcutting:'Cut cypresses.',
 construction:'Use Home for projects, commissions and station upgrades. Save new designs with Shift I.',taming:'Tame beasts or ride across the mire.',
 fishing:'Cast at a fishing skiff.',foraging:'Gather herbs from mushroom patches.'
}
export function fieldNodes(key){
 if(key==='vitality')return [
  ['Bloodstone','shield','Gain 15 maximum health.'],['Stillness','heart','Regenerate 1 extra health per second out of combat.'],
  ['Sidestep','swift','Dodges cost 5 less stamina.'],['River Vein','water','Regenerate 3 extra mana per second.'],
  ['True Guard','return','Parries cost 5 less stamina.'],['Breath','wing','Regenerate 4 extra stamina per second on foot.'],
  ['Blood Price','soul','Kills heal 8 health.'],['Grace','shield','Wards recover 2s sooner.'],
  ['Adamant','wall','Reduce incoming damage by a further 12%.'],['Lifebloom','heart','Healing from meals doubles.']]
 const [,,,,,,,,,,res,side,bonus]=trades[key]
 const effects=['Work 15% faster.','Gain 20% more XP in this trade.','Perfect work grants 1 extra '+res+'.',
 'Earn 15 additional base XP on perfect work.','Perfect work grants 2 '+side+'.','Perfect work grants 1 '+bonus+'.',
 'Finish a job to recover 20 stamina.','Recover 15 mana after each job.',
 key==='taming'?'Mounts gain 15% base speed.':'Every job grants 1 extra '+res+'.',
 key==='cooking'?'Meals restore 40 mana and stamina.':key==='taming'?'Gain 25 extra base XP per 80 m ridden.':'Perfect work grants 2 more river pearls.']
 return effects.map((text,i)=>[trades[key][i],['swift','study',key,'star','tier','soul','wing','water','mastery','sun'][i],text])
}
export function workRewards(k,has,perfect,level=1){
 const [,,,,,,,,,,item,side,bonus]=trades[k]
 const gains={}
 if(has(18)&&k!=='taming')gains[item]=1
 if(perfect){
   if(has(12))gains[item]=(gains[item]||0)+1
   if(has(14))gains[side]=2
   if(has(15))gains[bonus]=1
   gains.pearls=(level>=7?1:0)+(has(19)&&!['taming','cooking'].includes(k)?3:1)
 }
 return {gains,xp:(level>=3?10:0)+(perfect?20+(has(13)?15:0)+(mastered(has)?20:0):0),stamina:(level>=12?10:0)+(has(16)?20:0),mana:has(17)?15:0}
}
