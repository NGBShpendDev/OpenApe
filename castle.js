import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {hour,readTime} from './calendar.js'
import {thresholds} from './court-plans.js'
import {households} from './homestead-life.js'
import {facilities,roostSockets} from './settlement.js'
import {masonry} from './masonry.js'
import {level as craftLevel} from './construction.js'
import {guild,finishState,building,structure,lookout,blocks,inside,local,plot} from './architecture.js'
import {wall} from './parkour.js'
import {transform,artisanFurniture,palaceFurniture,collection,originals,deck,levels,lift,towers,available,confine,repeatable,presets,rug,hanging,invalid} from './castle-layout.js'
import {dialog} from './ui.js'

const entry={type:'estate',key:'Lift',x:lift.x,z:lift.z,label:'Sun lift · Choose a floor'}
const names=['West','East','West watch','East watch']
const {abs,hypot,min,max}=Math
const mandatory=(type)=>['Bed','Hearth'].includes(type)
export async function castle({load,scene,save,world,low,stops,pieces,craft}){
 const [asset,courts,settlers]=await Promise.all([load('home/atelier'),load('home/courts'),load('home/settlers')])
 const data=save.homestead,objects=new Map(),kit=new Map()
 const detail=new T.Group(),floors=new T.Group(),disk=asset.getObjectByName('Lift')
 scene.add(detail,floors,disk)
 const placed=new Map(),barriers=[[],[],[]],defaults=new Map()
 let level=0,ride=null,merged,rows=[],cut=0
 const access=()=>save.house===3
 const rear=()=>available(data,'Sanctum')
 const enabled=type=>!!save.house&&(!guild[type]||craftLevel(save)>=guild[type][5])&&(structure(type)||mandatory(type)||collection[type]||available(data,originals[type]?.[0]))
 const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.58,metalness:.075,side:T.DoubleSide})
 // Center the independent assets at the foot of each piece, retaining the old
 // anchor for saves made before free placement was available.
 for(const m of [...asset.children,...settlers.children.filter(o=>artisanFurniture[o.name]),...courts.children.filter(o=>Object.hasOwn(palaceFurniture,o.name))]){
   const id=m.name
   m.castShadow=!low;m.receiveShadow=true;m.material=metal
   if(m===disk)continue
   if(!originals[id]&&!collection[id]){floors.add(m);continue}
   const g=m.geometry.clone();g.deleteAttribute('uv');g.computeBoundingBox()
   const c=g.boundingBox.getCenter(new T.Vector3()),s=g.boundingBox.getSize(new T.Vector3())
   const base=g.boundingBox.min.y
   g.translate(-c.x,-base,-c.z);g.computeBoundingSphere()
   kit.set(id,{name:collection[id]||originals[id][1],geometry:g,w:s.x,d:s.z,h:s.y,x:c.x,z:c.z+38,y:base})
 }
 const stonework=await masonry({load,craft,courts,settlers,low,kit,disk,metal,pieces,floors})
 const town=households({scene,save,settlers,metal,load,low,kit})
 let services={}
 const stations=[],clockwork=[],wings=new Map(),grounds=new T.Group()
 scene.add(grounds)
 let tower=null,nearTower=null,links=[]
 function here(p){
   if(p.y>=5.15)return
   for(const {o} of wings.values())if(inside(o,p,.04))return o
   for(const link of links)if(inside(link,p,.04))return link.room
 }
 const make=(type,key=type)=>({...kit.get(type),type,key,level:0,stored:false,a:0})
 for(const type of ['Guardian','Silk']){
   const group=await load('home/'+type)
   const bounds=new T.Box3().setFromObject(group,true),s=bounds.getSize(new T.Vector3())
   group.traverse(o=>{if(o.isMesh){o.castShadow=!low;o.receiveShadow=true;o.material.side=T.DoubleSide}})
   kit.set(type,{model:group,name:collection[type],w:s.x,d:s.z,h:s.y,x:0,z:0,y:0})
 }
 for(const id of Object.keys(originals))defaults.set(id,make(id))
 for(const [i,[type,x,z,a,l,y=.06]] of presets.entries()){
   const key='keep'+i
   defaults.set(key,{...make(type,key),x,z,a,level:l,y})
 }
 function layout(source=data.layout){
   const overrides=new Map()
   for(const o of source||[]){
     if(!o||typeof o.key!=='string'||!kit.has(o.type)||![o.x,o.y,o.z,o.a].every(Number.isFinite))continue
     if(abs(o.x)>plot.half||o.z<plot.min||o.z>plot.max||o.y<-.2||o.y>6||!Number.isInteger(o.level)||deck[o.level]==null)continue
     if(defaults.get(o.key)?.type!==o.type&&!(o.key.startsWith('copy')&&repeatable(o.type)))continue
     const {x,y,z,a,level,stored}=o
     const row={...make(o.type,o.key),x,y,z,a,level,stored:!!stored}
     if(o.finish&&building(o.type))row.finish=finishState(o.finish)
     overrides.set(o.key,row)
   }
   const result=[]
   for(const [key,row] of defaults){
     if(!enabled(row.type)||key.startsWith('keep')&&!access())continue
     const o=overrides.get(key)||{...row}
     if(o.level&&!access())continue
     result.push(o)
   }
   for(const [key,row] of overrides)if(!defaults.has(key)&&enabled(row.type)&&(!row.level||access()))result.push(row)
   return result
 }
 function move(o,m){
   m.position.set(o.x,deck[o.level]+o.y,o.z);m.rotation.y=o.a
   m.updateMatrix();m.updateMatrixWorld()
 }
 function piece(o){
   const m=structure(o.type)?stonework.create(o.type,o.finish):o.model?o.model.clone():new T.Mesh(o.geometry,metal)
   m.traverse(c=>{c.name=o.key;c.castShadow=!low;c.receiveShadow=true})
   move(o,m);return m
 }
 function show(list,index){
   detail.clear();placed.clear()
   for(const o of list){
     if(o.stored||o.level!==index)continue
     const m=piece(o);detail.add(m);placed.set(o.key,m)
   }
 }
 function bake(){
   stations.length=clockwork.length=0;wings.clear();grounds.clear()
   if(merged){scene.remove(merged);merged.children.find(m=>m.name==='batch')?.geometry.dispose()}
   merged=new T.Group();scene.add(merged)
   for(const o of rows)if(!o.level&&!o.stored&&(o.model||structure(o.type))){
     const m=piece(o)
     if(structure(o.type))grounds.add(m)
     else merged.add(m)
     if(guild[o.type])stations.push({x:o.x,z:o.z,type:'estate',key:o.type,label:o.name+' · '+guild[o.type][6],mesh:m})
     if(o.type==='Horloge'||o.type==='Cascade')clockwork.push(...m.children.filter(c=>/Hand$|Spray/.test(c.userData.role)))
     if(building(o.type))wings.set(o.key,{o,m})
   }
   const geo=rows.filter(o=>!o.stored&&!o.level&&!o.model&&!structure(o.type)).map(o=>{
     const m=new T.Mesh(o.geometry);move(o,m)
     return o.geometry.clone().applyMatrix4(m.matrix)
   })
   links=thresholds(rows,save.house)
   if(links.length){
     const stone=stonework.create('Pavers').children[0].geometry
     for(const link of links){
       const g=stone.clone();g.deleteAttribute('uv')
       geo.push(g.scale(link.w/2,1,link.d/2).rotateY(link.a).translate(link.x,deck[0],link.z))
     }
   }
   if(!geo.length)return
   const batch=new T.Mesh(mergeGeometries(geo),metal);batch.name='batch';batch.castShadow=!low;batch.receiveShadow=true;merged.add(batch)
 }
 const position=id=>objects.get(id)
 function refresh(){
   rows=layout();objects.clear()
   stonework.style(data.style,rows)
   // Changes to a wing or spire must never strand a placed object in the air.
   for(const row of rows){
     if(row.stored)continue
     const seed=defaults.get(row.key)
     const changed=!seed||['x','z','level','a','y'].some(k=>seed[k]!==row[k])
     if(changed&&invalid(row,[],save,null,0)){
       row.stored=true;continue
     }
     objects.set(row.key,row)
   }
   for(const a of barriers)a.length=0
   for(const o of objects.values()){
     if(structure(o.type)){
       for(const b of blocks(o))world.solids.push({...wall(b.x,b.z,b.w*.5,b.d*.5,deck[0]+(building(o.type)?3.9:o.h),b.a),home:true,cutaway:true,furnishing:o.key})
       continue
     }
     if(rug(o.type)||hanging(o.type)||o.type==='Canopy'||o.y>=2.18)continue
     const w=o.type==='Fountain'?2.49:o.w,d=o.type==='Fountain'?2.49:o.d
     const b={...wall(o.x,o.z,w*.48,d*.48,deck[o.level]+o.y+o.h,o.a),home:true,cutaway:true,furnishing:o.key}
     if(o.level)barriers[o.level].push(b)
     else world.solids.push(b)
   }
   for(const x of [-3.1,3.1])for(const z of [39.85,45.15])barriers[2].push({...wall(x,z,.27,.27,14),cutaway:true})
   for(const s of stops){
     if(s.key==='Builder'||s.key==='Roost')continue
     const row=position(s.furniture||s.key)
     s.disabled=!row
     if(row){s.x=row.x;s.z=row.z;s.storey=row.level}
   }
   const live=[...objects.values()]
   services=facilities(live)
   town.rebuild(live,services)
   bake();show(rows,level)
   if(tower)tower=position(tower.key)||null
 }
 function station(p){
   if(tower||ride)return null
   let best=null,r=2.75
   for(const s of [...stations,...town.actions]){
     if(s.disabled||(s.storey||0)!==level)continue
     const d=hypot(p.x-s.x,p.z-s.z)
     if(d<r){best=s;r=d}
   }
   return best
 }
 function animateStations(t,reduce){
   if(!grounds.visible)return
   const angle=readTime(save.worldTime)*Math.PI*2/hour
   for(const node of clockwork){
     const role=node.userData.role
     if(role==='Spray'){if(!reduce)node.rotation.y=t*.36}
     else node.rotation.z=role==='HourHand'?angle/12:angle
   }
   if(reduce)return
   for(const s of stations){
     const spin=s.mesh.children[1]
     if(!spin)continue
     if(s.key==='Mill')spin.rotation.z=t*.53
     else spin.rotation.y=t*.62
   }
 }
 function height(){return ride?ride.y:deck[level]}
 function reset(){tower=nearTower=null;level=0;ride=null;cut=0;show(rows,0)}
 function near(p){
   nearTower=tower||(!level&&here(p))
   if(!lookout(nearTower?.type))nearTower=null
   const at=nearTower||lift
   if((!nearTower&&!access())||ride||hypot(p.x-at.x,p.z-at.z)>1.13||abs(p.y-deck[level])>.6)return null
   entry.x=at.x;entry.z=at.z
   entry.label=nearTower?nearTower.name+' · '+(level?'Descend':'Ride to lookout'):'Sun lift · Choose a floor'
   return entry
 }
 function travel(clear,resetMove,sound){
   clear()
   const target=nearTower
   const stops=target?.type==='Moonspire'?['Tower entrance','Astral gallery','Star observatory']:target?['Tower entrance',...Array(lookout(target.type)-1).fill(null),'Lookout']:levels
   const box=dialog(target?.name||'Sun lift',`<div class="liftStops">${stops.map((name,i)=>!name?'':'<button data-stop="'+i+'" '+(level===i?'disabled':'')+'><b>0'+(i+1)+'</b><span>'+name+'<small>'+(target?(i?'Open lookout deck':'Return to the yard'):['Garden · Hall · Side wings','Window gallery · Tower rooms','Open battlements · Tower lookouts'][i])+'</small></span>'+(i===level?'Here':'↕')+'</button>').reverse().join('')}</div>`,null,'Crown keep')
   for(const b of box.querySelectorAll('[data-stop]'))b.onclick=()=>{
     const to=Number(b.dataset.stop)
     box.close();clear();resetMove();sound('take')
     tower=target;ride={to,y:deck[level],time:0,duration:1.05+.42*abs(to-level)}
   }
 }
 function advance(dt,p,v,traversal,solids,input,fx,sound,hud){
   if(ride){
     v.set(0,0,0)
     const move=ride,u=min(1,(move.time+=dt)/move.duration),f=u*u*(3-2*u)
     p.x+=((tower||lift).x-p.x)*min(1,dt*12);p.z+=((tower||lift).z-p.z)*min(1,dt*12)
     p.y=move.y=deck[level]+(deck[move.to]-deck[level])*f
     if(Math.floor(move.time*10)!==move.beat){
       move.beat=Math.floor(move.time*10);fx.emit(p,0xfac672,.94,3)
     }
     if(u===1){
       level=move.to;ride=null;show(rows,level);traversal.reset();sound('take')
       hud.toast((tower?(level?tower.name+' lookout':'Tower entrance'):levels[level])+' · E at the sun disk to change floors')
       if(!level)tower=null
     }
     return {ground:p.y,airborne:false,dy:0}
   }
   if(level){
     const result=traversal.advance(dt,p,v,tower?[]:barriers[level],{...input,enabled:false})
     if(tower){
       const q=local(tower,p),r=tower.w/2-.51
       const point=transform(tower,max(-r,min(r,q.x)),max(-r,min(r,q.z)))
       p.x=point.x;p.z=point.z
     }else confine(p,rear())
     return result
   }
   return traversal.advance(dt,p,v,solids,input)
 }
 function floorView(index,camera,edit=false){
   floors.visible=index>0
   if(!index)return
   floors.position.set(0,deck[index],38)
   for(const m of floors.children){
     const k=m.name,i=Number(k.at(-1))
     if(k==='FloorFinish')m.visible=m.userData.active
     else if(k.startsWith('Arc'))m.visible=index===2&&!edit&&(k==='ArcNorth'?camera.z>40.5:camera.z<44.5)
     else if(k.startsWith('Bastion'))m.visible=i<2||rear()
     else if(k==='Parquet'||k==='Terrace')m.visible=k===(index===1?'Parquet':'Terrace')
     else {
       const hidden=[camera.z<39,camera.x>4,camera.z>46,camera.x< -4]
       const fill=k.startsWith('Infill')||k.startsWith('EdgeFill')
       m.visible=(!fill||!rear())&&(index===1?!hidden[i]&&!k.includes('Rail')&&!k.includes('Edge'):k.startsWith('Rail')||k.startsWith('Edge'))
     }
   }
 }
 function visible(camera,open,visible,p){
   grounds.visible=visible
   const room=p&&here(p)
   for(const {m,o} of wings.values()){
     // Keep adjacent joined wings from hiding the player through a doorway.
     const near=!!p&&!level&&(room||open)&&[.35,.65].some(u=>inside(o,{x:p.x+(camera.x-p.x)*u,z:p.z+(camera.z-p.z)*u}))
     stonework.cut(m,tower?.key===o.key?(o.type==='Moonspire'&&level===1?'gallery':'lookout'):room===o||near?'inside':'outside',o,camera)
   }
   const index=ride&&ride.time>ride.duration*.5?ride.to:level
   if(cut!==index){cut=index;show(rows,index)}
   floorView(tower?0:index,camera)
   detail.visible=visible&&!!index&&!ride&&!tower
   if(merged)merged.visible=visible&&(!index&&!ride||!!tower)
   disk.visible=visible&&(access()||!!tower)
   disk.position.set((tower||lift).x,height()+.026,(tower||lift).z)
   disk.rotation.y=ride?ride.time*3:0
   return tower?0:index
 }
 function editorView(list,index,camera,style,exterior){
   stonework.style(style,list)
   town.hide();grounds.visible=false
   if(merged)merged.visible=false
   detail.visible=true
   disk.visible=access();disk.position.set(lift.x,deck[index]+.026,lift.z)
   floorView(index,camera,true)
   show(list,index)
   if(!exterior)for(const o of list)if(building(o.type)&&placed.has(o.key))stonework.cut(placed.get(o.key),'inside')
 }
 function finishEdit(){
   grounds.visible=true;cut=level;show(rows,level);detail.visible=!!level
   if(merged)merged.visible=!level
 }
 return {town,get facilities(){return services},get roosts(){return roostSockets([...objects.values()])},fromLayout:layout,piece,station,animateStations,wings,here,get tower(){return tower},refresh,reset,near,advance,travel,height,visible,floorView,editorView,finishEdit,position,kit,make,move,placed,detail,
   get layout(){return rows},get level(){return level},get moving(){return !!ride},
   get above(){return level>0||!!ride},
   location(p){if(tower)return tower.name+' lookout';const i=towers.findIndex(([x,z],i)=>(i<2||rear())&&hypot(p.x-x,p.z-z)<2)
     return i<0?levels[level]:names[i]+' tower · '+levels[level]}}
}
