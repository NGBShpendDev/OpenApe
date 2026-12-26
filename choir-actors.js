import * as T from 'three'
import {fit,glow} from './scene.js'
import {families,rollElite,affixes} from './resonance.js'
import {coasts} from './shoals.js'
import {districts} from './marches.js'

export function choirActors(kit,scene,enemies,save,floor){
 const state=save.choir??={seed:Math.floor(Math.random()*2147483647),marks:0}
 state.wins??=[0,0,0,0,0]
 state.secrets??=0;state.hunts??=0;state.shards??=0;state.rank??=0
 const shared=new T.RingGeometry(.93,1,64)
 const clips=families.map((f,i)=>{
   const tracks=kit.animations.filter(a=>a.name.startsWith('F'+i)).flatMap(a=>a.tracks)
   const reel=new T.AnimationClip('reel',6,tracks)
   return ['idle','walk','attack','special','hit','death'].map((name,j)=>
     T.AnimationUtils.subclip(reel,name,j*24,j*24+24,24))
 })
 const bounds=new Map(),wild=[]
 function piece(name){return kit.getObjectByName(name).clone()}
 function make(i,x,z,kind='wild',rank=0,forced=false){
   const family=families[i],sovereign=['keeper','event','champion'].includes(kind)
   const elite=sovereign?null:rollElite(state.seed,wild.length+i*37,state.hunts+rank,forced)
   const h=sovereign?family.height*(kind==='champion'?.74:1):(elite?3.15:2.05)
   const max=Math.round((sovereign?family.hp*(kind==='event'?1.25:kind==='champion'?.5:1):elite?345:144)*(1+.24*rank))
   const model=piece('F'+i)
   let diadem
   model.animations=clips[i]
   if(sovereign||elite){
     const crown=diadem=piece('Diadem')
     crown.position.set(0,.44,-.64);crown.scale.setScalar(sovereign?1.19:.84)
     model.getObjectByName('F'+i+'Torso').add(crown)
     const aura=glow(elite?0xffc75c:family.tint,2.95,.68)
     crown.add(aura)
     if(sovereign){
       for(const sign of [-1,1]){
         const blade=piece('Spire')
         blade.scale.setScalar(.25);blade.rotation.z=sign*.43
         blade.position.set(-sign*.57,.08,-.18)
         model.getObjectByName('F'+i+'Torso').add(blade)
       }
     }
   }
   const o=fit(model,h,0,sovereign||elite?undefined:bounds)
   o.position.set(x,floor(x,z),z);o.visible=false
   const ring=new T.Mesh(shared,new T.MeshBasicMaterial({color:family.tint,side:T.DoubleSide,transparent:true,depthWrite:false}))
   ring.rotation.x=-Math.PI/2;ring.visible=false
   const name=elite?elite.name+' · '+elite.mods.map(j=>affixes[j]).join(' / '):
     kind==='keeper'?family.boss:kind==='champion'?'Refrain of '+family.boss.split(',')[0]:kind==='event'?'Wandering '+family.boss.split(',')[0]:family.name
   const e={diadem,id:'choir'+i,family,index:i,kind,elite,sovereign,captain:sovereign,name,h,max,hp:max,
     x,z,pos:o.position,o,ring,dead:0,seal:0,boss:0,element:family.element,cd:1.4,wind:0,turn:0,phase:1,
     shell:elite?.mods.includes(0)?4:0,tempo:elite?.mods.includes(3)?1.22:1}
   scene.add(o,ring);enemies.push(e)
   if(kind==='wild')wild.push(e)
   return e
 }
 function remove(e){
   scene.remove(e.o,e.ring)
   e.ring.material.dispose()
   e.o.traverse(o=>{if(o.isSprite)o.material.dispose()})
   const at=enemies.indexOf(e)
   if(at>=0)enemies.splice(at,1)
 }
 // Opposing packs share hunting grounds. The late islands and high roads
 // use their local climates rather than a random selection of creatures.
 for(const [i,f] of families.entries()){
   const [x,z]=f.lair
   for(const [n,dx,dz] of [[i,0,0],[i,3,1],[(i+2)%5,10,4]]){
     const e=make(n,x+dx,z+dz,'wild',0,!dx&&i===0)
     e.territory=i;e.faction=n===i?'Wardens':'Foragers'
   }
 }
 for(const d of coasts){
   const [x,z]=d.at(606,d.side*37)
   make([3,1,4,0,2,0,3,2][d.i],x,z).outer=true
 }
 for(const d of districts){
   const [x,z]=d.nests[0]
   make([3,1,4,0,2,0,3,2][d.i],x+8,z-4).outer=true
 }
 return {state,piece,make,remove,wild}
}
