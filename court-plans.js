import {building,doorways,linear,path,modules} from './architecture.js'
import {transform,rug} from './castle-layout.js'

// A connection always mates the new front with the chosen exit. Space between
// thresholds leaves room for the lintel and both sets of wall lamps.
export function attach(parent,side,child){
 if(!building(parent.type)||!building(child.type))return null
 const door=doorways(parent)[side]
 if(!door)return null
 return {...child,...transform(door,0,child.d/2+.4),a:door.a,level:0,y:0}
}

export function repeatLine(start,dx,dz,n){
 if(!linear(start.type)||!Number.isInteger(n)||n<1||n>10||Math.abs(dx)+Math.abs(dz)!==1)return []
 if(dz&&!path(start.type))return []
 return Array.from({length:n},(_,i)=>({
   ...start,...transform(start,(i+1)*dx*start.w,(i+1)*dz*start.d),
   key:start.key+'-preview'+i
 }))
}
export const roomSets={
 'Royal suite':['FourPoster','Bed, partition and bedside lamp'],
 'Feast hall':['Trestle','A laid table, four chairs and armour'],
 'Scriptorium':['Archives','Bookcase, writing desk and reading light'],
 'Stargazer':['Scope','Telescope, instrument shelves and rug'],
 'Apothecary':['Elixirs','Bottles, bookcase and storage trunk'],
 'Recital room':['Lute','Organ, seat and bench'],
 'Guardroom':['Armour','Paired armour stands and a chest']
}
export function roomKit(o,name,make){
 if(!building(o.type)||o.type==='Crossing'||!Object.hasOwn(roomSets,name))return []
 const x=o.w/2,z=o.d/2,rows=[]
 const add=(type,u,v,turn=0)=>{
   const obj=make(type,'proposal-'+rows.length)
   rows.push({...obj,...transform(o,u,v),a:o.a+turn*Math.PI/2,y:rug(type)?.06:.05,level:0,stored:false})
 }
 switch(name){
 case 'Royal suite':
   add('FourPoster',1.77-x,0,-1)
   add('Screen',x-.76,0,1)
   add('Lantern',-x+.82,z-.85)
   break
 case 'Feast hall':
   add('Trestle',-1.79,0,1)
   for(const sign of [-1,1]){
     add('Stool',-2.84,.71*sign,-1)
     add('Stool',-.74,.71*sign,1)
     add('Armour',x-1.09,(z-1.13)*sign,1)
   }
   break
 case 'Scriptorium':
   add('Archives',x-.79,0,1)
   add('Desk',-x+1.01,0,-1)
   add('Lantern',x-.87,z-.84)
   break
 case 'Stargazer':
   add('Scope',-x+1.07,0)
   add('Elixirs',x-.82,0,1)
   add('Runner',0,0)
   break
 case 'Apothecary':
   add('Elixirs',x-.84,-.52,1)
   add('Archives',-x+.83,0,-1)
   add('Chest',x-1.24,z-1.07,2)
   break
 case 'Recital room':
   add('Lute',x-.85,0,1)
   add('Stool',x-1.82,0,-1)
   add('Divan',.91-x,0,-1)
   break
 case 'Guardroom':
   for(const s of [-1,1])add('Armour',s*(x-1.08),-.59,s)
   add('Chest',x-1.23,z-.96,2)
 }
 return rows
}
export const roomTypes=Object.keys(modules).filter(building)


// Derive short threshold stones from the current placements. This leaves
// both rooms independent and automatically unlinks them on a move.
export function thresholds(rows,house){
 const doors=rows.filter(o=>building(o.type)&&!o.stored).flatMap(o=>doorways(o).map(d=>({...d,o})))
 const links=[]
 for(const sign of [-1,1])doors.push({x:sign*(house===1?4:5),z:42.5,a:sign*Math.PI/2})
 for(let i=0;i<doors.length;i++){
   const a=doors[i]
   if(!a.o)continue
   for(const b of doors.slice(i+1)){
     if(a.o===b.o||Math.cos(a.a-b.a)>-.9999)continue
     const x=b.x-a.x,z=b.z-a.z,d=x*Math.sin(a.a)+z*Math.cos(a.a)
     if(d<=.04||d>(b.o ? .65 : 1.42)||Math.abs(x*Math.cos(a.a)-z*Math.sin(a.a))>.035)continue
     links.push({x:a.x+x/2,z:a.z+z/2,w:1.98,d,a:a.a,room:a.o})
   }
 }
 return links
}
