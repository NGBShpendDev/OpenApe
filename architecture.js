// Design choices are saved by index. Keep the first entry compatible with older estates.
export const finishes={
 walls:['Original','Alabaster','Basalt','Sandstone','Rose brick','Jade'],
 roof:['Hipped','Dome','Battlements'],
 tiles:['Slate','Sea green','Wine','Cobalt','Copper','Ivory'],
 windows:['Mullion','Lancet','Rose'],
 glass:['Amber','Ice blue','Lilac','Emerald','Rose'],
 floor:['Planks','Checkers','Mosaic'],
 stone:['Oak','Pearl','Mahogany','Blue marble','Sage'],
 trim:['Gold','Silver','Burnished','Obsidian']
}
export const colors={
 walls:['#99958e','#ece0c5','#394459','#d69461','#a3544a','#538273'],
 tiles:['#24465b','#187971','#8c2745','#2c51a5','#b74e25','#e3dcbe'],
 glass:['#ffbb51','#74e1ff','#cb99ff','#6de4b6','#ff8193'],
 stone:['#aa6d40','#efdbb4','#8c4738','#83a8c6','#91ad8a'],
 trim:['#e2ad57','#c7dae3','#bd6d48','#263342']
}
export const emblems=['None','Solar','Lunar','Thorn']
export const palettes={
 'Ivory coast':{walls:1,roof:1,tiles:1,windows:1,glass:1,floor:2,stone:1,trim:0},
 'Ember court':{walls:2,roof:2,tiles:2,windows:2,glass:0,floor:1,stone:2,trim:2},
 'Winter sky':{walls:1,roof:0,tiles:3,windows:1,glass:2,floor:2,stone:3,trim:1},
 'Jade garden':{walls:5,roof:1,tiles:4,windows:2,glass:3,floor:1,stone:4,trim:0}
}
export function finishState(s){
 const result=Object.fromEntries(Object.entries(finishes).map(([k,v])=>[k,Number.isInteger(s?.[k])&&v[s[k]]?s[k]:0]))
 if(Number.isInteger(s?.crest)&&s.crest>0&&s.crest<emblems.length)result.crest=s.crest
 return result
}
// Width, depth, height, lookout floor. The corresponding arches are 2 m wide.
export const guild={
 Joiner:['Joiner’s bench',3,1.52,2.1,0,3,'Open workshop'],
 Vesper:['Harvest bell',3.34,1.98,5.16,0,7,'Ring to gather ripe crops'],
 Mill:['River mill',3.76,2.29,3.66,0,10,'Collect 2 planks'],
 Meridian:['Celestial globe',3.56,3.56,3.64,0,15,'Read the stars for 2 pearls']
}
export const courts={
 GrandHall:['Banquet hall',7.6,6,7.36],Crossing:['Cloister junction',5.2,5.2,7.86],
 StarHouse:['Star pavilion',5.6,5.6,8.7],Horloge:['Clock tower',4.8,4.8,12.92,2],
 Portcullis:['Twin gatehouse',6,1.82,6.91],Sentry:['Sentry bastion',2,2,4.32],
 Balustrade:['Marble balustrade',2.8,.42,1.11],Parterre:['Inlaid walk',2,2,.08],
 Cascade:['Dancing fountain',3.76,3.76,2.94],CypressPair:['Cypress urns',2.4,1.15,4.1],
 Peonies:['Peony border',2.4,.88,1.07],GroveGate:['Wisteria arbor',4,1.36,4.05],
 BeaconLamp:['Trident lamp',1.16,.68,4.14]
}
export const hamlet={
 Croft:['Rose cottage',4,4,6.3],Smithhall:['Foundry workshop',5.4,4.6,7.4],Manor:['Highgarden manor',7,5.4,6.7],
 Moonspire:['Astral tower',4.8,4.8,13.5,2],Citadel:['Crown bastion',6,6,7.9,1],
 Footing:['Inlaid foundation',2,2,.08],Span:['Lantern bridge',4,2.4,1.7],Wardwall:['Banner curtain wall',4,.66,3.24],
 Allotment:['Raised crop bed',3.1,1.88,.54],Rosewalk:['Rose garden',3,.76,1.34],
 Eyrie:['Dragon roost platform',4,4,2.59],Bazaar:['River market stall',3.2,1.8,2.87]
}
export const modules={...courts,...guild,...hamlet,
 Parlor:['Garden room',4.4,4.4,6.7],Orangery:['Orangery',6,4.6,6.7],
 Turret:['Lantern tower',4,4,6.6,1],Belfry:['High spire',4.4,4.4,12.7,2],
 MoonGate:['Moon gate',3.6,.68,4.4],Rampart:['Castle wall',3,.52,2.53],
 Hedge:['Rose hedge',2.5,.85,1.15],Willow:['Blossom tree',3.7,3.7,4.1],
 Pool:['Lily pool',3.6,3.6,.4],Pavers:['Paving',2,2,.06],Rosette:['Sun medallion',2.96,2.96,.07]
}
export const plot={half:19,min:29,max:55}
export const structure=id=>Object.hasOwn(modules,id)
export const building=id=>['Parlor','Orangery','Turret','Belfry','GrandHall','Crossing','StarHouse','Horloge','Croft','Manor','Smithhall','Citadel','Moonspire'].includes(id)
export const lookout=id=>modules[id]?.[4]||0
export const path=id=>['Footing','Pavers','Rosette','Parterre'].includes(id)
export const gateway=id=>['MoonGate','Portcullis','GroveGate'].includes(id)
export const linear=id=>path(id)||['Span','Wardwall','Rosewalk','Rampart','Hedge','Balustrade','Peonies','CypressPair','BeaconLamp','Sentry'].includes(id)
const {sin,cos,abs}=Math
export function local(o,p){
 const x=p.x-o.x,z=p.z-o.z
 return {x:x*cos(o.a)-z*sin(o.a),z:x*sin(o.a)+z*cos(o.a)}
}
export function inside(o,p,margin=0){
 const {x,z}=local(o,p)
 return abs(x)<o.w/2+margin&&abs(z)<o.d/2+margin
}
export function blocks(o){
 const a=o.a,out=[]
 function part(x,z,w,d){
   out.push({x:o.x+x*cos(a)+z*sin(a),z:o.z-x*sin(a)+z*cos(a),w,d,a})
 }
 if(o.type==='Span')for(const s of [-1,1])part(0,s*1.1,4,.2)
 else if(o.type==='Eyrie')for(const s of [-1,1])part(s*1.26,1.1,.51,.51)
 else if(o.type==='Willow')part(0,0,.63,.63)
 else if(gateway(o.type)){
   const [offset,width,depth]=o.type==='Portcullis'?[2.07,1.74,1.74]:o.type==='GroveGate'?[1.6,.62,.63]:[1.5,.5,.52]
   for(const s of [-1,1])part(offset*s,0,width,depth)
 }
 else if(building(o.type)){
   const width=o.w/2-1
   for(const s of [-1,1]){
     if(o.type==='Crossing'){
       for(const t of [-1,1])part(s*(o.w/2-.15),t*(1+width/2),.32,width)
     }else part(s*(o.w/2-.15),0,.3,o.d)
     for(const t of [-1,1])part(t*(1+width/2),s*(o.d/2-.14),width,.32)
   }
 }else if(!path(o.type))out.push(o)
 return out
}
export function doorways(o){
 return (o.type==='Crossing'?[0,2,1,3]:[0,2]).map(i=>{
   const a=o.a+i*Math.PI/2,d=(i%2?o.w:o.d)/2
   return {x:o.x+d*sin(a),z:o.z+d*cos(a),a,w:1.5,d:1.6}
 })
}
