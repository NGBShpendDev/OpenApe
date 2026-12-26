import {elementOf} from './dragon-elements.js'
import {dragonId} from './paths.js'

// All three gates cost two points including the foundation. The art is
// earned with its gate. Its two evolutions cost no further talent points.
export const gates=[1,5,3]
export const stages=['I','II','III']
const combat=['magic','staff','elements','warden','sky']
const blood=['fire','ice','dark']
export const isCombat=id=>combat.includes(id)
export const sourceOf=id=>blood.includes(id)?'dragon':id
export const stageAt=level=>level>=10?3:level>=5?2:1
// Form, contact time, base reach, hit radius, secondary contact spacing.
const shapes={
 lance:['line',.32,20,1.35,.19],rift:['line',.44,12,1.95,.22],
 volley:['target',.33,24,3,.16],meteor:['target',.52,22,4,.27],
 siphon:['target',.37,18,3.4,.21],snare:['target',.39,20,4.1,.23],
 sweep:['circle',.31,4.8,4.8,.21],bell:['circle',.5,5.4,5.4,.26],
 ward:['circle',.28,5,5,.24],bloom:['circle',.4,6,6,.27],
 rush:['dash',.3,10,3.8,.19],vault:['leap',.48,9,4.6,.23],
 fan:['cone',.3,8,6,.2],claw:['cone',.22,5,4,.2]
}
const art=(name,form,element,power,effect,evolution,options={})=>
 ({name,form,element,power,effect,evolution,...options})
