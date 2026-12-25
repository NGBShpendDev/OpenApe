// The first view changes on each visit, even if the game loads in a single slide.
const regions=[
 ['Lumenwild','Southern frontier',59,
  'Look for blue mushrooms along the path. Gather two herbs and feed them to a Mosshorn to earn your first ride.',
  'Bring three cooked meals to the Lantern Owl at Owlwatch. Once airborne, hold Space to climb or C to descend.'],
 ['Ashen Caldera','Western frontier',60,
  'Mark an enemy with Arc Bolt, then cast Fireburst before the mark fades for 50% more damage.',
  'Carry three cypress logs to the foundry. If you run short, a Cinder Knight carries a pin that can mend the bell.'],
 ['Frostveil','Eastern frontier',61,
  'Cast Glacial Lock with 4, then Fireburst with 2. Shattering a frozen enemy deals double damage.',
  'Speak to a keeper to unlock a bell passage. Open the journal with J to travel when you’re on foot and out of combat.'],
 ['Eclipse Reach','Northern frontier',56,
  'Press X just before a strike lands to parry. Watch the attack timer beneath the enemy’s health bar.',
  'Land three spell hits in quick succession, then press 5 to unleash an empowered Stormcall. Taking damage breaks the chain.'],
 ['Lantern Mire','Central wetlands',52,
  'Fish by the skiff east of camp, then cook your catch over the fire. Press Q to eat a meal and restore health.',
  'Open the map with M and click to set a waypoint. Follow the turquoise diamond on your compass.']
]
const $=id=>document.getElementById(id)
const count=regions.length
const interval=6000
let start=0
try{start=Number(localStorage.getItem('openape.vista'))||0}catch{}
if(!Number.isInteger(start)||start<0||start>=count*2)start=0

function picture(index){
 const [name,,focus]=regions[index%count]
 const image=new Image()
 image.alt=''
 image.fetchPriority='low'
 image.style.objectPosition=focus+'% center'
 image.src='art/regions/'+name.toLowerCase().replaceAll(' ','-')+'.webp'
 return image
}
let opening=picture(start)

export function beginTour(){
 const frames=$('vistas'),dots=$('regionDots'),enter=$('enterWorld')
 let cursor=start,timer,stopped=false,browsing=false,request=0
 let next=opening
 opening=null
 try{localStorage.setItem('openape.vista',String((start+1)%(count*2)))}catch{}
 $('loading').hidden=false
 dots.innerHTML='<i></i>'.repeat(count)
 function caption(){
   const [name,bearing,,...tips]=regions[cursor%count]
   $('bearing').textContent=bearing
   $('vistaTitle').textContent=name
   $('tip').textContent=tips[Math.floor(cursor/count)]
   for(let i=0;i<count;i++)dots.children[i].classList.toggle('current',i===cursor%count)
 }
 async function show(step){
   clearTimeout(timer)
   const token=++request
   cursor=(cursor+step+count*2)%(count*2)
   const image=step<0?picture(cursor):next
   next=picture(cursor+1)
   try{await image.decode()}catch{
     // An unavailable optional shot must never block game startup.
     if(!stopped&&token===request)timer=setTimeout(()=>show(1),interval)
     return
   }
   if(stopped||token!==request)return
   caption()
   image.className=cursor%2?'panLeft':'panRight'
   // Fade over the live outgoing pan, then release that image.
   const old=frames.lastElementChild
   if(old && !document.body.classList.contains('reduced')){
     while(frames.firstElementChild!==old)frames.firstElementChild.remove()
     image.addEventListener('animationend',()=>old.remove(),{once:true})
     $('loading').querySelector('.loadCaption').animate(
       [{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],
       {duration:650,easing:'ease-out'}
     )
   }else{
     frames.replaceChildren()
     image.classList.add('opening')
   }
   frames.append(image)
   timer=setTimeout(()=>show(1),interval)
 }
 function browse(step){
   browsing=true
   show(step)
 }
 function keys(event){
   if(event.metaKey||event.ctrlKey||event.altKey||event.repeat)return
   if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
     event.preventDefault()
     browse(event.key==='ArrowLeft'?-1:1)
   }else if(!enter.hidden&&event.key==='Enter'){
     event.preventDefault()
     enter.click()
   }
 }
 function stop(){
   stopped=true
   clearTimeout(timer)
   document.removeEventListener('keydown',keys)
   $('regionNav').inert=true
   $('previousRegion').onclick=$('nextRegion').onclick=enter.onclick=null
   next=null
 }
 $('previousRegion').onclick=()=>browse(-1)
 $('nextRegion').onclick=()=>browse(1)
 document.addEventListener('keydown',keys)
 caption()
 show(0)
 return {stop,async finish(){
   // Only linger when someone has chosen to browse the views.
   if(browsing){
     enter.hidden=false
     $('arrival').hidden=true
     await new Promise(resolve=>enter.onclick=resolve)
   }
   stop()
 }}
}
