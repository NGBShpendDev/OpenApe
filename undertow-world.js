import {glow,load} from './scene.js'
import {ledgers,company} from './undertow-tales.js'
import {surfaceLimit} from './biomes.js'
import {preferences} from './ui.js'

const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const bounds=[[0,12],[-180,0],[180,0],[0,180],[0,-180]]
const keepers=['Rook','Siv','Pip','Sir Fen','Ivo']

export function placeRegisters({scene,realm,world,floor,p,save,hud,canTravel},story){
 const {u}=story,{sites}=realm
 const actors={},books={},flags=[]
 for(const s of sites){
   if(s.kind==='keeper'||s.kind==='guide')actors[keepers[s.number]||'Ivo']=s
   if(s.kind==='villager')actors[s.actor.name]=s
 }
 function clear(x,z){
   for(let r=0;r<=12;r+=.6)for(let i=0;i<16;i++){
     const a=i*Math.PI/8,pt={x:x+r*Math.cos(a),z:z+r*Math.sin(a)}
     const h=floor(pt.x,pt.z)
     if(h<.22||Math.abs(floor(pt.x+1,pt.z)-h)>.65||Math.abs(floor(pt.x,pt.z+1)-h)>.65)continue
     if(sites.some(s=>gap(pt,s)<3.8)||world.solids.some(s=>gap(pt,s)<(s.r||0)+1.7))continue
     return pt
   }
   return {x,z}
 }
 const registerList=Object.entries(ledgers).map(([id,[title,x,z]])=>{
   const s={type:'story',kind:'folio',id,label:'Read · '+title,range:2.9,ready:0,...clear(x,z)}
   books[id]=s;sites.push(s)
   const light=glow(0xffcf70,1.72,.72)
   light.position.set(s.x,floor(s.x,s.z)+1.47,s.z);scene.add(light)
   return {s,light}
 })
 const poles=bounds.map(([x,z])=>clear(x+3,z+4))
 // A failed optional model must not make a chapter inaccessible.
 load('undertow').then(g=>{
   function attach(name,s){
     const mesh=g.getObjectByName(name).clone()
     mesh.visible=false
     mesh.position.set(s.x,floor(s.x,s.z)-.04,s.z)
     mesh.rotation.y=Math.atan2(-s.x,-s.z)
     scene.add(mesh);return mesh
   }
   for(const r of registerList)r.model=attach('Folio',r.s)
   for(const s of poles)flags.push(Object.fromEntries(['Watch','Fleet','Choir'].map(k=>[k,attach(k,s)])))
 }).catch(e=>console.warn('Ferry registers',e))
 let nextLine=0,previous,clock=0
 function update(t){
   const focus=save.chronicle.focus
   for(const {s,light,model} of registerList){
     const dist=gap(p,s),live=!u.books[s.id]||focus==='leaf:'+s.id
     if(model)model.visible=dist<52
     light.visible=dist<38
     if(light.visible){
       light.material.color.setHex(live?0xffcf70:0x76ebd8)
       light.material.opacity=(live?.79:.26)+(preferences.motion?0:.085*Math.sin(t*2.2))
     }
   }
   if(t<clock)return
   clock=t+.35
   flags.forEach((set,i)=>{
     for(const k in set)set[k].visible=u.standards[i]===k&&gap(p,poles[i])<65
   })
   const n=u.partner
   if(n!==previous){previous=n;nextLine=t+9}
   if(!n||t<nextLine||!canTravel()||scene.userData.crewAway||p.x>surfaceLimit)return
   const friend=company[n],near=registerList.find(r=>gap(r.s,p)<12&&!u.books[r.s.id])
   const line=near?'There’s writing on that stand.':scene.userData.rain>.45?'Keep the book under your coat.':
    friend.lines[u.done[friend.mission]?2:Math.floor(t/40)%2]
   hud.toast(n+' · “'+line+'”',3500);nextLine=t+65
 }
 function destination(a){
   if(a.at)return actors[a.at]
   if(a.kind==='trade'){
     const list=sites.filter(s=>s.type===a.id&&!s.disabled&&s.ready<=clock)
     return list.reduce((m,s)=>!m||gap(p,s)<gap(p,m)?s:m,null)||sites.find(s=>s.type===a.id)
   }
   if(a.kind==='hunt'){
     const list=realm.enemies.filter(e=>e.id===a.id&&!e.dead&&!e.dungeon)
     return list.reduce((m,e)=>!m||gap(p,e.pos)<gap(p,m)?e.pos:m,null)||a
   }
   return books[a.id]
 }
 return {actors,books,update,destination}
}
