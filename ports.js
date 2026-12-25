import {vaultCenter} from './biomes.js'
import {coasts} from './shoals.js'
export const portTitle='Keepers of the Coast'
// Dialogue, jobs, vault plans and rewards share the same stable island index.
export const ports=[
 ['Aster Quay','Nell','Stargazer','Pico','Joss','A missing sky',
 'Two lenses fell from the observatory on the same night. Find their brass cases. One caught the morning light, the other the evening.',
 'The two images overlap. There’s a little boat between the stars, just where Maia said it would be.',
 ['find','Dawn lens','Dusk lens'],'Sidereal Well','Orro, Sky Eater','Northstar Eye','+8% magic power','magic',.08,['Moon','Comet'],[1,2],'The moon keeps her place. The comet follows her across the sky.',0xb38eff],
 ['Lacewick','Obi','Silk dyer','Esme','Wren','The frost weavers',
 'Rime moths weave our winter sails. Two have taken to eating the rigging. Hunt them before the ferry leaves.',
 'The sails are up again. I stitched your initials in the hem, down where the children can read them.',
 ['hunt',2],'Silken Crypt','Fenn, Mother of Frost','Snowspindle','+15% fishing yield','fishing',.15,['Shuttle','Loom'],[2,3],'A shuttle cannot fly until the loom is strung.',0x90edff],
 ['Brinevault','Mina','Salt diver','Sol','Pella','The empty curing house',
 'The diving crews go below at noon. Spare three fish for their salt jars. You can cast from the shallows.',
 'I packed the last jar with sea lavender. My father used to do that before a long dive.',
 ['give','fish',3],'Chamber of Soundings','Krag, Salt Marshal','Nautilus Heart','+10% maximum health','vitality',.1,['Anchor','Pearl'],[3,1],'Drop the anchor before you dive for the pearl.',0x4dccce],
 ['Marigold','Kes','Sunwright','Otto','Lina','The eighth colour',
 'My apprentices trapped a sunbeam in the prism on the hill. Open the shutter that faces the setting sun.',
 'Look at the awnings. The stripe we thought was brown all these years is the colour of a ripe peach.',
 ['align','West'],'Kiln of Noon','Vela, the Sunstruck','Dawnseed','+20% meal healing','cooking',.2,['Clay','Flame'],[1,3],'Clay needs shape before it meets the flame.',0xff9341],
 ['Bellbrier','Yara','Seed keeper','Flick','Jun','A forest in a flask',
 'Bring back the sealed bulb from the old seed bed. Wrap it in two bundles of herbs. A single dry root will kill it.',
 'I can feel it tapping inside the glass. In a hundred years it will hold up the roof of this whole village.',
 ['wrap','Sleeping bulb','herbs',2],'Undergarden','Moro, Thorn Choir','Green Chalice','+20% herb yield','foraging',.2,['Canopy','Root'],[3,2],'Roots drink before the canopy sees its first leaf.',0x87e36f],
 ['Keelworks','Bram','Hullwright','Kea','Gil','Salvage rights',
 'Our mill lost a tooth. The old brass gear is still at the wreck marker. Bring it with two logs for the axle.',
 'Hear that knock every eighth turn? It has sounded that way since the day my mother built the mill.',
 ['wrap','Brass gear','logs',2],'The Drydock','Nix, Boiler Chief','Copper Fang','+18% timber yield','woodcutting',.18,['Axle','Wheel'],[2,1],'Set the wheel on its axle. Which piece must be in place first?',0xf45d3c],
 ['Dusklight','Rin','Night pilot','Sen','Bex','A sound in the fog',
 'A dusk ray swallowed our signal whistle. Bring down a ray, then blow the whistle at the far sounding post.',
 'Three little whistles answered from the reef. The missing crew have turned their boat around.',
 ['signal',1,'Sounding post'],'Halls of Echo','Eid, Voice Below','Veiled Compass','+12% mount speed','taming',.12,['Echo','Call'],[3,3],'The call must cross the water before the echo can return.',0xc375f5],
 ['Frondrest','Teo','Watch captain','Mae','Lo','No watch alone',
 'Find the two missing watch plates. When the bells went silent our sentries buried them on opposite sides of the road.',
 'Tomorrow the children will take turns ringing the plates when their parents come off watch.',
 ['find','East plate','West plate'],'Watchers’ Stair','Aro, Last Horn','Fern Diadem','+2 stamina per second','stamina',2,['Leaf','Seed'],[1,1],'Before the first leaf, a seed sleeps beneath the soil.',0x5fecbf]
].map(([village,npc,role,vendor,scout,quest,intro,ending,job,name,warden,relic,gift,skill,bonus,wing,branches,clue,hue],i)=>{
 const d=coasts[i],{at,side}=d,first=[0,1,0,0,1,0,1,1][i]
 const cx=vaultCenter(i+4),cells=[],shrines=[]
 for(let j=0;j<=6;j++){
   cells.push([0,-12*j])
   if(j>=4)cells.push([-12,-12*j],[12,-12*j])
 }
 for(let k=0;k<2;k++){
   const s=k?1:-1
   for(let n=1;n<=2;n++)cells.push([12*s*n,-12*branches[k]])
   shrines.push([cx+27*s,-12*branches[k]])
 }
 const gate=d.portal,spots=[d.survey,d.post]
 return {i,village,npc,role,vendor,scout,quest,intro,ending,job,name,warden,relic,gift,skill,bonus,wing,branches,clue,hue,
   first,cx,cells,shrines,gate,spots,chief:at(468,5*side),shade:([0x231b43,0x173749,0x143b40,0x542c16,0x163e2b,0x482021,0x291a41,0x1d4234])[i]}
})
export const portState=(save,i)=>save.ports?.[i]||{}
export const portDone=s=>!!(s.helped&&s.taken)
export const guildDone=save=>ports.every(d=>portDone(portState(save,d.i)))
export function portBonus(save,k){
 const d=ports.find(d=>d.skill===k)
 return d&&portState(save,d.i).taken?d.bonus:0
}
export function errand(d,s){
 const [type,a,b,c]=d.job
 if((type==='hunt'||type==='signal')&&(s.hunts||0)<a)return ['Hunt '+coasts[d.i].beast+' · '+(s.hunts||0)+' / '+a,...(s.hunts?coasts[d.i].at(599,-coasts[d.i].side*136):coasts[d.i].at(524,-coasts[d.i].side*13))]
 if(type!=='give'&&type!=='hunt'&&!s.one)return [type==='align'?'Align the prism':type==='signal'?'Sound the whistle':'Find '+a,...d.spots[0]]
 if(type==='find'&&!s.two)return ['Find '+b,...d.spots[1]]
 const goods=type==='give'?b+' '+a:type==='wrap'?c+' '+b:null
 return [goods?'Bring '+goods+' to '+d.npc:'Return to '+d.npc,...d.chief]
}
// Runtime references stay out of saves and follow movement during a shift.
const residents=new WeakMap()
export function registerIslanders(save,sites){residents.set(save,sites)}
export function portGoal(save){
 const i=save.ports?.pick||0,d=ports[i],s=portState(save,i)
 if(save.ports?.trail==='hall'&&!s.taken||s.helped&&!s.taken)return ['Enter '+d.name,...d.gate]
 const target=!s.started||s.helped?['Meet '+d.npc+' in '+d.village,...d.chief]:errand(d,s)
 const npc=residents.get(save)?.[i]
 if(npc&&target[1]===d.chief[0]&&target[2]===d.chief[1])return [target[0],npc.x,npc.z]
 return target
}
export function hallGoal(save,i){
 const d=ports[i],s=portState(save,i)
 if(s.taken)return ['Return to '+d.village,d.cx+4,-74]
 if(s.lit!==3){
   const k=s.lit?1-d.first:d.first
   if(!(s.fallen&1<<k))return ['Defeat the '+d.wing[k]+' guard',d.cx+(k?22:-22),d.shrines[k][1]]
   return ['Wake '+d.wing[k],...d.shrines[k]]
 }
 return s.fallen&4?['Claim '+d.relic,d.cx,-69]:['Defeat '+d.warden.split(',')[0],d.cx,-61]
}
