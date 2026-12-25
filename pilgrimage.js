// The four witnesses. Progress lives with each vault so old saves can revisit a cleared wing.
export const trails=[
 {name:'The last pour',voice:'Tarn',face:'t_dabney',trade:'construction',hall:'Casting room',
  plea:'My apprentice cast three bells before the evacuation. They rang two. I heard the third one years later, under the foundry floor.',
  task:'Run the ember between three bells. Each leg lasts 24 seconds. Relight the previous bell if it cools.',
  stops:[[-193,30],[-225,43],[-251,67]],labels:['Kiln mouth','Glass run','Last mould'],
  scraps:['A print in the ash. A child’s hand.','The bronze is scored in groups of eleven.','Eleven names, struck out of the work roll.'],
  puzzle:'Eleven apprentices. Cast one bronze token for each. Each mould can be used once.',
  keys:['2 tokens','4 tokens','5 tokens','7 tokens'],hint:'Pair the two largest even moulds with the five.',
  ending:'I used to say I poured that bell alone. Look at those names. Tomorrow the children can strike my name off and put theirs on.'},
 {name:'The quiet line',voice:'Ansa',face:'t_granny',trade:'fishing',hall:'Listening well',
  plea:'I kept a cup for every singer trapped below. Yesterday three of them rattled. Would you stand on the ice and listen?',
  task:'Visit the ice chimes in any order. Press E and stand still for three seconds to catch each echo.',
  stops:[[202,-31],[246,-53],[225,-89]],labels:['Cradle','Oar','Hearth'],
  scraps:['First knock · Cradle. Someone swaddles a cup in wool.','Second knock · Oar. Porcelain scrapes the hull.','Last knock · Hearth. A kettle boils.'],
  puzzle:'The well returns the last knock first. Play the three knocks in reverse.',
  keys:['Oar','Cradle','Hearth'],hint:'Begin with the kettle, then the boat, then the child.',
  ending:'There were no bodies beneath the ice. Just my cups. Someone took those children across in the dark. I’ll set the table again.'},
 {name:'A garden on foot',voice:'Miri',face:'t_pip',trade:'foraging',hall:'Seed library',
  plea:'Grandmother bred a tree that could walk out of a flood. I found its footprints. I think it’s trying to get back.',
  task:'Take pollen from the mother tree to either empty bed. Return for a fresh handful before planting the other.',
  stops:[[32,198],[51,237],[89,202]],labels:['Mother tree','Clay bed','Reed bed'],
  scraps:['The bark is warm. Pollen sticks to your sleeve.','A sapling frees one muddy foot.','The two saplings turn towards the archive.'],
  puzzle:'Wake all three roots. Each valve changes its own root and the ones directly beside it.',
  keys:['Clay','Mother','Reed'],hint:'The middle root is already awake. Turn both outside valves.',
  ending:'You should have seen the trees come down the road. One of them waited for an old woman to cross. Grandmother taught them manners.'},
 {name:'The missing hour',voice:'Hett',face:'t_duke',trade:'magic',hall:'Shadow gallery',
  plea:'For a hundred years the tax ledger skips one hour each night. A clerk left a trail of lenses. I want to know who she was protecting.',
  task:'At each lens, face the direction engraved on its rim. Use the compass, then press E to take a bearing.',
  stops:[[-31,-199],[-46,-246],[-86,-220]],labels:['Sunset lens','Midnight lens','Dawn lens'],
  scraps:['West · A clerk grinds ink from lampblack.','North · She folds a page into a boat.','East · A passenger list, written in the margins.'],
  puzzle:'Turn both hands to north. The long hand advances one quarter. The short hand advances one quarter and pulls the long hand back one.',
  keys:['Long hand','Short hand'],hint:'From the starting position, turn the short hand twice, then the long hand once.',
  ending:'She called it a copying error. Every night for a century that error bought the ferryman an hour to carry people out. I’ve made the same error in tomorrow’s book.'}
]
export const headings=['West','North','East']
export const aligned=(j,yaw)=>Math.cos(yaw-(j-1)*Math.PI/2)>.94
export const countMarks=mask=>Number(!!(mask&1))+Number(!!(mask&2))+Number(!!(mask&4))
export const sideOf=i=>i%2?1:-1
export function chamber(i,layout){
 const side=sideOf(i),[x,z]=layout.shrines[side>0?1:0]
 return {x:x-side*3,z:z+12,door:z+6,side,bit:side>0?2:1}
}
export function witness(save,i){
 const d=save.depths[i]
 return d.witness??={marks:0}
}
export function nextPosts(i,s){
 if(s.marks===7)return []
 if(i===2&&!s.seed)return [0]
 const left=[0,1,2].filter(j=>!(s.marks&1<<j))
 return i===0?left.slice(0,1):left
}
export function inscribe(i,s,j){
 if(!nextPosts(i,s).includes(j))return false
 if(i===2)s.seed=j===0
 s.marks|=1<<j
 return true
}
export function initial(i){return [0,'',2,9][i]}
const moulds=[2,4,5,7]
const weight=n=>moulds.reduce((v,a,i)=>v+((n>>i&1)*a),0)
export function readPuzzle(i,n){
 if(i===0)return weight(n)+' / 11 tokens · '+(trails[0].keys.filter((_,j)=>n&1<<j).join(' + ')||'No moulds chosen')
 if(i===1)return 'Echo · '+(Array.from(n,j=>trails[1].keys[j]).join(' → ')||'Listening')
 if(i===2)return ['Clay','Mother','Reed'].map((name,j)=>name+(n&1<<j?' ✦':' ○')).join('   ·   ')
 return 'Long · '+directions[n%4]+'     /     Short · '+directions[n>>2]
}
const directions=['North','East','South','West']
export function turn(i,n,j){
 if(i===0)n^=1<<j
 if(i===1)n+=j
 if(i===2)n^=[3,7,6][j]
 if(i===3)n=j?((n+3)%4)+4*(((n>>2)+1)%4):(n&12)+(n+1)%4
 const wrong=i===1&&n.length===3&&n!=='201'
 return {value:wrong?'':n,wrong,solved:[weight(n)===11,n==='201',n===7,n===0][i]}
}
