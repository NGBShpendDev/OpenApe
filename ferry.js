import * as T from 'three'
import {glow,load} from './scene.js'
import {height} from './world.js'
import {createMonster} from './monsters.js'
import {sound} from './foley.js'
import {preferences} from './ui.js'
import {ferryTitle,signs,landing,post,signal,beginCrossing,supply,lightSignal,crewSize,defeat,recover,homecoming} from './crossing.js'

function verse(f){
 return f.run?signal(f).map(i=>signs[i]).join(' · '):landing(f).clue
}
export function entry(save){
 const f=save.ferry
 const pearls=(save.pearls||0)+' river pearls · Tap E in gold during a trade to earn one.'
 if(!f)return ['Lantern Mire',pearls+'<br>Reward · Tidecall, a choice of two combat blessings.']
 if(f.stage==='done')return ['Lantern Mire','Tidecall · Every third combo '+(save.tide==='harbor'?'heals 20 HP.':'adds 35 ultimate charge.')+'<br>Return to Ivo for a harder voyage and another choice.']
 if(f.stage==='return')return ['Lantern Mire','All four memories recovered · Choose a Tidecall blessing.']
 const d=landing(f)
 const hint=f.stage==='signal'?verse(f):f.stage==='supply'?'Bring '+d.cost+' '+d.goods+' ('+save[d.goods]+' held) or 3 pearls<br>'+pearls:d.name+' · '+d.region
 return [d.region,'Voyage '+(f.run+1)+' · Crossing '+(f.leg+1)+' of 4<br>'+hint]
}
export function createFerry({save,realm,scene,p,kit,skills,hud,talk,close,finish,persist,fx}){
 const root=new T.Group(),posts=[],pool=new Map()
 const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.36,roughness:.43,side:T.DoubleSide})
 const gold=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const hoop=new T.TorusGeometry(.68,.028,6,40)
 const mesh=(name,material)=>new T.Mesh(kit.getObjectByName(name).geometry,material)
 scene.add(root)
 for(let i=-1;i<3;i++){
   const lamp=mesh('FerryLamp',metal),sign=mesh(signs[i]||'Skiff',gold)
   const halo=glow(0xffbf55,2.6),rim=new T.Mesh(hoop,new T.MeshBasicMaterial({color:0xffcd65}))
   sign.position.y=2.17
   sign.add(rim,halo);lamp.add(sign);root.add(lamp)
   if(i<0)lamp.scale.setScalar(1.55)
   const site={type:'story',kind:'ferry',x:0,z:0,slot:i,ready:Infinity,range:3.2}
   realm.sites.push(site)
   posts.push({lamp,sign,site,rim,halo})
 }
 function arrange(){
   const f=save.ferry
   open=!!f&&f.leg<4&&f.stage!=='done'
   root.visible=false
   for(const {site,lamp} of posts){
     site.ready=Infinity
     if(!open)continue
     const d=landing(f),i=site.slot
     const [x,z]=i<0?[d.x,d.z]:post(d,i)
     Object.assign(site,{x,z,label:i<0?d.name:'Light '+signs[i]})
     lamp.position.set(x,height(x,z),z)
     lamp.visible=i<0||f.stage==='signal'
     if(lamp.visible&&f.stage!=='crew'&&f.stage!=='captain')site.ready=0
   }
 }
 let open=false,spawned='',delay=0
 arrange()
 function guide(){
   const f=save.ferry
   const start=()=>{
     if(!beginCrossing(save))return
     arrange();finish('Follow the brass beacon · '+landing(save.ferry).region)
   }
   if(!f||f.stage==='done')return talk('Ivo · Lantern Mire',ferryTitle,f?
     ['The tide has moved the lamps. I can hear new signals in the bells. Will you keep the route open?',
      'Revisit four crossings in a new order. Longer signals, larger crews and stronger captains await. Keep your blessing until you choose again.']:
     ['“Four boats,” I told the clerk. He dipped his pen and waited. I kept my mouth shut. There was a fifth. My sister was on it.',
      ...(save.koda?.read>=2?['Koda slides the card with five boats across the table. Ivo turns it over. “That’s Maia’s writing. She marked every house that would take a child in.”']:[]),
      'Find the brass lamps beyond the village passages. Offer provisions or three river pearls at each. Read the signal, then drive off the king’s collectors.',
      'Earn a pearl by tapping E in gold while gathering, cooking, building or taming.'],
     [[f?'Sail again':'Find the fifth ferry',start],['Later',close]])
   if(f.stage==='return'){
     const choose=choice=>{
       if(!homecoming(save,choice))return
       persist()
       const calm=choice==='harbor'
       const title=calm?'Harbor':'Storm'
       talk('The Fifth Ferry · Tidecall',title,[
         calm?'You hang the lamp low. One by one the boats turn in to shore. Ivo pushes a bowl across the table. “She used to say a harbor was anywhere someone kept your supper warm.”':
           'You raise the lamp into the wind. Lightning writes the route across the water. Ivo laughs. “My sister always did like making the king’s men row against the current.”',
         'Every third combo or Warden block '+(calm?'heals 20 HP.':'adds 35 ultimate charge.')+' Return to Ivo to sail again.'
       ],[['Keep the light',()=>{finish('Tidecall · '+title+' · 3 wards');hud.reveal('The Fifth Ferry')}]])
     }
     return talk('Ivo · The Fifth Ferry','A seat for two',[
       f.run?'“A different crew, the same old door,” Ivo says. “How shall we light the way this time?”':'Ivo takes the spoon. “I held the lamp,” he says. “I thought that arrow killed her.” He sets a second place at the table. For the first time in years he sits down to eat.',
       'Every third combat combo or timed Warden block calls the tide. Choose its gift. Complete another voyage to change it.'
     ],[['Harbor · Heal 20 HP',()=>choose('harbor')],['Storm · +35 ultimate charge',()=>choose('storm')],['Later',close]])
   }
   talk('Ivo',ferryTitle,['The next lamp stands in '+landing(f).region+'.',landing(f).request],[['Track the crossing',()=>{save.story.track=8;finish(landing(f).name)}],['Leave',close]])
 }
 function interact(site){
   if(site.ready===Infinity||!open)return
   const f=save.ferry,d=landing(f),i=site.slot
   if(f.stage==='supply'){
     const give=pearl=>{
       if(!supply(save,pearl))return
       save.story.track=8;arrange();interact(site)
     }
     return talk(d.region,d.name,[d.request,'The offering awakens three signal lamps and the guard that watches them.'],[
       ['Give '+d.cost+' '+d.goods,()=>give(false),save[d.goods]<d.cost],
       ['Give 3 pearls · '+(save.pearls||0)+' held',()=>give(true),!(save.pearls>=3)],['Leave',close]])
   }
   if(f.stage==='signal'){
     if(i<0)return talk(d.name,'The ferryman’s signal',[verse(f),'Use E at the three outer lamps in the order of the verse. A wrong note resets only the signal. Read it again here or in the journal.'],[
       ['Solve the signal',()=>{f.guided=false;finish('Light the lamps · J for the verse')}],
       ['Guide me',()=>{f.guided=true;finish('Follow the compass to each lamp')}]])
     const ok=lightSignal(f,i)
     fx.emit(posts[i+1].sign.getWorldPosition(new T.Vector3()),ok?0xffd467:0x87ceff,1.5,12)
     arrange();persist();sound(ok?'take':'roll')
     hud.toast(!ok?'The lamps go dark · Try again':f.stage==='crew'?'The drowned crew rises':signs[i]+' · '+f.key+' / '+signal(f).length)
   }else if(f.stage==='story'){
     return talk('Nera · '+d.region,d.name,[f.run?d.echo:d.memory],[['Recover memory · 2 meals + 1 ward',()=>{
       if(!recover(save))return
       arrange();skills.award(d.skill,120)
       finish(f.stage==='return'?(f.run?'Report to Ivo':'Take Nera’s spoon to Ivo'):'Next crossing · '+landing(f).region)
     }]])
   }
 }
 // Only instantiate a wave on approach. Reuse its skinned models across voyages.
 async function summon(f,d,captain,slot){
   const id=captain?d.captain:d.crew,h=captain?4.15:2.25,key=id+slot
   let e=pool.get(key)
   if(!e){
     const o=await createMonster(id,h,load),ring=realm.enemies[0].ring.clone()
     ring.visible=false;scene.add(o,ring)
     e={id,h,o,ring,pos:o.position,ferry:true,seal:0,boss:0,captain,slot}
     pool.set(key,e);realm.enemies.push(e)
   }
   const x=d.x+(captain?0:[-5,5,0][slot]),z=d.z+(captain?-4:slot===2?-5:2)
   const hp=Math.round((captain?300+f.leg*65:88+f.leg*14)*(1+Math.min(5,f.run)*.18))
   Object.assign(e,{name:captain?d.foe:'Drowned crew',leg:f.leg,voyage:f.run,x,z,hp,max:hp,
     phase:1,turn:0,dead:0,wind:0,cd:1.2+slot*.37,angry:5,stunned:0,flash:0,rush:null})
   e.pos.set(x,height(x,z),z);e.o.visible=true
   fx.emit(e.pos,0x80ffe4,h,18)
 }
 function kill(e){
   e.dead=Infinity
   if(!defeat(save.ferry,e))return
   delay=save.ferry.stage==='captain'?1.5:0;arrange();persist()
   if(e.captain)hud.toast('The lamp speaks · Return to the center')
 }
 function update(dt,t){
   if(!open)return
   const f=save.ferry,d=landing(f),gap=Math.hypot(p.x-d.x,p.z-d.z)
   root.visible=gap<85
   if(!root.visible)return
   for(const {sign,site,rim,halo} of posts){
     const lit=f.stage==='story'||f.stage==='signal'&&f.guided&&signal(f)[f.key]===site.slot
     rim.material.color.setHex(lit?0x67ffec:0xffcd65)
     halo.material.color.copy(rim.material.color)
     sign.position.y=2.17+(preferences.motion?0:.1*Math.sin(2.3*t+site.slot))
     sign.rotation.y=Math.atan2(p.x-site.x,p.z-site.z)
     halo.material.opacity=lit?.8:.37
   }
   if(gap>32||!['crew','captain'].includes(f.stage))return
   const key=[f.run,f.leg,f.stage].join('/')
   if(spawned===key||(delay-=dt)>0)return
   spawned=key
   if(f.stage==='captain'){hud.toast(d.foe+' · Watch the ground');summon(f,d,true,0)}
   else for(let i=0;i<crewSize(f);i++)if(!(f.down&1<<i))summon(f,d,false,i)
 }
 return {guide,interact,update,kill}
}
