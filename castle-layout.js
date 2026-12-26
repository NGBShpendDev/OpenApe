import {building,structure,lookout,blocks,doorways,path,plot,gateway,linear} from './architecture.js'
// World coordinates. The disk, tower centers and deck outlines match atelier.py.
export const levels=['Hall & yard','Sun gallery','Sky terrace']
export const maxCopies=145
export const deck=[1.25,5.8,9.72]
export const lift={x:0,z:41.68}
export const towers=[[-4.72,38.25],[4.72,38.25],[-4.72,46.75],[4.72,46.75]]
export const palaceFurniture={
 FourPoster:'Velvet four-poster',Archives:'Royal bookcase',Elixirs:'Apothecary shelves',
 Trestle:'Feast table',Stool:'Dining chair',Armour:'Armour stand',Scope:'Brass telescope',
 Screen:'Folding screen',Lute:'Chamber organ',Divan:'Courtyard bench'
}
export const artisanFurniture={
 Strongbox:'Guild strongbox',Loom:'Brocade loom',Alembic:'Copper alembic',Runestone:'Enchanting stone',
 Inglenook:'Sunstone fireplace',Firefly:'Firefly candelabra',Sunset:'Dusk over the pines',Showcase:'Star cup reliquary',Tea:'Tea service'
}
export const collection={...palaceFurniture,...artisanFurniture,
 Guardian:'River guardian',Silk:'Sun brocade',Settee:'Jade settee',Chair:'Claret armchair',Throne:'Peacock throne',Table:'Compass table',Desk:'Cartographer’s desk',
 Harp:'Gilded harp',Orrery:'Celestial orrery',Brazier:'Sun brazier',Evergreen:'Citrus topiary',Bath:'Cedar bath',
 Runner:'Compass rug',Lantern:'Palace lamp',Mirror:'Standing mirror',Chest:'Voyage trunk'
}
export const originals={
 Bed:['Bed','Feather bed'],Hearth:['Hearth','Stone hearth'],Kitchen:['Kitchen','Copper kitchen'],
 Library:['Library','Field library'],Banquet:['Banquet','Supper table'],Garden:['Garden','Herb beds'],
 Orchard:['Orchard','Cider orchard'],Apiary:['Apiary','Honey hives'],Forge:['Forge','Garden smithy'],
 Fountain:['Fountain','Wishing spring'],Beacon:['Beacon','Landing beacon'],Rugs:['Rugs','Woven runner'],
 Canopy:['Canopy','Silk canopy'],Lights:['Lights','Festival lights'],DenRug:['Roost','Jade carpet'],
 Nest:['Roost','Dragon nest'],PlayRug:['Arcade','Amethyst carpet'],Billiards:['Arcade','Billiard table']
}
for(const [base,ids,source,name] of [
 ['Plant',[0,2,3,5,6,8],'Plants','Clay planter'],['Wind',[0,1],'Chimes','Brass chimes'],
 ['Stand',[0,2],'Study','Reading lamp'],['Flag',[0,2],'Banner','Rootbound standard'],
 ['Relic',[0,1,2],'Treasury','Reliquary'],['Target',[0,1,2],'Roost','Breath target'],
 ['Jar',[0,1],'Roost','Treat jar'],['Machine',[0,1,2,3],'Arcade','Arcade cabinet']
])ids.forEach((i,j)=>{originals[base+i]=[source,name+' '+(j+1)]})
export const projectMeshes=new Set([...Object.values(originals).map(r=>r[0]),'RoostGear','ArcadeGear'])
export const available=(data,id)=>data.built.includes(id)&&!data.hidden.includes(id)
export const rug=id=>path(id)||['Runner','Rugs','DenRug','PlayRug'].includes(id)
export const hanging=id=>/^(Sunset|Wind|Flag|Lights|Silk)/.test(id)
export const repeatable=id=>structure(id)||!!collection[id]||/^(Wind|Plant|Stand|Flag|Relic|Rugs|Lights)/.test(id)
export const presets=[
 ['Throne',0,45.67,0,1],['Lantern',1.6,45.7,0,1],['Lantern',-1.6,45.7,0,1],
 ['Harp',-3.75,43.76,.07,1],['Orrery',3.86,43.8,-.44,1],
 ['Desk',3.18,40.04,Math.PI,1],['Settee',-3.8,40.96,-Math.PI/2,1],
 ['Runner',-2.5,41,0,1],['Table',-2.21,41,0,1],
 ['Evergreen',-2.1,45.85,0,2],['Evergreen',2.1,45.85,0,2],
 ['Chair',-1.25,44.6,.3,2],['Chair',1.25,44.6,-.3,2],['Table',0,43.83,0,2],
 ['Guardian',0,39.24,0,2],['Silk',4.54,42.47,-Math.PI/2,1,.68]
]
// Reserve space for every unlocked project even if the cottage was decorated
// to capacity before the player added the upper floors and side wings.
export const maxLayoutRows=maxCopies+Object.keys(originals).length+presets.length
const {abs,sin,cos,hypot,min,max}=Math
export function onDeck(x,z,rear,margin=.38){
 if(abs(x)<=5-margin&&z>=38+margin&&z<=47-margin)return true
 return towers.some(([a,b],i)=>(i<2||rear)&&hypot(x-a,z-b)<=2.04-margin)
}
export function confine(p,rear){
 if(onDeck(p.x,p.z,rear))return
 let x=max(-4.62,min(p.x,4.62)),z=max(38.38,min(p.z,46.62)),d=hypot(p.x-x,p.z-z)
 for(const [a,b] of towers.slice(0,rear?4:2)){
   const len=hypot(p.x-a,p.z-b)
   if(len-1.66<d){d=len-1.66;x=a+(p.x-a)*1.66/len;z=b+(p.z-b)*1.66/len}
 }
 p.x=x;p.z=z
}
export function transform(o,x,z){
 return {x:o.x+x*cos(o.a)+z*sin(o.a),z:o.z-x*sin(o.a)+z*cos(o.a)}
}
// Separating axes for rotated footprints, in the same convention as parkour.wall.
export function overlap(l,r,pad=.03){
 const dx=l.x-r.x,dz=l.z-r.z
 for(const angle of [l.a,r.a]){
   const radius=(o,a)=>abs(cos(o.a-a))*o.w/2+abs(sin(o.a-a))*o.d/2
   for(const a of [angle,angle+Math.PI/2]){
     if(abs(dx*cos(a)-dz*sin(a))>=radius(l,a)+radius(r,a)+pad)return false
   }
 }
 return true
}
const block=(x,z,w,d)=>({x,z,w,d,a:0})
export function invalid(item,rows,save,player,level){
 const {x,z,w,d,h,y,a,type}=item,l=item.level
 const data=save.homestead,has=id=>available(data,id)
 if(!deck[l]||l&&save.house!==3)return 'Build the Crown keep first'
 if(![x,z,y,a].every(Number.isFinite)||y<0)return 'Outside the plot'
 const floor=[save.house===1?3.82:4.5,3.91,8][l]
 const blockers=[]
 const width=save.house===1?4:5,end=save.house===1?45:47
 const outdoor=structure(type)
 if(outdoor&&(l||y!==0))return 'Place architecture on the grounds'
 if(outdoor&&!path(type)){
   blockers.push(block(0,(38+end)/2,width*2,end-38))
   const approach=block(0,33.5,1.9,9)
   if(gateway(type)){
     if(blocks(item).some(post=>overlap(post,approach)))return 'Center the arch over the path'
   }else blockers.push(block(0,33.5,3,9))
   for(const s of [-1,1]){
     if(has('Fence'))blockers.push(block(s*13,39.4,.22,16.8),block(s*8.1,31,9.8,.19))
     if(has('GardenGate'))blockers.push(block(s*2.35,32.7,.46,3.96))
     for(const x of [3.2,10])blockers.push(block(s*x,31,.3,.3))
   }
 }
 if(l===0){
   if(abs(x)<width&&z>38&&z<end&&y+h>floor+.06)return 'Too tall for this room'
   if(abs(x)>5&&abs(x)<12&&z>39&&z<46&&has(x>0?'Roost':'Arcade')&&y+h>4)return 'Too tall for this wing'
   blockers.push(block(0,33.7,4.3,1),block(-3.45,32.65,1,1),block(5,32,1.3,1.3),block(-6,35,1.28,1.28),block(7,36,1.28,1.28),
     block(0,end,width*2,.43),block(0,38,2.28,1.5))
   for(const s of [-1,1]){
     blockers.push(block(width*s,(38+end)/2,.48,end-38),block(width*s/2,38,width,.5))
     if(has(s>0?'Roost':'Arcade')){
       blockers.push(block(12*s,42.5,.43,7),block(8.5*s,39,7,.42),block(8.5*s,46,7,.42))
     }
     if(save.house===3)blockers.push(block(4.68*s,38.15,2.19,2.19))
     if(has('Sanctum'))blockers.push(block(5*s,46.6,2.55,2.55))
     if(has('GardenGate'))for(const side of [31,34.4])blockers.push(block(s*2.35,side,.32,.32))
   }
 }else{
   if(y+h>floor+.1)return 'Too tall for this floor'
   if(l===2)for(const s of [-1,1])for(const t of [-1,1])blockers.push(block(3.1*s,42.5+2.65*t,.61,.61))
 }
 for(const u of [-.5,0,.5])for(const v of [-.5,0,.5]){
   const pt=transform(item,w*u,d*v)
   if(l?!onDeck(pt.x,pt.z,has('Sanctum'),.15):abs(pt.x)>plot.half||pt.z<plot.min||pt.z>plot.max)return 'Keep the whole piece on the floor or plot'
 }
 if(!rug(type)&&y<2.1){
   if(save.house===3&&overlap(item,block(lift.x,lift.z,1.86,1.86)))return 'Leave the lift clear'
   if(player&&level===l&&(gateway(type)?blocks(item):[item]).some(b=>overlap(b,block(player.x,player.z,.85,.85))))return 'Leave room for your character'
 }
 if(outdoor&&!path(type)&&has('Roost')&&overlap(item,block(8.5,42.5,7,7)))return 'Store the dragon den to free the east wing'
 if(outdoor&&!path(type)&&has('Arcade')&&overlap(item,block(-8.5,42.5,7,7)))return 'Store the game lounge to free the west wing'
 if(blockers.some(b=>overlap(item,b)))return 'Clear the wall, doorway or fixture'
 for(const row of rows){
   if(row.key===item.key||row.level!==l||row.stored)continue
   if(building(type)||building(row.type)){
     const [room,other]=building(type)?[item,row]:[row,item]
     if(structure(other.type)&&!path(other.type)){
       if(overlap(room,other,-.001))return 'Overlaps '+row.name
       if(doorways(room).some(door=>blocks(other).some(b=>overlap(door,b)))||
          building(other.type)&&doorways(other).some(door=>blocks(room).some(b=>overlap(door,b))))return 'Leave the archway open'
     }else if(overlap(room,other)){
       if(blocks(room).some(b=>overlap(b,other)))return 'Clear the room walls'
       if(other.y+other.h>3.8)return 'Too tall for this room'
       if(!rug(other.type)&&doorways(room).some(b=>overlap(b,other)))return 'Leave the archway open'
       if(lookout(room.type)&&overlap({...room,w:1.8,d:1.8},other))return 'Leave the tower lift clear'
     }
     continue
   }
   if((type==='Footing'||row.type==='Footing')&&!path(type==='Footing'?row.type:type))continue
   if((path(type)&&path(row.type)||type===row.type&&linear(type))&&!overlap(item,row,-.005))continue
   if(rug(type)!==rug(row.type)||[type,row.type].sort().join('/')==='Bed/Canopy')continue
   if(y+h<=row.y+.025||row.y+row.h<=y+.025)continue
   if(overlap(item,row))return 'Overlaps '+row.name
 }
 return ''
}
export function changes(rows){
 return rows.map(({key,type,x,z,a,y,level,stored,finish})=>({key,type,x,z,a,y,level,stored,...(finish&&{finish:{...finish}})}))
}

