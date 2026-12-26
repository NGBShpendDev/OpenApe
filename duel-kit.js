// Index the same move vocabulary from combat, the discipline book and drills.
const routes='L LL LLL H HL HLL HH LH drive wheel retreat air dive charge perfect evade punish counter signature echo apex crown'.split(' ')
function school(reach,tempo,element,identity,names,passives){
 const list=names.split('|')
 if(list.length!==routes.length)throw Error(names)
 return {reach,tempo,element,identity,names:Object.fromEntries(routes.map((r,i)=>[r,list[i]])),passives}
}
export const disciplines={
 magic:school(12,1,'dark','Thread ranged bolts down a narrow lane. Heavy blows cash in marks left by your lights.',
 'Star Needle|Binary|Orbit Fall|Moon Brand|Quasar|Afterimage|Star Eater|Ascension|Black Ray|Gravity Well|Penumbral Veil|Moonstep|Falling Sign|Black Sun|Total Eclipse|Blink Bolt|Hex Mirror|Event Horizon|Rune|Nova|Cathedral of Stars|Midnight Choir',
 ['Long Orbit · +4 m lanes','Soul Tax · drain 5 HP on marks']),
 staff:school(3.6,.88,'wind','Quick cuts and forward steps. Finish a sequence to regain 12 stamina.',
 'Knuckle|Split Cane|Reed Flurry|Heel Strike|Short End|Backhand|Oak Splitter|Lift the Gate|Bamboo Lance|Millwheel|Low Reed|Pike Kick|Pile Driver|Coiled Spring|Iron Serpent|Sidestep Cut|Check Hook|Temple Breaker|Pole|Echo|Thousand Reeds|Bell of the Deep',
 ['Long Grip · +0.7 m reach','River Rhythm · timed links return 8 stamina']),
 elements:school(9,1.06,'water','Soak with light attacks, then mix lightning and fire. Use a launcher for ice.',
 'Ripple|Live Wire|Rainstorm|Kindle|Downpour|Kiln|White Fire|Floes|Thunderpath|Torrential Ring|Cold Front|Hailstone|Lava Drop|Cinder Star|Sunflare|Mistwalk|Static Snap|Deep Freeze|Flux|Echo|Eye of the Tempest|Caldera Bloom',
 ['High Tide · +1 m splash','Sea Glass · 10 mana on finishers']),
 warden:school(3.9,1.15,'ice','Hold the line. Blocking costs less and a successful retaliation repairs 8 HP.',
 'Rim Check|Ram|Gatehouse|Iron Toll|Lockstep|Chain Pull|Portcullis|Shield Lift|Breach|Rampart|Bulwark|Sentinel|Iron Rain|Siege Bell|Avalanche|Shield Skate|Payback|Final Judgment|Wall|Echo|Citadel Eternal|Anvil of Winter',
 ['Deep Brace · halve block cost','Vendetta · +30% counter power']),
 sky:school(4.4,.93,'lightning','Lunge into the fight. Sustain a second air strike and drive enemies into the ground.',
 'Feather|Talon|Swiftfall|Crosswind|Slipstream|Cloudburst|Thunderhead|Updraft|Kingfisher|Whirlwind|Tailwind|Wingbeat|Meteor Heel|Jetstream|Thunderclap|Ghost Wing|Talon Catch|Sky Burial|Feather|Echo|Storm of Wings|Heavenbreaker',
 ['Hang Time · one extra air link','Terminal Speed · +30% dive damage'])
}
// Unlock a new route after an evasive strike, or specialize in a
// precisely timed second heavy. Both branches alter the school mechanic.
export const specializations={
 magic:['False Star · mark a lane','Eclipse · siphon 14 mana'],
 staff:['Cane Snare · expose for 2s','Battering Ram · crush and refund 12 stamina'],
 elements:['Riptide · soak for 6s','Storm Cell · electrify a wide area'],
 warden:['Escort · restore 10 HP','Cast Iron · raise guard for 2s'],
 sky:['Kite · spring into the air','Cloud Spear · launch into aerial pursuit']
}
export const arsenal={
 mire:['Reed Torrent','wand','water'],orrery:['Solar Transit','wand','fire'],moth:['Wick Spark','wand','lightning'],lotus:['Lotus Thorns','wand','dark'],
 ember:['Gouge','axe','fire'],frost:['Three Fangs','pike','ice'],tideglass:['Moonwake','glaive','water'],stormbell:['Cloud Hammer','hammer','lightning'],
 'reed-weapon':['Antler Rush','pike','wind'],'pyre-weapon':['Twin Pyres','axe','fire'],'rime-weapon':['Shardpoint','pike','ice'],
 'bloom-weapon':['Petal Wheel','glaive','wind'],'eclipse-weapon':['Blood Moon','glaive','dark'],'vesper-weapon':['Silent Hunt','wand','ice'],
 'briar-weapon':['Thornstorm','wand','wind'],'meridian-weapon':['Zenith Beam','wand','lightning']
}
export const grips={
 wand:[13,'line',.96,'Pierces a 13 m lane'],axe:[4,'cone',1.12,'Splits guard in a short arc'],
 pike:[7,'line',.93,'Surges down a 7 m lane'],glaive:[5,'ring',1.03,'Cuts a full circle'],hammer:[4.6,'ring',1.26,'Crushes guard with a shockwave']
}
export const challenges=['finish','counter','perfect']
export function ledger(save,id=save.style){
 const d=save.disciplines??={},w=save.proficiency??={}
 const key=Object.hasOwn(arsenal,save.gear?.weapon)?save.gear.weapon:'mire'
 const style=d[id]??={xp:0,picks:[0,-1,-1],drills:[]}
 const weapon=w[key]??={xp:0,seals:[]}
 return {style,weapon,key,arm:arsenal[key],expert:weapon.xp>=24&&weapon.seals.length>=3}
}
export function apexFor(save,id=save.style){
 const {style}=ledger(save,id)
 if(style.xp<24||style.picks[2]<0)return null
 const route=style.picks[2]?'crown':'apex'
 return {route,name:disciplines[id].names[route],icon:style.picks[2]?'storm':'star',ultimate:true,description:apexEffects[id][style.picks[2]],cost:0}
}
export const apexEffects={
 magic:['Three astral pulses mark the field','Twin dark lances leech 22 HP'],
 staff:['Five rapid cuts in every direction','Two crushing waves expose survivors'],
 elements:['Water, ice and lightning cascade','Twin firestorms ignite survivors'],
 warden:['Raise a healing dome and restore 32 HP','Split guard and expose survivors'],
 sky:['Four aerial sweeps restore stamina','Dive from above and shatter guard']
}
export function chooseRoute({key,path,air,held,answer,side,back,expert,advanced,timed}){
 if(key==='S')return expert&&(path||answer)?'echo':'signature'
 if(answer)return answer
 if(air)return key==='H'?'dive':'air'
 if(held>=.44)return held>=.62&&held<=.84?'perfect':'charge'
 if(key==='H'&&path.length===2)return back?'retreat':side?'wheel':'drive'
 if(timed&&advanced===1&&path==='H'&&key==='H')return 'perfect'
 return path+key
}
const pair=(name,effect,mult)=>({name,effect,mult})
export const reactions={
 'fire-ice':pair('Thermal shock','break',1.48),'fire-water':pair('Scald','burn',1.21),
 'fire-lightning':pair('Overload','break',1.29),'dark-fire':pair('Soulfire','drain',1.26),
 'dark-ice':pair('Black ice','expose',1.21),'dark-water':pair('Undertow','mana',1.18),
 'dark-lightning':pair('Night spark','mark',1.36),'ice-water':pair('Permafrost','shell',1.22),
 'ice-lightning':pair('Fracture','break',1.4),'lightning-water':pair('Conduct','vigor',1.32),
 'fire-wind':pair('Firestorm','burn',1.22),'ice-wind':pair('Whiteout','shell',1.17),
 'water-wind':pair('Sea spray','vigor',1.16),'lightning-wind':pair('Ion storm','mark',1.22),'dark-wind':pair('Hollow wind','drain',1.16)
}
export function mix(e,element,time){
 if(!element)return
 const prev=e.duelAura
 if(prev&&prev.until>time&&prev.element!==element){
   const reaction=reactions[[prev.element,element].sort().join('-')]
   if(reaction){e.duelAura=null;return reaction}
 }
 e.duelAura={element,until:time+4}
}
export function applyMix(e,element,time,restore,profile,school){
 const result=mix(e,element,time)
 if(!result)return
 switch(result.effect){
   case 'burn':if(!(e.burn?.amount>7))e.burn={amount:7,next:time+.75,until:time+2.4,school};break
   case 'break':profile.crush=true;break
   case 'expose':e.openUntil=Math.max(e.openUntil||0,time+2);break
   case 'mark':e.charged=time+5;break
   case 'shell':restore('shell',2);break
   case 'mana':restore('mana',9);break
   case 'vigor':restore('stamina',9);break
   case 'drain':restore('hp',4);break
 }
 return result
}
