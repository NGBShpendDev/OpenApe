// The Broken Choir. Family indices are persistent, separate from the four crown bits.
export const families=[
 {name:'Cinder pincer',habitat:'Ashen Caldera',boss:'Odrik, the Kiln Below',hall:'Crucible of Salt',relic:'Molten clasp',gift:'Heavy blows deal 12% more damage',resist:1,weak:3,element:1,tint:0xff752e,role:'breaker',height:5.3,hp:1280,gate:[-166,5],lair:[-234,42],line:'He sealed the last furnace with both claws. Listen for the third hammer.',moves:['Crucible tongs','Pouring iron','Bellows collapse']},
 {name:'Glasswing',habitat:'Frostveil',boss:'Ysra, Keeper of Silence',hall:'Stillwater Belfry',relic:'Glass feather',gift:'A successful parry restores 12 mana',resist:3,weak:1,element:2,tint:0x75dcff,role:'sniper',height:5.8,hp:1190,gate:[166,-5],lair:[239,57],line:'The lake holds the sound of a thousand wings. Her last cry breaks it.',moves:['Featherfall','Glacial iris','Splinter choir']},
 {name:'Orchard hart',habitat:'Lumenwild',boss:'Bramblecrown, the Last Grazer',hall:'The Root Organ',relic:'Heartwood tine',gift:'Guard breaks restore 10 health',resist:2,weak:4,element:3,tint:0x88ffab,role:'sentinel',height:6.1,hp:1490,gate:[5,166],lair:[48,236],line:'His herd is gone. Every hoofprint blooms into a thorn.',moves:['Seedbed','Grafting knife','Thorn orchard']},
 {name:'Vesper eye',habitat:'Eclipse Reach',boss:'Velis, Witness of Midnight',hall:'Mirror of Night',relic:'Midnight lens',gift:'Exploit weaknesses for another 15% damage',resist:4,weak:2,element:4,tint:0xeb88ff,role:'ambusher',height:5.9,hp:1370,gate:[-5,-166],lair:[52,-225],line:'The eye watches your escape. Stand between the hands of its clock.',moves:['Second hand','Blind meridian','Black noon']},
 {name:'Bellmouth',habitat:'Lantern Mire',boss:'Old Toll, the Deep Ringer',hall:'The Sunken Chime',relic:'Reed whistle',gift:'Finish an enemy to restore 6 mana',resist:0,weak:1,element:3,tint:0xffd95b,role:'predator',height:5.2,hp:1120,gate:[-3,16],lair:[-67,31],line:'The drowned ferry still answers his call. Jump the low tide, then run for the shore.',moves:['Ripple','Undertow','Drowned bell']}
]
export const schools=['Bolt','Fire','Drain','Ice','Storm']
export const affixes=['Warded','Forked','Ravenous','Hasty']
export function rollElite(seed,i,cycle,forced=false){
 let x=(Math.imul(seed^((i+1)*397),2654435761)+Math.imul(cycle,1442695041))>>>0
 const roll=n=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return Math.floor(x/4294967296*n)}
 if(!forced&&roll(9))return null
 const a=roll(4),b=(a+1+roll(3))%4
 return {name:['Keth','Iri','Sedge','Orro','Thim','Varn'][roll(6)]+' '+['Ash','Rime','Briar','Shade','Bog'][i%5]+['scar','song','thorn','veil','fang'][roll(5)],mods:roll(3)?[a]:[a,b]}
}
export function variant(i,rank){
 const order=(rank+i)%2
 return {order,tempo:1+Math.min(.36,rank*.045),power:1+.12*rank,hp:1+.24*rank,
  curse:rank?['Rising spikes','Iron hides','Twin echoes'][(i+rank)%3]:'Unbound'}
}
export function affinity(e,school,t,marks){
 if(!e.family)return 1
 const weak=school===e.family.weak
 const resist=school===e.family.resist
 return (weak?(marks&8?1.55:1.4):resist?.68:1)*(e.shell>0?.73:1)*(e.guardTime>t?.45:1)
}
// Every cast snapshots one or more ordinary combat zones. No secondary hit tests.
export function chant(e,p,{disc,lane,petals,yaw,d}){
 const f=e.family,i=f?families.indexOf(f):e.boss-1
 const leader=e.sovereign||e.boss,beat=e.beat||1,stage=e.phase||1
 const total=leader?Math.min(3,stage):1
 const step=leader?((e.turn||0)+(beat>1?-1:0)+beat-1+stage-1)%3:(e.turn||0)%2
 const cross=(a,offset=0,w=1.42)=>lane(a,w,26,{x:p.x-13*Math.sin(a)+offset*Math.cos(a),z:p.z-13*Math.cos(a)-offset*Math.sin(a)})
 const size=leader?1:.74
 let hint='',low=false
 switch(i){
 case 0:
  if(step===0){cross(yaw,-2.9);cross(yaw,2.9);hint='Stand between the claws'}
  if(step===1){lane(yaw,2.15,d+5);hint='Leave the molten seam'}
  if(step===2){disc(e.pos,5.1);cross(yaw+Math.PI/2);hint='Back away from the forge'}
  break
 case 1:
  if(step===0){petals(p,6,1.62*size,3.8);hint='Hold the eye'}
  if(step===1){disc(p,8*size,3.1*size);hint='Stay in the small circle'}
  if(step===2){for(const s of [-1,0,1])cross(yaw+.42,s*4.8,1.12);hint='Slip between the cracks'}
  break
 case 2:
  if(step===0){disc(p,2.65*size);hint='Leave the seed'}
  if(step===1){for(const side of [-.35,.35])lane(yaw+side,1.25,d+6);hint='Split the antlers'}
  if(step===2){petals(e.pos,7,2.2,5.4);disc(p,1.84);hint='Weave between buds'}
  break
 case 3:
  if(step===0){cross(yaw+.54);cross(yaw-.54);hint='Escape sideways'}
  if(step===1){disc(p,7,4.2);disc(p,1.5);hint='Stand in the clear ring'}
  if(step===2){for(let j=0;j<3;j++)cross(yaw+j*Math.PI/3,0,1.09);hint='Escape along a wedge'}
  break
 default:
  if(step===0){disc(e.pos,Math.max(6,d+2),1.85);low=true;hint='Jump the tide'}
  if(step===1){disc(p,3.1*size);hint='Leave the pool'}
  if(step===2){petals(p,4,2.1,5);disc(p,2);hint='Run diagonally'}
 }
 if(e.elite?.mods.includes(1)||e.curse==='Twin echoes')cross(yaw+Math.PI/2,3,.91)
 if(e.thorns&&step!==2)petals(e.pos,4,1.3,6)
 if(e.counterCast&&(!leader||i===3)){disc(p,1.55);hint='Move out of the counter'}
 if(leader&&stage>=3&&beat===3)disc(e.pos,2.7)
 const name=e.boss?['Last smelt','Winter requiem','Rot harvest','Afterparty'][i]:f.moves[step]
 return {name,hint,element:f?.element||e.boss,low,special:true,beat:total>1?beat:0,total,
   duration:Math.max(.78,(leader?1.58:.99)-(beat-1)*.16+(low?.17:0))}
}
