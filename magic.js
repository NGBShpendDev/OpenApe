// The action bar, grimoire and simulation share the same spell order.
export const spells = [
  {name:'Arc Bolt',type:'Mark',icon:'bolt',frame:6,color:0x64faff,power:29,cost:7,delay:.52,speed:48},
  {name:'Fireburst',type:'Detonation',icon:'flare',frame:5,color:0xff762b,power:76,cost:25,delay:4,speed:33,radius:6},
  {name:'Soul Siphon',type:'Drain',icon:'drain',frame:6,color:0xcd87ff,power:43,cost:30,delay:7,speed:56},
  {name:'Glacial Lock',type:'Control',icon:'wave',frame:5,color:0x7fcaff,power:38,cost:20,delay:6,speed:40,radius:5},
  {name:'Stormcall',type:'Chain lightning',icon:'slash',frame:6,color:0xffda64,power:83,cost:33,delay:8,speed:85}
]
export const hasStarfall=skills=>skills.has('magic',5)||skills.has('magic',16)
export const starfall={radius:4,delay:.58,power:42}
export const chainWindow=3.3
export const markDuration=skills=>(skills.has('magic',0)?5:3)+(skills.has('magic',10)?3:0)
export const manaCost=(skills,i)=>i===0&&skills.has('magic',17)?0:spells[i].cost*(skills.has('magic',4)?.75:1)*(skills.has('magic',8)?.9:1)
export const cooldown=(skills,i)=>(spells[i].delay-(i===2&&skills.has('magic',15)?2:0))/skills.speed('magic')
const baseDamage=[...spells.map(s=>s.power),55,starfall.power] // the last two are parry and Starfall
export const damageFor=(skills,i,multiplier=1)=>Math.round(baseDamage[i]*(i===1&&skills.has('magic',12)?1.2:i===6&&skills.has('magic',16)?1.6:1)*multiplier*skills.power('magic'))

export function reaction(e,i,time){
  if(i!==1)return 1
  if(e.frozen>time)return 2
  return e.charged>time?1.5:1
}

// Resolve once per cast, even when several enemies shatter together.
export function onSpellHit(skills,i,detonated,combo){
  const burst=i===1&&detonated
  const bonus=burst&&skills.has('magic',2)
  return {
    combo:i===4?0:Math.min(3,combo+(bonus?2:1)),
    refund:burst&&skills.has('magic',1)?1.5:0,
    mana:i===2&&skills.has('magic',4)?10:0
  }
}

export const magicTraits=[
  'Arc Bolt marks last 5s instead of 3s.',
  'Detonate a mark or shatter ice to cut 1.5s from Fireburst’s cooldown.',
  'A detonation or shatter adds a second Stormcall charge.',
  'Cooldowns recover 30% faster. Gain 25% more Magic XP.',
  'Soul Siphon also restores 10 mana on hit.',
  `Empowered Stormcall drops a star on the first target’s position after ${starfall.delay}s.`
]

const linkedSpell=[0,1,4,null,2,4]
const format=n=>Number(n.toFixed(2))
export function spellNotes(skills){
  return [
    `Mark one foe for ${markDuration(skills)}s. Follow with Fireburst for 50% extra damage.`,
    `Blast a ${spells[1].radius} m radius. Shatter ice for double damage. Consumes marks and ice.`,
    `Restore up to ${skills.has('magic',11)?36:24} health on hit.`+(skills.has('magic',4)?' Also gain 10 mana.':''),
    `Freeze foes within ${spells[3].radius} m for ${skills.has('magic',13)?5:3}s. Guardians and bosses slow for 1.6s instead.`,
    `Chain to ${skills.has('magic',14)?5:3} foes. At full charge, hit up to ${skills.has('magic',14)?7:5} for 80% more damage.`+(hasStarfall(skills)?` Starfall adds ${damageFor(skills,6)} damage within ${starfall.radius} m.`:'')
  ]
}
export function spellbook(skills,selected){
  const notes=spellNotes(skills)
  return `<aside class="grimoire" aria-label="Spellbook">
    <h3>Spellbook</h3>
    ${spells.map((s,i)=>`<div class="gr-spell ${linkedSpell[selected]===i?'linked':''}" style="--element:#${s.color.toString(16)}">
      <div class="gr-icon" style="--sheet:url(art/x_${s.icon}.jpg);--tile:${s.frame%4*100/3}% ${Math.floor(s.frame/4)*100/3}%"><kbd>${i+1}</kbd></div>
      <div><small>${s.type}</small><h4>${s.name}</h4>
      <span>${damageFor(skills,i)} dmg · ${format(manaCost(skills,i))} mana · ${format(cooldown(skills,i))}s</span></div>
      <p>${notes[i]}</p></div>`).join('')}
    <p class="gr-rule">Hit with spells 1–4 to build 3 charges. Each hit refreshes the ${chainWindow}s timer. Taking damage breaks the chain.</p>
  </aside>`
}
