import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {guild,finishState,colors,modules,emblems,building,lookout,local} from './architecture.js'
import {deck} from './castle-layout.js'

// The GLB holds one copy of each independent skin, floor, window and roof.
// Combine just the chosen parts on changes, then share them across placements.
export async function masonry({load,craft,courts,settlers,low,kit,disk,metal,pieces,floors}){
 const source=await load('home/masonry'),variants=new Map(),original=new Map(),built=new Map()
 const overlay=new T.Mesh(undefined,metal)
 overlay.receiveShadow=true;overlay.visible=false;overlay.name='FloorFinish'
 floors.add(overlay)
 for(const m of [...source.children,...courts.children,...settlers.children]){
   const [key,kind]=m.name.split('_')
   if(!variants.has(key))variants.set(key,[])
   variants.get(key).push({kind,geometry:m.geometry})
   if(pieces.has(key))original.set(key,pieces.get(key).geometry)
 }
 for(const [type,[name,w,d,h]] of Object.entries(modules))kit.set(type,{name,w,d,h,x:0,z:0,y:0})
 const finishes=new Map()
 let last,base
 const part=(mesh,role,y=0)=>{
   mesh.userData.role=role;mesh.position.set(0,y,0);mesh.rotation.set(0,0,0);mesh.visible=true
   mesh.castShadow=!low;mesh.receiveShadow=true
   return mesh
 }
 function materials(s,pool){
   const templates=new Map()
   const palette=[null,...['walls',null,'tiles','glass','trim','stone'].map(k=>k&&s[k]?new T.Color(colors[k][s[k]]):null)]
   if(s.floor&&!s.stone)palette[6]=new T.Color(colors.stone[0])
   if(s.stone||s.floor)palette[7]=new T.Color([0x253852,0x675242,0x431f26,0x1e3a59,0x274a41][s.stone])
   if(s.walls)palette[2]=new T.Color([0,0xb8a17f,0x8a9dad,0xffdfab,0xf2cfad,0xcfdbb9][s.walls])
   function geometry(id){
     if(pool.has(id))return pool.get(id)
     const pieces=variants.get(id).filter(o=>!o.kind||['R'+s.roof,'W'+s.windows,'F'+s.floor].includes(o.kind))
     const g=mergeGeometries(pieces.map(o=>o.geometry)),{uv,color}=g.attributes
     for(let i=0;i<color.count;i++){
       const mask=(1-uv.getY(i))*8,n=Math.floor(mask),colorant=palette[n]
       if(colorant){
         const f=.78+.35*(mask-n)
         color.setXYZ(i,Math.min(1,colorant.r*f),Math.min(1,colorant.g*f),Math.min(1,colorant.b*f))
       }
     }
     g.computeBoundingBox();g.computeBoundingSphere()
     pool.set(id,g)
     return g
   }
   return {geometry,template,pool}
   function template(id){
     if(templates.has(id))return templates.get(id)
     const group=new T.Group()
     const append=(suffix,y=0)=>group.add(part(new T.Mesh(geometry(id+suffix),metal),suffix,y))
     if(guild[id]){
       group.add(part(craft.getObjectByName(id).clone(),id))
       if(id==='Mill')group.add(part(craft.getObjectByName('Rotor').clone(),'Rotor',1.97))
       if(id==='Meridian')group.add(part(craft.getObjectByName('Orbit').clone(),'Orbit',2.37))
     }else if(building(id)){
       for(const key of ['Floor','Left','Right','Front','Back','Roof'])append(key)
       if(lookout(id)){
         if(id==='Moonspire')append('Gallery',deck[1]-deck[0])
         append('Deck',deck[lookout(id)]-deck[0])
         group.add(part(disk.clone(),'Lift',.026))
       }
       const joined=mergeGeometries(group.children.filter(m=>m.userData.role!=='Lift').map(m=>{
         m.updateMatrix();return m.geometry.clone().applyMatrix4(m.matrix)
       }))
       pool.set(id+'Outside',joined)
       group.add(part(new T.Mesh(joined,metal),'Outside'))
       if(id==='Horloge')for(const [role,z,angle] of [['HourHand',-3,.62],['MinuteHand',-3.08,-1.5]]){
         const hand=part(new T.Mesh(geometry(role),metal),role,6.25)
         hand.position.z=z;hand.rotation.z=angle;group.add(hand)
       }
       cut(group,'outside')
     }else{
       append('')
       if(id==='Cascade')group.add(part(new T.Mesh(geometry('Spray'),metal),'Spray'))
     }
     templates.set(id,group)
     return group
   }
 }
 function style(value,list){
   // Build only selected variants. Undo, repaint and deletion release unused geometry.
   const used=new Set()
   for(const row of list)if(row.finish&&!row.stored){
     const k=JSON.stringify(row.finish)
     used.add(k)
     if(!finishes.has(k))finishes.set(k,materials(row.finish,new Map()))
   }
   for(const [k,v] of finishes)if(!used.has(k)){
     for(const g of v.pool.values())g.dispose()
     finishes.delete(k)
   }
   const s=finishState(value),key=JSON.stringify(s)
   if(key===last)return
   last=key
   for(const mesh of built.values())mesh.dispose()
   built.clear()
   base=materials(s,built)
   const {geometry}=base
   const custom=Object.values(s).some(Boolean)
   for(const [id,g] of original)pieces.get(id).geometry=custom?geometry(id):g
   if(s.crest)for(const [name,h] of [['CabinFront',3.85],['HallFront',4.42]]){
     const badge=geometry(emblems[s.crest]).clone().translate(0,h,-.96)
     const merged=mergeGeometries([pieces.get(name).geometry,badge])
     merged.computeBoundingBox();merged.computeBoundingSphere()
     pieces.get(name).geometry=merged
     built.set(name+'Emblem',merged)
   }
   overlay.userData.active=!!(s.floor||s.stone)
   if(overlay.userData.active){
     overlay.geometry=geometry('HallFloor')
     overlay.position.y=-.011
   }
 }
 function create(type,finish){
   const palette=finish?finishes.get(JSON.stringify(finish)):base
   return palette.template(type).clone()
 }
 function cut(group,mode,o,camera){
   const rel=mode==='inside'&&camera&&local(o,camera)
   for(const m of group.children){
     const role=m.userData.role
     if(mode==='outside'){m.visible=role==='Outside'||role.endsWith('Hand');continue}
     m.visible=role==='Floor'||role==='Lift'||!role||mode==='lookout'&&role==='Deck'||mode==='gallery'&&role==='Gallery'
     if(mode==='inside'&&!rel&&['Left','Right','Back','Front'].includes(role)){
       m.visible=true;m.scale.y=.12
     }
     if(mode==='inside'&&rel){
       if(role==='Back')m.visible=rel.z<o.d*.35
       if(role==='Front')m.visible=rel.z> -o.d*.35
       if(role==='Left')m.visible=rel.x> -o.w*.35
       if(role==='Right')m.visible=rel.x<o.w*.35
     }
   }
 }
 return {style,create,cut}
}
