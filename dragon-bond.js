import {elementOf} from './dragon-elements.js'
// Older slots hatch their own egg on their next visit.
export function dragonState(previous,choice){
 const hatched=previous?.hatched===true
 const current=elementOf(previous).id
 const marsh=previous?.marsh===true||current==='cinder'
 const element=choice?elementOf({element:choice}).id:current
 return {hatched,element,marsh,bond:hatched&&Number.isFinite(previous.bond)?Math.max(0,Math.min(100,previous.bond)):0}
}
export function dragonStage({hatched,bond}){
 return !hatched?'Egg':bond<30?'Hatchling':bond<100?'Fledgling':'Adult'
}
export function strengthen(state,points){
 if(!state.hatched||points<=0||!Number.isFinite(points))return
 const old=dragonStage(state)
 state.bond=Math.min(100,state.bond+points)
 const next=dragonStage(state)
 if(next!==old)return next
}
