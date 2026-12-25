import {coasts} from './shoals.js'
import {vaultCenter} from './biomes.js'

// Local routes are separate from island guilds, beacon flags and survey stamps.
// A job is an ordered walk. A shrine trial presents one pair of runes in each wing.
export const districts=[
 ['Lunarch','Tavi','Clockmaker','Venn','We have two midnights these days. Look for the one star that never moves.',
 'The thirteenth hour','My clock strikes thirteen. Take its hand up to First Light and set it by the fixed star. Then wind the clock at Gull Gate.',
 'Twelve! I haven’t heard the square this quiet since my first apprentice got hold of a screwdriver.',
 'scout lamp pass','Sight the fixed star','Wind the clock',['North','West','South'],0,
 'Dial owl','Parallax Vault','Umbrel, Eater of Hours','Meridian Pin','magic',.06,'spell power',
 ['Pendulum','Horizon'],[1,3],'Set the weights low. Then look east for the sun.',['High','Low','East','West'],[1,0],0xb999ff],
 ['Rimefold','Nima','Quilt maker','Kip','The blue thread holds even on wet ice. Red unravels the instant you breathe on it.',
 'A blanket for the pass','A frost fox made off with the last skein. Bring its thread to Kip, then mend the rope at Spinner’s Arch.',
 'Look up when you cross. Every blue knot is a little mitten someone left behind.',
 'hunt scout pass','','Tie the safety rope',['Red','Blue','Yellow'],1,
 'Frost fox','Winter Spindle','Sova, the White Tail','Glacier Bobbin','vitality',.07,'maximum health',
 ['Needle','Hem'],[2,1],'Thread the eye with ice. Close the hem with fire.',['Ice','Fire','Ice','Fire'],[0,1],0x87f2ff],
 ['Coralstairs','Brisa','Shell singer','Cato','My old boat has a split keel. Two short calls bring her in. A long one sends her straight back out.',
 'The boat that sings','Find a singing shell in the shoal whelks. Learn Cato’s call, then play it at The Last Buoy.',
 'There’s a little red sail in the channel. I would know that crooked stitching anywhere.',
 'hunt scout lamp','Call the lost boat','',['One long','Three long','Two short'],2,
 'Shoal whelk','Palace of Foam','Nacre, the Ninth Wave','Conch of Plenty','fishing',.15,'fishing yield',
 ['Pool','Breaker'],[3,2],'An ebb leaves the pool empty. Only a flood can break the reef.',['Flood','Ebb','Ebb','Flood'],[1,1],0x50ffdd],
 ['Kestrel Kilns','Oda','Glazier','Zuri','Glass loves a slow cool. A dip in the trough once cost me a whole summer of work.',
 'A window for winter','Fetch the red sand at Sunset Wick. Bring it to Zuri for firing, then cool the pane at Amber Arch.',
 'In the evening all that red light falls across the kitchen table. We’ll eat there tonight.',
 'lamp scout pass','Scoop the red sand','Cool the pane',['Leave in ash','Quench','Blow on it'],0,
 'Sun scarab','Glass Crucible','Aurum, the Burning Horn','Saffron Flake','cooking',.15,'meal healing',
 ['Sand','Glass'],[2,3],'Gather the fine grains. Even the hardest glass yields to a diamond.',['Fine','Coarse','Steel','Diamond'],[0,1],0xffad4e],
 ['Sporehaven','Lumi','Mycologist','Orla','See those dark little gills? They open when they think it’s midnight. A hat will fool them.',
 'Borrowed night','The nightcaps won’t fruit. Take a cutting at Root Gate, find Orla, then trick the bed into bloom at Glowpetal.',
 'There’s a forest growing in my apron. Take a handful before it reaches my ears.',
 'pass scout lamp','Coax out the spores','Take a cutting',['Water','Light','Shade'],2,
 'Spore drifter','The Mycelium','Vel, the Sleeping Grove','Dewcap','foraging',.16,'herb yield',
 ['Gills','Host'],[1,1],'The gills breathe mist. The host feeds on fallen wood.',['Mist','Smoke','Wood','Stone'],[0,0],0xace36d],
 ['Bellows End','Dorr','Riveter','Paz','Every apprentice knows the drill. Tap twice. Give it one good wallop. Then get out of the way.',
 'The last shift','Two flue mites stole the striker heads. Hunt them, ask Paz for the shift signal and sound it at Forge Light.',
 'All six crews walked in together. You’re just in time for the night shift’s second breakfast.',
 'hunt hunt scout lamp','Ring the shift bell','',['One long','Two short, one long','Three short'],1,
 'Flue mite','Iron Lung','Grimm, Furnace Heart','Rivet of Renewal','construction',.22,'building power',
 ['Intake','Chimney'],[3,1],'Open the intake wide. Keep the smoke high above the roofs.',['Narrow','Wide','High','Low'],[1,0],0xff764f],
 ['Stillreed','Fia','Boat tender','Ebb','There’s a child in the fog who copies every word. If you keep quiet, she’ll show you the way.',
 'A quiet crossing','Listen at Echo Gate. Carry the sound to Silent Watch and wait for the child to answer. Tell Ebb what you heard.',
 'She remembers the way home. At dusk I’ll hang a spare coat on the prow.',
 'pass lamp scout','Answer the child','Catch the echo',['Whisper','Sing','Stay silent'],2,
 'Veil bell','The Sunken Belfry','Vesper, Last Toll','Silent Clapper','dragon',.1,'dragon breath power',
 ['Bell','Ripple'],[2,2],'A bronze bell makes a silver ripple.',['Bronze','Silver','Bronze','Silver'],[0,1],0xcd94ff],
 ['Hindstead','Roan','Trail keeper','Kit','The little one always takes the lower trail. That’s where the sweetest clover grows.',
 'Tracks for two','Ask Kit about the missing fawn, look for tracks at Antler Pass and clear a thorn owl from the path to Twin Flames.',
 'There they are, nose to nose. We’ll leave this stretch of clover uncut until spring.',
 'scout pass hunt lamp','Light both braziers','Follow the fawn',['High trail','Low trail','River'],1,
 'Thorn owl','Thicket Court','Burr, the Wild Crown','Hind’s Spur','taming',.09,'mount speed',
 ['Fawn','Crown'],[3,3],'The fawn drinks from the spring. The crown grows from a branch.',['River','Spring','Twig','Branch'],[1,1],0x70ffc7]
].map(([village,npc,role,scout,tip,quest,intro,ending,route,lamp,pass,options,answer,beast,name,warden,relic,skill,bonus,power,wing,branches,clue,runes,keys,hue],i)=>{
 const {side,at}=coasts[i],cx=vaultCenter(12+i)
 const cells=[],shrines=[],guards=[]
 for(let n=0;n<7;n++){
   cells.push([0,-12*n])
   if(n>=4)cells.push([-12,-12*n],[12,-12*n])
 }
 for(const [j,row] of branches.entries()){
   const dir=j?1:-1,length=2+Number((i+j)%3===0)
   for(let n=1;n<=length;n++)cells.push([dir*12*n,-12*row])
   shrines.push([cx+dir*(12*length+3),-12*row])
   guards.push([cx+dir*(12*length-2),-12*row])
 }
 return {i,village,npc,role,scout,tip,quest,intro,ending,steps:route.split(' '),quiz:[1,2,2,2,2,3,1,1][i],lamp,pass,options,answer,
   beast,name,warden,relic,skill,bonus,gift:'+'+Math.round(bonus*100)+'% '+power,wing,clue,runes,keys,hue,
   shade:[0x281843,0x16365b,0x123e49,0x57381f,0x243924,0x4b2018,0x261836,0x162919][i],
   march:true,cx,cells,shrines,guards,gate:at(1260,side*163),light:at(1390,-side*87),
   home:at(1090),residents:[at(1090,side*6),at(1090,-side*6)],
   nests:[at(1229,side*133),at(1359,-side*78)]}
})
export const record=(save,i)=>save.marches?.[i]||{}
export const completed=s=>s.helped&&s.taken
export const chapterDone=save=>districts.every(d=>completed(record(save,d.i)))
export function charmPower(save,k){
 const d=districts.find(a=>a.skill===k)
 return d&&record(save,d.i).taken?d.bonus:0
}
export const task=(d,s)=>s.started&&!s.helped?d.steps[s.step||0]:null
const people=new WeakMap()
export function registerVillagers(save,events){people.set(save,events)}
export function errandGoal(save,d){
 const s=record(save,d.i),what=task(d,s)
 if(what==='hunt')return ['Hunt a '+d.beast,...d.nests[d.i===7||s.step?1:0]]
 if(what==='lamp')return [d.lamp,...d.light]
 if(what==='pass')return [d.pass,...d.gate]
 const j=what==='scout'?1:0,site=people.get(save)?.[j]
 const pos=site?.district===d.i?[site.x,site.z]:d.residents[j]
 return [(j?'Ask '+d.scout:!s.started?'Meet '+d.npc:'Return to '+d.npc)+' · '+d.village,...pos]
}
export function districtGoal(save){
 const d=districts[save.marches?.pick]||districts[0],s=record(save,d.i)
 if(completed(s)){
   const next=districts.find(a=>!completed(record(save,a.i)))
   return next?['Visit '+next.village,...next.home]:['High road complete',...d.home]
 }
 return !s.taken&&(save.marches?.hall||s.helped)?['Enter '+d.name,...d.gate]:errandGoal(save,d)
}
export function trialGoal(save,d){
 const s=record(save,d.i)
 if(s.taken)return ['Return to '+d.village,d.cx+4,-74]
 for(let j=0;j<2;j++){
   if(s.lit&1<<j)continue
   if(!(s.fallen&1<<j))return ['Defeat the '+d.wing[j]+' guard',...d.guards[j]]
   return ['Solve '+d.wing[j],...d.shrines[j]]
 }
 return s.fallen&4?['Claim '+d.relic,d.cx,-69]:['Defeat '+d.warden.split(',')[0],d.cx,-59]
}
