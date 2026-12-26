// Each school shares a hunting ground with an existing regional order.
export const schools=[
 {key:'vesper',region:'reed',name:'Vesper',weapon:'Hushwing',kind:'Owl staff',focus:1.235,
  level:2,magic:2,tier:2,price:39,cloth:0x096467,metal:0xffb954,color:0x4af6eb,
  lore:'The bronze owl keeps watch over the mire. Its heart beats once for each spell cast by moonlight.',
  pair:{mana:1},full:{damage:5},power:'Night watch',effect:'Gain 20 mana on hit',proc:{mana:20},
  pieces:{helmet:['Wizard Hat',{mana:1}],chest:['Mantle',{health:9,guard:2}],gloves:['Gloves',{damage:2}],
   boots:['Boots',{stamina:1,health:3}],ring:['Seal',{damage:2}],amulet:['Feather',{mana:1}],weapon:['',{damage:9,mana:2}]}},
 {key:'briar',region:'bloom',name:'Briar',weapon:'Thornheart',kind:'Rose staff',focus:1.06,
  level:5,magic:4,tier:3,price:77,cloth:0x378340,metal:0xffcb84,color:0xff537e,
  lore:'A cutting from the first rose of Lumenwild. Its thorns draw poison from the wound.',
  pair:{health:12},full:{guard:5},power:'Wild remedy',effect:'Restore 14 HP and 10 mana on hit',proc:{heal:14,mana:10},
  pieces:{helmet:['Wizard Hat',{health:6,guard:2}],chest:['Vestment',{health:14,guard:4}],gloves:['Gloves',{damage:3}],
   boots:['Boots',{health:6,stamina:2}],ring:['Knot',{health:8}],amulet:['Blossom',{mana:2}],weapon:['',{damage:14,health:9}]}},
 {key:'meridian',region:'eclipse',name:'Meridian',weapon:'Hour of Stars',kind:'Astral staff',focus:1.075,
  level:9,magic:7,tier:4,price:145,cloth:0x38209c,metal:0xffcf70,color:0xb594ff,
  lore:'The eight points mark the paths of lost stars. When the needle finds its north, the sky strikes twice.',
  pair:{damage:4},full:{mana:3},power:'Starfall',effect:'Deal 32 extra damage on hit',proc:{bonus:32},
  pieces:{helmet:['Wizard Hat',{mana:2}],chest:['Raiment',{health:13,guard:4}],gloves:['Gloves',{damage:5}],
   boots:['Boots',{stamina:2,health:4}],ring:['Orbit',{damage:5}],amulet:['North Star',{mana:1,damage:3}],weapon:['',{damage:24,mana:2}]}}
]
export function magePiece(s,region,slot,multiplier){
 const [noun,stats]=s.pieces[slot],staff=slot==='weapon',price=Math.round(s.price*multiplier)
 return {id:s.key+'-'+slot,set:s.key,slot,land:region.land,source:region.foes,
  name:staff?s.weapon:s.name+' '+noun,kind:staff?s.kind:noun,stats,price,value:Math.ceil(price*.38),
  color:s.color,focus:s.focus,tier:s.tier,level:s.level,magic:s.magic,two_handed:staff,lore:s.lore}
}
