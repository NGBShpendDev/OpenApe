// The engine keeps its art socket names. Inventory uses one portable slot vocabulary.
export const socket={weapon:'main_hand',outfit:'legs',helmet:'head',chest:'chest',gloves:'hands',boots:'feet',ring:'ring',ring2:'ring2',amulet:'amulet'}
export const supplies=['logs','herbs','fish','meals','ward','pearls']
export function freeze(value){
 if(value&&typeof value==='object'){
   for(const child of Object.values(value))freeze(child)
   Object.freeze(value)
 }
 return value
}
export function template(id,name,category,description,options={}){
 const max_stack=options.max_stack??1
 if(!Number.isSafeInteger(max_stack)||max_stack<1)throw Error('Invalid stack size for '+id)
 return freeze({equip_slot:'none',rarity:'common',base_value:0,bind_rule:'none',...options,
   id,name,category,description,max_stack,stackable:max_stack>1,
   requirements:{min_level:1,required_skill_levels:{},required_quest_ids:[],discovered_region_ids:[],...options.requirements}})
}
const stock=[
 template('logs','Cypress logs','material','Building timber and forge fuel.',{max_stack:50,base_value:3}),
 template('fish','Fresh fish','material','Cook at a campfire or feed Tideback.',{max_stack:30,base_value:5}),
 template('herbs','Marsh herbs','material','Gather from blue mushrooms.',{max_stack:50,base_value:2,tag:'herb'}),
 template('meals','Camp supper','consumable','Eat to recover health or feed a companion.',{max_stack:20,base_value:8}),
 template('ward','Camp ward','consumable','Automatically blocks a hit.',{max_stack:20,bind_rule:'bind_on_pickup'}),
 template('pearls','River pearls','material','Accepted by the lantern keepers.',{max_stack:99,rarity:'rare',base_value:16}),
 template('token','Warden seal','quest_item','Proof of victory over a guardian.',{max_stack:99,bind_rule:'quest_locked',rarity:'epic'}),
 template('scale','Shed scale','junk','The guild buys these for Mudmarks.',{max_stack:30,base_value:4,rarity:'junk'}),
 template('tonic','Lantern tonic','consumable','Distill two camp wards.',{max_stack:10,base_value:12,rarity:'rare',requirements:{required_skill_levels:{foraging:2}}}),
 template('buckler','Willow buckler','armor','Off hand · +5% guard. Requires a free hand.',{equip_slot:'off_hand',bind_rule:'bind_on_equip',base_value:18,rarity:'uncommon'}),
 template('satchel','Reed satchel','container','Adds 8 general slots.',{capacity:8,base_value:25}),
 template('rucksack','Voyager pack','container','Adds 16 general slots.',{capacity:16,base_value:70,rarity:'rare',bind_rule:'bind_on_equip',requirements:{min_level:3}}),
 template('sack','Herb sack','container','Automatically stores herbs in 6 slots.',{capacity:6,accepts:['herb'],base_value:12}),
 template('crate','Craft bag','container','Stores all materials in 10 slots.',{capacity:10,accepts:['material'],base_value:45,rarity:'uncommon'})
]
const gates={
 'eclipse-weapon':{required_skill_levels:{magic:3},required_quest_ids:['crown'],discovered_region_ids:['night']},
 'rime-amulet':{discovered_region_ids:['ice']},
 'bloom-ring':{required_skill_levels:{foraging:2}}
}
export function makeTemplates(catalog){
 const items=Object.values(catalog).map(g=>template(g.id,g.name,g.slot==='weapon'?'weapon':'armor',g.lore||g.source,{
   equip_slot:socket[g.slot],rarity:g.rarity.name.toLowerCase(),base_value:g.value,gear:true,
   two_handed:g.two_handed||['stormbell','orrery','pyre-weapon','eclipse-weapon','frost'].includes(g.id),
   bind_rule:['wanderer','mire','orrery'].includes(g.id)?'bind_on_pickup':g.tier>=3?'bind_on_equip':'none',
   requirements:{min_level:g.level,...gates[g.id],...g.magic?{required_skill_levels:{magic:g.magic}}:{}}
 }))
 return freeze(Object.fromEntries([...items,...stock].map(it=>[it.id,it])))
}
export function validate(item,player,slot=null){
 const reasons=[]
 if(!item)return {ok:false,reasons:[{code:'unknown_item'}]}
 const r=item.requirements
 if(slot!==null&&(item.equip_slot==='none'||item.equip_slot!==(slot==='ring2'?'ring':slot)))reasons.push({code:'wrong_slot',slot})
 if(player.level<r.min_level)reasons.push({code:'level',need:r.min_level})
 for(const [id,need] of Object.entries(r.required_skill_levels))if((player.skills[id]??0)<need)reasons.push({code:'skill',id,need})
 for(const id of r.required_quest_ids)if(!player.quests.includes(id))reasons.push({code:'quest',id})
 for(const id of r.discovered_region_ids)if(!player.regions.includes(id))reasons.push({code:'region',id})
 return {ok:!reasons.length,reasons}
}
export const explain=result=>result.reasons.map(({code,id,need})=>({
 level:'Hero level '+need,skill:id+' level '+need,quest:'Complete '+id,region:'Discover '+id,wrong_slot:'Wrong slot'
}[code]||code)).join(' · ')
export const tradeable=(item,instance)=>!!item&&!!instance&&!instance.is_bound&&item.bind_rule!=='quest_locked'
