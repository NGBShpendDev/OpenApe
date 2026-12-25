import * as T from 'three'
import {finish as surface} from './art/world/detail.js'
import {height} from './world.js'
import {glow} from './scene.js'
import {coasts,destination,litCount,chartTitle} from './shoals.js'

function creature(form,mesh,material){
 const root=new T.Group(),body=mesh(form,material),limbs=[]
 root.add(body)
 const stag=form==='Stag',crab=form==='Crab',flying=!stag&&!crab
 for(const side of [-1,1])for(const leg of stag?[-1,1]:[0]){
   const limb=mesh(form+'Limb',material)
   limb.position.set(side*(stag?.23:crab?.45:.22),stag?1.09:crab?.66:1.42,.54*leg)
   limb.scale.x=side
   limbs.push({limb,side,leg});body.add(limb)
 }
 let t=0,age=0,last
 root.animate=(name,dt,speed)=>{
   if(name!==last){last=name;age=0}
   t+=dt*speed;age+=dt
   const move=name==='walk',strike=name==='attack'||name==='special'
   const fall=name==='death'?Math.min(1,age/1.06):0
   const wind=strike?Math.sin(Math.min(1,age*speed)*Math.PI):0
   const step=Math.sin(t*9),flap=Math.sin(t*(form==='Ray'?3.9:12))
   body.position.y=(flying?.16*Math.sin(t*3.9):move?.065*Math.abs(step):0)+wind*(flying?.42:.09)-fall*1.2
   body.rotation.x=wind*.32+(name==='hit'?-.22:0)+(flying?.09*flap:0)
   body.rotation.z=fall*1.6+(move?.047*step:0)
   for(const {limb,side,leg} of limbs){
     limb.rotation.x=stag?(move?.54*side*leg*step:0):crab?-wind*.68:0
     limb.rotation.z=side*(flying?flap*(form==='Ray'?.35:.73)+wind*.37:crab&&move?.12*side*step:0)
   }
 }
 return root
}

