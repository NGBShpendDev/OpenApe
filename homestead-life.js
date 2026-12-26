import * as T from 'three'
import {Person} from './art/story/person.js'
import {glow} from './scene.js'
import {transform,deck} from './castle-layout.js'
import {inside,blocks} from './architecture.js'
import {activities,fieldStatus,crops,people,jobs,working,capacity} from './settlement.js'

export function households({scene,save,settlers,metal,load,low,kit}){
 const group=new T.Group(),plants=[],lamps=[],residents=[],actions=[]
 const models=['pip','dabney','duke','granny','warden','pip']
 const cropGeometry=Object.fromEntries(Object.entries(crops).map(([id,c])=>[id,settlers.getObjectByName(c[4]).geometry]))
 scene.add(group)
 const displays={crystal:new T.Mesh(settlers.getObjectByName('Geode').geometry,metal)}
 let rows=[],facilities,cast='',showcase
 function putOnDisplay(row){
   showcase=row
   if(!row)return
   if(!displays.bannerSilk){
     const silk=kit.get('Silk').model.clone()
     const box=new T.Box3().setFromObject(silk,true),center=box.getCenter(new T.Vector3())
     silk.position.sub(new T.Vector3(center.x,box.min.y,center.z))
     displays.bannerSilk=new T.Group()
     displays.bannerSilk.add(silk)
     displays.bannerSilk.scale.setScalar(.88/Math.max(...box.getSize(new T.Vector3()).toArray()))
     displays.crystal.scale.setScalar(.39)
     group.add(...Object.values(displays))
   }
   for(const model of Object.values(displays)){
     model.position.set(row.x,deck[row.level]+row.y+row.h,row.z)
     model.rotation.y=row.a
   }
 }
 function place(){
   const a=save.settlement
   cast=JSON.stringify(a.workers)
   for(const r of residents)if(r){r.spot=null;r.site.disabled=true}
   const occupied=rows.filter(o=>!o.level).flatMap(blocks)
   const homes=rows.flatMap(o=>Array(o.type==='Manor'?3:o.type==='Croft'?2:o.type==='FourPoster'?1:0).fill(o))
   for(const [i,name] of people.entries()){
     let r=residents[i]
     if(i>=a.workers.length||i>=capacity(facilities))continue
     if(!r){
       const site={type:'estate',key:'Croft',label:name,disabled:true}
       r=residents[i]={site};actions.push(site)
       load('story/t_'+models[i]).then(model=>{
         r.person=new Person(model,1.72+i*.036)
         r.person.root.visible=false
         group.add(r.person.root)
       })
     }
     const job=a.workers[i],onDuty=working(save,facilities,i)
     const [first,other]=jobs[job]||[]
     const rank=a.workers.slice(0,i).filter(k=>k===job).length
     const station=onDuty&&rows.filter(o=>o.type===first||o.type===other)[rank]
     const home=station||homes[i]
     if(!home||home.level)continue
     for(const [x,z] of [[0,-home.d/2-.87],[1,-home.d/2-.9],[-1,-home.d/2-.9],[0,home.d/2+.87],[home.w/2+.9,0],[-home.w/2-.9,0]]){
       const pt=transform(home,x,z)
       if(Math.abs(pt.x)>18||pt.z<30||pt.z>54||Math.abs(pt.x)<5.5&&pt.z>37&&pt.z<48||occupied.some(b=>inside(b,pt,.42)))continue
       r.spot=pt;occupied.push({...pt,w:.86,d:.86,a:0})
       Object.assign(r.site,pt,{label:name+' · '+(onDuty?job:'Resident'),disabled:false})
       break
     }
   }
 }
 function rebuild(list,f){
   rows=list;facilities=f
   putOnDisplay(rows.find(o=>o.type==='Showcase'))
   for(const m of lamps)m.material.dispose()
   for(const o of [...plants,...lamps])group.remove(o)
   plants.length=lamps.length=0
   actions.length=0
   for(const r of residents)if(r)actions.push(r.site)
   for(const o of rows){
     if(activities[o.type])actions.push({field:o.type==='Allotment'?plants.length:undefined,x:o.x,z:o.z,type:'estate',key:o.type,storey:o.level,label:o.name+' · '+activities[o.type]})
     if(o.type==='Allotment'&&plants.length<8){
       const m=new T.Mesh(cropGeometry.grain,metal)
       m.position.set(o.x,1.59,o.z);m.rotation.y=o.a;m.visible=false;group.add(m);plants.push(m)
     }
     if(['Firefly','Lantern','Inglenook'].includes(o.type)&&lamps.length<(low?6:18)){
       const m=glow(0xffb455,2.3)
       m.position.set(o.x,deck[o.level]+o.y+o.h*(o.type==='Inglenook'?.29:.79),o.z)
       m.userData.storey=o.level;group.add(m);lamps.push(m)
     }
   }
   place()
 }
 function tick(dt,p,level,visible){
   group.visible=visible
   if(!visible)return
   const a=save.settlement
   if(cast!==JSON.stringify(a.workers))place()
   for(const [k,m] of Object.entries(displays))m.visible=k===a.exhibit&&showcase?.level===level
   for(const [i,m] of plants.entries()){
     const f=a.fields[i]
     m.visible=!level&&f?.water!=null&&!!cropGeometry[f.crop]
     if(!m.visible)continue
     m.geometry=cropGeometry[f.crop]
     m.scale.y=.12+.88*fieldStatus(save,f).growth
   }
   for(const m of lamps)m.visible=a.lamps&&level===m.userData.storey
   for(const r of residents)if(r?.person){
     const {person,spot}=r
     person.root.visible=!level&&!!spot
     if(person.root.visible){
       person.root.position.set(spot.x,deck[0],spot.z)
       person.face(p.x,p.z,.05);person.update(dt)
     }
   }
 }
 return {actions,rebuild,tick,hide(){group.visible=false}}
}
