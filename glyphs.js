// Button names on screen follow the pad in use. PlayStation symbols are the
// written form everywhere. Xbox layouts share the same positions.
const xbox={'✕':'A','○':'B','□':'X','△':'Y',L1:'LB',R1:'RB',L2:'LT',R2:'RT',L3:'LS',R3:'RS',Create:'View',Options:'Menu'}
let layout='playstation'
export const layoutOf=id=>/xbox|x-?input|045e|microsoft/i.test(id||'')?'xbox':'playstation'
export function setLayout(id){
 const next=layoutOf(id),changed=next!==layout
 layout=next
 return changed
}
export const glyph=text=>layout==='xbox'?text.replace(/[✕○□△]|\b[LR][123]\b|\bCreate\b|\bOptions\b/g,name=>xbox[name]):text
export const usingPad=()=>document.body.classList.contains('usingPad')
const keys={L:'L2+→',2:'L2+□',3:'L2+△',4:'L2+○',Space:'✕',F:'○',X:'L1'}
// A key cap for combat cues, or the matching pad input while one is active.
export const cue=key=>usingPad()&&keys[key]?glyph(keys[key]):String(key)
