import {distanceTo} from './parkour.js'
const {abs,ceil,floor,hypot,min,max,round}=Math

// Rasterize only the corridor between the player and the destination. Ground
// movement uses the same 40 cm collider as parkour, plus clearance for turns.
export function pathTo(start,end,solids,padding=13){
 const unit=hypot(end.x-start.x,end.z-start.z)>175?1:.65
 const x0=min(start.x,end.x)-padding,z0=min(start.z,end.z)-padding
 const w=ceil((abs(end.x-start.x)+2*padding)/unit)+1
 const h=ceil((abs(end.z-start.z)+2*padding)/unit)+1
 const cell=p=>round((p.z-z0)/unit)*w+round((p.x-x0)/unit)
 const point=i=>({x:x0+i%w*unit,z:z0+floor(i/w)*unit})
 const parent=new Int32Array(w*h),queue=new Int32Array(w*h)
 for(const a of solids){
   const r=a.r+1
   const left=max(0,ceil((a.x-r-x0)/unit)),right=min(w-1,floor((a.x+r-x0)/unit))
   if(left>right)continue
   for(let j=max(0,ceil((a.z-r-z0)/unit));j<=min(h-1,floor((a.z+r-z0)/unit));j++){
     for(let i=left;i<=right;i++){
       if(distanceTo(a,x0+i*unit,z0+j*unit)<.65)parent[j*w+i]=-1
     }
   }
 }
 const source=cell(start),goal=cell(end)
 let head=0,tail=1,best=source,nearest=Infinity
 parent[source]=source+1;queue[0]=source
 const steps=[1,-1,w,-w,w+1,w-1,1-w,-1-w]
 while(head<tail){
   const k=queue[head++],col=k%w
   const gap=(col-goal%w)**2+(floor(k/w)-floor(goal/w))**2
   if(gap<nearest){nearest=gap;best=k;if(!gap)break}
   if(!col||col===w-1||k<w||k>=w*(h-1))continue
   for(const step of steps){
     const next=k+step
     if(parent[next])continue
     if(abs(step)>1&&abs(step)!==w){
       const row=Math.sign(step)*w
       if(parent[k+row]===-1||parent[next-row]===-1)continue
     }
     parent[next]=k+1;queue[tail++]=next
   }
 }
 // Collapse straight runs, leaving bends to steer around trunks and walls.
 const path=[]
 let last=0
 for(let i=best;i!==source;){
   const prev=parent[i]-1
   if(i-prev!==last)path.push(point(i))
   last=i-prev;i=prev
 }
 if(nearest*unit*unit>5&&padding<30)return pathTo(start,end,solids,34)
 return path.reverse()
}

export function navigatorFor(game,show){
 const {p,keys,handle,distance,face,solids}=game
 const clear=()=>{keys.clear();face(null)}
 const task=(name,target)=>show(name,Math.round(distance(target))+' m remaining')
 function* land(){
   if(game.ride<0)return
   clear()
   if(game.ride===3&&game.alt>0)keys.add('KeyS')
   keys.add('KeyC')
   const until=game.time+12
   while(game.alt>0&&game.time<until)yield .05
   clear()
   if(game.ride>=0)handle('KeyR')
   yield .2
   if(game.ride>=0)throw Error('Land on open ground to continue')
 }
 function* walk(to,radius,label,arrived){
   yield* land()
   game.lock(null)
   const end=game.time+18+distance(to)/2
   let nextText=0
   for(let tries=0;tries<5&&game.time<end;tries++){
     if(arrived()||distance(to)<=radius)break
     const path=pathTo(p,to,solids)
     let progress=game.time,best=Infinity
     while(path.length&&!arrived()&&distance(to)>radius&&game.time<end){
       const dest=path[0],gap=distance(dest)
       if(gap<(path.length>1?.74:.42)){
         path.shift();best=Infinity;progress=game.time;continue
       }
       if(gap<best-.12){best=gap;progress=game.time}
       if(game.time-progress>1.25)break
       face(dest);keys.add('KeyW')
       if(gap>3.3&&distance(to)>5&&game.stamina>10)keys.add('ShiftLeft')
       else keys.delete('ShiftLeft')
       if(game.time>nextText){task(label,to);nextText=game.time+.35}
       yield .04
     }
     clear();yield .22
     if(arrived()||distance(to)<=radius)break
     if(!path.length&&distance(to)<radius+1.4)break
     // Back off a moving character or a corner before replanning.
     keys.add(tries%2?'KeyD':'KeyA');yield .24;clear()
   }
   clear()
   if(!arrived()&&distance(to)>radius+1.4)throw Error('Path blocked · Move closer to '+label)
 }
 function* fly(to,enemy){
   game.lock(null)
   if(game.ride!==3){
     yield* land()
     handle('KeyY')
     if(game.ride!==3)return
   }
   const until=game.time+13+distance(to)/9
   let nextText=0,braking=false
   while(game.ride===3&&game.time<until&&!enemy?.dead){
     const d=distance(to),speed=game.speed
     const range=enemy?18:5
     keys.clear();face(to)
     if(game.alt<min(31,enemy?16+d*.13:9+d*.3))keys.add('Space')
     else if(game.alt>31)keys.add('KeyC')
     if(d<=range+speed*.2)braking=true
     if(braking&&speed<1.6&&(!enemy||game.alt>=8&&game.alt<=32)){
       if(d<range+4)break
       braking=false
     }
     if(braking&&game.alt>0)keys.add('KeyS')
     else if(game.alt>min(10,d*.42)&&game.aligned){
       keys.add('KeyW')
       if(d>60&&game.stamina>25)keys.add('ShiftLeft')
     }
     if(game.time>nextText){task('Flying with '+game.starter.name,to);nextText=game.time+.35}
     yield .04
   }
   keys.clear()
 }
 function* travel(to,label,radius=1.9,arrived=()=>false,enemy=null){
   if(!game.grown){
     yield* walk(to,radius,label,()=>arrived()||game.grown)
     if(!game.grown||arrived()||(!enemy&&distance(to)<=radius))return
   }
   if(game.grown&&(game.ride===3||distance(to)>23||enemy)){
     yield* fly(to,enemy)
     if(enemy&&game.ride===3&&game.alt>=4&&distance(to)<34)return
   }
   yield* walk(to,radius,label,arrived)
 }
 function* use(type,x,z){
   const to={x,z}
   const found=()=>game.site?.type===type&&distance(to)<(type==='construction'?4:2.4)
   const names={taming:'wild companion',foraging:'marsh herbs',woodcutting:'cypress',fishing:'fishing spot',cooking:'campfire',construction:'Cypress Rise',throne:'the throne'}
   yield* travel(to,'Approaching '+names[type],1.25,found)
   face(to);yield .32
   if(!found())yield* walk(to,.55,'the site',found)
   if(!found())throw Error('Move closer to the '+type+' site')
   handle('KeyE')
   if(type!=='throne'){
     if(!game.busy)throw Error('Check supplies for '+type)
     while(game.busy)yield .1
     yield .38
   }
   clear()
 }
 return {use,travel,land,clear}
}
