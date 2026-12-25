import {coasts} from './shoals.js'
// Serialisable progress only. Runtime markers and timers live in chronicle.js.
export const inscriptions=[
 ['A tooth of brass','The last light catches on the mist. Turn my face to the setting sun.','West','I made the king five clocks. Four to steal a minute from each village at noon. One to keep the minutes safe. I told my son the extra light was for his reading.'],
 ['The short shift','Point the needle back across the mire, towards the ice.','East','Rook was the first to notice. The bell for the end of the shift came a breath too late. A month later the foundry boys were walking home in the dark.'],
 ['A white thread','Where the blossom lanterns grow, far from the northern night.','South','Siv took a thread from her loom and tied it to the sun’s shadow. By supper the thread stretched all the way through the front door. Nobody laughed at her after that.'],
 ['An empty chair','Find the shadow of the crown beyond the northern gate.','North','My son came to collect me. He was taller than I was. Every stolen minute had passed in this room, and he had lived them all without me.'],
 ['A second hand','Follow the smoke of the foundry to the west.','West','He put his hand on mine and showed me how to run the wheel backwards. We cannot get those years back. We can decide who gets tomorrow.']
]
export const routes=[
 ['The widow road',120,32,['Mire Widow','Fen Viper','Mire Widow']],
 ['Coal patrol',150,55,['Coaljaw','Cinder Knight','Coaljaw']],
 ['Blue hour',150,55,['Frostclaw','Rime Golem','Frostclaw']],
 ['Garden watch',150,55,['Mirecap','Blight Oracle','Mirecap']],
 ['Night watch',150,55,['Shade Imp','Eclipse Warden','Shade Imp']],
 ['Crown circuit',420,150,['Ash Matron','Star Widow','Reef Lurker','Fellwater Hydra','Tarnished Giant']],
 ['The eight shores',780,260,coasts.map(d=>d.beast)]
]
export const notes={
 shore0:'Starfall · Slip through the gap between the two outer wakes. Close in when the ray raises its wings to cast a ring.',
 shore1:'Glasswing · A chill slows your retreat. Leave the marked lane early, then step inside the empty centre of the snare.',
 shore2:'Saltspire · Circle behind the crusher as the pincers close. Back away after the second strike to avoid a burst of shell.',
 shore3:'Saffron Cay · A charging stag commits to a straight line. Roll across it and strike as the stag turns.',
 shore4:'Mossbell · Wing dust falls in clusters around your last position. Move between the three outer circles.',
 shore5:'Copperwake · Parry a pincer just as the red lane fills. The third attack reaches both sides of the shell.',
 shore6:'Gloam Reef · When the ray summons the star net, walk through a gap between its satellite marks.',
 shore7:'Fernwatch · Dodge the first rush. The hart can reach behind itself with its antlers, so keep a roll in reserve.',
 colossus:'Move across the fan of roots. At close range, save a roll for the sweep.',
 witch:'Wait for the hex to mark your feet, then move into a gap between the outer circles.',
 razz:'Roll across Rocket rush. Jump the shockwave, then step diagonally between the two lanes. Sage restores health at half power.',
 gatorking:'Strafe the length of the charge. Step away from its jaws before striking again.',
 spider:'Draw one into open ground. Parry with X just before the sweep connects.',
 serpent:'Bait the bite, then step sideways. Use T to keep it in view as you circle.',
 ashknight:'Keep stamina in reserve. A side roll clears the charge and leaves its flank open.',
 hellhound:'Watch the lane. Step sideways and hit it at the end of the rush.',
 iceshard:'Keep moving after Frostbite appears. A hit can slow your next escape.',
 frostclaw:'Sidestep the first charge. Avoid backing into a second pack.',
 bogfiend:'Use short attacks between swipes. Hold a meal in reserve for the grove.',
 thorncaller:'Alternate strafing and moving out of the circle. Bring a spark to Pip’s cradle.',
 dreadling:'Nightfall alternates between a line and a circle. Keep the ground underfoot visible.',
 shadeguard:'Dodge across its charge lane. Strike while it turns back towards you.',
 pyreking:'Run sideways from Furnace rush. During Pyre eruption, check for a hollow centre before moving in.',
 rimewing:'Slip between the lanes of Splinter gale. In Winter’s eye, keep close but clear of the central ice.',
 sporeheart:'Escape Sapping roots to deny its healing. Watch for a second lash across the first.',
 eclipse:'Slip between the rifts. Evade Last Eclipse on foot and Sage holds Razz’s core open for three seconds.'
}
export function initRoad(save,fresh){
 const c=save.chronicle??={}
 c.first??=(save.kills?4:0)|(save.herbs?2:0)|(save.story?.met?1:0)
 c.dials??=0
 c.defeats??={}
 c.times??={}
 c.clean??=0
 if(fresh)c.focus='first'
 return c
}
export function recordHunt(c,run,name){
 const [,limit,gold,list]=routes[run.index]
 if(run.elapsed>=limit||run.step>=list.length||list[run.step]!==name)return
 if(++run.step!==list.length)return
 const seconds=Math.max(1,Math.ceil(run.elapsed))
 const best=c.times[run.index]
 const record=!best||seconds<best
 if(record)c.times[run.index]=seconds
 if(run.clean)c.clean|=1<<run.index
 return {record,seconds,gold:gold+(run.clean?Math.ceil(gold/2):0)}
}
export const minutes=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
export function recap(save){
 const s=save.story,c=save.chronicle
 const rows=[]
 if(c.first===7)rows.push(['Ivo’s apprentice','Ivo left a second pair of oars by the jetty. This time, you knew they were for you.'])
 if(save.crowned)rows.push(['The crown','Sage hangs a lantern outside the belfry. For the first time in years the door stands open.'])
 if(s.kiln)rows.push(['Rook',s.kiln==='iron'?'The old iron pin still sings against the wheel. Rook knows its note from three streets away.':'Rook carved the names of the night shift into the wooden wheel you made.'])
 if(s.chimes===3)rows.push(['Siv','Three voices beneath the ice. Siv teaches the children the tune in the order you played it.'])
 if(s.light)rows.push(['Pip',s.light==='home'?'Two small coats hang by the door. Pip still checks the path each evening, out of habit.':'The glade blooms every spring. At its heart stands a tree named for the boy who never came home.'])
 if(c.gift)rows.push(['The clockmaker',c.gift==='kin'?'Every village gets another minute with the people it loves.':'The road keeps one bright minute in reserve for anyone who runs.'])
 if(s.moth)rows.push(['The fleet','Four cups on a windowsill, full of flowers now. At night a little sun moth keeps watch.'])
 if(save.coast?.ending)rows.push(['The Unwritten Coast',save.coast.ending==='open'?'The first visitors bring salt and a packet of letters. By dusk there are eight boats tied to Ivo’s jetty.':'The harbour has no name on any chart. At dusk, eight lights appear on the water, one for each boat still at sea.'])
 if(s.ending)rows.push([s.ending==='share'?'The shared dawn':'The sovereign',s.ending==='share'?'Every roof catches the sunrise at once. A little girl on the ferry asks which window the king lives in. Ivo points to all of them.':'A line forms at the palace before dawn. A baker needs an hour for his ovens. A mother asks for ten minutes. The first petition bears your own seal.'])
 return rows
}
