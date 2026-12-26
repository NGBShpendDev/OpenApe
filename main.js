import {handheld} from './device.js'
import {bindPlayer,pad,haptics} from './controller-ui.js'
import {glyph} from './glyphs.js'
import {nextTarget,flick} from './targeting.js'
import {createThreats} from './threats.js'
import {wingmate} from './duo-flight.js'
import {wardWeather} from './undertow.js'
import {migrateMap} from './outlands.js'
import {surfaceLimit,weights} from './biomes.js'
import {createRunners} from './reed-runners.js'
import {choirActors} from './choir-actors.js'
import {createChoir} from './choir.js'
import {createTrials} from './boss-trials.js'
import {major,breakGuard,pressure,dragonLink,canAmbush,forgetBattle,rally,guardedDamage} from './battlecraft.js'
import {fieldSound} from './foley.js'
import {queuePlan,projectXP,finishJob,describe,quality,strike,buildHint} from './construction.js'
import {createDesigner} from './castle-editor.js'
import {regions as rewardRegions} from './rewards.js'
import {mastered} from './paths.js'
import {workRewards} from './field-talents.js'
import {footfalls} from './footfalls.js'
import {tiers,homeCost as buildCost,complete,quote} from './homestead.js'
import {gather,trades as gatheringTools,have} from './settlement.js'
import {homeLife} from './home-life.js'
import {kodaCompany} from './koda.js'
import {stride,steer} from './stride.js'
import {footfall} from './gait.js'
import {chase,rollRate,giantClearance} from './follow.js'
import {elementOf} from './dragon-elements.js'
import {dragonImpact,burnTick} from './dragon-abilities.js'
import {chooseDragon} from './dragon-growth.js'
import {threshold as dragonThreshold} from './talents.js'
import {preferences,dialog,saveKey,pause,menuButtons} from './ui.js'
import {createAutoplay} from './autoplay.js'
import {spells,damageFor,reaction,markDuration,starfall,hasStarfall,chainWindow,cooldown,manaCost,onSpellHit} from './magic.js'
import {createSpellFx} from './spellfx.js'
import {sound,toggleAudio,impactSound} from './foley.js'
import {createHud} from "./hud.js"
import * as T from 'three'
import {atmosphere,load,effects,glow} from './scene.js'
import {forecast,clockLabel,readTime} from './calendar.js'
import {weatherSound} from './foley.js'
import {createMusic} from './music.js'
import {createChallenge} from './challenge.js'
import {transact} from './wallet.js'
import {createEndless} from './endless.js'
import {createRaces} from './sky-races.js'
import {claim,masteryOf,openFeats,titleOf} from './feats.js'
import {groundContact} from './ground-contact.js'
import {createWorld,height} from './world.js'
import {createHero} from './hero.js'
import {castDuration,releaseTime} from './hero-motion.js'
import {createWilds} from './wilds.js'
import {shelf,driftAt,pierFloor} from './wilds/regions.js'
import {cameraBlocked,createTraversal,repel} from './parkour.js'
import {warmRealm,furnish,beasts,floor} from './realm.js'
import {createSchools,tint as styleTint} from './styles.js'
import {createStyleFx} from './stylefx.js'
import {createReactions,strikeProfile} from './reactions.js'
import {createArts} from './branch-arts.js'
import {applyMix} from './duel-kit.js'
import {createTraining} from './tidecourt.js'
import {createFighting} from './fighting.js'
import {createStyleHud} from './styles-ui.js'
import {createSkills} from './skills.js'
import {createGrowth} from './ascension.js'
import {createLoot} from './loot.js'
import {gearCatalog} from './equipment.js'
import {trigger} from './tide.js'
import {createFlight} from './dragon-flight.js'
import {createDragon} from './dragon.js'
import {animateMount} from './mounts.js'
import {tradeEffects} from './handwork.js'
import {timingBand,timedTap} from './crossing.js'
import {radius as mapRadius} from './biomes.js'
import {createLens} from './lens.js'
import {createChronicle} from './chronicle.js'
import {createCourt} from './court.js'
import {createSaga} from './saga.js'
import {changePhase,recover,interrupt,resetEncounter,createCrowd} from './encounters.js'
import {createCombat,phaseOf,ranged} from './combat.js'
import {visibleInVault} from './depths.js'
import {createEcology,dungeonMob,dungeonLeash,refuge} from './ecology.js'
import {createWildlife} from './wildlife.js'
import {completeTask,tradeXP} from './fieldwork.js'
import {crownHunts} from './frontier.js'
const $=id=>document.getElementById(id)
const v=(...a)=>new T.Vector3(...a)
export async function start(slot,stage,autoplay=false,element,trial=false,room=null){
 // Use the temporary adventure path for online play. No solo storage or cutscenes.
 if(room)trial=true
 const key=autoplay||trial?null:saveKey(slot)
 const save={seals:0,house:0,tamed:[],logs:0,pearls:0,herbs:0,meals:0,fish:0,kills:0,crowned:false,ward:0,ridden:0,hunt:0,bosses:0}
 const bounties=crownHunts.map(row=>row[0])
 let first=true,storage=true
 try{
  const previous=key&&localStorage.getItem(key)
  first=!previous
  if(previous){
   const data=JSON.parse(previous)
   if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Invalid save')
   Object.assign(save,data)
   try{localStorage.setItem(key+'.previous',previous)}catch{/* Keep the live slot writable even if storage is full. */}
  }
 }catch{storage=false}
 migrateMap(save)
 let rewards
 function persist(){
  rewards?.progress()
  if(autoplay||trial)return true
  if(!storage)return false
  try{save.savedAt=Date.now();localStorage.setItem(key,JSON.stringify(save));return true}
  catch{$('toast').textContent='Local save unavailable';return false}
 }
 if(element)chooseDragon(save,element)
 if(trial){
   if(room){
     save.selected=3
     save.spawn=[room.id?1.5:-1.5,12]
     save.dragonManual=true
     save.choir={seed:673,marks:0}
   }
   save.dragon={element,hatched:true,bond:100}
   save.skills={dragon:{xp:dragonThreshold(12),learned:[]}}
 }
 const starter=elementOf(save.dragon)
 const skills=createSkills(save,persist)
 const {equipment}=skills
 rewards=equipment.rewards
 if(['localhost','127.0.0.1'].includes(location.hostname)&&new URLSearchParams(location.search).get('devInventory')==='1'){
   window.grantItem=(id,n=1)=>{
     if(!Object.hasOwn(equipment.inventory.items,id)||!Number.isSafeInteger(n)||n<1||n>999)return false
     if(gearCatalog[id]){
       for(let j=0;j<n;j++){equipment.pending.push(id);equipment.collect(id)}
     }else equipment.inventory.reserve(id,equipment.inventory.add(id,n))
     persist()
     return true
   }
 }
 await stage('Lighting the mire',20)
 const {scene,camera,renderer,draw,prepare,warm,lightHatch,weather}=atmosphere($('view'),height)
 save.worldTime=readTime(save.worldTime)
 const almanac=$('almanac')
 await stage('Shaping the landscape',38)
 const [kodaActor,cargo,hero,world,forms,drake,breath,crests,kit,ornaments,shapes,dialModel,echo,concordModel,runnerModel,impactChip,comboForms,flowForms,insignia,pairKit,choirKit,grove]=await Promise.all([load('koda/7623'),load('koda/cargo'),createHero(load,save.gear,equipment.owned,equipment.look),createWorld(scene,load),load('combat-forms'),load(starter.model),load('dragon/starters/breath'),load('boss-forms'),load('crossing'),load('finishers'),load('strike-shapes'),load('chronicle/dial'),load('dragon/echo'),load('dragon/concord'),load('fieldcraft/runner'),load('contact-spark'),load('combo-forms'),load('strike-flow'),load('branch-insignia'),load('paired-arts'),load('resonance/choir'),load('hero/grove'),warmRealm()])
 await stage('Gathering the realm',65)
 const realm=await furnish(scene,world,save),fx=effects(scene)
 const combat=createCombat(scene,fx,crests,()=>preferences.motion)
 const crowd=createCrowd()
 const choirCast=choirActors(choirKit,scene,realm.enemies,save,floor)
 const ecology=createEcology(realm.enemies,world,floor)
 const wildlife=await createWildlife(scene,load,floor,fx,ecology.blocked)
 const spellFx=createSpellFx(scene,camera,hero,fx,breath,()=>preferences.motion)
 const models=new Map(realm.enemies.map(e=>[e.id,e.o]))
 prepare([hero.root,drake,fx.sample,...combat.samples,...spellFx.samples(),...models.values(),
   scene.getObjectByName('Elemental impacts'),
   scene.getObjectByName('Mudtopia landscape'),scene.children.find(o=>o.userData.village)])
 await stage('Preparing the first view',90)
 let fallingStar=null,impactTime=0,buffered=null
 const {enemies,sites,mounts}=realm
 const spawn=()=>Array.isArray(save.spawn)&&save.spawn.length===2&&save.spawn.every(Number.isFinite)&&Math.hypot(...save.spawn)<=mapRadius?save.spawn:[0,12]
 const [sx,sz]=spawn(),p=v(sx,floor(sx,sz),sz)
 scene.add(hero.root);hero.root.rotation.y=Math.PI
 $('actions').innerHTML=menuButtons()
 const book=createSchools(save,skills,persist)
 const hud=createHud(save,skills,p,handle,(gear,changed)=>{
   if(changed==='look'){
     if(!equipment.setLook(gear.look))return false
     hero.equip(save.gear,equipment.owned,equipment.look)
     persist()
     return true
   }
   if(changed==='pair'){
     if(!equipment.wearPair(gear))return false
     changed='weapon'
   }else if(!equipment.equip(changed,gear[changed]))return false
   hero.equip(save.gear,equipment.owned,equipment.look)
   hp=Math.min(hp,maxHp())
   persist()
   if(!preferences.motion){
     const at=changed==='weapon'?hero.tip.getWorldPosition(v()):hero.root.position.clone()
     fx.emit(at,gearCatalog[save.gear[changed]]?.color??0xffdf91,.8,8)
   }
 },book,enemies,sites,persist)
 const growth=createGrowth(save,skills,book,scene,hero.root,handle)
 const wild=createWilds({save,p,scene,world,sites,height,hud,fx,persist,sound,model:grove})
 const swim=wild.water
 const drops=createLoot(scene,p,equipment,fx,hud,persist,handle,floor,()=>wild.gesture('treasure'))
 const {min,max,abs,cos,sin,atan2,hypot,PI}=Math
 const clamp=T.MathUtils.clamp,damp=T.MathUtils.damp
 const dist=a=>hypot(p.x-a.x,p.z-a.z)
 const vital=i=>skills.has('vitality',i)
 const maxHp=()=>100*skills.power('vitality')
 const velocity=v(),keys=new Set(),missiles=[],cool=spells.map(()=>0)
 const held=k=>Number(keys.has(k)||pad.keys.has(k))
 const forwardInput=()=>held('KeyW')-held('KeyS')||pad.z
 const sideInput=()=>held('KeyD')-held('KeyA')||pad.x
 const aim=v(0,0,-1),dash=v(),look=v(),cameraGoal=v()
 let t=0,last=0,yaw=0,pitch=(room||sx===0&&sz===12)?.124:.035,zoom=handheld&&innerHeight>innerWidth?7.4:5.6,drag=null,work=null,ride=-1,alt=0,dy=0
 let hp=maxHp(),mana=100,stamina=100,dodge=0,cast=0,hurt=0,quiet=0,near=null
 let hudDue=0,step=0,falling=false,wardReady=0,boundary=0,stagger=0,ceremony=0
 let locked=null,parry=0,parryReady=0,lastSpell=0,spellTicket=null,combo=0,comboEnd=0,frostUntil=0,queued=null
 let failedAt=0,lockWeight=0,iframe=0
 const footing=(x,z)=>Math.max(floor(x,z),shelf(x,z,p.y),pierFloor(x,z))
 const traversal=createTraversal((x,z)=>realm.estate.keep.above?realm.estate.keep.height():swim.active?swim.floor(height(x,z),floor(x,z)):footing(x,z))
 const scatterStep=footfalls(scene)
 const footprints=groundContact(scene,hero,traversal.surface,sites,enemies)
 const steps=stride()
 const stepCost=()=>save.koda.read>=4?8:15
 const windReady=()=>save.koda.read&&stamina>=stepCost()&&!keep.above
 let jumpPressed=false
 const streak={hits:0,total:0,until:0}
 const inDanger=e=>combat.threatened(e,p)||!!e.attack.rush&&dist(e.pos)<14
 const reactions=createReactions(scene,combat,p,()=>preferences.motion,(strength,weight,heavy)=>{
   impactSound(weight,heavy);haptics.hit(heavy?max(.8,weight):weight)
   impactTime=max(strength,impactTime);quiet=5
 },impactChip.getObjectByName('Cinder').geometry)
 insignia.add(pairKit)
 const visual=createStyleFx(scene,hero,p,fx,combat,forms,ornaments,shapes,()=>preferences.motion,spellFx.impacts,comboForms,flowForms,insignia)
 const fighting=createFighting({
   save,book,p,aim,enemies,combat,spellFx,hit,fail,persist,blocked,target:enemyTarget,
   visual,onFinisher:id=>dragon.link(id),
   arts:createArts(save,skills,book,persist),
   fieldReward:id=>id==='dragon'?dragon.train(15):skills.award(id,15),
   artBuff(tag){
     if(tag==='shell')iceShell=max(iceShell,t+4)
     if(tag==='cleanse'){frostUntil=0;iframe=max(iframe,1)}
     if(tag==='mend')dragon.life.heal(32)
     if(tag==='nightfall')dragon.life.heal(12)
     if(tag==='bond')dragon.focus()
   },
   onEcho(id,move,at){
     hit(at,move.name,'#fff1bf',2.7)
     if(preferences.motion)return
     const tint=move.color??styleTint(id),color=new T.Color(tint)
     fx.seal(at,color,move.radius*1.6)
     if(move.empowered)fx.seal(at,0xffe5a0,move.radius)
     if(id==='sky'){
       for(let j=-1;j<=1;j++)combat.lightning(at.clone().add(v(j*2,6,0)),at.clone().add(v(j,0,0)),tint)
     }else if(id==='magic'){
       spellFx.land(at)
     }else if(id==='warden'){
       fx.seal(p,color,2.3,null,pos=>{pos.copy(p);pos.y+=.22})
       fx.emit(p,tint,1.3,10)
     }else spellFx.impacts.burst(id==='staff'?'dust':'ice',at,move.radius,move.empowered)
     fx.flash(at,tint,2.1)
   },
   read:()=>({guard:!!held('KeyX')&&!swim.active,side:Math.round(sideInput()),back:forwardInput()<-.4,casting:!!queued,busy:!!work||!!traversal.active||!!wild.grip.active,ride:ride>=0,air:falling,
     health:hp/maxHp(),dragonReady:save.dragon.hatched&&!dragon.life.resting,
     full:hp>=maxHp(),recovery:max(0,dodge*.46,(parry-.36)*.55,(cast-.56)*castDuration),mana,stamina}),
   spend:(k,n)=>{if(k==='mana')mana-=n;else stamina-=n},
   restore:(k,n)=>{
     if(k==='shell')iceShell=max(iceShell,t+n)
     else if(k==='mana')mana=min(100,mana+n)
     else if(k==='stamina')stamina=min(100,stamina+n)
     else{
       const heal=min(n,maxHp()-hp)
       hp+=heal
       if(heal>.5)hit(p,'+'+Math.round(heal),'#a1ffd5')
     }
   },
   strike:(e,amount,label,color,profile,school=save.style)=>damage(e,7,1,{school,amount:Math.round(amount*(1+equipment.stats.damage/100)),label,color,profile}),
   launch:up=>{traversal.launch(up);falling=true;dy=up},
   notify:msg=>hud.toast(msg),
   resetCast:()=>{buffered=null;combo=0;keys.delete('Digit1');hudDue=0}
 })
 skills.bindStyles(book,fighting)
 const styleHud=createStyleHud(save,book,fighting,handle)
 const dueling=()=>room?.online&&!!room.world?.pvp&&room.world.pvp.stage!=='invite'
 const raiding=()=>['vaults','stand'].some(k=>room?.world?.[k]&&room.world[k].phase!=='offer')
 function attack(i,manual=true){
   if(dueling()&&room.world.pvp.stage!=='fight')return
   if(ride===3&&i===0)return flight.fire(manual)
   if(save.style==='magic'&&i<5){
     if(manual)fighting.clearBuffer()
     spell(i,manual)
   }else{
     if(manual)buffered=null
     fighting.press(i,manual)
   }
 }
 const flightStart=scene.children.length
 const dragon=createDragon({compactFollower:!!room,heraldry:realm.heraldry,echo,concordModel,concordReward(type,n){
   if(type==='mana')mana=min(100,mana+n)
   if(type==='stamina')stamina=min(100,stamina+n)
   if(type==='guard')iceShell=max(iceShell,t+n)
   if(type==='dragon')dragon.life.heal(n)
 },impacts:spellFx.impacts,onRelease(variant,kind){
   if(variant===19&&kind==='ice')iceShell=max(iceShell,t+6)
   if(variant===19&&kind==='dark')mana=stamina=100
 },enemies,handle,model:drake,breath,scene,p,save,skills,heal:n=>{hp=min(maxHp(),hp+n)},hud,fx,persist,floor:footing,aim,blocked,damage,reduced:()=>preferences.motion})
 const flight=createFlight({dragon,aim,p,scene,camera,velocity,hero:hero.root,enemies,solids:world.solids,fx,hud,floor:footing,damage,blocked,handle,reduced:()=>preferences.motion})
 prepare(scene.children.slice(flightStart))
 let ridingDeck=-Infinity
 const sky=flight.state
 const follow=chase(),convergence=v()
 function teleport(x,z){
   p.underway?.close()
   buddy.cancel()
   court.reset()
   duels.stop();mire.stop();races.stop()
   realm.estate.keep.reset()
   chronicle.reset()
   follow.reset();convergence.set(0,0,0)
   flight.setMounted(false,t)
   if(t>0)dragon.recall()
   wild.reset();traversal.reset();steps.reset();jumpPressed=false;fighting.reset();reactions.reset();streak.hits=0
   ridingDeck=-Infinity
   p.set(x,max(floor(x,z),pierFloor(x,z)),z);velocity.set(0,0,0)
   alt=dy=dodge=parry=cast=ceremony=combo=frostUntil=0;falling=false;ride=-1
   work=near=queued=drag=null;keys.clear();lockWeight=0
   for(const m of missiles)m.shot.cancel()
   spellFx.clear();fallingStar=buffered=null;impactTime=0
   missiles.length=0
   crowd.reset()
   for(const e of enemies){
     resetEncounter(e);forgetBattle(e)
     e.burn=null
     if(e.attack)combat.cancel(e)
   }
   if(locked)locked.locked=false
   locked=null
   yaw=(room&&z===12)||x>surfaceLimit||driftAt(x,z)||(x===0&&z===12)?0:atan2(x,-z)
   hero.root.rotation.y=PI-yaw
 }
 const canTravel=()=>!duels.active&&!mire.active&&!races.active&&quiet<=0&&ride<0&&!work&&alt<1&&!falling&&!enemies.some(e=>!e.dead&&dist(e.pos)<18&&e.chasing)
 if(save.story?.heardLyra)save.story.heardSage=true
 const chronicle=createChronicle({save,fresh:first&&!trial&&!autoplay,model:dialModel,world,scene,realm,p,persist,hud,fx,floor,combat})
 const duels=createTrials({save,p,hud,ready:()=>canTravel()&&!keep.above&&!keep.moving&&p.x<surfaceLimit&&!director&&!trial&&save.chronicle.focus!=='race',
   travel:teleport,reset:resetEnemy,persist,prepare:e=>{
    hp=maxHp();mana=stamina=100;iframe=1;quiet=hurt=0
    if(e){yaw=0;lock(e)}
   }})
 const runners=createRunners({model:runnerModel,scene,ecology,p,floor,sites,save,hud,fx,persist})
 chronicle.trials=duels
 hud.route(chronicle.objective)
 for(const e of enemies)if(e.seal===4||e.boss===4)e.o.reduced=()=>preferences.motion
 const music=createMusic(preferences)
 const challenge=createChallenge(save,()=>!!room||duels.active)
 const openWorld=()=>!room&&!director&&canTravel()&&!keep.above&&!keep.moving&&p.x<surfaceLimit&&save.chronicle.focus!=='race'
 const refill=()=>{hp=maxHp();mana=stamina=100;cool.fill(0);iframe=1.5;quiet=hurt=0}
 const mire=createEndless({save,p,hud,fx,scene,load,enemies,hit,sound:kind=>fieldSound(kind),persist,travel:teleport,reset:resetEnemy,refresh:refill,
   ready:()=>openWorld()&&!trial,onEnd:award,
   heal(part,flat=0){hp=min(maxHp(),hp+maxHp()*part+flat)},mana(n){mana=min(100,mana+n)},cool(n){cool.forEach((c,i)=>cool[i]=max(0,c-n))},
   shock(e,amount){
     if(!preferences.motion)combat.lightning(p.clone().add(v(0,1.6,0)),e.pos.clone().add(v(0,e.h*.6,0)),0x83ffde)
     damage(e,8,1,{amount,burn:true,label:'Storm Bell',color:'#9efaff'})
   }})
 const races=createRaces({save,p,hud,fx,scene,load,sound,persist,ready:openWorld,grown:()=>dragon.grown,riding:()=>ride===3,onEnd:award,
   ground:(x,z)=>height(x,z),altitude:()=>max(0,footing(p.x,p.z))+alt,
   launch(x,z,y,face){
     teleport(x,z);refill();rideOn(3)
     alt=sky.alt=max(8,y-max(0,footing(x,z)));p.y=footing(x,z)+alt;sky.air=1
     yaw=face;pitch=.12;hero.root.rotation.y=PI-yaw
   }})
 function award(){
   if(trial||autoplay)return
   const now=claim(save)
   if(!now.length)return
   persist();sound('take')
   hud.toast((now.length===1?'Feat · '+now[0].name:now.length+' feats earned')+' · +'+now.reduce((n,f)=>n+f.prize,0)+' Mudmarks · Pause → Feats & titles',5000)
 }
 let awardDue=8
 const extras={mire,races,feats:back=>openFeats(save,dialog,persist,back),title:()=>titleOf(save)}
 const mood={w:[0,0,0,0]}
 function listen(dt){
   let danger=0
   if(dueling())danger=2
   else if(raiding())danger=1
   else for(const e of enemies)if(!e.dead&&e.o.visible&&(e.chasing||e.attack)&&dist(e.pos)<40)danger=max(danger,major(e)?2:1)
   const {night=0,rain=0,underground=false}=scene.userData
   mood.w=weights(p.x,p.z)
   Object.assign(mood,{danger,night,rain,underground:!!underground||p.x>surfaceLimit,water:swim.active,coast:hypot(p.x,p.z)>412&&hypot(p.x,p.z)<794,talking:!!director})
   if(races.active)mood.danger=max(1,mood.danger)
   if(mire.active)Object.assign(mood,{underground:false,w:[0,0,0,1]})
   music.update(dt,mood)
 }
 const court=await createCourt({scene,combat,camera,hero,world,realm,dragon,draw,clock:()=>t,save,sites,p,floor,persist,clear(){
   keys.clear();drag=buffered=null;jumpPressed=false;fighting.clearBuffer()
 }})
 const company=kodaCompany({actor:kodaActor,cargo,scene,sites,world,floor,p,save,fx,
   hit,hud,persist,enemies,blocked,sight:ecology.sight,beam:combat.lightning,sound,
   reduced:()=>preferences.motion,quiet:()=>canTravel()&&!work&&velocity.length()<.45,
   allowed:()=>ride<0&&!keep.above&&!keep.moving&&!director&&!trial&&!duels.active,
   health:()=>hp/maxHp(),heal:n=>{
     const value=Math.min(n,maxHp()-hp)
     if(value>0){hp+=value;hit(p,'Koda +'+Math.round(value)+' HP','#8cffc0')}
   },
   deal:(enemy,amount,label,color)=>damage(enemy,8,1,{koda:true,amount,label,color})
 })
 const buddy=company.actions
 if(save.spawn)teleport(sx,sz)
 if(room)zoom=6.3
 let interceptAt=0
 const saga=createSaga({dragon,floor,prepare,buddy,kodaSite:company.site,bearing:()=>yaw,renderer,court,chronicle,kit,fx,scene,save,p,world,realm,skills,persist,hud,hero,camera,canTravel,teleport})
 const lens=createLens(camera,$('view'),drawPhoto,floor)
 function photo(){
   if(muted()||director)return
   keys.clear();drag=null;lens.open(look)
 }
 const choir=createChoir({actors:choirCast,p,scene,save,sites,floor,hud,saga,persist,clock:()=>t,hit,fx,teleport,combat,ecology,camera,world,
   clear:e=>{choir.reset(e);reactions.clear(e)},ready:()=>canTravel()&&!director&&!trial&&!autoplay&&!keep.above&&!keep.moving,
   reduced:()=>preferences.motion,heal:n=>hp=min(maxHp(),hp+n),restoreMana:n=>mana=min(100,mana+n),
   injure:n=>{
     if(iframe>0||dodge>0||falling&&p.y>2.42)return
     hp-=n;hurt=.42;quiet=4;iframe=.6;haptics.hurt(n);hit(p,'Spikes · −'+n,'#ff9685')
     if(hp<=0){teleport(...spawn());hp=maxHp();mana=stamina=100;iframe=2;hud.reveal('The chimes fall silent')}
   }})
 const training=createTraining({bonus:()=>1+equipment.stats.damage/100,save,p,scene,camera,hero,visual,fx,combat,load,persist,reduced:()=>preferences.motion,
   allowed:()=>canTravel()&&!fighting.action&&!cast&&!dodge&&!parry&&!director&&!trial&&!keep.moving&&!traversal.active,
   release(){keys.clear();jumpPressed=false;drag=buffered=null;fighting.clearBuffer()}})
 fighting.openBook=training.book
 const muted=()=>training.open||court.active||lens.active||$('system').open||$('panel').open||skills.open||saga.open
 // Keep impact labels anchored in the world while the player turns.
 const hits=[],screen=v(),placed=[]
 const threats=createThreats(camera,$('overlay'))
 function hit(at,text,color='#ffeac0',height=1.6){
   const badge=document.createElement('span')
   badge.textContent=text
   badge.style.cssText='position:absolute;font:700 18px Inter;white-space:nowrap;text-shadow:0 1px 4px #071010,0 2px 10px #071010;color:'+color
   $('overlay').append(badge)
   const pos=at.clone();pos.y+=height
   hits.push({badge,pos,age:0,player:at===p,wide:String(text).length*9.4+14})
 }
 function floatHits(dt){
   if(!hits.length)return
   camera.updateMatrixWorld()
   placed.length=0
   for(let i=hits.length-1;i>=0;i--){
     const a=hits[i],el=a.badge
     a.age+=dt
     if(a.age>=.9){el.remove();hits.splice(i,1);continue}
     screen.copy(a.pos).project(camera)
     el.hidden=Math.abs(screen.z)>1
     // Reserve space above the fight for the boss bar and attack warning.
     // New hits stay anchored and push older labels down into their own rows.
     a.x=(screen.x+1)*innerWidth*.5+(a.player?-42:88)
     a.y=max(innerHeight*.17+111,(1-screen.y)*innerHeight*.5-47*Math.sqrt(a.age))
     // Check the rows again after every move so a long name never lands on
     // another label. Drop what would trail far below a busy fight.
     let rows=0
     for(let j=0;j<placed.length&&!el.hidden;j++){
       const newer=placed[j]
       if(abs(newer.x-a.x)<(newer.wide+a.wide)*.5&&abs(newer.y-a.y)<24.5){
         a.y=newer.y+25;j=-1
         if(++rows>5)el.hidden=true
       }
     }
     if(!el.hidden)placed.push(a)
     const pop=1+.22*max(0,1-a.age*8)
     el.style.transform='translate(-50%,-50%) translate('+a.x+'px,'+a.y+'px) scale('+pop+')'
     el.style.opacity=clamp((.9-a.age)*3,0,1)
   }
 }
 function gain(skill,n,msg,silent=false){
   const before=save.skills[skill].xp
   skills.award(skill,n)
   if(!silent&&msg)hud.toast(msg)
   if(save.skills[skill].xp===before)persist()
 }
 const home=sites.find(s=>s.type==='construction'),estate=realm.estate
 const keep=estate.keep
 const homeCost=()=>buildCost(save.house,skills.has('construction'))
 const local=()=>ride<0&&!work&&!falling&&!dodge&&dist(home)<5&&p.z<34
 const designer=createDesigner({scene,camera,estate,save,p,hud,skills,persist,hero,dragon,clear(){keys.clear();drag=buffered=null;jumpPressed=false}})
 const canDecorate=()=>save.house>0&&!work&&!falling&&!dodge&&ride<0&&!director&&!keep.tower&&!keep.moving&&!estate.busy&&abs(p.x)<20&&p.z>=27&&p.z<56
 function decorate(){
   if(canDecorate())designer.open()
   else if(keep.tower)hud.toast('Ride down to the yard to decorate')
   else hud.toast('Stand on your plot on foot after building a cottage')
 }
 const life=homeLife({decorate,canDecorate,save,p,hud,skills,estate,dragon,rest,rideOn,persist,gain,homeCost,local,
    clear(){keys.clear();drag=buffered=null},begin(item,job,batch){if(local()||job&&!work&&ride<0&&keep.station(p)?.key==='Joiner')action(home,item,job,batch)},sound,fx})
 hud.setTradeGoods(life.market)
 const tameCost=b=>max(1,b.cost-Number(skills.has('taming'))-Number(skills.has('taming',8)))
 function siteLabel(s){
   if(!s)return ''
   if(s.type==='estate'){
     const seconds=life.remaining(s.key)
     return s.label+(seconds>0&&s.key!=='Arcade'?' · '+seconds+'s':'')
   }
   if(s===home)return ['Build cottage','Build stone hall','Build crown keep','Craft ward'][save.house]+' · '+homeCost()+(homeCost()===1?' log':' logs')+'   <kbd>⇧ H</kbd> Plans'+(save.house?'    <kbd>G</kbd>Rest':'')
   if(s.beast)return s.label+' · '+tameCost(s.beast)+' '+s.beast.food
   if(s.type==='throne'&&save.crowned)return 'Rest on the throne'
   if(s.type==='cooking')return 'Cook a meal · 1 fish'
   return s.label
 }
 function rest(){
   if(quiet>0)return hud.toast('Leave combat to rest')
   hp=maxHp();mana=stamina=100;fx.emit(p,0xffe88a,2)
   hud.toast('Rested · health, mana and stamina restored')
 }
 function rideOn(i){
   if(dueling()||raiding())return
   if(i>=0&&estate.interior(p))return hud.toast('Step outside to mount')
   if(mire.active)return hud.toast('The ring must be held on foot')
   if(races.active)return races.stop(),hud.toast('Race ended')
   if(p.x>surfaceLimit)return hud.toast('Companions wait above ground')
   if(wild.grip.active||traversal.active||traversal.supported)return hud.toast('Return to the ground to mount')
   if(ride===i)i=-1
   if(ride>=0&&alt>1){hud.toast(document.body.classList.contains('usingPad')?glyph('Hold ○ to descend before dismounting'):'Descend with C before dismounting');return}
   if(i===3&&!dragon.grown)return hud.toast('Bond '+Math.floor(save.dragon.bond)+' / 100 · Explore, pet or feed '+starter.name+' to ride')
   if(i>=0&&i!==3&&!save.tamed.includes(i)){hud.toast('Find a wild mount and feed it with E');return}
   wild.reset();traversal.reset();steps.reset();jumpPressed=false
   if(ride===3||i===3){lock(null);flight.setMounted(i===3,t);dodge=0;buffered=null}
   ridingDeck=shelf(p.x,p.z,p.y)
   work=null;ride=i;alt=0;dy=0;falling=false
   if(i>=0){save.selected=i;persist();const controller=document.body.classList.contains('usingPad')
     const tip=controller?glyph(i>=2?'✕ rise · ○ descend':'△ dismount'):(i>=2?'Space to rise, C to descend':'R to dismount')
     hud.toast((i===3?starter.name:beasts[i].name)+'   ·   '+tip)}
   else hud.toast('Dismounted')
   fx.emit(p,0x5fffd2,2.6)
 }
 // A single reusable line carries magic from the animated staff to the site.
 const colors={fishing:0x91ebff,cooking:0xffae51,woodcutting:0xffcf81,foraging:0x83ffab,construction:0xffd467,taming:0xd8adff}
 const path=new T.BufferAttribute(new Float32Array(33*3),3)
 const line=new T.Line(new T.BufferGeometry().setAttribute('position',path),new T.LineBasicMaterial({transparent:true,opacity:.79,depthWrite:false}))
 const lure=glow(0xffffff,1.3),tip=v(),bead=v()
 line.frustumCulled=false
 scene.add(line,lure)
 function workTarget(s){
   if(s.tree){
     const r=Math.max(.001,Math.hypot(s.x-p.x,s.z-p.z))
     return v(s.x+.83*(p.x-s.x)/r,height(s.x,s.z)+1.34,s.z+.83*(p.z-s.z)/r)
   }
   if(s.type==='fishing'){
     // Look for open water in front of the player, including off the skiff.
     for(const r of [3.5,2.5,5,1.5,6]){
       for(let j=0;j<24;j++){
         const a=yaw+Math.ceil(j/2)*(j%2?-1:1)*PI/12
         const x=p.x+r*sin(a),z=p.z-r*cos(a)
         if(height(x,z)<-.02)return v(x,.08,z)
       }
     }
   }
   return v(s.x,max(.05,height(s.x,s.z))+(s.tree?1.35:s.beast?1.1:.65),s.z)
 }
 const trades=tradeEffects(scene,kit,p,fx)
 function workVfx(){
   trades(work,preferences.motion)
   if(work)$('prompt').style.setProperty('--cursor',(work.tapped??work.age/work.duration)*100+'%')
   line.visible=lure.visible=!!work
   if(!work)return
   const {s,age,duration,target}=work,fishing=s.type==='fishing'
   const color=colors[s.type],u=age/duration
   hero.tip.getWorldPosition(tip)
   line.material.color.setHex(color);lure.material.color.setHex(color)
   const length=min(1,u*5,(1-u)*6)
   for(let j=0;j<=32;j++){
     const q=length*j/32
     bead.lerpVectors(tip,target,q)
     bead.y+=sin(q*PI)*(fishing?.45:.13)+q*.05*sin(8*t)
     if(!fishing)bead.x+=.09*sin(q*19-t*16)*sin(q*PI)
     path.setXYZ(j,bead.x,bead.y,bead.z)
   }
   path.needsUpdate=true
   lure.position.copy(bead)
   lure.scale.setScalar(.85+.2*sin(12*t))
   if(age>=work.pulse){
     work.pulse=age+.55
     fx.emit(target,color,fishing?.8:.48,3)
   }
 }
 function action(s,project=null,job=null,batch=false){
   if(dueling()||duo?.vaultAction(s))return
   if(s.type==='choir'){keys.clear();drag=null;return s.use()}
   if(s===keep.near(p)&&s.key==='Lift')return keep.travel(()=>{keys.clear();drag=buffered=null},()=>{velocity.set(0,0,0);wild.reset();traversal.reset();steps.reset();jumpPressed=false},sound)
   if(s.type==='estate'){if(!s.disabled&&s.key!=='Lift'){wild.gesture('object');life.interact(s.key,s.field)};return}
   if(project&&quote(save,project,skills.has('construction')).reason)return
   const k=s.type,bag=save
   if(k==='merchant'){keys.clear();drag=null;return hud.open('Market',s.region)}
   if(k==='runner')return runners.catchRunner(s)
   if(k==='dial'){keys.clear();drag=null;return chronicle.align(s.i)}
   if(k==='court')return court.open()
   if(k==='story'){
     if(s.kind==='archive'||s.kind==='treasure')wild.gesture(s.kind)
     keys.clear();drag=null
     if(s.kind==='guide')chronicle.credit(1)
     if(s.kind==='keeper'&&!(save.story.met&1<<s.number)&&!/^(trail|tide|leaf|friend):/.test(save.chronicle.focus))chronicle.clear()
     return saga.interact(s)
   }
   if(k==='throne'){
    if(save.crowned)return rest()
    if(save.seals!==7)return hud.toast('Defeat both guardians and Razz first')
    save.crowned=true;ceremony=t+3.8;persist();fx.emit(p,0xffdf63,7,72);hud.reveal('King Ape of Mudtopia')
    hud.toast('The Mudwater Crown is yours · Royal regalia unlocked at Cypress Rise')
    return
   }
   const i=beasts.indexOf(s.beast)
   const specialty=Number(skills.has(k))
   const need=k==='construction'?homeCost():k==='taming'?tameCost(s.beast):1
   const ingredient=project||job?null:k==='construction'?'logs':k==='cooking'?'fish':s.beast?.food
   if(ingredient&&bag[ingredient]<need)return hud.toast('Need '+(need-bag[ingredient])+' more '+ingredient+' · '+({logs:'Cut cypresses nearby',fish:'Fish beside the skiff',herbs:'Gather glowing mushrooms',meals:'Cook fish at a campfire'})[ingredient])
   const duration={fishing:2.4,woodcutting:1.7,foraging:.9,cooking:1.5,construction:3.2,taming:1.7}[k]/skills.speed(k)/(k==='construction'?skills.power(k):1)
   const base=job?.xp??(k==='construction'?projectXP(save,project):k==='taming'?75:30)
   const jobSite=job&&keep.station(p)
   work={s,project,job,batch,marks:k==='construction'?[]:null,duration,age:0,target:workTarget(jobSite||s),pulse:duration*.22,finish(){
    if(ingredient&&bag[ingredient]<need)return hud.toast('Taming interrupted · Prepare more food')
    if(ingredient)bag[ingredient]-=need
    let msg
    if(k==='construction'){
      if(job){
        if(!finishJob(save,job))return hud.toast('Workshop interrupted · Check your supplies')
        msg=job.name+' · '+(describe(job.gains)||'Upgraded')
      }else if(project){
        if(!complete(save,project,skills.has('construction')))return hud.toast('Project interrupted · Check your materials')
        save.construction.queue=save.construction.queue.filter(id=>id!==project.id)
        realm.build();msg=project.name+' complete · Cypress Rise'
      }else if(save.house===3){save.ward+=skills.has('construction',8)?2:1;msg='Camp ward ready · '+save.ward+' stored'}
      else {
        save.house++;realm.build()
        msg=tiers[save.house]+' built · Shift H for house plans'
      }
    }else if(s.vein){
      msg=gather(save,'mining',s,this.perfect,skills.level(k))
      save.settlement.mined[s.vein]=save.worldTime+(s.rare?180:42)
      s.ready=t+(s.rare?180:42)
    }else if(k==='taming'){
      save.tamed.push(i);save.selected=i;msg='Befriended '+s.beast.name+' · R to ride'
    }else{
      const res={woodcutting:'logs',foraging:'herbs',fishing:'fish',cooking:'meals'}[k]
      const count=(k==='cooking'?1:skills.power(k)*(k==='fishing'?1:2))+specialty+Number(skills.has(k,8))
      const amount=Math.floor(count+Math.random())+Number(!!gatheringTools[k]&&!!have(save,gatheringTools[k][0]))
      const left=equipment.inventory.add(res,amount)
      if(left)rewards.spawn('ground',[{id:res,quantity:left}],p)
      msg='+'+(amount-left)+' '+res+(left?' · '+left+' on ground · Shift U':'')
      if(gatheringTools[k])msg+=' · '+gather(save,k,s,this.perfect,skills.level(k))
      if(s.bush||s.tree)s.ready=t+14
    }
    const extra=workRewards(k,i=>skills.has(k,i),this.perfect,skills.level(k))
    if(this.marks){
      const score=quality(save.construction,this.marks)
      extra.xp+=score.xp
      if(score.hits===3)msg+=' · Perfect ×'+save.construction.streak
    }
    stamina=min(100,stamina+extra.stamina);mana=min(100,mana+extra.mana)
    for(const [item,n] of Object.entries(extra.gains)){
      bag[item]=(bag[item]||0)+n
      msg+=' · +'+n+' '+(item==='pearls'?'river pearl'+(n>1?'s':''):item)
    }
    if(extra.xp)msg+=' · +'+extra.xp+' bonus XP'
    const bonus=completeTask(save,'trades')?tradeXP:0
    if(bonus)msg+=' · Fieldwork +'+bonus+' '+k+' XP'
    buddy.gather(k)
    saga.undertow.record('trade',k)
    fx.emit(p,0x9cffe0,1.6);gain(k,base+extra.xp+bonus,msg)
    if(k==='foraging')chronicle.credit(2)
    return true
   }}
 }
 function findSite(){
   if(keep.moving||swim.active||wild.grip.active)return null
   const elevator=keep.near(p)
   if(elevator)return elevator
   let best=null,d=Infinity,companion=null
   for(const s of sites){
     if(s.kind==='drift'&&abs(p.y-s.y)>4)continue
     if((s.storey||0)!==keep.level||s.disabled||s.vein&&save.settlement.mined[s.vein]>save.worldTime||s.ready>t||s.beast&&save.tamed.includes(beasts.indexOf(s.beast)))continue
     const gap=dist(s)
     if(s.actor?.activity==='In company'){if(gap<1.75)companion=s;continue}
     if(gap<d&&gap<(s.range??(s.beast?4:s.type==='construction'?5:s.type==='story'?3.6:2.75))){d=gap;best=s}
   }
   const station=keep.station(p)
   if(station&&dist(station)<d)best=station
   if(!keep.above&&!best&&height(p.x,p.z)<.12)best={type:'fishing',x:p.x,z:p.z,label:'Fish the shallows'}
   return best||companion
 }
 function enemyTarget(forHud=false){
   if(locked&&!locked.dead&&dist(locked.pos)<=32)return locked
   let best,score=Infinity
   for(const e of enemies){
     if(e.dead||(e.dungeon||e.instance)&&blocked(e))continue
     const d=dist(e.pos)
     if(forHud&&d>=13&&!e.chasing&&!(e.wind>0||e.angry>0))continue
     const facing=((e.pos.x-p.x)*aim.x+(e.pos.z-p.z)*aim.z)/max(.001,d)
     const s=d+15*(1-facing)-(forHud&&e.wind>0?15:0)
     if(d<=30&&(forHud||facing>.36||d<6)&&s<score){score=s;best=e}
   }
   return best
 }
 function lock(e){
   if(locked)locked.locked=false
   locked=e
   if(locked)locked.locked=true
 }
 function blocked(e){
   if(e.instance&&(!p.underway||p.underway.blocked(e)))return 'A gallery wall blocks the strike'
   if(e.dungeon&&!visibleInVault(e,p))return 'The stone wall blocks your aim'
   if(e.hall!=null&&e.guard===2&&(e.district!=null?save.marches:save.ports)[e.hall]?.lit!==3)return 'Awaken both seals to challenge the warden'
   if(e.hall==null&&e.dungeon&&e.guard===2&&save.depths[e.vault].lit!==3)return 'Awaken both shrines to unseal the vault'
   if(e.seal===4&&(save.seals&3)!==3)return 'Break both guardian seals to wound Razz'
   if(e.boss===4&&(!save.crowned||(save.bosses&7)!==7))return 'Razz is sealed · Claim the crown and three embers'
   return ''
 }
 function fail(msg){
   if(failedAt<=t){failedAt=t+1.3;hud.toast(msg)}
 }
 function spell(i,manual=true){
   if(work||traversal.active||wild.grip.active)return
   // Keep the last deliberate press near the end of recovery. Holding 1
   // should never steal the next cast from a manually queued finisher.
   const a=fighting.action
   const wait=max((cast-.56)*castDuration,dodge*.46,(parry-.36)*.55,cool[i],a?a.m.duration-a.age:0)
   // If a projectile can supply the last charge, let it land before
   // deciding whether Stormcall is empowered. Keep the wait bounded.
   const incoming=missiles.filter(s=>s.i!==4).length+Number(!!queued&&queued.i!==4)
   const charging=i===4&&combo<3&&combo+incoming>=3
   if(wait>0||charging&&(manual||buffered?.until>t+.06)){
     if(manual&&wait<=.26)buffered={i,until:t+(charging?.55:.32)}
     return
   }
   buffered=null
   if(alt>2)return fail('Descend with C to cast')
   const price=manaCost(skills,i)
   if(mana<price)return fail('Mana is recovering')
   const e=enemyTarget()
   if(i>=2&&!e)return fail('Face an enemy within 30 m')
   if(e&&blocked(e))return fail(blocked(e))
   lastSpell=i+1
   sound('cast',i);mana-=price;cast=1;cool[i]=cooldown(skills,i)
   spellTicket=fighting.beginSpell(i)
   queued={i,e,ticket:spellTicket,release:t+releaseTime,empowered:i===4&&combo===3}
   if(i===4)combo=0
 }
 function discharge({i,e,empowered,ticket}){
   const origin=hero.tip.getWorldPosition(v())
   const to=e?e.pos.clone():p.clone().addScaledVector(aim,28)
   to.y+=e?e.h*.53:.8
   const direction=to.clone().sub(origin).normalize()
   visual.castSpell(i,origin,direction,spells[i].color)
   fx.seal(origin,spells[i].color,i===1?2.1:1.3,direction)
   missiles.push({i,e,to,empowered,ticket,shot:spellFx.launch(i,origin,to)})
 }
 const attuned=new Map()
 let iceShell=0
 function empower(raw,i){
   if(i!==8&&raw>0&&chronicle.counter(t)){
     raw=Math.round(raw*1.5);hit(p,'Counter · +50%','#ffde82',2.6)
     if(!preferences.motion)fx.emit(p,0xfacd68,1,12)
   }
   if(i===8||!equipment.active.length||raw<=0)return raw
   for(const set of equipment.active){
     if(attuned.get(set.key)>t)continue
     const proc=trigger(set,raw,hp,maxHp())
     attuned.set(set.key,t+8)
     hp+=proc.heal
     raw+=proc.bonus
     stamina=min(100,stamina+proc.restore)
     mana=min(100,mana+proc.restore+(proc.mana||0))
     if(proc.shield)iceShell=t+proc.shield
     hit(p,set.power,'#'+set.color.toString(16).padStart(6,'0'),2.45)
     if(!preferences.motion){
       fx.seal(p,new T.Color(set.color),3.15)
       fx.emit(p,set.color,1.4,18)
     }
   }
   return raw
 }
 function damage(e,i,scale=1,styleHit){
   if(e.dead)return
   if(e.shared){
     if(!room.online)return fail('Reconnecting to the clubhouse')
     if(e.duoAttack)return e.duoAttack(i)
     if(hypot(p.x-e.x,p.z-e.z,alt)>26)return fail('Move within 26 m of the Bellguard')
     return room.attack(i)
   }
   if(blocked(e)){fail(blocked(e));return}
   const multiplier=reaction(e,i,t),shatter=multiplier===2,burst=multiplier>1
   const raw=styleHit?.koda||styleHit?.concord?styleHit.amount:i===8&&!styleHit.burn?dragon.empower(e,styleHit.amount,styleHit.variant):empower(styleHit?.amount??damageFor(skills,i,scale*multiplier),i)
   const ambush=i!==8&&canAmbush(e,p)&&ecology.sight(e.pos,p)
   const link=!styleHit?.koda&&dragonLink(e,t,i===8,styleHit?.burn)
   const bonus=i===8?1:e.brokenUntil>t?1.5:e.openUntil>t?1.25:ambush?1.4:1
   const imbue=styleHit?.profile?.element??['lightning','fire','dark','ice','lightning',null,'fire',null,dragon.kind][i]
   const impact=styleHit?.profile??{}
   const mix=!styleHit?.burn&&!styleHit?.koda&&applyMix(e,imbue,t,(key,n)=>{
     if(key==='shell')iceShell=max(iceShell,t+n)
     if(key==='hp')hp=min(maxHp(),hp+n)
     if(key==='mana')mana=min(100,mana+n)
     if(key==='stamina')stamina=min(100,stamina+n)
   },impact,styleHit?.school??save.style)
   if(mix&&!impact.mixed){
     hit(e.pos,mix.name,'#b9fff9',e.h+.58)
     if(!preferences.motion)fx.emit(e.pos,0x97ffe3,1.2,6)
   }
   const mult=mix&&!burst&&!impact.mixed?mix.mult:1
   const form=['bolt','fire','drain','hail','storm','parry','starfall','reversal','companion'][i]
   const profile=styleHit?.profile??strikeProfile(shatter?'shatter':form,burst||i===4&&scale>1)
   const match=choir.factor(e,i,t,profile,styleHit?.koda?null:starter.id,styleHit?.burn)
   const counter=i===5||i===8||styleHit?.burn?1:challenge.strike(t)
   if(counter>1){save.tally={...save.tally,counters:(save.tally?.counters||0)+1};hit(e.pos,'Counter · +40%','#fff0a8',e.h+.55);impactTime=max(impactTime,.07)}
   const amount=Math.round(guardedDamage(e,t,raw*match*mult)*bonus*counter*challenge.rules().dealt*mire.dealt()*(trial||duels.active||e.endless?1:1+masteryOf(save,e).bonus)*(link?1.35:1)*(e.trained&&e.district===3&&e.attack?1.18:1))
   if(ambush)hit(e.pos,'Ambush · +40%','#ffe499',e.h+.32)
   if(link){
     stamina=min(100,stamina+16);mana=min(100,mana+16)
     hit(p,'Twin strike · +35%','#99ffed',2.4);fieldSound('link')
     if(!preferences.motion)combat.lightning(dragon.root.position.clone().add(v(0,1.1,0)),e.pos.clone().add(v(0,e.h*.58,0)),0x68ffe1)
   }
   if(e.rally&&!styleHit?.burn){
     e.rally=null;e.stunned=t+.85;e.openUntil=t+1.1
     hit(e.pos,'Rally interrupted','#9cffe2',e.h+.8)
   }
   if(i!==8){
     if(t>streak.until||!streak.hits){streak.hits=0;streak.total=0}
     streak.hits++;streak.total+=min(amount,e.hp);streak.until=t+2.2
   }
   const dealt=min(amount,e.hp)
   e.hp-=amount;e.angry=6
   if(!styleHit?.burn)choir.wound(e,profile,i,t)
   const color=styleHit?.color??spells[i]?.color??0xffe7b0
   if(impact.crush)profile.crush=true
   if(i!==8)pressure(e,t,profile,i===5||link||profile.crush)
   const broken=!styleHit?.burn&&reactions.strike(e,profile,t,color)
   if(broken)hit(e.pos,'Stagger','#ffdc91',e.h+.32)
   if(i!==8&&e.hp>0)dragon.support(e)
   if(!styleHit?.burn)ecology.signal(e,t,p)
   if(i===8&&!styleHit.burn&&!styleHit.concord&&!styleHit.koda){
     const frozen=e.frozen
     const drain=dragonImpact(starter.id,e,t,dealt,dragon.knows,styleHit.variant)
     if(dragon.knows(14)){
       if(dragon.kind==='fire')dragon.life.heal(6)
       if(dragon.kind==='dark')dragon.life.heal(dealt*.2)
     }
     if(dragon.knows(15)){
       if(dragon.kind==='ice')iceShell=max(iceShell,t+1)
       if(dragon.kind==='dark')mana=min(100,mana+8)
     }
     if(drain){
       const heal=min(drain,maxHp()-hp)
       hp+=heal
       spellFx.siphon(e.pos.clone().add(v(0,e.h*.55,0)),true)
       if(heal>=.5)hit(p,'Drain +'+Math.round(heal),starter.tint)
     }
     if(e.frozen>t&&e.frozen!==frozen){
       if(!major(e)){combat.cancel(e);e.rush=null;e.cd=.5}
       spellFx.ice(e,e.frozen-t)
     }
   }
   if(i===0)e.charged=t+markDuration(skills)
   if(i===3){
     e.frozen=t+(e.boss||e.seal?1.6:skills.has('magic',13)?5:3)
     if(!major(e)){combat.cancel(e);e.cd=.5}
     spellFx.ice(e,e.frozen-t)
   }
   if(shatter){e.frozen=0;spellFx.ice(e,.72,true)}
   if(burst)e.charged=0
   if(styleHit)hit(e.pos,(styleHit.label?styleHit.label+' · ':'')+amount,styleHit.color,e.h*.76)
   else hit(e.pos,(shatter?'Shatter · ':burst?'Detonate · ':i===6?'Starfall · ':'')+amount,burst?'#ffbc5f':['#9efaff','#ffe28a','#ecc1ff','#a6dcff','#ffdd6f','#a4ffdf','#fff3b9'][i],e.h*.76)
   if(e.hp<=0){
    e.duelAura=null;combat.cancel(e);resetEncounter(e)
    if(locked===e)lock(null)
    e.hp=0;e.dead=e.seal||e.boss?Infinity:28;e.deathAge=0;e.ring.visible=false;e.soaked=e.charged=e.frozen=0;e.burn=null
    if(mire.victory(e)){fx.emit(e.pos,0x83ffde,e.h,18);return true}
    if(duels.victory(e)){
      iframe=2;fx.emit(e.pos,0xffdf9f,e.h,25)
      return true
    }
    choir.slain(e)
    const coins=drops.spawn(e),extra=Math.round(coins*(challenge.rules().marks-1)),gold=coins+extra
    if(extra)transact(save,extra,'Nightmare · '+e.name)
    hit(e.pos,'+'+gold+' Mudmarks','#ffdb75',e.h+.73)
    save.seals|=e.seal;save.kills++;if(vital(16))hp=min(maxHp(),hp+8)
    buddy.train(e.boss||e.seal?80:e.max>=180?32:18)
    dragon.earn(8);dragon.train(20)
    if(e.boss)save.bosses|=1<<(e.boss-1)
    const hadPin=save.story?.pin,hadSpark=save.story?.oracle
    saga.kill(e)
    if(!duels.active&&!director&&!trial){
      saga.undertow.record('hunt',e.id)
      const {partner,promises}=saga.undertow.u
      if(!scene.userData.crewAway&&partner==='Idra'){
        const n=min(promises.Idra?16:8,maxHp()-hp)
        if(n>0){hp+=n;hit(p,'Idra +'+Math.ceil(n)+' HP','#8de5aa')}
      }else if(!scene.userData.crewAway&&partner==='Kel'){
        const n=min(promises.Kel?32:16,100-mana)
        if(n>0){mana+=n;hit(p,'Kel +'+Math.ceil(n)+' mana','#88d9ff')}
      }
    }
    if(!trial&&!director&&!autoplay&&(e.seal===4||e.boss===4))court.victory(e)
    chronicle.kill(e)
    if(!hadPin&&save.story?.pin)hit(p,'Foundry pin recovered','#ffde85',2.4)
    if(!hadSpark&&save.story?.oracle)hit(p,'Lantern spark recovered','#97ffd4',2.4)
    fx.emit(e.pos,0xffc354,e.h*1.4,35)
    // A delayed hit keeps its source, even when the player has changed styles.
    function victoryXP(xp,message){
      if(styleHit?.koda){
        buddy.train(Math.round(xp*.25))
        book.earn(save.style,xp)
      }
      else if(i===8)dragon.train(xp)
      else if(i===5&&save.style!=='warden')skills.award('vitality',xp)
      else if(i===7&&styleHit.school==='dragon')dragon.train(xp)
      else if(i===7&&styleHit.school!=='magic'&&save.skills[styleHit.school])skills.award(styleHit.school,xp)
      else book.earn(i===7?styleHit.school:i===5?'warden':'magic',xp)
      hud.toast(message)
      persist()
    }
    let loot=''
    if(e.boss){
      hud.reveal(e.name.split(',')[0]+' has fallen')
      save.ward+=2;save.meals+=2;hp=maxHp();mana=stamina=100
      gain('vitality',100,'',true)
      victoryXP(200,'+2 camp wards · +2 meals')
      return true
    }else if(e.seal){
      hud.reveal(e.seal===4?'Sage is free · Meet her at the throne':save.seals===3?'The gate to Razz opens':'One guardian seal remains')
      if(e.seal===4||e.seal===1||save.seals===3)hud.toast('Cypress Rise · New legacy plans available with Shift H')
      mana=100;hp=min(maxHp(),hp+25);save.meals++;loot=' · +1 meal'
    }else if(save.crowned&&e.name===bounties[save.hunt%bounties.length]){
      save.hunt++;save.ward++;save.meals++
      gain('vitality',50,'',true)
      if(save.hunt%bounties.length===0){
        save.meals+=2
        for(const k of Object.keys(colors))gain(k,100,'',true)
        hud.reveal('Royal hunt complete')
        victoryXP(100,'+100 XP in all six trades · 3 meals · 1 ward')
      }else{
        hud.reveal('Bounty claimed')
        victoryXP(100,'+1 meal · +1 camp ward')
      }
      return true
    }else if(e.max>=180){save.ward++;loot=' · +1 camp ward'}
    else{save.herbs++;loot=' · +1 herb'}
    gain('vitality',e.seal?65:25,'',true)
    victoryXP(e.seal?120:e.max>=180?75:40,e.name+' defeated'+loot)
   }
   return true
 }
 function storm(first,empowered){
   if(!first||first.dead)return false
   if(empowered){
     if(hasStarfall(skills)){
       const pos=first.pos.clone()
       pos.y=max(.06,pos.y)+.2
       fallingStar={pos,land:t+starfall.delay}
       spellFx.meteor(pos)
     }
   }
   const struck=new Set()
   let target=first,from=first.pos.clone();from.y+=27
   while(target&&!target.dead&&struck.size<(empowered?5:3)+(skills.has('magic',14)?2:0)){
     const to=target.pos.clone();to.y+=target.h*.51
     combat.lightning(from,to,0xffc443)
     if(empowered)combat.lightning(from.clone().add(v(2,0,-1)),to,0x72faff)
     fx.emit(target.pos,0xffda55,empowered?4:2.5,18)
     damage(target,4,(empowered?1.8:1)*(struck.size?.72:1))
     struck.add(target)
     from=to;target=null
     let nearest=empowered?17:11
     for(const other of enemies){
       if(other.dead||struck.has(other)||blocked(other))continue
       const d=from.distanceTo(other.pos)
       if(d<nearest){nearest=d;target=other}
     }
   }
   return struck.size>0
 }
 function projectiles(dt){
   spellFx.tick(dt)
   if(fallingStar&&t>=fallingStar.land){
     const {pos}=fallingStar
     fallingStar=null
     spellFx.land(pos);sound('impact',1)
     for(const e of enemies)if(!e.dead&&!blocked(e)&&hypot(e.pos.x-pos.x,e.pos.z-pos.z)<=starfall.radius)damage(e,6)
   }
   if(queued&&t>=queued.release){discharge(queued);queued=null}
   for(let j=missiles.length-1;j>=0;j--){
     const {i,e,to,shot,empowered,ticket}=missiles[j]
     if(e&&!e.dead){to.copy(e.pos);to.y+=e.h*.53}
     if(!shot.advance(dt,to))continue
     const q=shot.pos,{radius,color}=spells[i],branch=fighting.spellBranch(ticket)
     let landed=false,detonated=false
     if(radius){
       for(const other of enemies){
         if(other.dead||blocked(other)||hypot(other.pos.x-q.x,other.pos.z-q.z)>radius)continue
         if(reaction(other,i,t)>1)detonated=true
         if(damage(other,i,branch?.power??1))landed=true
       }
     }else if(i===4)landed=storm(e,empowered)
     else if(e&&!e.dead)landed=damage(e,i)
     if(landed||!e||radius){
       sound('impact',i)
       spellFx.impact(q,i,detonated,e)
       if(i===1||i===3)fx.flash(q,color,i===1?3.8:1.55)
       else if(i!==4)fx.emit(q,color,1.55,9)
     }
     if(landed){
       visual.spellHit(i,q,detonated||empowered,branch)
       const finisher=fighting.spellHit(ticket,q,detonated||empowered,i)
       if(finisher?.mana){
         mana=min(100,mana+finisher.mana)
         cool[3]*=.5
       }
     }
     if(landed&&i!==4){
       const result=onSpellHit(skills,i,detonated,combo)
       if(result.mana)mana=min(100,mana+result.mana)
       if(i===2){
         const restored=min(maxHp()-hp,skills.has('magic',11)?36:24)
         hp+=restored
         if(restored>.5)hit(p,'+'+Math.round(restored),'#a1ffd5')
       }
       cool[1]=max(0,cool[1]-result.refund)
       if(combo<3&&result.combo===3)hit(p,'Storm charged','#ffe292',2.4)
       if(save.style==='magic'){combo=result.combo;comboEnd=t+chainWindow}
     }
     shot.finish()
     missiles.splice(j,1)
   }
 }
 function resolveStrike(e){
   const a=e.attack
   const threatened=combat.threatened(e,p)
   const dragonHit=ride===3?threatened:combat.threatened(e,dragon.root.position)
   combat.cancel(e)
   e.counterCast=false
   e.cd=e.boss||e.sovereign?1.25-.22*(e.phase-1):e.seal?1.35-.19*(e.phase-1):1.8
   recover(e,a,t)
   if(e.trained){
     if(e.district===7&&a.beat&&a.beat===a.total){e.openUntil++;e.cd++}
     if(!threatened&&dist(e.pos)<10&&alt<2){
       if(e.district===2&&mana<100){mana=min(100,mana+12);hit(p,'Deep breath · +12 mana','#86edff')}
       if(e.district===6&&stamina<100){stamina=min(100,stamina+18);hit(p,'Quiet step · +18 stamina','#a8ffd7')}
     }
   }
   if(e.boss===4&&a.beat===3&&!e.trial&&ride<0&&(!threatened||dodge>0||parry>.39)){
     e.cd=3.1;e.openUntil=t+e.cd
     court.assist(e,true)
     hit(e.pos,"Sage holds the core · Strike!", "#92ffdf",e.h*.6)
   }
   if(a.rush)e.rush={left:min(a.d+1,12),x:sin(a.yaw),z:cos(a.yaw)}
   if(dist(e.pos)<22)sound('impact')
   if(a.low&&alt>.88)return
   if(alt>=2&&(!a.aerial||ride!==3||dist(e.pos)>36||alt>44))return
   if(a.aerial&&threatened&&alt>=2)combat.lightning(e.pos.clone().add(v(0,e.h*.65,0)),p.clone().add(v(0,1.4,0)),0xff9964)
   if(iframe>0||hurt>0||fighting.protected||e.roam&&refuge(p))return
   // On foot the dragon can be caught independently in an attack zone.
   if(ride<0&&dragonHit&&(!a.low||dragon.root.position.y-e.pos.y<.88)){
     dragon.hurt((e.boss||e.seal?19:12)*(a.beat>1?.74:1))
   }
   if(dodge>0&&(threatened||e.evading)){
     if(ride<0)visual.defend(save.style,dash,false)
     const perfect=dodge>.65&&e.evading
     mana=min(100,mana+20)
     hit(p,perfect?'Perfect dodge · Counter ready':'Evaded · +20 mana',perfect?'#ffe095':'#acf1ff')
     fighting.duel.evade(perfect)
     if(perfect)haptics.play('dodge')
     if(perfect){
       pressure(e,t,{form:'roll'},true);chronicle.prime(t);impactTime=max(impactTime,.105);challenge.open(t,mire.window())
       if(!preferences.motion)fx.seal(p,new T.Color(0xfce6aa),2.2)
     }
     gain('vitality',perfect&&skills.level('vitality')>=3?31:16,'',true)
   }else if(!threatened)return
   else if(parry>.39){
     const from=p.clone(),to=e.pos.clone();from.y+=1.4;to.y+=e.h*.56
     combat.lightning(from,to,0x83ffde)
     visual.defend(save.style,to.clone().sub(from),true)
     e.stunned=t+(e.boss?.78:1.5);e.rush=null;interrupt(e,t)
     mana=min(100,mana+25+(choir.state.marks&2?12:0));stamina=min(100,stamina+(skills.level('vitality')>=7?25:15))
     hit(p,'Parried · +25 mana','#8affef',2.3)
     iframe=.32;stagger=.12;impactTime=.055
     if(mastered(vital))hp=min(maxHp(),hp+6)
     fighting.parried();gain('vitality',22,'',true);damage(e,5);haptics.play('parry');challenge.open(t,mire.window())
   }else if(fighting.block(e)){
     interrupt(e,t)
     iframe=.32;impactTime=.05;stagger=.08;haptics.play('block')
   }else if(fighting.duel.block(e)){
     iframe=.22;impactTime=.04;haptics.play('block')
   }else if(saga.undertow.u.partner==='Bram'&&!scene.userData.crewAway&&t>=interceptAt){
     interceptAt=t+(saga.undertow.u.promises.Bram?22:35)
     iframe=.4;fx.emit(p,0x93e9df,1.85);hit(p,'Bram · Intercept','#9affef')
   }else if(buddy.guard()){
     iframe=.36
   }else if(save.ward&&wardReady<=t){
     save.ward--;wardReady=t+(vital(17)?3:5);iframe=.45;persist()
     fx.emit(p,0xfce693,2.3);hit(p,'Warded','#fce693')
   }else{
     const base=(e.power||1)*challenge.rules().taken*mire.taken()*choir.strength(e)*(choir.state.unbroken?.94:1)*(e.boss||e.sovereign?23+3*e.phase:e.seal?24:e.h>3?19:13)*(a.beat>1?.74:1)
     const harm=Math.round(base*(ride<0&&saga.undertow.perk('Watch')?.92:1)*(e.trained&&e.district===5?.75:1)*(vital(18)?.88:1)*(skills.has('vitality')?.85:1)*(skills.has('vitality',8)?.9:1)*(1-equipment.stats.guard/100)*(iceShell>t ? .7 : 1))
     if(ride===3&&dragonHit)dragon.hurt(harm)
     const chilled=a.element===2&&!(e.trained&&e.district===1)
     if(chilled)frostUntil=t+1.45
     if((a.siphon||e.siphon||e.elite?.mods.includes(2)||a.name==='Sapping roots')&&!e.trained)e.hp=min(e.max,e.hp+harm)
     duels.hurt();mire.hurt();chronicle.hit();fighting.hurt();streak.hits=0;buffered=null;hp-=harm;hit(p,'−'+harm+(chilled?' · Chilled':''),'#ff9685')
     stagger=.17;hurt=.46;quiet=5;work=null;combo=0;haptics.hurt(harm)
     gain('vitality',9,'',true)
     if(hp<=0){
       if(duels.active){duels.defeat();return}
       if(mire.active){mire.defeat();return}
       chronicle.death(e)
       teleport(...spawn())
       iframe=2;cool.fill(0)
       hp=maxHp();mana=stamina=100
       hud.reveal(save.spawn?.[0]===0&&save.spawn?.[1]===30?'Returned to Cypress Rise':save.spawn?'Returned to the shrine':'Returned to Lantern Mire')
     }
   }
 }
 function resetEnemy(e){
   choir.reset(e);e.o.tell=0
   forgetBattle(e)
   e.burn=e.duelAura=null
   reactions.clear(e)
   combat.cancel(e);resetEncounter(e);e.chasing=false;e.angry=0;e.soaked=e.frozen=e.stunned=e.charged=0
   e.hp=e.max;e.phase=1;e.turn=0;e.rush=null
   if(e.roam)ecology.offscreen(e)
   else e.pos.set(e.x,floor(e.x,e.z),e.z)
   e.cd=1.25
 }
 function monsters(dt,front){
   const speed=velocity.length()
   wildlife.tick(t,dt,p,enemies,alt>4?0:cast>0?12:speed>6?8:4)
   ecology.update(t,dt,p,alt,speed,cast,wildlife.animals,front)
   if(!trial&&!director&&!autoplay)choir.tick(dt,t)
   crowd.update(enemies,t)
   for(const e of enemies){
    if(e.shared)continue
    if(dueling()||raiding()){e.o.visible=false;continue}
    if(e.dead){
     if(e.deathAge<1.4){
       e.deathAge+=dt
       e.o.animate('death',dt,1.4)
       choir.collapse(e)
       if(e.deathAge>=1.4)e.o.visible=false
     }
     if(Number.isFinite(e.dead)&&(e.dead-=dt)<=0){
       e.dead=0;resetEnemy(e);e.o.visible=true
     }
     continue
    }
    const d=dist(e.pos),ai=e.roam,inside=dungeonMob(e)&&!e.endless
    e.o.visible=d<(e.boss?84:ai?58:52)
    if(d>(ai?64:e.boss?58:45)){
      if(e.attack||e.chasing||e.hp<e.max||!ai&&hypot(e.x-e.pos.x,e.z-e.pos.z)>.3)resetEnemy(e)
      else if(ai)ecology.offscreen(e)
      continue
    }
    if(ai?.safe||inside&&(d>=(e.instance?28:14)||blocked(e))){
      if(e.attack)combat.cancel(e)
      e.rush=null;e.angry=0
    }
    if(e.burn){
      const school=e.burn.school,amount=burnTick(e,t)
      if(amount&&!blocked(e)){
        spellFx.impacts.burst('burn',e.pos,e.h)
        damage(e,school?7:8,1,{school,burn:true,amount,label:'Burn',color:'#ff953d'})
        if(e.dead)continue
      }
    }
    if(e.charged>t||e.frozen>t||e.soaked>t||e.burn||e.mark){
      if(!e.mark){e.mark=glow(0x6dfcff,1.65);e.o.add(e.mark);e.mark.position.y=e.h*.87}
      e.mark.visible=e.charged>t||e.frozen>t||e.soaked>t||!!e.burn
      e.mark.material.color.setHex(e.frozen>t?0x9caaff:e.burn?0xff5718:e.soaked>t?0x2288ff:0x6dfcff)
      e.mark.material.opacity=.85+.15*sin(t*15)
    }
    e.o.enrage?.(e.hp/e.max)
    const next=phaseOf(e)
    if(!e.phase)e.phase=1
    if(next>e.phase&&!(e.boss&&e.attack)){
      combat.cancel(e)
      const firstShift=e.phase===1
      changePhase(e,next,t)
      if(firstShift&&(e.seal===4||e.boss===4)&&!e.trial){
       const healed=min(maxHp()-hp,Math.ceil(maxHp()*.25))
       hp+=healed;mana=min(100,mana+30)
       court.assist(e,false)
       hit(p,'Sage’s bell · '+(healed?'+'+Math.round(healed)+' HP':'Mana restored'),'#92ffdf',2.5)
       fx.emit(p,0x7fffd8,2,18);sound('take')
      }
      e.brokenUntil=0
      choir.phase(e,t)
      combat.awaken(e)
      hit(e.pos,next===2?'Phase II':next===4?'Last stand':'Phase III','#ffdb86',e.h*.57)
    }
    if(major(e)&&breakGuard(e,t,dt)){
      if(choir.state.marks&4)hp=min(maxHp(),hp+10)
      hit(e.pos,'Guard broken · +50%','#ffde8b',e.h*.53)
      fieldSound('fracture');haptics.play('fracture')
      if(!preferences.motion){impactTime=max(impactTime,.09);fx.emit(e.pos,0xffce81,e.h*.85,22)}
    }
    const frozen=e.frozen>t
    const stunned=e.stunned>t||frozen&&!major(e)
    if(stunned){e.flash=0;e.o.animate('hit',dt,frozen?.06:.64);continue}
    const tick=dt*(e.tempo||1)*(frozen?.46:1)*(e.trial?.tempo||1)*challenge.pace(t)
    e.cd-=tick;e.angry=max(0,(e.angry||0)-dt)
    const leash=e.boss?48:38
    const homeDist=hypot(p.x-e.x,p.z-e.z)
    const sight=e.ferry?21:e.boss?23:e.seal?17:ranged(e)?15:11
    const airborneFoe=ride===3&&alt>=2&&alt<=44&&ranged(e)&&e.angry>0&&homeDist<leash
    const chase=e.chasing=!blocked(e)&&(airborneFoe||alt<2.5&&(inside?e.instance?d<(e.sovereign?28:13)&&homeDist<29:d<14&&homeDist<17:ai?ai.chase:
      homeDist<leash&&(d<sight+(e.chasing?5:0)||e.angry>0)))
    if(major(e)&&chase&&!e.intro){
      e.intro=true;choir.start(e,t)
      const side=((e.pos.x-p.x)*cos(yaw)+(e.pos.z-p.z)*sin(yaw))/max(1,d)
      fieldSound('roar',side,[1,.8,1.24,.97,.74][e.boss]||1)
      if(!preferences.motion)fx.emit(e.pos,0xffc277,e.h*.71,14)
    }
    if(ai?.searching&&!ai.noticed){
      if(d<17)hit(e.pos,'Searching','#ffde95',e.h+.22)
      ai.noticed=true
    }else if(ai&&!ai.searching)ai.noticed=false
    if(ai?.pack.members.length>1&&!e.attack){
      const ally=e.rally?.target,result=rally(e,dt,t,ecology.sight)
      if(result==='start'){hit(e.pos,'Rally · Strike to interrupt','#89ffbd',e.h+.3);fieldSound('alarm')}
      if(result==='healed'){
        hit(ally.pos,'Rallied · +22%','#85ffe3',ally.h)
        fx.emit(ally.pos,0x65ffad,1.4,12)
      }
      if(e.rally){
        const a=e.rally.target
        e.o.rotation.y=atan2(a.pos.x-e.pos.x,a.pos.z-e.pos.z)
        if(!preferences.motion&&!(e.rally.pulse>t)){
          e.rally.pulse=t+.35
          combat.lightning(e.pos.clone().add(v(0,e.h*.6,0)),a.pos.clone().add(v(0,a.h*.5,0)),0x66ffad)
        }
        e.o.animate('special',dt,.8);continue
      }
    }
    if(ai&&!chase&&!e.attack&&!e.rush){
      e.flash=0
      ecology.patrol(e,t,tick)
      continue
    }
    // Aggressive casters strafe at mid range. Charging bruisers commit to
    // the original line, so a lateral dodge creates a counterattack window.
    const dx=(chase?p.x:e.x)-e.pos.x,dz=(chase?p.z:e.z)-e.pos.z
    const gap=hypot(dx,dz),reach=e.h*.57+1.5
    const lunges=e.form==='Stag'||['hellhound','frostclaw','shadeguard','ashknight'].includes(e.id)
    const attackRange=e.boss?32:e.seal?26:ranged(e)?20:lunges&&!(e.turn%3)?9:reach
    const fromX=e.pos.x,fromZ=e.pos.z,rushing=!!e.rush
    let anim='idle',rate=1
    if(e.risingUntil>t){
      if(e.seal===4||e.boss===4){anim='taunt';rate=2}
      else{anim='special';rate=.85}
    }else if(e.openUntil>t){
      anim='idle';rate=.65
    }else if(e.attack){
      anim=e.special&&(!e.o.enrage||e.wind>.18)?'special':'attack'
      rate=clamp(1/e.duration,.7,1.4)
      if(combat.advance(e,tick))resolveStrike(e)
    }else if(e.rush){
      const m=min(e.rush.left,tick*28)
      e.pos.x+=e.rush.x*m;e.pos.z+=e.rush.z*m
      e.rush.left-=m
      if(e.rush.left<=0)e.rush=null
      anim='walk';rate=2.1
    }else{
      if(gap>.2){
        const delta=atan2(dx,dz)-e.o.rotation.y
        e.o.rotation.y+=atan2(sin(delta),cos(delta))*(1-Math.exp(-tick*13))
      }
      const ready=chase&&e.cd<=0&&d<attackRange&&(!ai||ecology.sight(e.pos,p))
      const attack=ready&&crowd.allow(e,t,()=>combat.plan(e,p,velocity),()=>ecology.permission(e,t))
      if(attack){
        e.evading=false;combat.begin(e,p,attack)
        if(airborneFoe)e.attack.aerial=true
        anim=e.special?'special':'attack'
      }else if(gap>.15){
        const caster=chase&&ranged(e)&&!['predator','breaker','ambusher'].includes(e.family?.role)&&e.seal!==1&&e.seal!==4&&e.boss!==1
        const circle=chase&&!e.boss&&!e.seal&&!caster&&gap<reach+2&&crowd.busy
        const ideal=!chase?0:caster?11:circle?reach*1.08:reach*.78
        const flank=ai?.mode==='flank'&&gap>reach+.4&&gap<14
        const retreat=ai?.mode==='retreat'
        const side=ai?.side||(Math.sin(e.x*7+e.z)>0?1:-1)
        const strafe=circle?side*.72:flank?side*.68:caster&&gap<ideal+5?((e.x+e.z)%2===0?1:-1)*.65:0
        const speed=e.injured?1.62:chase?(ai?.scout?3.95:e.boss?3.6:e.seal||lunges?3.15:2.15):3.3
        const move=retreat?-.83:clamp((gap-ideal)*.75,caster||circle?-.62:0,flank?.74:1)
        if(abs(move)>.04||strafe){
          const m=tick*speed/gap
          e.pos.x+=m*(move*dx-strafe*dz)
          e.pos.z+=m*(move*dz+strafe*dx)
          anim='walk'
        }
      }
    }
    if(e.dead)continue
    if(anim==='walk'){
      // Local separation keeps converging packs readable around the player.
      for(const o of enemies){
        if(o===e||o.dead)continue
        const x=e.pos.x-o.pos.x,z=e.pos.z-o.pos.z,r=(o.h+e.h)*.25
        const sq=x*x+z*z
        if(sq>0&&sq<r*r){
          const amount=tick*3*(r/Math.sqrt(sq)-1)
          e.pos.x+=x*amount;e.pos.z+=z*amount
        }
      }
      if(ai){
        const x=e.pos.x,z=e.pos.z
        e.pos.x=(chase?p.x:e.x)-dx;e.pos.z=(chase?p.z:e.z)-dz
        ecology.steer(e,x,z,hypot(e.pos.x-x,e.pos.z-z))
      }
      if(inside)dungeonLeash(e)
      e.pos.y=floor(e.pos.x,e.pos.z)
      if(!rushing)rate=footfall(e,fromX,fromZ,tick)
    }
    if(e.flash>0){
      e.flash-=dt
      if(!e.attack&&!e.rush){anim='hit';rate=1.35}
    }
    if(e.boss)e.o.tell=e.attack&&!preferences.motion?1-e.wind/e.duration:0
    e.o.animate(anim,tick,rate)
   }
 }
 function handle(code){
   if(dueling()&&!/^(Key[TFXV]|Digit[1-5]|Comma|Period|Semicolon|Space)$/.test(code))return
   if(raiding()&&['KeyM','KeyJ','Home','KeyU','KeyH'].includes(code))return
   if(training.active||training.open)return
   if(keep.moving)return
   estate.stopSurvey()
   dragon.skip()
   if(['Escape','KeyF','KeyX','KeyE','KeyM','KeyK','KeyI','KeyH','KeyJ','KeyU','KeyO'].includes(code)){buffered=null;fighting.clearBuffer()}
   if(code==='Home'){if(!muted())life.open();return}
   if(code==='KeyV'){hud.toast(toggleAudio()?'Sound on':'Sound off');return}
   if(code.startsWith('mount')){if(fighting.action)return;rideOn(Number(code.slice(5)));return}
   if(code==='Escape'||code==='Pause'){
     keys.clear();drag=buffered=null
     const open=muted()
     saga.close();skills.close();$('panel').close()
     if(code==='Escape'){
       if(open)return
       if(work){work=null;return}
       if(locked){lock(null);return}
     }
     pause(save,slot,persist,trial,room||mire.active?null:p,trial||mire.active?null:startAutoplay,photo,room,extras)
     return
   }
   if(['KeyM','KeyH','KeyK','KeyI','KeyJ','KeyU','KeyO','Loot'].includes(code)){
     keys.clear();drag=null
     if(code==='KeyJ'){skills.close();$('panel').close();saga.toggle()}
     else {
       saga.close()
       if(code==='KeyK'){$('panel').close();skills.toggle()}
       else {skills.close();hud.open(code,dragon)}
     }
     return
   }
   if(muted())return
   if(code==='KeyE'&&work){
     if(work.marks?strike(work):timedTap(work)){
       sound('take')
       fx.emit(work.target,0xffdb76,1.55,14)
     }
     return
   }
   if(code==='Digit7')return buddy.command(locked)
   if(code==='Digit6'){
     if(ride===3&&flight.channeling)return
     dragon.castUltimate(ride===3?flight.target():enemyTarget())
     return
   }
   if(code==='KeyY'&&!fighting.action)return rideOn(3)
   if(ride===3){
     if(code==='KeyG')return $('overlay').classList.toggle('flightPhoto')
     if(code==='KeyL')return flight.fire()
     if(code==='KeyE')return flight.volley()
     if(code==='KeyF')return flight.strike()
     if(code==='KeyZ'&&alt>=2)return
     if(code==='KeyB'&&alt>=2)return flight.grab()
     if(code==='KeyX'&&alt>=2){
       if(flight.dodge(sideInput(),stamina)){iframe=max(iframe,.38);stamina-=22}
       return
     }
   }
   if(code==='KeyL')return dragon.command(enemyTarget(),alt)
   if(code==='KeyP'||code==='KeyN'){
     if(ride>=0||work||falling||fighting.action)return hud.toast('Stand beside '+starter.name+' first')
     return dragon.care(code==='KeyN')
   }
   if(code==='Backslash')return training.book()
   if(['Comma','Period','Semicolon'].includes(code)){
     buffered=null
     return fighting.duel.input(code==='Comma'?'L':code==='Period'?'down':'S')
   }
   if(code==='KeyB')return fighting.cycle(keys.has('ShiftLeft')||keys.has('ShiftRight')?-1:1)
   if(code==='KeyZ')return attack(5)
   if(code==='Digit8'||code==='Digit9')return attack(code==='Digit8'?6:7)
   if(/^Digit[1-5]$/.test(code))return attack(Number(code.slice(-1))-1)
   if(fighting.action&&code!=='KeyT'&&(fighting.action.m.ultimate||!['KeyX','KeyF'].includes(code)))return
   if(swim.active&&['Space','KeyC','KeyF','KeyE'].includes(code))return
   if(code==='Space'&&ride<0&&!work&&!dodge){jumpPressed=true;return}
   if(traversal.active||wild.grip.active)return
   if(code==='KeyC'&&ride<0&&!falling&&!dodge&&!work&&!cast&&!parry&&stamina>=10&&
      (held('ShiftLeft')||held('ShiftRight'))&&steps.glide(velocity.length())){
     stamina-=10;sound('roll');fx.emit(p,0xe8bf83,.76,5);return
   }
   if(code==='KeyF'&&ride<0&&dodge>0&&dodge<.31){steps.chain=.15;return}
   if(code==='KeyT'){
     if(locked){lock(null);return}
     const e=enemyTarget()||enemyTarget(true)
     if(!e||alt>2)return fail('Face an enemy within 30 m to lock on')
     lock(e)
     if(blocked(e))hud.toast(blocked(e))
   }
   if(code==='KeyX'&&!work&&fighting.duel.ready()&&parryReady<=t&&dodge<=0&&alt<=2){
     const cost=vital(14)?10:15
     if(stamina<cost)return fail('Recover stamina to parry')
     fighting.cancel();stamina-=cost;parry=1;parryReady=t+.92
     sound('roll')
   }
   if(code==='KeyE'&&ride<0&&near&&!work&&!falling&&!dodge)action(near)
   if(code==='KeyG'&&ride<0&&dist(home)<5&&save.house&&!work)rest()
   if(code==='KeyR')rideOn(ride>=0?-1:(save.selected??0))
   if(code==='KeyQ'){
     if(!save.meals)return hud.toast('Cook fresh fish at camp first')
     if(hp>=maxHp())return hud.toast('Already at full health')
     const heal=min(maxHp()-hp,(skills.has('vitality',19)?88:44)*skills.power('cooking')+(save.legacy==='table'?15:0))
     if(skills.has('cooking',19)){mana=min(100,mana+40);stamina=min(100,stamina+40)}
     if(!equipment.use('meals'))return
     hp+=heal;persist();fx.emit(p,0x8aff89,1.75);hit(p,'+'+Math.round(heal),'#a1ffd5')
   }
   if(code==='Space'&&ride>=0&&ride<2&&!falling&&!work){dy=7.3;falling=true}
   const quick=ride<0&&!falling&&(held('ShiftLeft')||held('ShiftRight'))
   const evadeCost=quick?14:vital(12)?17:22
   if(code==='KeyF'&&stamina>=evadeCost&&dodge<=0&&!work){
     steps.quick=quick
     for(const e of enemies)e.evading=combat.threatened(e,p)
     const z=forwardInput(),x=sideInput()
     dash.copy(aim).multiplyScalar(z).addScaledVector(v(cos(yaw),0,sin(yaw)),x)
     if(dash.lengthSq()<.1)dash.copy(velocity.lengthSq()>.1?velocity:aim)
     fighting.cancel();dash.normalize();parry=0;sound('roll');stamina-=evadeCost;dodge=1;fx.emit(p,0x89ffff,1.6)
   }

 }
 addEventListener('keydown',e=>{
   if(e.target?.matches?.('input,textarea,select')&&e.code!=='Escape')return
   if(e.metaKey||e.ctrlKey||e.altKey||$('system').open||$('overlay').hidden)return
   if(training.open)return
   if(training.active){e.preventDefault();if(!e.repeat)training.input(e.code);return}
   if(designer.active||court.active)return
   if(dueling()&&!/^(Key[WASDTFXV]|Arrow(Left|Right|Up|Down)|Shift(Left|Right)|Digit[1-5]|Comma|Period|Semicolon|Space)$/.test(e.code))return
   if(raiding()&&['KeyM','KeyJ','Home','KeyU','F2'].includes(e.code))return
   if(lens.active)return lens.key(e)
   if(director)return director.keydown(e)
   if(e.shiftKey&&e.code==='KeyJ'&&!muted()){
     if(!e.repeat){keys.clear();drag=null;wild.journal()}
     return
   }
   if(e.code==='End'&&!muted()){
     e.preventDefault()
     if(!e.repeat&&ride<0&&!falling&&!swim.active&&!work)wild.state.sit=!wild.state.sit
     return
   }
   if(e.shiftKey&&e.code==='KeyM'&&!muted()){
     e.preventDefault();keys.clear();drag=null
     if(!e.repeat)choir.atlas()
     return
   }
   if(e.shiftKey&&e.code==='KeyU'){if(!e.repeat)handle('Loot');return}
   if(e.code==='F2'){e.preventDefault();if(!e.repeat)photo();return}
   if(e.shiftKey&&e.code==='KeyI'&&!muted()){e.preventDefault();if(!e.repeat)decorate();return}
   if(e.code==='Home'||e.shiftKey&&e.code==='KeyH'){
     e.preventDefault();if(!e.repeat)handle('Home');return
   }
   if(e.code==='Backquote'&&!muted()&&!e.repeat){$('overlay').classList.toggle('scenic');return}
   if(!muted()&&(e.code==='BracketLeft'||e.code==='BracketRight')){
     e.preventDefault()
     if(!e.repeat)hud.cycleGear(e.shiftKey?'outfit':'weapon',e.code==='BracketLeft'?-1:1)
     return
   }
   if(e.code==='Escape')e.preventDefault()
   if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)&&!muted())e.preventDefault()
   if(!e.repeat){if(!muted())keys.add(e.code);handle(e.code)}
 })
 addEventListener('keyup',e=>{if(!director){
   if(training.active)return training.input(e.code,true)
   if(e.code==='Period'&&!muted())fighting.duel.input('up')
   if(e.code==='Space'&&keys.has(e.code)&&!muted())steps.cut=true
   keys.delete(e.code)
 }})
 // Phones close background tabs without warning. Save on the way out.
 if(handheld)document.addEventListener('visibilitychange',()=>{if(document.hidden&&!$('overlay').hidden)persist()})
 addEventListener('blur',()=>{if(!director){fighting.clearBuffer();keys.clear();jumpPressed=false;steps.reset();traversal.cancelInput()}drag=buffered=null})
 const canvas=$('view')
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerdown=e=>{
   if(training.active)return
   dragon.skip();canvas.setPointerCapture(e.pointerId)
   const combos=save.duelMouse&&ride<0&&!muted()&&!director
   const heavy=combos&&e.button===0&&e.shiftKey
   drag={x:e.clientX,y:e.clientY,moved:false,button:e.button,started:performance.now(),combos,heavy}
   if(heavy)handle('Period')
   if(combos&&e.button===1){e.preventDefault();handle('Semicolon')}
 }
 canvas.onpointermove=e=>{
   if(!drag)return
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y
   if(!drag.moved&&abs(dx)+abs(dy)<3)return
   drag.moved=true
   if(locked)lock(null)
   yaw+=dx*.005*preferences.sensitivity/100;pitch=clamp(pitch+dy*.004*preferences.sensitivity/100,-.18,1.16);drag.x=e.clientX;drag.y=e.clientY
 }
 // Extra buttons on an already captured pointer only generate mouse events.
 canvas.onmousedown=e=>{
   if(drag?.button===2&&e.button===0&&!muted()){drag.fired=true;drag.combos?handle('Comma'):attack(0)}
 }
 canvas.onmouseup=e=>{if(e.button===2&&drag?.button===2)drag=null}
 canvas.onpointerup=()=>{
   if(drag?.heavy&&!muted())fighting.duel.input('up')
   else if(drag&&!drag.moved&&!muted()){
     if(drag.button===0)drag.combos?handle('Comma'):attack(0)
     if(drag.button===2&&!drag.fired&&performance.now()-drag.started<180)handle('KeyT')
   }
   drag=null
 }
 canvas.onpointercancel=()=>{if(drag?.heavy)fighting.clearBuffer();drag=null}
 canvas.onwheel=e=>zoom=clamp(zoom+e.deltaY*.005,2.7,11)
 const closeSolids=[],probe=v(),switchLock=flick()
 let arm=5.6,shoulder=1,bossFocus=0,tallTarget=0,crowdLift=0
 function motion(dt,rollSpeed){
   const bed=max(height(p.x,p.z),pierFloor(p.x,p.z))
   if(room)room.drafting=false
   const afloat=swim.active
   swim.update(dt,bed,ride<0&&footing(p.x,p.z)<0&&!director&&!keep.above&&!keep.moving&&!traversal.supported&&!traversal.active&&!wild.grip.active&&
      (!falling||p.y<0&&dy<=0),held('KeyC'),held('Space'),wild.rank)
   if(afloat!==swim.active){
     steps.reset();traversal.cancelInput();jumpPressed=false
     sound('splash');fx.emit(p,0x7adfda,1,7)
   }
   const sight=ride<0&&!wild.grip.active&&!swim.active&&!steps.sliding&&!work&&!traversal.active&&!director&&((held('KeyC')||held('Aim'))&&!falling||drag?.button===2&&performance.now()-drag.started>=180)
   if(locked&&(locked.dead||(locked.dungeon&&blocked(locked))||dist(locked.pos)>32||alt>2||held('ArrowLeft')||held('ArrowRight')))lock(null)
   // Push the right stick to move the lock across a pack.
   const push=switchLock(pad.lookX)
   if(push&&locked){
     const next=nextTarget(p,locked,enemies.filter(e=>!e.dead&&e.o.visible&&(e.chasing||e.boss||e.seal||dist(e.pos)<20)&&!blocked(e)),push)
     if(next)lock(next)
   }
   lockWeight=damp(lockWeight,locked?1:0,8,dt)
   if(locked){
     const angle=atan2(locked.pos.x-p.x,p.z-locked.pos.z)-yaw
     yaw+=clamp(atan2(sin(angle),cos(angle))*(1-Math.exp(-dt*12)),-dt*5.7,dt*5.7)
   }
   if(course&&!locked){
     const angle=atan2(course.x-p.x,p.z-course.z)-yaw
     yaw+=clamp(atan2(sin(angle),cos(angle))*(1-Math.exp(-dt*7)),-dt*3.2,dt*3.2)
     // Frame a ground target before firing from a hover. Flight adds its
     // own approach and dive tilt, so leave room for both.
     const tracking=ride===3&&Number.isFinite(course.y)
     const view=tracking?clamp(atan2(p.y-course.y,dist(course))-.18,.115,.91):ride===3?.115:.22
     pitch=damp(pitch,view,tracking?5:3,dt)
   }
   const cameraSpeed=preferences.sensitivity/100
   yaw+=(held('ArrowRight')-held('ArrowLeft')+(locked?0:pad.lookX*cameraSpeed*1.32))*dt*2
   pitch=clamp(pitch+dt*(held('ArrowDown')-held('ArrowUp')+pad.lookY*(preferences.invertLook?-1:1)*cameraSpeed*1.52),-.18,1.16)
   aim.set(sin(yaw),0,-cos(yaw))
   const axis=forwardInput(),side=sideInput(),throttle=min(1,Math.hypot(axis,side))
   const dir=aim.clone().multiplyScalar(axis).addScaledVector(v(cos(yaw),0,sin(yaw)),side).normalize()
   if(course&&ride<0&&axis>0&&!locked)dir.set(course.x-p.x,0,course.z-p.z).normalize()
   if(dir.lengthSq()){work=null;ceremony=0;estate.stopSurvey()}
   const tech=fighting.action
   const shift=!!(held('ShiftLeft')||held('ShiftRight'))
   const sprint=!tech&&dir.lengthSq()>0&&(ride<0?steps.sprint(shift,stamina):shift&&stamina>1)
   const wet=bed<0
   const run=wild.drive(dt,t,ride<0&&!director&&sprint&&velocity.length()>4&&velocity.dot(dir)>2&&!falling&&!wet&&!locked&&!cast&&!parry&&!work&&!dodge&&!hurt&&!keep.moving&&!traversal.active)
   const rate=(ride<0?(swim.active?4.1:wet?2.8:5.5+1.18*run):[wet?4:10,wet?15:4.2,12,14][ride]*skills.power('taming'))*(frostUntil>t?.64:1)
   const active=ride<0&&!swim.active&&!wild.grip.active&&!tech&&!dodge&&!work&&!traversal.active&&!director
   const plunge=active&&falling&&dy<=0&&held('KeyC')&&!traversal.coast
   const terrain=steps.approach(dt,p,velocity,dir,traversal.surface,{active,wet,air:falling,plunge,
     care:sight&&!sprint&&!steps.sliding})
   if(active&&!falling&&steps.sliding)steps.carve(velocity,dir,dt,jumpPressed)
   const sliding=steps.update(velocity,dt,ride>=0||swim.active||falling||dodge||tech||jumpPressed||work||cast||parry||traversal.active)
   const input={x:dir.x,z:dir.z,plunge,rank:wild.rank,leap:run>.65&&stamina>=8,
     hold:held('Space'),air:falling,energy:stamina,cut:steps.cut,windstep:windReady(),jump:jumpPressed&&!tech&&!swim.active,drop:held('KeyC'),sprint,
     enabled:!swim.active&&!tech&&!dodge&&!work&&cast<.25&&parry<.25,dash:rollSpeed?dash.clone().multiplyScalar(rollSpeed):null}
   steps.cut=jumpPressed=false
   if(ride===3){
     const state=flight.move(dt,t,{forward:axis,turn:side,strafe:held('KeyZ')||held('Strafe'),rise:held('Space')-held('KeyC'),
       sprint:!!(held('ShiftLeft')||held('ShiftRight')),yaw,stamina,rate})
     yaw=state.yaw;alt=sky.alt;stamina=state.stamina
     if(room?.online&&axis>0&&abs(side)<.05&&!held('KeyZ')&&!held('Strafe')&&!held('KeyC')&&wingmate(dt,room.id,room.peer,p,velocity,yaw,sky)){
       stamina=min(100,stamina+dt*7)
       room.drafting=true
     }
     aim.set(sin(yaw),0,-cos(yaw))
   }else{
     if(!wild.grip.coasting&&!wild.grip.active&&!traversal.coast&&!sliding&&steps.spring!==1){
       const pace=rate*(sprint?1.55:1)*terrain*throttle
       if(ride<0)steer(velocity,dir.x,dir.z,pace,falling,dt)
       else velocity.lerp(dir.multiplyScalar(pace),1-Math.exp(-dt*12))
     }
     stamina=clamp(stamina+dt*(fighting.duel.blocking()?0:(ride<0&&saga.undertow.perk('Fleet')?5:0)+(wild.grip.active?-13:sprint?(ride<0&&wild.rank>=2?.8:1)*(save.coast?.ending==='open'?-9:-13)*(save.legacy==='roads'?.75:1):18+(ride<0&&wild.rank>=5?4:0)+(skills.level('vitality')>=12?2:0)+equipment.stats.stamina+(save.ports?.[7]?.taken?2:0)+(ride<0&&vital(15)?4:0)+(ride<0&&save.chronicle.gift==='road'?4:0))),0,100)
   }
   if(tech){
     velocity.copy(tech.dir).multiplyScalar(tech.stride||0)
     if(tech.freedom)velocity.addScaledVector(dir.clone().normalize(),rate*tech.freedom)
     const remaining=tech.m.contact-tech.age
     if(falling&&['dive','comet','vault'].includes(tech.m.form)&&remaining<.23){
       traversal.launch(min(-1,(traversal.surface(p.x,p.z)-p.y)/max(dt,remaining+dt)))
     }
   }
   const fromX=p.x,fromZ=p.z
   if(ride===2)alt=clamp(alt+(held('Space')-held('KeyC'))*dt*8,0,33)
   // Subdivide fast rides so a sprinting mount cannot pass through a trunk.
   closeSolids.length=0
   for(const a of world.solids){
     if(abs(p.x-a.x)<a.r+17&&abs(p.z-a.z)<a.r+17)closeSolids.push(a)
   }
   if(ride>=0&&abs(p.x)<32&&abs(p.z-40)<32)closeSolids.push(...estate.canFly)
   const byBell=abs(p.x)<30&&abs(p.z+80)<22
   if(ride>=2&&byBell)for(const beam of realm.belfry){
     if(p.y+2.45>beam.bottom)closeSolids.push(beam)
   }
   if(ride===3)alt=flight.skim(dt,closeSolids,held('KeyC'))
   const stride=dodge>0?12:velocity.length(),parts=max(1,Math.ceil(stride*dt/.52))
   let ground,parkour
   if(ride<0){
     const was=traversal.active?.kind
     const branch=!was&&!keep.above&&!keep.moving&&!director&&wild.branch(dt,velocity,input,closeSolids)
     if(branch&&branch.up!=null){
       traversal.launch(branch.up);input.jump=input.cut=input.enabled=false
       wild.win(branch.award)
     }
     const result=branch?.pose?{ground:floor(p.x,p.z),airborne:true,dy:0}:
       keep.advance(dt,p,velocity,traversal,closeSolids,input,fx,sound,hud)
     if(result.leapt)stamina=max(0,stamina-8)
     wild.land(dt,result.pose?.kind||(was==='climb'&&traversal.supported?'top':''),result.impact,
       sprint&&!director&&!tech&&!swim.active&&!wet&&!cast&&!parry&&!dodge&&stride>4)
     if(result.stepped){
       stamina=max(0,stamina-stepCost())
       steps.bound=1;company.lift()
       fx.emit(p,0x55e8fa,1.45,preferences.motion?3:12)
       if(!preferences.motion)fx.emit(p,0xffda73,.73,7)
       sound('roll')
     }
     parkour=result.pose;ground=result.ground;falling=result.airborne;dy=result.dy
     if(parkour&&was!==parkour.kind&&parkour.kind!=='climb')sound('step')
   }else{
     for(let j=0;j<parts;j++){
       p.addScaledVector(dodge>0?dash:velocity,dt/parts*(dodge>0?12:1))
       for(const a of closeSolids){
         if(a.top!=null?alt+footing(p.x,p.z)>=a.top:alt>=(a.h??2))continue
         repel(p,a)
       }
     }
     // Convert mount clearance to the new datum when crossing a hanging deck.
     const deck=shelf(p.x,p.z,p.y)
     const base=max(-.28,height(p.x,p.z),pierFloor(p.x,p.z))
     if(ride>=2&&ridingDeck!==deck){
       ridingDeck=deck
       alt=max(0,p.y-max(base,deck))
       if(ride===3)sky.alt=alt
     }
     ground=max(base,deck)+alt
     if(falling){p.y+=dy*dt;dy-=20*dt;if(p.y<=ground){falling=false;dy=0;p.y=ground}}
     else if(ride===3){
       const response=sky.plunge||sky.contact?55:alt>3?8:24
       p.y=sky.contact?ground:max(ground-alt,damp(p.y,ground,response,dt))
     }else p.y=damp(p.y,ground,28,dt)
   }
   const r=hypot(p.x,p.z)
   if(p.x<=surfaceLimit&&r>mapRadius){
     p.x*=mapRadius/r;p.z*=mapRadius/r
     if(boundary<t){boundary=t+4;hud.toast('The outer tide turns you back')}
   }
   if(ride>=0){
     save.ridden+=min(stride*dt,hypot(p.x-fromX,p.z-fromZ))
     if(save.ridden>=80){save.ridden-=80;gain('taming',skills.has('taming',19)?60:35,'',true)}
   }
   const speed=velocity.length()
   const e=enemyTarget(),f=hero.root
   let face=f.rotation.y
   if(tech)face=atan2(tech.dir.x,tech.dir.z)
   else if(ride===3&&alt>0)face=speed>1&&!sky.strafing&&!sky.dodge?atan2(velocity.x,velocity.z):atan2(aim.x,aim.z)
   else if(wild.grip.active)face=wild.grip.active.face
   else if(parkour)face=parkour.face
   else if((cast>.2||locked||parry>.3)&&e)face=atan2(e.pos.x-p.x,e.pos.z-p.z)
   else if(sight&&!sprint&&!dodge)face=atan2(aim.x,aim.z)
   else if(work)face=atan2(work.target.x-p.x,work.target.z-p.z)
   else if(wild.state.reach>.02&&near&&speed<.2)face=atan2(near.x-p.x,near.z-p.z)
   else if(dragon.carePhase&&speed<.3)face=atan2(dragon.root.position.x-p.x,dragon.root.position.z-p.z)+.39
   else if(t<ceremony)face=atan2(-aim.x,-aim.z)
   else if(speed>.3||cast>0){const m=cast>0?aim:velocity;face=atan2(m.x,m.z)}
   const delta=atan2(sin(face-f.rotation.y),cos(face-f.rotation.y))
   const turn=ride<0&&!tech&&!parkour?clamp(delta*(1-Math.exp(-dt*17)),-dt*14,dt*14):delta*(1-Math.exp(-dt*16))
   f.rotation.y+=turn
   f.position.copy(p)
   mounts.forEach((o,i)=>{
    const b=beasts[i],active=ride===i
    o.visible=active||(!save.tamed.includes(i)&&dist(b)<48)
    if(!o.visible)return
    if(active){o.position.copy(p);o.rotation.y=f.rotation.y}
    else{o.position.set(b.x,max(-.3,height(b.x,b.z)),b.z);o.rotation.y=atan2(p.x-b.x,p.z-b.z)}
    const oscillation=sin(t*(active&&speed>1?9:2.2))
    if(i===2)o.position.y+=.6+oscillation*.16
    const seat=animateMount(o,i,t,speed,active,dt)
    if(active)f.position.y=o.position.y+seat
   })
   if(work){
     work.age+=dt
     if(work.age>=work.duration){
       sound('take')
       const batch=work.batch,finished=work.finish()
       work=null
       if(finished&&batch&&local()){
         const next=queuePlan(save,skills.has('construction')).rows[0]
         if(next?.reason)hud.toast('Queue paused · '+next.reason)
         else if(next)action(home,next.item,null,true)
         else hud.toast('Build queue complete')
       }
     }
   }
   near=findSite()
   // Animate the distance left after collision resolution, in the ape's facing frame.
   const dx=p.x-fromX,dz=p.z-fromZ,travel=hypot(dx,dz),a=f.rotation.y
   if(ride===3)flight.update(dt,travel,turn)
   estate.pet(dt,p,dragon,fx,sound)
   dragon.tick(dt,t,ride,alt,f,travel,turn,closeSolids,ride===3?sky:null)
   company.update(dt,t,f,closeSolids,ride>=0||keep.above||!!director,locked)
   if(dueling())dragon.root.visible=false
   if(ride===3)flight.follow(dt)
   if(room)room.pose({x:p.x,y:p.y,z:p.z,heading:yaw,yaw:a,speed:travel/max(.001,dt),ride,alt,turn:turn/max(.001,dt),
     dy:ride===3?sky.vertical:dy,cast,dodge,hp:hp/maxHp(),element:starter.id,
     bank:sky.bank,barrel:sky.barrel,scale:dragon.root.scale.x,spell:lastSpell})
   const tracking=!!sight&&!tech&&!parkour&&!parry&&!work
   const cameraMotion=follow.tick(dt,{dx,dz,y:p.y,vertical:dy,air:falling,active:ride<0&&ceremony<=t&&!director,
     aim:tracking,range:e?dist(e.pos):30,sprint,roll:dodge,reduced:preferences.motion})
   const tight=cameraMotion.aim
   const pose=wild.tick(dt,t,ride<0&&!falling&&!wet&&!work&&!tech&&!cast&&!parry&&!dodge&&!locked&&!hurt&&!director&&speed<.18,near,a)
   // A recovery roll animates the body without granting dodge speed or invulnerability.
   if(tech||cast||parry||hurt||falling||dodge||work||parkour||ride>=0||swim.active)pose.roll=0
   const contact=hero.update(dt,t,{wild:pose,footwork:pose.roll?null:steps,greeting:max(buddy.pat||0,duo?.greeting()||0),slide:steps.weight,aimWeight:tight,technique:tech||fighting.duel.windup,concord:dragon.concordCast,guarded:fighting.guarded,style:save.style,speed:tech&&!tech.freedom?0:min(speed,travel/dt),ride:ride>=0,airborne:falling,cast,dodge:dodge||pose.roll,crowned:save.crowned,work:work?work.age/work.duration:dragon.carePhase,
     vertical:dy,clearance:p.y-ground,turnRate:turn/dt,dragonFlight:ride===3?sky:null,petting:!!dragon.carePhase,workType:work?.job?'craft':work?.s.type??'taming',floor:traversal.surface,parkour,
     moveX:(dx*cos(a)-dz*sin(a))/max(.001,travel),moveZ:(dx*sin(a)+dz*cos(a))/max(.001,travel),
     dodgeYaw:pose.roll?0:atan2(dash.x,dash.z)-f.rotation.y,hit:hurt/.46,parry,spell:lastSpell,spellBranch:spellTicket?.branch,locked:!!locked||tight>.35,
     strafe:locked||tracking?side:0,backwards:(!!locked||tracking)&&axis<0,combo})
   if(ride>=0&&!falling&&alt<1)step+=travel
   footprints(p,t,contact,ride>=0,dragon)
   scatterStep(p,t,dx,dz,dy,falling,dodge,contact,ride<0&&!preferences.motion)
   if(ride>=0?step>=3:contact){
     step=0;sound(wet?'splash':'step')
     if(wet)fx.emit(v(p.x,.03,p.z),0x8adecd,1.1,3)
   }
   workVfx()
   const boss=e&&(e.boss||e.seal)&&(e.chasing||e.locked||e.wind>0||dist(e.pos)<24)
   bossFocus=damp(bossFocus,boss?1:0,7,dt)
   shoulder=damp(shoulder,ride<0&&ceremony<=t?1:0,9,dt)
   // Back the camera out as a tall boss closes. Leave the foreground clear
   // for attack warnings and enough headroom for raised arms and wings.
   const size=locked?T.MathUtils.smoothstep(locked.h,3,7)*(1-.7*T.MathUtils.smoothstep(dist(locked.pos),7,29)):0
   tallTarget=damp(tallTarget,size,7,dt)
   const focus=ride===3?sky.focus:ride===2?2.65:ride>=0?2.2:1.28+shoulder*(.48-.27*lockWeight)-pose.cameraDip*(1-lockWeight)
   const cine=tech?.m.ultimate&&!preferences.motion?tech:null
   const dolly=cine?sin(PI*cine.age/cine.m.duration):0
   const release=cine?T.MathUtils.smoothstep(cine.age,cine.m.contact-.2,cine.m.contact+.14):0
   const high=save.style==='sky'?max(0,p.y-ground):0
   const surge=boss&&!preferences.motion&&e.risingUntil>t?sin(PI*(e.risingUntil-t)/.62):0
   const wide=max(2,zoom+surge*1.7+dolly*(release*4.7-1.25)+high*.66)+(ride===3?sky.distance:ride>=0?2.1:0)+lockWeight*.85+tallTarget*2.48
   const distance=T.MathUtils.lerp(wide-shoulder*.24+cameraMotion.run*.41+cameraMotion.roll*.87,2.58,tight)
   const incline=T.MathUtils.lerp(min(1.43,pitch+(ride===3?sky.incline:0)),.17-.13*bossFocus-.08*tallTarget,lockWeight)
   look.copy(p);look.y+=dolly*.56-high*.38+focus+.27*bossFocus+.22*lockWeight+min(1.03,max(0,arm*.34-focus-.49))*tallTarget
   look.y=T.MathUtils.lerp(look.y,p.y+1.39,tight)+cameraMotion.y
   look.x+=cameraMotion.x;look.z+=cameraMotion.z
   cameraGoal.copy(look).addScaledVector(aim,-distance*cos(incline))
   if(cine?.m.duel&&!e?.attack){
     const arc=dolly*(1-release*1.35)*(cine.m.route==='apex'?1.6:-1.6)
     cameraGoal.x+=aim.z*arc;cameraGoal.z-=aim.x*arc
   }
   cameraGoal.y+=distance*sin(incline)+(.35*bossFocus+surge*.72)*(1-tight)
   // The two unequal offsets place the wizard to the left and converge on
   // the target at mid range. Fold the shoulder back in near obstacles.
   const sideX=cos(yaw),sideZ=sin(yaw)
   const offset=T.MathUtils.lerp(((ride===3?sky.offset:shoulder)+dolly*(1-release)*1.65)*T.MathUtils.smoothstep(distance,1,4.3),.91,tight)
   cameraGoal.x+=sideX*offset*1.25;cameraGoal.z+=sideZ*offset*1.25
   if(ride===3){
     cameraGoal.x+=sideX*sky.turnLead;cameraGoal.z+=sideZ*sky.turnLead
     // Clear the tops of nearby towers without pushing the camera through a wing.
     let overhead=0
     if(alt>3)for(const a of closeSolids){
       if(a.person||a.cutaway)continue
       const dx=a.x-p.x,dz=a.z-p.z
       const along=clamp(-(dx*aim.x+dz*aim.z)/distance,0,1)
       const r=hypot(dx-(cameraGoal.x-p.x)*along,dz-(cameraGoal.z-p.z)*along)
       const overlap=1-T.MathUtils.smoothstep(r,a.r+.7,a.r+4)
       const rise=(a.top??(height(a.x,a.z)+(a.h??6)))+1.2-look.y
       if(rise>0)overhead=max(overhead,overlap*clamp(rise/max(.33,along)-(cameraGoal.y-look.y),0,9))
     }
     sky.overhead=damp(sky.overhead||0,overhead,overhead>sky.overhead?10:4,dt)
     cameraGoal.y+=sky.overhead
   }
   // Look over people passing through the camera arm. Treating a villager
   // as a stone wall snaps the camera straight up during conversations.
   let headroom=0
   for(const a of closeSolids)if(a.person){
     const x=a.x-p.x,z=a.z-p.z
     const along=-(x*aim.x+z*aim.z)
     if(along<=0||along>distance+.65)continue
     const lateral=abs(x*sideX+z*sideZ-offset*1.25*along/distance)
     const overlap=1-T.MathUtils.smoothstep(lateral,.28,1.18)
     const rise=height(a.x,a.z)+a.h+.28-look.y-(cameraGoal.y-look.y)*along/distance
     headroom=max(headroom,overlap*clamp(rise*distance/max(1,along),0,2.55))
   }
   crowdLift=damp(crowdLift,headroom,headroom>crowdLift?13:6,dt)
   // Slide to the free shoulder when a tall actor crosses behind the ape.
   const shoulderRoom=crowdLift*.84
   cameraGoal.x+=sideX*shoulderRoom;cameraGoal.z+=sideZ*shoulderRoom
   cameraGoal.y+=crowdLift
   // Contract immediately when a wall comes between the camera and player,
   // and ease back out when the view clears. Close walls lift the view.
   let clearance=distance
   // The pillars and backdrop start just outside the 18 m arena ring.
   // Keep the camera on the fighting side of them as an ultimate pulls
   // back. Leave space for the shoulder when fighting at the perimeter.
   const rangeToCenter=dueling()?hypot(p.x-1950,p.z):boss&&e.boss&&ride<0?hypot(p.x-e.x,p.z-e.z):Infinity
   const arena=rangeToCenter<21
   const arenaLimit=dueling()?10.7:max(17.65,rangeToCenter+3.4)+distance*T.MathUtils.smoothstep(rangeToCenter,17,21)
   const samples=Math.ceil(distance/.19)
   for(let i=1;i<=samples;i++){
     const q=probe.lerpVectors(look,cameraGoal,i/samples)
     if(arena&&(dueling()?hypot(q.x-1950,q.z):hypot(q.x-e.x,q.z-e.z))>arenaLimit){
       clearance=max(.13,(i-1)*distance/samples)
       break
     }
     if(q.y<max(swim.active?-Infinity:.24,height(q.x,q.z)+.34)||closeSolids.some(a=>!a.person&&!a.cutaway&&cameraBlocked(a,q,height))
       ||(byBell&&realm.belfry.some(a=>cameraBlocked(a,q,height)))){
       clearance=max(.13,(i-1)*distance/samples)
       break
     }
   }
   if(ride<0)for(const other of enemies){
     if(other.h<4||other.dead||!other.o.visible)continue
     clearance=min(clearance,distance*giantClearance(look,cameraGoal,other.pos,other.h))
   }
   arm=min(clearance,damp(arm,clearance,10,dt))
   // When a tower forces the camera forward, lift it clear of a grown
   // dragon's back and wing arc while keeping the wall test intact.
   const clearanceScale=ride===3?max(1,dragon.root.scale.x):1
   const lift=1-T.MathUtils.smoothstep(arm,0,min(distance,3.35*clearanceScale))
   cameraGoal.lerpVectors(look,cameraGoal,arm/distance)
   const targetOffset=(.96*offset-.28*shoulderRoom)*(1-lift)*arm/distance
   look.x+=sideX*targetOffset;look.z+=sideZ*targetOffset
   cameraGoal.y+=lift*(ride>=0?4.4*clearanceScale:3.6)
   look.addScaledVector(aim,lift*.58)
   // Converge on the very same chest point used by discharge(). Retain
   // free orbit when the assist target is behind or well off axis.
   const mark=queued?.e&&!queued.e.dead?queued.e:e
   const forward=mark?(mark.pos.x-p.x)*aim.x+(mark.pos.z-p.z)*aim.z:0
   const align=mark?T.MathUtils.smoothstep(forward/max(.01,dist(mark.pos)),.84,.995):0
   if(tight>.001&&align>0){
     probe.copy(mark.pos);probe.y+=mark.h*.53
     probe.lerpVectors(cameraGoal,probe,arm/(forward+arm))
     probe.y-=.12
     convergence.lerp(probe.sub(look).multiplyScalar(align),1-Math.exp(-dt*18))
   }else convergence.multiplyScalar(Math.exp(-dt*13))
   look.addScaledVector(convergence,tight*(1-lift))
   stagger=max(0,stagger-dt)
   if(!preferences.motion)cameraGoal.y+=stagger*.6*sin(t*74)
   reactions.camera(dt,look,yaw)
   wild.camera(cameraGoal,look)
   camera.position.copy(cameraGoal);camera.lookAt(look)
   choir.frame(t)
   if(ride===3)flight.cameraFx(dt)
   else if(Math.abs(camera.fov-cameraMotion.fov)>.01){
     camera.fov=cameraMotion.fov;camera.updateProjectionMatrix()
   }
   const ring=$('spellSight')
   ring.hidden=tight<.1
   if(!ring.hidden){
     if(mark){probe.copy(mark.pos);probe.y+=mark.h*.53}
     else{probe.copy(p).addScaledVector(aim,28);probe.y+=.8}
     camera.updateMatrixWorld()
     probe.project(camera)
     ring.hidden=abs(probe.x)>.98||abs(probe.y)>.97||abs(probe.z)>1
     ring.style.left=(50+50*probe.x)+'%';ring.style.top=(50-50*probe.y)+'%'
     ring.style.opacity=tight
     ring.style.transform='translate(-50%,-50%) scale('+(1+.4*cast+.15*(1-tight))+')'
     ring.classList.toggle('hit',!!mark&&mark.flash>0)
     ring.classList.toggle('acquired',!!mark&&!blocked(mark))
   }
   $('overlay').classList.toggle('focusShot',tight>.2)
   lightHatch(dragon.camera(camera,look))
   const buildJob=work?.s===home&&!work.job&&(work.project||save.house<3)?work:null
   estate.tick(dt,t,p,camera,look,aim,buildJob,preferences.motion,fx,pitch,zoom)
   realm.training.cutaway(p,camera.position)
 }
 let director=null,course=null,handoff=null
 function startAutoplay(){
   if(duels.active)return hud.toast('Finish or retire from your trial first')
   if(director||trial)return
   if(keep.above)return hud.toast('Take the sun lift down before starting Autoplay')
   if(!autoplay&&p.x>surfaceLimit)return hud.toast('Leave the vault to travel above ground')
   handoff?.remove()
   keys.clear();drag=buffered=null
   const previousZoom=zoom,previousPitch=pitch
   const onStop=message=>{
     director=course=null
     keys.clear();drag=buffered=work=null;jumpPressed=false
     fighting.clearBuffer()
     zoom=previousZoom;pitch=previousPitch;hudDue=0
     const saved=persist()
     handoff=hud.toast(message+'  ·  '+(saved?'You’re in control':'Save unavailable'),3500)
   }
   director=createAutoplay({
     save,skills,keys,enemies,handle,lock,homeCost,starter,slot,sites,beasts,tameCost,bounties,
     onStop:autoplay?null:onStop,distance:dist,p,solids:world.solids,sky,
     face(target){course=target},
     get aligned(){return !course||((course.x-p.x)*aim.x+(course.z-p.z)*aim.z)>.91*dist(course)},
     get stamina(){return stamina},get speed(){return velocity.length()},
     get grown(){return dragon.grown},get alt(){return alt},
     get time(){return t},get inCombat(){return quiet>0},
     get busy(){return !!work},get site(){return near},get hp(){return hp},get ride(){return ride},
     cut(x,z,angle=0,incline=.23,distance=5.6){
       teleport(x,z)
       yaw=angle;pitch=incline;zoom=arm=distance
       hero.root.rotation.y=PI-yaw
     }
   })
 }
 bindPlayer({
   mode(){
     if(director||lens.active)return 'watch'
     if(training.active)return 'practice'
     if(muted()||designer.active)return 'off'
     if(ride===3)return 'dragon'
     if(ride===2)return 'owl'
     if(swim.active)return 'water'
     if(wild.grip.active||traversal.active?.kind==='hang')return 'grip'
     return work?'work':'foot'
   },
   get riding(){return ride>=0},
   look(dx,dy,soft=false){
     if(training.active||muted())return
     dragon.skip()
     if(locked){if(soft)return;lock(null)}
     const speed=preferences.sensitivity/100
     yaw+=dx*.0068*speed;pitch=clamp(pitch+dy*.0054*speed,-.18,1.16)
   },
   zoom(ratio){if(!training.active)zoom=clamp(zoom*ratio,2.7,11)},
   tap(){if(!training.active){dragon.skip();if(!muted()&&!director)save.duelMouse&&ride<0?handle('Comma'):attack(0)}},
   press(code){
     if(director||lens.active){
       const event={code:code==='Pause'||code==='KeyF'?'Escape':code,preventDefault(){}}
       if(director)director.keydown(event)
       else lens.key(event)
     }else if(training.active)training.input(code)
     else if(!muted())handle(code)
   },
   release(code){
     if(training.active)return training.input(code,true)
     if(muted()||director||keys.has(code))return
     if(code==='Period')fighting.duel.input('up')
     if(code==='Space')steps.cut=true
   },
   cancel(){
     if(training.active)training.clearInput()
     if(!director&&!keys.has('Period'))fighting.clearBuffer()
   }
 })
 if(autoplay)startAutoplay()
 function frame(now){
   const elapsed=min(director ? .2 : .06,(now-last)*.001||.016);last=now
   requestAnimationFrame(frame)
   // Render frame zero for loading, then wait for the player to enter.
   // Capture and QA scripts instrument the first literal gameplay draw below.
   if(court.active){if(!document.hidden)court.draw(elapsed);return}
   if(designer.active){designer.frame();draw(t, p);return}
   if(muted()||document.hidden||(now && $('overlay').hidden)||director?.paused){
     if(saga.open&&!document.hidden)saga.conversation(elapsed,drawPhoto)
     steps.chain=0;steps.cut=jumpPressed=false;traversal.cancelInput()
     return
   }
   if(!training.active&&!director&&!trial&&!autoplay&&court.begin())return
   const duration=elapsed*(director?.speed??1)
   const frameSteps=director?max(1,Math.ceil(duration/.05)):1
   const running=director
   for(let i=0;i<frameSteps&&director===running&&!director?.paused;i++)advance(duration/frameSteps)
   if(director?.showHome){
     camera.position.set(6,10,18)
     camera.lookAt(0,save.house===3?6.5:4,40)
   }
   draw(t,p)
 }
 function advance(elapsed){
   if(training.active)return training.tick(elapsed)
   // Slow only the portion within the impact beat. Keep input and rendering live.
   const beat=min(impactTime,elapsed)
   impactTime-=beat
   const dt=elapsed-(preferences.motion?0:beat*.77)
   if(steps.chain>0){
     if(muted()||ride>=0||work||fighting.action)steps.chain=0
     else if(!dodge){steps.chain=0;handle('KeyF')}
     else steps.chain=max(0,steps.chain-dt)
   }
   const duration=steps.quick?.245:.46
   const rollSpeed=dodge>0?rollRate(dodge-dt/duration,dt,duration):0
   t+=dt;quiet-=dt;hurt=max(0,hurt-dt);cast=max(0,cast-dt/castDuration);dodge=max(0,dodge-dt/duration)
   parry=max(0,parry-dt/.55);iframe=max(0,iframe-dt)
   if(t>comboEnd)combo=0
   if(quiet<0)hp+=dt*((save.coast?.ending==='veil'?2.4:1.4)*skills.speed('vitality')+(vital(11)?1:0)+(save.chronicle.gift==='kin'?1:0))
   hp=min(hp,maxHp())
   mana=min(100,mana+dt*((saga.undertow.perk('Choir')?4:0)+(save.story.moth?12:9)+(scene.userData.haven?5:0)+equipment.stats.mana+(vital(13)?3:0)))
   cool.forEach((n,i)=>cool[i]=max(0,n-dt))
   fighting.advance(dt,t)
   motion(dt,rollSpeed)
   duels.tick(dt)
   if(chronicle.tick(dt))iframe=max(iframe,3)
   mire.tick(dt);races.tick(dt,t)
   if(t>awardDue){awardDue=t+3;if(!mire.active&&!races.active&&quiet<=0&&!director)award()}
   save.worldTime=room?readTime()+room.time:save.worldTime+dt
   save.played=(save.played||0)+dt
   const front=wardWeather(saga.undertow.u,p,forecast(save.worldTime,p.x,p.z,p.y))
   if(front.beacon&&quiet<0)hp=min(maxHp(),hp+dt*2*front.beacon)
   weather(p,t,front,preferences.motion)
   wild.atmosphere()
   runners.tick(t,dt,front,!!director||trial||duels.active||alt>5)
   listen(dt)
   document.body.classList.toggle('counterTime',challenge.slowed(t)&&!preferences.motion)
   if(t>hudDue){
     weatherSound(front)
     const status=clockLabel(save.worldTime)+'  ·  '+front.label
     if(almanac.textContent!==status)almanac.textContent=status
   }
   if(buffered&&t>buffered.until)buffered=null
   if(buffered)spell(buffered.i,false)
   else if(held('Digit1')&&!fighting.pending)attack(0,false)
   scene.userData.crewAway=!!(director||trial||duels.active||ride>=0||keep.above||p.x>surfaceLimit)
   reactions.beforeAnimation()
   projectiles(dt);fighting.resolve(dt);monsters(dt,front);reactions.tick(dt)
   duo?.update(dt)
   combat.tick(dt,t,$('spellSight').hidden?locked:null,camera);floatHits(dt);threats(p,enemies,inDanger);fx.tick(dt);realm.tick(t,p)
   court.tick(t,!trial&&!director&&!duels.active&&!work&&ride<0&&!enemies.some(e=>e.chasing&&!e.dead),t<ceremony)
   saga.update(dt,t)
   world.update(dt,t,p)
   growth.tick(dt)
   if(!dueling()&&!raiding()&&Math.hypot(p.x,p.z)>152&&equipment.inventory.state.regions.length<4){
     const id=rewardRegions[Math.abs(p.x)>Math.abs(p.z)?(p.x<0?0:1):(p.z>0?2:3)]
     if(rewards.discover(id)){persist();hud.toast('New region · Trail supplies · I to inspect')}
   }
   drops.tick(dt)
   if(t>hudDue){
    growth.check()
    hudDue=t+.066
    hud.setPowers(t,attuned,iceShell)
    chronicle.survey(t,yaw)
    if(!dueling())hud.compass(yaw)
    hud.stats(hp/maxHp()*100,mana,stamina,cool.map((n,i)=>min(1,n/cooldown(skills,i))),combo,max(0,comboEnd-t)/chainWindow,cool,fighting)
    styleHud.update(buffered?.i,t<streak.until?streak:null)
    if(director&&!work)hud.prompt('')
    else if(wild.grip.active)hud.prompt(wild.grip.active.kind==='tree'?'Spring off   ·   Move to climb   ·   C to drop':'Release to launch   ·   C to drop',0,'Space')
    else if(swim.active)hud.prompt('')
    else if(traversal.active?.kind==='hang')hud.prompt('Climb   ·   Move sideways to shimmy   ·   C to drop',0,'Space')
    else if(traversal.active?.kind==='wall')hud.prompt('Kick off',0,'Space')
    else if(traversal.active)hud.prompt('')
    else if(work){
      const [lo,hi]=timingBand(work.duration)
      const task=work.job?.name||work.project?.name||(work.s===home?(tiers[save.house+1]||'Crafting camp ward'):work.s.label)
      const hint=work.perfect==null?'Tap E in gold':work.perfect?'Perfect · River pearl':'Standard yield'
      const band='<span class="trade-band" style="--lo:'+lo*100+'%;--hi:'+hi*100+'%"></span>'
      hud.prompt(director?task:task+' · '+(work.marks?buildHint(work):hint+band),work.age/work.duration,'Esc')
    }
    else if(ride===3)hud.prompt('')
    else if(ride>=0)hud.prompt(ride>=2?'Dismount  ·  Space rise  ·  C descend':'Dismount '+beasts[ride].name,0,'R')
    else if(falling&&save.koda.read){
      const ready=windReady()&&traversal.canStep(p)&&!dodge&&!fighting.action&&cast<.25&&parry<.25
      hud.prompt(ready?'Windstep  ·  '+stepCost()+' stamina':'',0,'Space')
    }
    else if(keep.level&&!near)hud.prompt(keep.location(p)+(keep.tower?' · Return to the disk':' · Decorate'),0,keep.tower?'E':'⇧ I')
    else{
      const cue=buddy.prompt(locked||enemyTarget(true))
      const message=siteLabel(near)
      if(t<ceremony||dodge>0||parry>0||cast>0||fighting.action)hud.prompt('')
      else if(message)hud.prompt(message+(cue?'   <kbd>7</kbd> '+cue:''))
      else hud.prompt(cue,0,'7')
    }
    hud.target(ride===3?flight.stats(hp/maxHp(),stamina):t<ceremony?null:enemyTarget(true),t);$('hit').style.opacity=hurt*1.5
   }
   director?.tick(dt)
 }
 let duo
 if(room){
   const {createDuoWorld}=await import('./duo-world.js')
   let savedStats
   function injure(amount,label){
       if(muted()||dueling()||document.hidden||$('overlay').hidden||iframe>0||alt>2.5)return false
       if(dodge||parry>.38||sky.dodge||p.y-floor(p.x,p.z)>1.15){
         hit(p,'Evaded · +15 mana','#89ffdd',2.3);mana=min(100,mana+15)
         return false
       }
       hp-=amount;hurt=.46;quiet=4;stagger=.14;iframe=.5;haptics.hurt(amount)
       sound('impact',1);hit(p,label+' · −'+amount,'#ff936f')
       if(hp<=0){
         teleport(...spawn());hp=maxHp();mana=stamina=100;iframe=2
         if(!raiding())hud.reveal('Returned to Lantern Mire')
       }
       return true
   }
   duo=await createDuoWorld({room,scene,camera,load,fx,floor,p,save,equipment,enemies,combat,hit,hud,
     controls:()=>({ride,hp,alt,muted:muted(),yaw,dodge}),injure,
     pulse(center){if(dist(center)<=13)injure(18,'Bell shock')},
     teleport(x,z,face=0){
       saga.close();skills.close();$('panel').close();$('system').close()
       teleport(x,z);yaw=face;pitch=.125;hero.root.rotation.y=PI-face
       near=null;hudDue=0
     },
     duelState(phase){
       if(phase==='start')savedStats={hp,mana,stamina,cool:[...cool]}
       if(phase==='round'){
         hp=maxHp();mana=stamina=100;cool.fill(0)
         parryReady=stagger=iframe=hurt=quiet=0
       }
       if(phase==='end'&&savedStats){
         hp=savedStats.hp;mana=savedStats.mana;stamina=savedStats.stamina
         cool.splice(0,cool.length,...savedStats.cool)
         savedStats=null
       }
     }})
 }else if(trial){
   p.set(22,floor(22,44)+34,44)
   rideOn(3)
   alt=sky.alt=34
   yaw=-.19;pitch=.082;hero.root.rotation.y=PI-yaw
   sky.air=1;arm=10
 }
 function drawPhoto(){draw(t,p)}
 frame(0);
 await stage('Passage open',100)
 if(!handheld)warm()
 if(!persist())hud.toast('Local save unavailable · Progress is temporary')
 else if(room)hud.toast('Alternate hits for Twin Strike',4200)
 else if(trial)hud.toast(document.body.classList.contains('usingPad')?glyph('Free flight · Left stick to fly and bank · L3 surge'):handheld?'Free flight  ·  No saves  ·  Left thumb to fly and bank':'Free flight  ·  No saves  ·  W fly  ·  A / D turn  ·  G hide HUD',6500)
 else if(first&&!autoplay)hud.toast(document.body.classList.contains('usingPad')?glyph('Left stick to move · Right stick to look · □ interact'):handheld?'Left thumb to move   ·   Drag to look   ·   Tap gold prompts':'WASD to move   ·   Drag to look   ·   E to interact',6500)
}
