// Route data is also used by terrain generation and the compass. Keep this
// module free of browser and renderer dependencies.
export const ferryTitle='The Fifth Ferry'
export const signs=['Sun','Reed','Star']
export const crossings=[
 {name:'Keel of Ash',region:'Ashen Caldera',x:-197,z:-45,goods:'logs',cost:3,skill:'woodcutting',
  code:[0,1,2],crew:'hellhound',captain:'ashknight',foe:'Brass Bailiff',
  request:'The ferry burned here. Three lengths of cypress will bridge the gap in her keel.',
  clue:'At noon I cut a reed. By night I used it to draw a star.',
  echo:'The ferry has a keel now. On the first plank someone has burned a list of names. Halfway down, you find your own.',
  memory:'A woman leans over the rail. “Ivo counts four boats because there were four moorings. Mine was a kitchen door. We pried it off its hinges and tied the children to it with apron strings.”'},
 {name:'The Cold Pantry',region:'Frostveil',x:198,z:45,goods:'fish',cost:3,skill:'fishing',
  code:[2,0,1,2],crew:'frostclaw',captain:'iceshard',foe:'Keeper of the Sound',
  request:'The icebox is still cold. Leave three fish inside and listen for the cook.',
  clue:'From a lone star to sunrise. Through the reeds, back to that same star.',
  echo:'Someone is still filling the pockets of winter coats. Beneath the fish you find small squares of paper, each with a drawing of a lamp.',
  memory:'“Nera,” she says. “That was my name. I salted our last catch and slipped a strip into every pocket. The king’s men took the nets. They never thought to search a child’s coat.”'},
 {name:'The Green Wick',region:'Lumenwild',x:-44,z:199,goods:'herbs',cost:5,skill:'foraging',
  code:[1,2,1,0,2],crew:'bogfiend',captain:'thorncaller',foe:'Orchid of Silence',
  request:'The wick has gone to seed. Five marsh herbs will coax a flame from its roots.',
  clue:'A reed points at a star. A second reed points at the sun. The star stays.',
  echo:'A sprout has grown through the arrow hole in the old door. A child sits on the bank, reading a story aloud to its first two leaves.',
  memory:'“A boy on the bank held up a lamp. He knew the patrol would see it too. We made the shallows just as their first arrow struck the door.” Nera turns her palm. The arrowhead is still there.'},
 {name:'A Place at the Table',region:'Eclipse Reach',x:43,z:-201,goods:'meals',cost:4,skill:'cooking',
  code:[2,1,0,2,0,1],crew:'dreadling',captain:'shadeguard',foe:'The King’s Collector',
  request:'Four empty bowls sit beside the crossing. Fill them for the four who came back to carry Nera.',
  clue:'Star above reed at dawn. Star above sun at dusk. Only the reed remains.',
  echo:'The Collector’s ledger lies open on a bench. Where the fare should be, several hundred hands have written the same word. Paid.',
  memory:'“They came back for me. I made them promise they’d tell nobody how they crossed. A road the crown can name is a road it can tax.” Nera gives you a brass spoon. “Tell my brother I saved him a seat.”'}
]
export function landing(f){
 return crossings[(f.leg+f.run)%crossings.length]
}
export function signal(f){
 const code=landing(f).code
 if(!f.run)return code
 const n=Math.min(4,f.run)
 return [...code].reverse().concat(code.slice(0,n)).map((v,i)=>(v+f.run+i)%3)
}
export function post(d,i){
 const a=i*2*Math.PI/3
 return [d.x+Math.sin(a)*8,d.z-Math.cos(a)*8]
}
export function beginCrossing(save){
 const prev=save.ferry
 if(prev&&prev.stage!=='done')return false
 save.ferry={leg:0,run:prev?prev.run+1:0,stage:'supply',key:0,down:0}
 save.story.track=8
 return true
}
export function supply(save,useSkill){
 const f=save.ferry
 if(f?.stage!=='supply')return false
 const d=landing(f),key=useSkill?'pearls':d.goods,cost=useSkill?3:d.cost
 if(!(save[key]>=cost))return false
 save[key]-=cost
 f.stage='signal'
 return true
}
export function lightSignal(f,i){
 if(f.stage!=='signal')return false
 const code=signal(f)
 if(code[f.key]!==i){f.key=0;return false}
 if(++f.key===code.length)f.stage='crew'
 return true
}
export function crewSize(f){return f.run?3:2}
export function defeat(f,e){
 if(!f||e.voyage!==f.run||e.leg!==f.leg)return false
 if(f.stage==='crew'&&!e.captain){
   if(!Number.isInteger(e.slot)||e.slot<0||e.slot>=crewSize(f)||f.down&1<<e.slot)return false
   f.down|=1<<e.slot
   if(f.down===(1<<crewSize(f))-1)f.stage='captain'
 }else if(f.stage==='captain'&&e.captain)f.stage='story'
 else return false
 return true
}
export function recover(save){
 const f=save.ferry
 if(f?.stage!=='story')return false
 f.leg++
 f.key=f.down=0
 f.stage=f.leg===crossings.length?'return':'supply'
 save.story.track=8
 save.meals+=2
 save.ward++
 return true
}
export function homecoming(save,choice){
 const f=save.ferry
 if(f?.stage!=='return'||!['harbor','storm'].includes(choice))return false
 save.tide=choice
 f.stage='done'
 save.story.track=null
 save.ward+=3
 return true
}
export function ferryGoal(save){
 const f=save.ferry
 if(!f||f.stage==='return'||f.stage==='done')return [!f?'Ask Ivo about the fifth ferry':f.stage==='done'?'Sail again with Ivo':f.run?'Report to Ivo':'Bring Nera’s spoon to Ivo',4.5,15.8]
 const d=landing(f)
 if(f.stage==='signal'){
   if(!f.guided)return ['Signal '+f.key+' / '+signal(f).length+' · J for verse',d.x,d.z]
   const i=signal(f)[f.key]
   return ['Light '+signs[i]+' · '+(f.key+1)+' / '+signal(f).length,...post(d,i)]
 }
 const label={supply:save[d.goods]>=d.cost||save.pearls>=3?'Provision '+d.name:'Bring '+d.cost+' '+d.goods+' or 3 pearls',
   crew:'Defeat the drowned crew',captain:'Defeat '+d.foe,story:'Hear Nera at the beacon'}
 return [label[f.stage],d.x,d.z]
}

// The band stays wide enough for fast trades. Only the first tap counts.
export function timingBand(seconds){
 const half=Math.max(.08,Math.min(.21,.17/seconds))
 return [.67-half,.67+half]
}
export function timedTap(work){
 if(work.perfect!=null)return false
 const [lo,hi]=timingBand(work.duration)
 const u=work.age/work.duration
 work.tapped=u
 work.perfect=u>=lo&&u<=hi
 return work.perfect
}
