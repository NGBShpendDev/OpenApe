import {elementOf} from './dragon-elements.js'
import {dragonState} from './dragon-bond.js'
import {cap,threshold} from './talents.js'

// Stored alongside the slot's other skills while active. Keep the inactive
// records separate so equipment, talents and level reads all use the same XP.
export function chooseDragon(save,choice){
 const from=elementOf(save.dragon).id
 save.dragon=dragonState(save.dragon,choice)
 const to=save.dragon.element
 if(from===to||!save.dragon.hatched)return
 const skills=save.skills??={},stable=save.dragonStable??={}
 stable[from]=skills.dragon??{xp:Math.floor(save.dragon.bond*3),learned:[]}
 skills.dragon=stable[to]??{xp:0,learned:[]}
 delete stable[to]
}

export const sizes=[['Small',1],['Medium',5],['Large',12]]
// Growth is continuous between thresholds. Hatching awards 30 XP before
// the first step. The ape stands about 2 m tall, including the hood.
const stops=[[30,1],[threshold(5),3],[threshold(12),6],[threshold(cap),9]]
export function growth(xp){
 const total=Math.max(30,Math.min(threshold(cap),xp||0))
 const i=total<stops[1][0]?0:total<stops[2][0]?1:2
 const [start,height]=stops[i],[end,next]=stops[i+1]
 const metres=height+(next-height)*(total-start)/(end-start)
 return {size:sizes[i][0],metres,remaining:end-total}
}

// Use the unposed skin height so flapping, banking and bobbing never change
// the scale. Attachments, eyes and gear should not affect the measurement.
export function restHeight(model){
 let height=0
 model.traverse(o=>{
   if(!o.isSkinnedMesh)return
   const g=o.geometry
   if(!g.boundingBox)g.computeBoundingBox()
   height=Math.max(height,g.boundingBox.max.y-g.boundingBox.min.y)
 })
 return height||3.4
}
