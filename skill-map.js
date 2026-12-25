import {masteryNode,conjunctive,routesByTree} from './paths.js'

// Percent coordinates share a viewBox with the prerequisite lines. The two
// outer rails provide early access to signature moves for focused builds.
export const positions=[
 [50,8],[17,28],[24,48],[83,28],[76,48],[50,28],[43,48],[57,48],[43,68],[57,68],
 [10,48],[90,48],[10,68],[90,68],[24,68],[76,68],[24,88],[76,88],[10,88],[90,88],[50,88]
]
export const lane=i=>i===0?'root':positions[i][0]<33?'left':positions[i][0]>67?'right':'middle'
const core={
 magic:'Spellcraft',staff:'Discipline',elements:'Balance',warden:'Devotion',sky:'Windcraft',
 fire:'Ember bond',ice:'Frost bond',dark:'Night bond',vitality:'Endurance',
 taming:'Kinship',cooking:'Hearth',foraging:'Wildcraft',fishing:'Angling',woodcutting:'Forestry',construction:'Craftsmanship'
}
export function branchesFor(id){
 const [left,right]=routesByTree[id]
 return {root:'Foundation',left,middle:core[id],right}
}
export function masteryTalent(key){
 const bonus={
  magic:['Astral Well','star'],staff:['Perfect Form','staff'],elements:['Stormheart','bolt'],
  sky:['Jetstream','wing'],warden:['Beacon','shield']
 }[key]
 if(bonus)return [...bonus,'Each echo adds 8 extra ultimate charge.']
 if(key==='dragon')return ['Twin Flame','dragon','Breath recovers another 0.75 seconds faster.']
 if(key==='vitality')return ['Second Pulse','vitality','A successful parry restores 6 health.']
 return ['Master’s Touch',key,'Perfect work grants 20 more base XP.']
}
const images={
 magic:[1,2,5,4,3,5,2,1,3,5,1,3,2,4,5,3,5,1],
 staff:[1,1,3,5,4,18,1,5,3,4,1,4,3,5,3,4,3,5],
 elements:[1,1,5,3,4,18,1,2,3,4,5,2,3,4,1,4,5,2],
 sky:[1,3,2,1,4,19,1,2,3,4,1,2,3,4,4,1,4,19],
 warden:[1,4,2,2,4,19,1,2,4,4,1,2,4,2,1,2,4,4]
}
export function plate(id,i){
 if(images[id])return id+'-'+(i===18||i===19?i:images[id][i]||images[id][5])
 if(['fire','ice','dark'].includes(id))return id+'-'+(i%2?19:18)
 if(id==='vitality')return 'warden-'+[2,4,1,18,19][i%5]
 return id
}
function wire(j,i){
 const [x,y]=positions[j],[u,v]=positions[i]
 if(j===10&&i===18||j===11&&i===19){
   const rail=x<50?3:97
   return 'M'+x+' '+y+' L'+rail+' '+(y+8)+' V'+(v-8)+' L'+u+' '+v
 }
 if(j===0&&x!==u)return 'M'+x+' '+y+' L'+u+' '+(y+10)+' V'+v
 return 'M'+x+' '+y+' L'+u+' '+v
}
// Distinct emblems for related spells that previously shared a glyph.
const sigils={
 eclipse:'M16 2a10 10 0 1 0 6 15A10 10 0 0 1 16 2ZM11 9l1 3 3 1-3 1-1 3-1-3-3-1 3-1z',
 lens:'M2 11q10-14 20 0-10 14-20 0ZM8 11a4 4 0 1 0 8 0 4 4 0 1 0-8 0M6 3l1 2m5-4v3m6-1-1 2M12 19v4',
 comet:'M20 2 9 7l-5 5a6 6 0 1 0 8 8l5-5 5-10M14 10l6-6M8 12l1 3 3 1-3 1-1 3-1-3-3-1 3-1z',
 sparks:'M3 11l5-4-1 6 7-5-2 6 8-5M12 1v4M4 4l2 2M20 3l-2 2M3 17l3-2M9 18l-3 4M15 17l-1 5M19 14l3 3',
 twin:'M3 8a6 6 0 1 0 12 0A6 6 0 1 0 3 8ZM9 16a6 6 0 1 0 12 0 6 6 0 1 0-12 0M3 18v4M1 20h4M20 2v4M18 4h4',
 crown:'M3 14l-1-7 6 4 4-8 4 8 6-4-1 7-9 7zM7 16h10M12 10v3',
 hand:'M3 11l7 4 8-3-1-3-6 2 1-6-3 1-1 4-3-5-2 1 1 5zM9 16l-1 4 9 1 1-6M19 1v6m-3-3h6',
 trail:'M2 16Q10 20 21 7l-2 6 3 1Q11 23 2 16ZM7 2v9M3 6h8M15 3v5M13 5h4',
 nova:'M12 1l2 6 6-3-3 6 6 2-6 2 3 6-6-3-2 6-2-6-6 3 3-6-6-2 6-2-3-6 6 3zM11 12h2',
 well:'M2 11q10 8 20 0M3 15q9 7 18 0M8 21h8M12 1q-7 9 0 10 7-1 0-10Z'
}
function emblem(id,i,symbol,icon){
 const key=i===masteryNode?'crown':id==='magic'?({5:'comet',6:'eclipse',10:'twin',11:'well',12:'lens',14:'sparks',15:'trail',18:'nova',19:'eclipse'})[i]:
   id==='staff'?({2:'hand',10:'trail',14:'eclipse',19:'bell'})[i]:null
 return sigils[key]?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+sigils[key]+'"/></svg>':icon(key||symbol)
}
export function drawTree({id,edges,own,plan,state,nodes,selected,ult,icon}){
 const trace=new Set(plan)
 if(selected===masteryNode)trace.add(selected)
 const lines=edges.flatMap((parents,i)=>parents.map(j=>{
   const active=own(i)&&own(j)
   const path=trace.has(i)&&(own(j)||trace.has(j))
   const status=active?'lit':path?'trace':own(j)?'near':''
   return '<path class="'+status+'" d="'+wire(j,i)+'"/>'
 })).join('')
 return '<svg class="skillLines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+lines+'</svg>'+
 positions.map(([x,y],i)=>{
   const [name,symbol,description]=nodes[i]
   const special=i===masteryNode
   const status=state(i)
   const badge=ult===i?'◆':own(i)?'✓':status==='ready'?'+':conjunctive(id,i)?'∧':''
   const classes=['gem',lane(i),status,trace.has(i)?'onPath':'',i>=18?'signature':''].join(' ')
   const attr=special?'data-mastery':'data-knot="'+i+'"'
   return `<button ${attr} class="${classes}" aria-pressed="${selected===i}" aria-label="${name}, ${status}" title="${name} · ${description}" style="--x:${x}%;--y:${y}%">
     <span class="facet"><span>${emblem(id,i,symbol,icon)}</span></span>${badge?'<i>'+badge+'</i>':''}<b>${name}</b>
   </button>`
 }).join('')
}
