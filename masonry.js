import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {finishState,colors,modules,building,lookout,local} from './architecture.js'
import {deck} from './castle-layout.js'

// The GLB holds one copy of each independent skin, floor, window and roof.
// Combine just the chosen parts on changes, then share them across placements.
export async function masonry({load,low,kit,disk,metal,pieces,floors}){
 const source=await load('home/masonry'),variants=new Map(),original=new Map(),built=new Map()
 const overlay=new T.Mesh(undefined,metal)
 overlay.receiveShadow=true;overlay.visible=false;overlay.name='FloorFinish'
 floors.add(overlay)
 for(const m of source.children){
   const [key,kind]=m.name.split('_')
   if(!variants.has(key))variants.set(key,[])
   variants.get(key).push({kind,geometry:m.geometry})
   if(pieces.has(key))original.set(key,pieces.get(key).geometry)
 }
 for(const [type,[name,w,d,h]] of Object.entries(modules))kit.set(type,{name,w,d,h,x:0,z:0,y:0})
 const templates=new Map()
 let last
 const part=(mesh,role,y=0)=>{
   mesh.userData.role=role;mesh.position.set(0,y,0);mesh.rotation.set(0,0,0);mesh.visible=true
   mesh.castShadow=!low;mesh.receiveShadow=true
   return mesh
 }
 function style(value){
   const s=finishState(value),key=JSON.stringify(s)
   if(key===last)return
   last=key
   for(const mesh of built.values())mesh.dispose()
   built.clear();templates.clear()
   const palette=[null,...['walls',null,'tiles','glass','trim','stone'].map(k=>k&&s[k]?new T.Color(colors[k][s[k]]):null)]
   if(s.floor&&!s.stone)palette[6]=new T.Color(colors.stone[0])
   if(s.stone||s.floor)palette[7]=new T.Color([0x253852,0x675242,0x431f26,0x1e3a59,0x274a41][s.stone])
   if(s.walls)palette[2]=new T.Color([0,0xb8a17f,0x8a9dad,0xffdfab,0xf2cfad,0xcfdbb9][s.walls])
   function geometry(id){
     if(built.has(id))return built.get(id)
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
     built.set(id,g)
     return g
   }
   const custom=Object.values(s).some(Boolean)
   for(const [id,g] of original)pieces.get(id).geometry=custom?geometry(id):g
   overlay.userData.active=!!(s.floor||s.stone)
   if(overlay.userData.active){
     overlay.geometry=geometry('HallFloor')
     overlay.position.y=-.011
   }
   for(const id of Object.keys(modules)){
     const group=new T.Group()
     const append=(suffix,y=0)=>group.add(part(new T.Mesh(geometry(id+suffix),metal),suffix,y))
     if(building(id)){
       for(const key of ['Floor','Left','Right','Front','Back','Roof'])append(key)
       if(lookout(id)){
         append('Deck',deck[lookout(id)]-deck[0])
         group.add(part(disk.clone(),'Lift',.026))
       }
       const joined=mergeGeometries(group.children.filter(m=>m.userData.role!=='Lift').map(m=>{
         m.updateMatrix();return m.geometry.clone().applyMatrix4(m.matrix)
       }))
       built.set(id+'Outside',joined)
       group.add(part(new T.Mesh(joined,metal),'Outside'))
       cut(group,'outside')
     }else append('')
     templates.set(id,group)
   }
 }
 function create(type){return templates.get(type).clone()}
 function cut(group,mode,o,camera){
   const rel=mode==='inside'&&camera&&local(o,camera)
   for(const m of group.children){
     const role=m.userData.role
     if(mode==='outside'){m.visible=role==='Outside'||!role;continue}
     m.visible=role==='Floor'||role==='Lift'||!role||mode==='lookout'&&role==='Deck'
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
