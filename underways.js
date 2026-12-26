import * as T from 'three'
import {wall} from './parkour.js'
import {vaultCenter} from './biomes.js'
import {glow} from './scene.js'
import {families,schools,variant} from './resonance.js'
import {transact} from './wallet.js'

// Cell centres are also the minimap coordinates. The western and eastern
// galleries loop back to a gated nave. The crypt is hidden until discovered.
export function floorplan(i,rank,arena){
 const cx=vaultCenter(i%4),z0=i===4?-438:-228
 const cells=[],side=(i+rank)%2?1:-1
 const add=(x,z)=>cells.push([x*12,z0+z*12])
 if(!arena){
   for(let j=0;j<4;j++)add(0,-j)
   for(const s of [-1,1]){
     for(const j of [1,3])for(const x of [1,2])add(s*x,-j)
     add(s*2,-2)
   }
   add(side*3,-2);add(side*4,-2)
   add(-side*2,-4)
 }
 for(let j=4;j<=6;j++)for(let x=-1;x<=1;x++)add(x,-j)
 return {cx,z0,cells,side}
}
export function descend(ctx,i,rank,mode,back){
 const {scene,save,p,world,actors,sites,teleport,fx,hud,persist,combat,injure,heal,clock}=ctx
 const {state,make,piece}=actors,f=families[i],v=variant(i,rank)
 const arena=mode!=='delve',survival=mode==='survival'
 const {cx,z0,cells,side}=floorplan(i,rank,arena)
 const root=new T.Group(),solids=[],objects=[],roster=[],traps=[],doors=[],resources=[]
 let solved=arena,progress=0,secret=false,shortcut=false,victory=false,wave=0,next=0
 let guardian,optional,bonus=false
 root.name=f.hall
 scene.add(root)
 const spawn=arena?-49:-1
 teleport(cx,z0+spawn)

 const add=(name,x,z,angle=0,h=0)=>{
   const o=piece(name)
   o.position.set(cx+x,1.6+h,z0+z);o.rotation.y=angle
   o.receiveShadow=true;root.add(o)
   return o
 }
 const register=(x,z,label,use)=>{
   const s={type:'choir',x:cx+x,z:z0+z,label,use,range:3}
   sites.push(s);objects.push(s)
   return s
 }
 function glyph(x,z,label,use){
   const o=add('Reliquary',x,z)
   const light=glow(f.tint,3.3,.95);light.position.y=1.86;o.add(light)
   return register(x,z,label,use)
 }
 function barrier(x,z,a,w){
   const b=wall(cx+x,z0+z,w,.48,12,a)
   solids.push(b);world.solids.push(b)
   return b
 }
 function erase(array,item){const k=array.indexOf(item);if(k!==-1)array.splice(k,1)}
 function door(x,z,yaw,closed,hidden=false){
   const obj=add(hidden?'Arcade':'Teeth',x,z,yaw)
   obj.scale.x=hidden?2:2.45
   const b=barrier(x,z,yaw,6)
   doors.push(()=>{
     if(!closed()){erase(world.solids,b);obj.visible=false}
   })
 }
 function batch(name,slots){
   const {geometry,material}=piece(name)
   const m=material.clone()
   m.color.lerp(new T.Color(f.tint),name==='Paving'?.22:.37)
   const b=new T.InstancedMesh(geometry,m,slots.length)
   const temp=new T.Object3D()
   slots.forEach(([x,z,a=0,h=0],k)=>{
     temp.rotation.y=a;temp.position.set(cx+x,1.6+h,z)
     temp.updateMatrix();b.setMatrixAt(k,temp.matrix)
   })
   b.receiveShadow=true;root.add(b);resources.push(b)
 }
 const walls=[]
 for(const [x,z] of cells){
   for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
     if(cells.some(([u,w])=>u===x+12*dx&&w===z+12*dz))continue
     const a=Math.atan2(-dx,-dz)
     for(const s of [-3,3])walls.push([x+6*dx+s*dz,z+6*dz+s*dx,a])
     barrier(x+dx*6,z-z0+dz*6,a,6)
   }
 }
 batch('Paving',cells);batch('Arcade',walls)
 add('Orrery',0,-60)
 // Each sanctuary has a different skyline and palette. The reliefs stay
 // beyond the playable space, clear of the chase camera and attack rims.
 const motif='Sanctum'+i
 const skyline=[]
 for(let n=-2;n<=2;n++){
   skyline.push([n*6,z0-77,0],[17,z0-60+n*6,-Math.PI/2],[-17,z0-60+n*6,Math.PI/2])
 }
 batch(motif,skyline.map(([x,z,a])=>[x,z,a,6.7]))
 if(!arena)for(const s of [-1,1]){
   const lintel=add(motif,4.4*s,-17.25,0,6.85)
   lintel.scale.setScalar(.72)
 }
 for(let j=0;j<10;j++){
   const a=Math.PI*(2*j+1)/10
   if(Math.cos(a)>.9)continue
   const o=add('Spire',16*Math.sin(a),-60+16*Math.cos(a))
   o.scale.setScalar(j%2?1:1.53)
   const lamp=glow(f.tint,4,.92);lamp.position.y=4.25;o.add(lamp)
 }
 function occupant(n,x,z,kind,elite=false){
   const e=make(n,cx+x,z0+z,kind,rank,elite)
   roster.push(e)
   e.instance=true;e.curse=v.curse;e.baseTempo=e.tempo*v.tempo;e.tempo=e.baseTempo;e.power=v.power
   if(v.curse==='Iron hides')e.shell=5
   return e
 }
 function close(){
   for(const e of roster){ctx.clear(e);combat.cancel(e);actors.remove(e)}
   for(const b of solids)erase(world.solids,b)
   for(const s of objects)erase(sites,s)
   for(const b of resources){b.dispose();b.material.dispose()}
   root.traverse(o=>{if(o.isSprite)o.material.dispose()})
   scene.remove(root);delete p.underway
 }
 const leave=()=>{close();teleport(...back)}
 glyph(4,arena?-45:3,'Return through the bell',leave)
 const names=['Moon','Sun']
 function clue(){
   const first=names[v.order],last=names[1-v.order]
   return first+' before '+last+' · '+first+' once more'
 }
 function touch(j){
   if(solved)return hud.toast('The seals are already singing')
   if(j!==[v.order,1-v.order,v.order][progress]){
     progress=0;hud.toast('Discord · '+clue())
     for(const q of traps)q.time=.75
     return
   }
   progress++;hud.toast(names[j]+' · '+progress+' / 3')
   if(progress===3){
     solved=true;hud.reveal('The choir gate opens')
   }
 }
 if(!arena){
   door(0,-18,0,()=>!shortcut)
   door(0,-42,0,()=>!solved)
   // Close the otherwise adjacent back gallery until the hidden latch is pulled.
   door(side*30,-24,Math.PI/2,()=>!secret,true)
   for(const dx of [-12,12])door(dx,-42,0,()=>!solved)
   door(-side*18,-48,Math.PI/2,()=>!solved)
   glyph(-24,-12,'Ring Moon',()=>touch(0))
   glyph(24,-12,'Ring Sun',()=>touch(1))
   glyph(0,-30,'Raise the nave shortcut',()=>{shortcut=true;hud.toast('Shortcut opened · central nave')})
   glyph(-24*side,-48,'Drink from the spring',()=>{
     if(!bonus){bonus=true;heal(38);hud.toast('Spring · 38 health')}
     else hud.toast('The spring is dry')
   })
   const seam=register(28*side,-24,'Press the cracked stone',()=>{
     secret=true;seam.disabled=true
     optional=occupant((i+2)%5,46*side,-24,'champion')
     hud.reveal('A hidden refrain')
   })
   const spark=glow(0xffcb58,.68,.84)
   spark.position.set(cx+29*side,3,z0-24);root.add(spark)
   for(const s of [-1,1]){
     occupant(i,s*19,-12,'guard',s===side&&rank>0)
     occupant((i+1)%5,s*24,-35,'guard')
   }
   for(const [x,z] of [[-12,-12],[12,-12],[24*side,-27],[-24*side,-21],...(rank?[[12,-36],[-12,-36]]:[])]){
     const o=add('Snare',x,z)
     const light=glow(0xff4927,3,.7);light.position.y=.35;o.add(light)
     traps.push({o,light,time:1+Math.random()*2})
   }
   hud.toast(clue()+' · West is Moon, east is Sun',6500)
 }
 function spawnWave(){
   wave++
   if(wave===4){guardian=occupant(i,0,-64,'keeper');return}
   for(let j=0;j<wave+1;j++)occupant((j+i+wave)%5,Math.cos(j*2)*9,-62+Math.sin(j*2)*6,'guard',j===0&&wave>=2)
   hud.reveal('Hold the nave · '+wave+' / 4')
 }
 if(survival)spawnWave()
 else if(arena)guardian=occupant(i,0,-63,'keeper')
 const route=()=>{
   const goal=victory?['Return through the bell',victory&&arena?4:5,arena?-45:-51]:survival?['Survive wave '+wave+' / 4',0,-60]:
    solved?[guardian?'Defeat '+f.boss.split(',')[0]:'Enter the choir gate',0,-60]:
    [clue()+' · '+progress+'/3',0,-12]
   return [goal[0],cx+goal[1],z0+goal[2],rank?'Depth '+rank+' · '+v.curse:'Broken Choir',f.hall]
 }
 const run=p.underway={cx,z0,cells:cells.filter(([x])=>Math.abs(x)<36),route,name:f.hall,close,leave,roster,mode,rank,
   blocked(e){
     if(e.kind==='keeper'||survival)return p.z>z0-42||!solved
     if(e===optional)return side*(p.x-cx)<30
     const dx=e.pos.x-p.x,dz=e.pos.z-p.z
     for(let n=1;n<Math.hypot(dx,dz);n++){
       const u=n/Math.hypot(dx,dz),x=p.x+dx*u,z=p.z+dz*u
       if(!cells.some(([a,b])=>Math.abs(x-cx-a)<=6&&Math.abs(z-b)<=6))return true
     }
     return false
   },
   slain(e){
     e.dead=Infinity
     if(e===optional){
       state.secrets|=1<<i;state.shards+=3
       hud.reveal('Hidden refrain · 3 shards');heal(24)
     }
     if(e===guardian&&!victory){
       victory=true;state.wins[i]++;state.marks|=1<<i
       state.shards+=rank+2
       const price=90+45*rank+(survival?100:0)
       transact(save,price,f.hall)
       if(rank){state.rank=Math.max(state.rank,rank);state.laurel=true}
       if(survival)state.unbroken=true
       hud.reveal(survival?'Last voice · Crown of Endurance':rank?'Depth '+rank+' · Gilded cadence':f.relic)
       hud.toast('+'+price+' Mudmarks · '+f.gift,5500)
       if(!arena)glyph(5,-51,'Return through the bell',leave)
       heal(40)
     }
     persist()
   },
   tick(dt){
     if(solved&&!survival&&!guardian&&p.z<z0-40)guardian=occupant(i,0,-63,'keeper')
     for(const update of doors)update()
     if(secret&&run.cells!==cells)run.cells=cells
     if(survival&&!victory&&roster.every(e=>e.dead)){
       if(!next)next=clock()+2.4
       if(clock()>=next){next=0;spawnWave()}
     }
     for(const q of traps){
       q.time-=dt
       if(q.time<=0){
         q.time=v.curse==='Rising spikes'?1.85:3.35
         if(Math.hypot(p.x-q.o.position.x,p.z-q.o.position.z)<2.1)injure(14+rank*2)
       }
       q.o.scale.y=q.time>.0&&q.time<.76?.09:q.time>(v.curse==='Rising spikes'?1.57:3.07)?1.45:.06
       q.light.material.opacity=q.time<.8?.95:.16
     }
   }}
 return run
}
