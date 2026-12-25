import {districtGoal,chapterDone} from './marches.js'
import {portTitle,portGoal,guildDone} from './ports.js'
import {chartTitle,chartGoal} from './shoals.js'
import {ferryTitle,ferryGoal} from './crossing.js'
import {chosenVault,discovery,allRelics,vaults} from './depths.js'
// Named story gates and encounters, in metres. The four boss bits stay
// independent of the original three guardian bits in the first save format.
export const territories=[
 {id:'ash',name:'Ashen Caldera',x:-1,z:0,boss:'Vulkran',quest:'The Bellfounder',npc:'Rook',model:'t_duke',color:0xff8445,css:'#f4ab75'},
 {id:'ice',name:'Frostveil',x:1,z:0,boss:'Veyra',quest:'A Choir Under Ice',npc:'Siv',model:'t_granny',color:0x78ddff,css:'#90deff'},
 {id:'wild',name:'Lumenwild',x:0,z:1,boss:'Orrus',quest:'The Last Lantern',npc:'Pip',model:'t_pip',color:0x70ffb9,css:'#91e6ce'},
 {id:'night',name:'Eclipse Reach',x:0,z:-1,boss:'Razz',quest:'The Hollow Sun',npc:'Sir Fen',model:'t_warden',color:0xcb97ff,css:'#cdb3ff'}
]
export const newBosses=[
 ['pyreking','Vulkran, Ashen Sovereign',-270,0,7.6,1320,0,1],
 ['rimewing','Veyra, the Pale Tempest',270,0,6.8,1240,0,2],
 ['sporeheart','Orrus, the Blooming Rot',0,270,6.6,1360,0,3],
 ['eclipse','Razz, the Hollow Sun',0,-300,8.4,1840,0,4]
]
const mobs={
 ashknight:['Cinder Knight',3.1,170],hellhound:['Coaljaw',1.9,108],
 iceshard:['Rime Golem',3.6,208],frostclaw:['Frostclaw',2.6,125],
 bogfiend:['Mirecap',2.5,142],thorncaller:['Blight Oracle',3.1,158],
 dreadling:['Shade Imp',1.8,108],shadeguard:['Eclipse Warden',3.6,218]
}
export const invaders=[...newBosses]
for(const [id,points] of Object.entries({
 ashknight:[[-211,8],[-269,-65],[-202,104],[-318,71],[-326,-7]],
 hellhound:[[-149,-12],[-202,-7],[-246,68],[-226,-122],[-307,-66],[-334,37]],
 iceshard:[[233,5],[297,-96],[284,68],[185,112],[317,14]],
 frostclaw:[[153,7],[204,-4],[229,-60],[236,95],[300,-37],[338,18]],
 bogfiend:[[7,149],[-6,201],[77,224],[-94,242],[32,316],[-35,340]],
 thorncaller:[[0,232],[-93,188],[122,268],[-67,321],[0,345]],
 dreadling:[[-9,-154],[6,-202],[64,-238],[92,-170],[-82,-254],[14,-345]],
 shadeguard:[[0,-233],[-20,-252],[72,-288],[-87,-197],[-21,-338]]
})){
 const [name,h,hp]=mobs[id]
 for(const [x,z] of points) invaders.push([id,name,x,z,h,hp,0,0])
}
export const checkpoints=[['Lantern Mire',0,12],...territories.map(r=>[r.name,r.x*180,r.z*180])]
export const crownHunts=[['Fellwater Hydra',-75,60],['Ash Matron',112,-91],['Tarnished Giant',-111,-81],['Reef Lurker',-36,129],['Star Widow',85,117]]
export const bells=[['Reed',219,-6],['Wing',225,2],['Shell',216,5]]
export const melody=[2,0,1]
export const wrecks=[
 ['Brass Finch',-258,-71,'Rook’s girl is aboard. The ash turned the channel to glass. A little gold moth sat on the prow and showed us where the glass was thin.'],
 ['Salt Lily',247,91,'Siv tied the children to the mast with her own braid. The ice rose through the planks. When the moth landed, the rope slipped free.'],
 ['Hollow Reed',-113,242,'A boy brought us a lantern. We had lost the rudder. He said to follow his moth and save the light for somebody else.'],
 ['First Light',86,-256,'The king ordered us to leave the stragglers. We cut his flag into blankets and took them all. Tell Ivo he can stop counting.']
]
export const pageNames=['The Mudwater Crown',...territories.map(a=>a.quest),'Royal hunts','The Missing Fleet','Below Mudtopia',ferryTitle,chartTitle,portTitle,'Tales of the High Road']
export function objective(save,i){
 if(i===11)return districtGoal(save)
 if(i===10)return portGoal(save)
 if(i===9)return chartGoal(save)
 if(i===8)return ferryGoal(save)
 const q=save.story??{},boss=save.bosses||0
 if(i===0){
  if(!(save.seals&1))return ['Defeat the Rootbound',-40,-18]
  if(!(save.seals&2))return ['Defeat Mother Silt',43,-25]
  if(!(save.seals&4))return ['Free Sage · Defeat Razz',0,-57]
  return ['Claim the crown',0,-70]
 }
 if(i===7){
   const n=chosenVault(save),d=vaults[n],s=discovery(save,n)
   return !s.known?['Ask a local in '+d.village,...checkpoints[n+1].slice(1)]:['Enter '+d.name,...d.gate]
 }
 if(i===6){
   const boat=wrecks.find((_,n)=>!(q.pages&(1<<n)))
   return boat?['Search the '+boat[0],boat[1],boat[2]]:['Bring the logbook to Ivo',4.5,15.8]
 }
 if(i===5)return crownHunts[(save.hunt||0)%5]
 const r=territories[i-1],bit=1<<(i-1)
 if(!(q.met&bit))return ['Speak with '+r.npc,r.x*180,r.z*180]
 if(i===1&&!q.kiln)return ['Repair the lost bell',-220,0]
 if(i===2&&!(q.chimes>=3)){
   const [name,x,z]=bells[melody[q.chimes||0]]
   return ['Sound the '+name+' bell',x,z]
 }
 if(i===3&&!q.light){
   if(!q.oracle)return ['Hunt a Blight Oracle',0,232]
   return ['Free the lantern',0,220]
 }
 if(i===4){
   if(!save.crowned)return objective(save,0)
   if((boss&7)!==7)return objective(save,[1,2,3].find(n=>!(boss&(1<<(n-1)))))
   if((boss&8)&&(q.complete&7)!==7)return objective(save,[1,2,3].find(n=>!finished(save,n)))
 }
 if(!(boss&bit))return ['Defeat '+r.boss,...newBosses[i-1].slice(2,4)]
 if(i===4)return ['Decide the fate of the sun',0,-220]
 return ['Return to '+r.npc,r.x*180,r.z*180]
}
export function finished(save,i){
 if(i===11)return chapterDone(save)
 if(i===10)return guildDone(save)
 if(i===9)return !!save.coast?.ending
 if(i===8)return save.ferry?.stage==='done'
 if(i===7)return allRelics(save)
 if(i===6)return !!save.story?.moth
 return i===0?save.crowned:i<5?!!(save.story?.complete&(1<<(i-1))):false
}
export function tracking(save){
 const i=save.story?.track
 if(i!=null&&!finished(save,i)&&(i!==5||save.crowned))return i
 for(let j=0;j<=4;j++)if(!finished(save,j))return j
 return 5
}
