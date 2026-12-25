// Weapon heights are measured from the closed hand. The luminous focus is
// also the origin of harvesting lines and projectiles.
export const weapons=[
  {id:'mire',name:'Mirekeeper',kind:'Staff',land:'Lantern Mire',color:0x43ffda,focus:1.157,
    lore:'A river stone worn smooth by a hundred crossings. The ferryman says it still remembers the way home.'},
  {id:'orrery',name:'Drowned Sun',kind:'Orrery staff',land:'Eclipse Reach',color:0xffbd46,focus:1.067,
    lore:'An abbey astronomer set a drop of sunlight inside three brass orbits. Even beneath the water, it kept perfect time.'},
  {id:'moth',name:'Wickwing',kind:'Lantern staff',land:'Lumenwild',color:0x64ffd2,focus:1.038,
    lore:'At dusk the moths of Lumenwild gather around this lamp. Its glass wings were cast from the first pair they shed.'},
  {id:'lotus',name:'Siltbloom',kind:'Lotus staff',land:'Lantern Mire',color:0xff8acb,focus:1.085,
    lore:'A pearl took root in the flooded cloister. Each spring it unfolds another row of porcelain petals.'},
  {id:'ember',name:'Cinderhook',kind:'Spell axe',land:'Ashen Caldera',color:0xff6025,focus:.99,
    lore:'The smiths quenched this edge in volcanic glass. A seam of living fire still runs beneath the blackened steel.'},
  {id:'frost',name:'Rimewake',kind:'Trident',land:'Frostveil',color:0x71ddff,focus:.974,
    lore:'Three shards cut from the frozen bell of Frostveil. A sailor can hear them singing through the ice.'}
]
export const vestments=[
  {id:'wanderer',name:'Wayfarer',kind:'Travel garb',land:'Lantern Mire',color:0x85e6cb,cloth:0x334344,metal:0xb88d53,
    lore:'Waxed canvas, weathered boots and a crescent stitched in gold. Made for the long road through the marsh.'},
  {id:'silk',name:'Mothweave',kind:'Silk regalia',land:'Lumenwild',color:0x81f9c3,cloth:0x106057,metal:0xd5a15f,
    lore:'The gold veins follow the wings of a night moth. The weavers leave a gap in each border so it can fly free.'},
  {id:'ash',name:'Ashwarden',kind:'Forge regalia',land:'Ashen Caldera',color:0xff8a4a,cloth:0x8f2433,metal:0xe6a45b,
    lore:'A sun in eclipse marks the keepers of the foundry. Their cloaks carry a fringe of embroidered flames.'},
  {id:'snow',name:'Polar Vespers',kind:'Winter regalia',land:'Frostveil',color:0x7addff,cloth:0x244991,metal:0xc0ddf4,
    lore:'A map of the winter stars, sewn in silver. The longest point always leads back to the bell tower.'}
]
export function loadout(data){
  const pick=(list,id)=>list.find(item=>item.id===id)??list[0]
  return {weapon:pick(weapons,data?.weapon),outfit:pick(vestments,data?.outfit)}
}
