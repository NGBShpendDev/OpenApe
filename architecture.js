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
export function finishState(s){
 return Object.fromEntries(Object.entries(finishes).map(([k,v])=>[k,Number.isInteger(s?.[k])&&v[s[k]]?s[k]:0]))
}
// Width, depth, height, lookout floor. The corresponding arches are 2 m wide.
export const modules={
 Parlor:['Garden room',4.4,4.4,6.7],Orangery:['Orangery',6,4.6,6.7],
 Turret:['Lantern tower',4,4,6.6,1],Belfry:['High spire',4.4,4.4,12.7,2],
 MoonGate:['Moon gate',3.6,.68,4.4],Rampart:['Castle wall',3,.52,2.53],
 Hedge:['Rose hedge',2.5,.85,1.15],Willow:['Blossom tree',3.7,3.7,4.1],
 Pool:['Lily pool',3.6,3.6,.4],Pavers:['Paving',2,2,.06],Rosette:['Sun medallion',2.96,2.96,.07]
}
export const plot={half:19,min:29,max:55}
export const structure=id=>Object.hasOwn(modules,id)
export const building=id=>['Parlor','Orangery','Turret','Belfry'].includes(id)
export const lookout=id=>modules[id]?.[4]||0
export const path=id=>id==='Pavers'||id==='Rosette'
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
 if(o.type==='Willow')part(0,0,.63,.63)
 else if(o.type==='MoonGate'){for(const s of [-1,1])part(1.5*s,0,.5,.52)}
 else if(building(o.type)){
   const width=o.w/2-1
   for(const s of [-1,1]){
     part(s*(o.w/2-.15),0,.3,o.d)
     for(const t of [-1,1])part(t*(1+width/2),s*(o.d/2-.14),width,.32)
   }
 }else if(!path(o.type))out.push(o)
 return out
}
export function doorways(o){
 const dz=o.d/2
 return [-1,1].map(s=>({x:o.x+s*dz*sin(o.a),z:o.z+s*dz*cos(o.a),a:o.a,w:1.5,d:1.6}))
}
