import {bond,landmark,memories} from './koda-bond.js'
import {companionBook} from './koda-book.js'
import {objective} from './frontier.js'

const leaves=[
 ['pack','First pack','A step in thin air','Meet Koda at the roadside cargo in Lantern Mire.',
  '“Sage told me to meet the first ape who heard her bell. I’ve been asking everyone. Even a tree, once.” Koda offers you a Mudwater pack. There’s a wet footprint on the foil, much too small to be yours.',
  'Inside, a card shows Koda halfway across the flooded road. You turn it over. The second footprint is on the back. “That’s where you put your foot when you run out of road.”'],
 ['foil','Second pack','The missing boat','Break the seals of the Rootbound and Mother Silt.',
  'The second pack rattles. Koda holds it to your ear. A little brass bell is rolling about inside.',
  'Five boats line the bank on the card. Somebody has scratched the bell off the last one. “I was on that boat,” says Koda. “Sage put the children in the hold. She made me promise to remember their names.”'],
 ['corner','Booster box','The ferryman’s knot','Defeat Razz and claim the crown at the northern throne.',
  'A thread of gold catches on the crown. It leads under the rim of the Mudwater box. Koda works the loop loose with one finger.',
  'Behind the lining are the cards Razz confiscated. Each shows a child standing on a doorstep. “Ivo told the clerk he only saw four boats. He was afraid they’d come looking for us.” Koda turns the first card over. There’s an address.'],
 ['chest','Booster box','All hands home','Recover the three embers for the Hollow Sun.',
  'The embers warm the gold skull. Small voices call out addresses. One voice is missing. Koda is staring at the last blank card.',
  'You draw the roadside in Lantern Mire and press a muddy thumb to the card. Koda adds a smaller print beside it. “There. Now I can find my way back, too.”']
]
export function available(save){
 if(save.story?.ending)return 4
 if(!save.crowned)return (save.seals&3)===3?2:1
 return (save.bosses&7)===7?4:3
}

export function mudwater({save,buddy,sites,site,p,show,close,btn,persist,hud,fx,chronicle}){
 const k=save.koda??={read:0}
 const nearby=()=>Math.hypot(p.x-site.x,p.z-site.z)<site.range
 const ready=()=>k.read<available(save)&&(k.read>0||nearby())
 let told=0
 function route(){
   if(save.chronicle.focus?.startsWith('koda:')){
     const i=Number(save.chronicle.focus.slice(5)),a=landmark(sites,i)
     if(a&&memories[i])return ['Investigate with Koda · 7',a.x,a.z,memories[i][1],memories[i][2]]
     return
   }
   if(!k.read)return ['Meet Koda · E',site.x,site.z,'Mudwater','Swamp Origins']
   if(k.read===4||ready())return
   return [...objective(save,k.read===3?4:0),'Swamp Origins  ·  '+k.read+' / 4',leaves[k.read][2]]
 }
 function update(){
   if(k.read&&ready()&&told!==k.read){
     told=k.read;hud.toast('Koda has a memory to share  ·  J → Koda')
     if(save.chronicle.focus==='koda'){chronicle.clear();persist()}
   }
 }
 function page(index=minIndex()){
   const ops={},nav=chronicle.nav('koda',ops),opened=index<k.read
   const [art,kind,title,task,before,after]=leaves[index]
   const unlock=index===k.read&&ready()
   function claim(destination){
     if(index!==k.read||!ready())return
     k.read++
     if(destination)k.home=destination
     if(index===1)save.meals+=3
     if(index===2)save.ward+=2
     if(save.chronicle.focus==='koda')chronicle.clear()
     persist();fx.emit(p,0xffd26c,1.4,9)
     hud.toast(['Windstep learned','Koda packed three meals','Two wards recovered','Windstep mastered'][index])
     page(index)
   }
   const tabs=leaves.map(([,tag],i)=>{
     ops['leaf'+i]=()=>page(i)
     return '<button data-act="leaf'+i+'" aria-pressed="'+(i===index)+'"><span>0'+(i+1)+'</span> '+tag+'<small>'+(i<k.read?'Read':i===k.read&&ready()?'Ready':'Sealed')+'</small></button>'
   }).join('')
   const reward=['Windstep  ·  Tap Space again in midair. One step per jump, 15 stamina.','Provisions  ·  +3 meals','Royal stores  ·  +2 wards','Master Windstep  ·  Each air step now costs 8 stamina.'][index]
   let actions=''
   if(unlock){
     if(index===3){
       actions=btn('Send the cards with Ivo','boat')+btn('Keep them at camp','camp')
       ops.boat=()=>claim('boat');ops.camp=()=>claim('camp')
     }else{
       actions=btn(['Open pack & travel together','Open the second pack','Untie the knot'][index],'openSeal')
       ops.openSeal=()=>claim()
     }
   }else if(opened&&index<3||index>k.read){
     const next=opened?index+1:k.read
     actions=btn('View '+leaves[next][1].toLowerCase(),'nextLeaf')
     ops.nextLeaf=()=>page(next)
   }else if(!opened){
     actions=btn(save.chronicle.focus==='koda'?'Resume campaign':'Track this chapter','trackLeaf')
     ops.trackLeaf=()=>{
       const unpin=save.chronicle.focus==='koda'
       chronicle.clear();save.story.roam=false
       if(!unpin)save.chronicle.focus='koda'
       persist();close()
     }
   }
   if(k.read&&(!unlock||index!==3)){
     actions+=btn(k.stay?'Call Koda':'Wait at camp','company')
     ops.company=()=>{k.stay=!k.stay;buddy.cancel();persist();page(index)}
   }
   if(k.read){
     actions+=btn('Companion · Lv '+bond(k).level,'bond')
     ops.bond=()=>companionBook({k,save,buddy,show,close,btn,persist,chronicle,back:()=>page(index)})
   }
   ops.leave=close
   const ending=opened&&index===3?(k.home==='boat'?'Ivo takes the first bundle upriver. From now on, he counts passengers before boats.':'Each night a family visits the box in Lantern Mire. Koda has to draw a longer road.'):''
   const detail=opened?after:unlock?before:index>k.read?'Read the earlier memories in order. '+task:task
   show(`<div class="mwPortrait" aria-hidden="true"></div><div class="eyebrow">Mudwater &nbsp; / &nbsp; Koda 7623</div><h2>Swamp Origins</h2>${nav}
    <div class="mwLeaf"><div class="mwArt"><img src="./art/koda/${art}.jpg" alt="Mudwater Swamp Origins · ${kind}"></div>
    <div class="mwText"><div class="eyebrow">0${index+1} &nbsp; / &nbsp; 04 &nbsp; · &nbsp; ${kind}</div>
    <h3>${title}</h3><p>${detail}</p>${ending?'<p>'+ending+'</p>':''}
    <strong>${reward}</strong><footer>${actions+btn('Leave','leave')}</footer></div></div>
    <div class="mwIndex">${tabs}</div>`,ops)
 }
 function minIndex(){return Math.min(3,k.read)}
 return {page,route,update}
}