export const arts={
 magic:[
  art('Sunpiercer','lance','sun',74,'detonate','scorch'),
  art('Orbiting Stars','volley','astral',34,'mark','charge',{hits:2}),
  art('Lunar Tether','siphon','soul',48,'drain','freeze')],
 staff:[
  art('Reed Dance','sweep','leaf',32,'vigor','reap',{hits:2}),
  art('Thread the Needle','rush','jade',64,'expose','refresh'),
  art('Mountain Bell','bell','earth',86,'stagger','crush')],
 elements:[
  art('Undercurrent','rift','water',62,'soak','freeze'),
  art('Storm Relay','volley','storm',36,'conduct','mana',{hits:2}),
  art('Basalt Rain','meteor','fire',84,'melt','scorch')],
 warden:[
  art('Oathbreaker','fan','sun',67,'revenge','expose'),
  art('Mirror Shield','ward','jade',47,'riposte','charge'),
  art('Mercy Chime','bloom','light',34,'heal','shell')],
 sky:[
  art('Talon Drop','vault','rose',78,'execute','vigor'),
  art('Cloud Ladder','sweep','wind',45,'rise','refresh'),
  art('Gale Scissors','fan','storm',33,'air','stagger',{hits:2})],
 fire:[
  art('Cinder Maw','fan','fire',64,'scorch','execute'),
  art('Ember Spear','lance','sun',68,'kindle','bond'),
  art('Phoenix Roost','bloom','fire',38,'mend','heal')],
 ice:[
  art('Glacier Fang','claw','ice',54,'shatter','expose'),
  art('Hail Chain','volley','water',26,'freeze','bond',{hits:2}),
  art('Rime Bastion','ward','ice',44,'shell','freeze')],
 dark:[
  art('Night Stalker','rush','soul',54,'execute','drain'),
  art('Eclipse Flare','meteor','astral',70,'drain','bond'),
  art('Hollow Moon','snare','soul',45,'expose','mend')],
 vitality:[
  art('Redline','claw','rose',38,'fury','reap',{hits:2}),
  art('Iron Pulse','bell','light',51,'shell','vigor'),
  art('Second Spring','bloom','leaf',30,'heal','mana')],
 fishing:[
  art('Harpoon','lance','water',55,'soak','stagger'),
  art('Cast Net','snare','jade',32,'root','soak'),
  art('Pearl Tide','sweep','light',42,'mana','heal')],
 cooking:[
  art('Pan Flare','fan','fire',52,'scorch','vigor'),
  art('Coalsong','ward','sun',33,'vigor','shell'),
  art('Herbal Broth','bloom','jade',24,'heal','cleanse')],
 woodcutting:[
  art('Felling Arc','fan','earth',71,'crush','execute'),
  art('Split Trunk','rift','leaf',57,'stagger','expose'),
  art('Heartwood Hide','ward','earth',31,'shell','heal')],
 construction:[
  art('Pile Driver','bell','earth',72,'crush','stagger'),
  art('Keystone','rift','sun',60,'expose','vigor'),
  art('Palisade','ward','jade',39,'shell','root')],
 foraging:[
  art('Briar Patch','snare','leaf',41,'root','drain'),
  art('Spore Cloud','siphon','soul',34,'mana','expose'),
  art('Dewfall','bloom','water',29,'cleanse','heal')],
 taming:[
  art('Marsh Stampede','rush','earth',55,'stagger','charge'),
  art('Pack Hunt','claw','leaf',31,'execute','vigor',{hits:2}),
  art('Beast Call','bloom','wind',38,'mend','shell')]
}
// The style slot also changes ordinary combo payoffs. These modifiers are
// applied to one emitted echo, never to the common milestone definition.
const echoesByPath={
 magic:[
   {mark:5,text:'Mark survivors for 5s.'},
   {radius:2,text:'Expand the blast by 2 m.'},
   {mana:9,text:'Restore 9 extra mana.'}],
 staff:[
   {hp:6,text:'Restore 6 HP.'},
   {recover:2,text:'Recover 2s of your style art cooldown.'},
   {stagger:1,text:'Interrupt ordinary foes for 1s.'}],
 elements:[
   {soak:5,text:'Soak survivors for 5s.'},
   {conduct:true,text:'Double echo damage to wet targets.'},
   {melt:true,text:'Deal 75% more echo damage to frozen targets.'}],
 warden:[
   {open:2,text:'Expose survivors for 2s.'},
   {riposte:3,text:'Prime Riposte for 3s.'},
   {hp:10,text:'Restore 10 extra HP.'}],
 sky:[
   {execute:true,text:'Double echo damage below half health.'},
   {charge:12,text:'Gain 12 extra ultimate charge.'},
   {radius:3,text:'Widen the storm by 3 m.'}]
}
export function echoPower(echo,foe,now){
 const path=echo.path
 if(path?.conduct&&foe.soaked>now||path?.execute&&foe.hp<foe.max*.5)return echo.power*2
 if(path?.melt&&foe.frozen>now)return echo.power*1.75
 return echo.power
}
const hues={sun:0xffb13c,astral:0xb194ff,soul:0xf484ff,leaf:0xc2ef56,jade:0x54ffd3,earth:0xff9052,
 water:0x4adbff,storm:0x80afff,fire:0xff5732,light:0xffed8c,rose:0xff73aa,wind:0xaffff8,ice:0x83eaff}