export function createCoast({setTrack,world,realm,scene,p,save,hud,talk,finish,close,persist,teleport,canTravel,skills,fx}){
 const c=save.coast??={},props=[]
 const stone=surface(new T.MeshStandardMaterial({vertexColors:true,roughness:.66,metalness:.19}),1.5,.64)
 const amber=new T.MeshBasicMaterial({vertexColors:true}),dim=new T.MeshStandardMaterial({color:0x596b81})
 const mesh=(type,mat=stone)=>{
   const o=new T.Mesh(world.coast.getObjectByName(type).geometry,mat)
   o.castShadow=o.receiveShadow=true
   return o
 }
 const materials=[]
 const make=(type,[x,z],size=1)=>{
   const o=mesh(type)
   o.position.set(x,height(x,z),z);o.scale.setScalar(size);o.visible=false
   scene.add(o);return o
 }
 function spawn(d,[x,z],rank,custom){
   const captain=rank==='guardian',hunt=rank==='hunt'
   const {form,element}=d
   const mat=materials[d.i]??=surface(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.47,metalness:.24,
     color:[0xbb9aff,0x8df4ff,0xe6eaff,0xff9554,0x73ff9b,0xff6931,0xe47aff,0xc3fa65][d.i]}),2,.48)
   const o=custom??creature(form,mesh,mat),scale=captain?2.17:hunt?1.29:rank==='warden'?1.7:rank==='sentinel'?1.12:1
   const h=scale*({Stag:3,Ray:2.1,Moth:2.42,Crab:1.42})[form],hp=captain?780:hunt?210+17*d.i:104+9*d.i
   const ring=realm.enemies[0].ring.clone()
   ring.visible=o.visible=false;scene.add(o,ring)
   o.position.set(x,height(x,z),z);o.scale.setScalar(scale)
   const e={id:'shore'+d.i,form,element,coast:d.i,rank,captain,name:captain?'The Night Sail':d.beast,
     x,z,h,o,ring,pos:o.position,hp,max:hp,seal:0,boss:0,cd:1.2,wind:0,dead:0,turn:0,phase:1}
   realm.enemies.push(e)
   return e
 }
 for(const d of coasts){
   const {i,side}=d
   for(const part of ['camp','trial','spire']){
     if(part==='trial'&&d.task==='hunt')continue
     const [x,z]=d[part],size=part==='spire'?1.65:part==='camp'?.63:1
     const tower=part!=='trial',o=make(tower?'Beacon':'Dial',[x,z],size)
     const light=glow(0xffcd58,tower?5:2.5)
     light.position.y=tower?6.75:1.91;o.add(light)
     const lens=tower?mesh('Lens',amber):null
     if(lens)o.add(lens)
     props.push({o,light,lens,part,i})
     const label={camp:'Read the coastal log',trial:d.task==='cipher'?'Turn the compass dial':'Repair the mirror',spire:'Inspect the beacon'}[part]
     realm.sites.push({type:'story',kind:'coast',part,slot:i,x,z,label:label+' · '+d.name,range:4.4})
     world.solids.push({x,z,r:size*1.18,top:o.position.y+(tower?9.8:1.8)*size})
   }
   for(const [r,u] of [[474,-1.9],[474,2.3],[569,side*69],[591,side*97],[687,12],[533,-21]]){
     const [x,z]=d.at(r,u),tree=u===9||r===591||r===533
     const bush=make(tree?'Grove':'Caps',[x,z])
     realm.sites.push({x,z,bush,tree:tree?bush:null,ready:0,type:tree?'woodcutting':'foraging',label:tree?'Cut drift pine':'Gather sea caps'})
   }
   spawn(d,d.at(524,-side*13))
   spawn(d,d.at(599,-side*136))
   spawn(d,d.at(585,side*186))
   spawn(d,d.at(656,side*18))
   if(d.task==='hunt')spawn(d,d.trial,'hunt')
   if(i)spawn(d,d.den)
 }
 let summoned=false
 function update(dt,t){
   if(!summoned&&c.lit===255&&!c.guardian){
     spawn(coasts[0],coasts[0].den,'guardian');summoned=true
   }
   for(const {o,light,lens,part,i} of props){
     o.visible=o.position.distanceToSquared(p)<(part==='spire'?225:139)**2
     if(!o.visible)continue
     const lit=(part==='camp'?c.camps:part==='trial'?c.keys:c.lit)&1<<i
     if(lens)lens.material=lit||part==='camp'?amber:dim
     light.material.color.setHex(lit?0x60ffd8:0xffbf51)
     light.material.opacity=(lit?.79:.48)+.09*Math.sin(t*2+i)
   }
 }
 function kill(e){
   const bit=1<<e.coast
   if(e.captain){
     c.guardian=true;e.dead=Infinity;hud.reveal('The Night Sail falls · Return to Ivo')
   }else if(e.rank==='hunt'&&!(c.keys&bit)){
     c.keys=(c.keys||0)|bit;hud.toast(coasts[e.coast].name+' · Mirror recovered')
   }
   persist()
 }
 function travel(d){
   if(!(c.camps&1<<d.i))return
   if(!canTravel())return talk(d.name,'Passage unavailable',['Land, dismount and leave combat before travelling.'],[['Close',close]])
   save.spawn=d.at(460);teleport(...save.spawn);finish('Return point · '+d.name)
 }
 function interact({part,slot:i}){
   const d=coasts[i],bit=1<<i,leave=['Leave',close]
   if(part==='camp'){
     const first=!(c.camps&bit)
     c.camps=(c.camps||0)|bit
     if(!save.story.roam&&save.story.track===9&&!(c.lit&bit))c.route=i
     persist()
     const clue=d.task==='supply'?'Bring three '+d.clue+' to the broken lens. There are supplies by the tower and the lens.':d.clue
     const read=c.lit&bit?'The beacon shines again.':c.keys&bit?'Carry the mirror to the high beacon.':clue
     return talk('Maia’s log · '+d.name,first?'Passage opened':'The chartmaker’s hand',[d.letter,read],[
       ['Follow this coast',()=>{c.route=i;setTrack(9)},!!(c.lit&bit)],
       ['Set return point',()=>{save.spawn=d.at(460);finish('Return point · '+d.name)}],leave])
   }
   if(part==='trial'){
     if(c.keys&bit)return hud.toast('Mirror restored · '+d.name)
     const restore=()=>{c.keys=(c.keys||0)|bit;finish('Mirror restored · '+d.name)}
     if(d.task==='cipher')return talk('Compass dial',d.name,[d.clue],[
       ...['North','East','South','West'].map(n=>[n,()=>n===d.answer?restore():finish('The glass clouds over · Read the inscription again')]),leave])
     return talk('A cracked lens',d.name,[d.letter,'The frame needs three '+d.clue+'. You have '+save[d.clue]+'.'],[
       ['Repair · 3 '+d.clue,()=>{save[d.clue]-=3;restore()},save[d.clue]<3],leave])
   }
   if(c.lit&bit)return talk(d.name,'A light on the water',[d.letter],[leave])
   if(!(c.camps&bit)||!(c.keys&bit))return talk(d.name,'The beacon is dark',[
     !(c.camps&bit)?'Read the log at the smaller tower on the inward shore.':d.task==='hunt'?d.clue:'Restore the mirror at the island dial.'],[leave])
   const count=litCount(c)+1
   talk('Beacon '+count+' of 8',d.name,[
     ['A line of light touches the blank edge of Maia’s map. Ink wells up through the paper.','A street appears on the chart. Each house bears the name of a boat Ivo thought he had lost.',
      'Under the waterline, a note in a child’s hand. “Mother, I am keeping watch.”','Light reaches the mire. A great sail turns in the north. No wind is blowing.',
      'A shadow crosses the lens. The sail is alive, and something has stitched the king’s seal into its back.',
      'The chart remembers a second harbour. Every path into it is drawn in disappearing ink.',
      'You hear a young woman calling across the mirrors. “One more light. Let me see her writing.”',
      'All eight mirrors answer. “She kept her promise,” the watchkeeper whispers. “Cut the Night Sail free at Starfall. Take our chart to Ivo.”'][count-1]
   ],[['Light the beacon · +1 ward',()=>{
      c.lit=(c.lit||0)|bit;save.ward++;skills.award('vitality',65)
      fx.emit(p,0xffc34e,3,22);finish(count+' of 8 beacons lit · +1 ward')
   }],leave])
 }
 function guide(){
   const end=choice=>{
     c.ending=choice;save.story.track=null;finish(choice==='open'?'Open routes · Sprint costs 9 stamina/s':'Hidden harbour · +1 HP/s out of combat')
   }
   talk('Ivo · The chartmaker',chartTitle,[
     'Ivo turns the map over. “That’s my sister’s hand. All these years I kept a seat for her. She built a town for everyone who couldn’t come back.”',
     'Her daughter asks you to decide. Publish the safe crossings so families can reunite, or keep the harbour hidden from the next king. This choice lasts for this save. Both leave every island open.'
   ],[['Publish · Easier sprinting',()=>end('open')],['Conceal · Faster healing',()=>end('veil')],['Decide later',close]])
 }
 function journal(ops,btn){
   const next=destination(c)
   const routes=coasts.map(d=>{
     const key='route'+d.i,done=c.lit&1<<d.i
     ops[key]=()=>{c.route=d.i;setTrack(9)}
     return btn((done?'✓ ':next===d?'◆ ':'')+d.name,key,done)
   }).join('')
   const ways=coasts.filter(d=>c.camps&1<<d.i).map(d=>{
     const key='sail'+d.i;ops[key]=()=>travel(d)
     return btn('✧ '+d.name,key)
   }).join('')
   const note=c.ending?(c.ending==='open'?'Chart published · Sprint costs 9 stamina/s':'Harbour hidden · +1 HP/s out of combat'):next?'Pick a shore to track. Read its log to open a passage.':'All eight mirrors answer.'
   return litCount(c)+' / 8 beacons · '+note+'<br>'+routes+(ways?'<br>Travel to camp<br>'+ways:'')
 }
 return {interact,guide,journal,kill,update,spawn,travel}
}
