import {building,local,inside,structure} from './architecture.js'
import {transform,changes} from './castle-layout.js'

// Capture once per selection. Recalculate from local coordinates on every
// movement so dragging back and forth never accumulates rotation errors.
export function contents(room,rows){
 if(!room||!building(room.type))return []
 return rows.filter(o=>!o.stored&&!o.level&&!structure(o.type)&&inside(room,o))
   .map(o=>({o,...local(room,o),a:o.a-room.a}))
}
export function carry(room,group){
 for(const {o,x,z,a} of group)Object.assign(o,transform(room,x,z),{a:a+room.a})
}
export function blueprint(rows,style){
 return {rows:changes(rows),style:{...style}}
}
export function sameTransform(a,b){
 return !!a&&!!b&&['type','x','z','level','a','y','stored'].every(k=>a[k]===b[k])
}
