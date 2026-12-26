// Pairs are keyed by stable tree and lane IDs rather than translated names.
export const pairWindow=3
export const pairs=[
 {id:'storm',name:'Lightning Net',style:'elements',side:1,field:'fishing',lane:0,
   text:'Lightning jumps to two nearby foes for 42 damage each and soaks them.'},
 {id:'blood',name:'Crimson Harvest',style:'staff',side:0,field:'vitality',lane:0,
   text:'Crack guard for 54–90 as health falls. Follow with 1 or 3 within 3s for +32 damage and 14 HP.'},
 {id:'iron',name:'Bastion Reversal',style:'warden',side:1,field:'construction',lane:2,
   text:'Guard for 1.6s. Your next block reflects a heavy hit and readies Riposte.'},
 {id:'talon',name:'Raptor Dive',style:'sky',side:0,field:'taming',lane:0,
   text:'Press 4 within 3s for a refreshed dive with at least two charges and a 0.28s evasion window at impact.'},
 {id:'shade',name:'Nightfall',style:'magic',side:2,field:'dark',lane:1,
   text:'Steal 12 HP for your dragon and mark the target for Fireburst for 5s.'}
]
export function pairing(move){
 return pairs.find(p=>move.field?p.field===move.source&&p.lane===move.side:p.style===move.source&&p.side===move.side)
}

// A route starts on the first confirmed impact. Queueing is allowed, but
// the second cast must actually start within the window and hit a shared foe.
export function createPairs(){
 let opening
 function clear(){opening=null}
 function preview(move,now){
   if(!opening||!move||opening.field===move.field||opening.until<now||
     opening.pair!==pairing(move)||!opening.targets.some(e=>!e.dead))return null
   return opening.pair
 }
 function begin(a,now){
   if(preview(a.m,now)){
     a.route=opening.pair
     a.shared=opening.targets
   }
   clear()
 }
 function land(a,targets,now){
   if(a.weave||!targets.length)return
   const target=a.shared&&targets.find(e=>a.shared.includes(e))
   if(target){
     a.weave=a.route
     clear()
     return target
   }
   const pair=pairing(a.m)
   if(!pair||a.route)return
   if(!a.landed)opening={pair,field:a.m.field,until:now+pairWindow,targets:targets.slice()}
   else if(opening)for(const e of targets)if(!opening.targets.includes(e))opening.targets.push(e)
 }
 return {clear,preview,begin,land}
}