export const effects={
 detonate:'Double damage against marked foes. Consumes the mark.',mark:'Mark targets for 6s.',drain:'Steal up to 18 HP.',
 vigor:'Recover 18 stamina on hit.',expose:'Expose for 2s (+25% incoming damage).',stagger:'Interrupt ordinary foes for 1.3s.',
 soak:'Soak for 7s.',conduct:'Double damage to soaked targets.',melt:'Double damage against wet or frozen foes.',
 revenge:'Double damage during a Riposte window.',riposte:'Guard immediately and prime Riposte for 4s.',
 heal:'Recover 20 HP.',execute:'Deal 70% more below half health.',rise:'Launch into the air and prime a dive.',
 air:'Deal 60% more while airborne.',scorch:'Burn for 3s.',kindle:'Double damage against burning foes.',
 mend:'Restore 32 dragon HP.',shatter:'Double damage to frozen foes.',freeze:'Freeze for 2s.',
 shell:'Take 30% less damage for 4s.',fury:'Deal up to double damage as health falls.',root:'Bind ordinary foes for 2.2s.',
 mana:'Restore 20 mana on hit.',crush:'Heavy guard break pressure.',cleanse:'Clear frost and gain 1s of immunity.',
 charge:'Gain an extra 18 ultimate charge on hit.',reap:'Heal 8 HP per victim, up to 24.',refresh:'Refresh your first two techniques on hit.',
 bond:'Gain 25 dragon ultimate charge on hit.'
}
// Use the same elemental vocabulary as weapon techniques. Untyped
// physical and healing arts leave an enemy's current aura intact.
const aura={fire:'fire',water:'water',ice:'ice',wind:'wind',storm:'lightning',soul:'dark'}
const rangeText={line:'Piercing line',target:'Targeted blast',circle:'Radial pulse',dash:'Lunge',leap:'Leaping slam',cone:'Forward arc'}
export function branchMove(id,side,level){
 const base=arts[id]?.[side]
 if(!base)return null
 const [shape,contact,reach,radius,delay]=shapes[base.form]
 const rank=stageAt(level),hits=(base.hits||1)+Number(rank===3)
 const beats=Array.from({length:hits},(_,i)=>contact+i*delay)
 const field=!isCombat(id)
 const effectsNow=[base.effect,...(rank>=2?[base.evolution]:[])]
 const cost=field?18:id==='elements'||id==='magic'?22:20
 const resource=field||id==='staff'||id==='sky'||id==='warden'?'stamina':'mana'
 return {...base,art:true,aura:aura[base.element],path:echoesByPath[id]?.[side],source:id,side,rank,shape,contact,beats,resource,cost,field,
   remote:shape==='target',travel:shape==='dash'||shape==='leap'?reach-1:0,
   duration:beats.at(-1)+(contact>.4?.43:.34),reach,radius:radius*(rank===3?1.24:1),
   power:Math.round(base.power*(1+Math.min(20,Math.max(0,level-3))*.014)),
   cd:(field?11:6.5)-(rank-1)*.65,color:hues[base.element],effects:effectsNow,
   description:rangeText[shape]+' · '+(shape==='circle'&&rank===3?+(radius*1.24).toFixed(1):reach)+' m'}
}

// One remembered weapon art per style, one shared field slot. Derive
// eligibility from the live record after a refund or a bloodline change.
export function createArts(save,skills,book,persist){
 const picks=save.branchArts??={}
 const cache=new Map()
 const dragon=()=>dragonId(elementOf(save.dragon).id)
 const record=id=>isCombat(id)&&id!=='magic'?book.data[id]:save.skills[sourceOf(id)]
 function knows(id,side){
   return !!arts[id]?.[side]&&(sourceOf(id)!=='dragon'||dragon()===id)&&!!record(id)?.learned.includes(gates[side])
 }
 const level=id=>isCombat(id)?book.level(id):skills.level(sourceOf(id))
 function choice(id){
   const pick=picks[id]
   if(knows(id,pick))return pick
   return gates.findIndex((_,side)=>knows(id,side))
 }
 const fields=Object.keys(arts).filter(id=>!isCombat(id))
 function equipped(field,style=save.style){
   const id=field?(fields.includes(picks.field)&&choice(picks.field)>=0?picks.field:fields.find(k=>choice(k)>=0)):style
   if(!id)return null
   const side=choice(id)
   if(side<0)return null
   const lv=level(id),old=cache.get(id)
   if(old?.lv===lv&&old.side===side)return old.move
   const move=branchMove(id,side,lv)
   cache.set(id,{lv,side,move})
   return move
 }
 function equip(id,side){
   if(!knows(id,side))return false
   picks[id]=side
   if(!isCombat(id))picks.field=id
   persist()
   return true
 }
 return {equip,knows,equipped}
}

export function inFootprint(m,at,dir,pos,edge=0){
 const x=pos.x-at.x,z=pos.z-at.z,forward=dir.x*x+dir.z*z,d=Math.hypot(x,z)
 if(Math.abs(pos.y-at.y)>Math.max(4,m.radius))return false
 if(m.shape==='line')return forward>=0&&forward<=m.reach&&Math.abs(dir.z*x-dir.x*z)<=m.radius
 if(m.shape==='cone')return d<=m.reach+edge&&forward>=d*(m.rank===3?.25:.52)
 return d<=m.radius+(m.remote?0:edge)
}
