// Element is saved per journey. Old slots keep the original marsh drake.
export const elements={
 fire:{name:'Cinder',type:'Fire',attack:'Emberstorm',ability:'Burns for 3s',shape:'inferno',tint:'#ff6625',core:'#ffe6a0',shade:'#872718',caption:'A coal still burns beneath the shell.'},
 ice:{name:'Rime',type:'Ice',attack:'Frost lance',ability:'Freezes for 2s',shape:'glacier',tint:'#44caff',core:'#e4ffff',shade:'#234fa6',caption:'Frost flowers bloom across the shell.'},
 dark:{name:'Umbra',type:'Dark',attack:'Night spiral',ability:'Drains 35% as health',shape:'eclipse',tint:'#95f555',core:'#e4ffb1',shade:'#613489',caption:'A shadow stirs beneath the shell.'}
}
for(const [key,item] of Object.entries(elements)){
 item.id=key
 item.model='dragon/starters/'+key
 item.portrait='art/'+item.model+'.png'
}
const legacy={...elements.fire,id:'cinder',model:'dragon/cinder',portrait:'art/dragon/portrait.jpg'}
export function elementOf(state){
 const id=state?.element
 if(typeof id==='string'&&Object.hasOwn(elements,id))return elements[id]
 return state?.hatched||id==='cinder'?legacy:elements.fire
}