// Magnetic snapping uses local axes so a row can follow a rotated bridge or
// foundation. Opposed doorways retain the same clearance as Connect.
export function snapPlacement(item,rows){
 let best=.46,point={x:Math.round(item.x*2)/2,z:Math.round(item.z*2)/2}
 function offer(pt){
   const distance=hypot(item.x-pt.x,item.z-pt.z)
   if(distance<best){best=distance;point=pt}
 }
 if(!structure(item.type))return point
 for(const row of rows){
   if(row.key===item.key||row.stored||row.level!==item.level)continue
   if(building(item.type)&&building(row.type)){
     for(const door of doorways(row))for(const next of doorways(item)){
       if(cos(door.a-next.a)<-.9999)offer(transform(door,0,.4+hypot(item.x-next.x,item.z-next.z)))
     }
   }else if(linear(item.type)&&linear(row.type)){
     const dot=abs(cos(item.a-row.a))
     if(dot>.0001&&dot<.9999)continue
     const [w,d]=dot>.5?[item.w,item.d]:[item.d,item.w]
     for(const side of [-1,1]){
       offer(transform(row,side*(w+row.w)/2,0))
       if(path(item.type)||path(row.type))offer(transform(row,0,side*(d+row.d)/2))
     }
   }
 }
 return point
}
