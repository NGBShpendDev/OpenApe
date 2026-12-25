// Injected by the local shoot only. No game logic is replaced. Travel
// between sets is a cut, then the original simulation advances at 60Hz.
let filming=true, foe, rail, lastWind, lastCounter, nextCast, counter, deathAt, dodging,phaseSeen
const standby=(x,z,a,h,pit=.04,d=5.35)=>{
 teleport(x,z)
 yaw=a;pitch=pit;zoom=arm=d;save.worldTime=h*40
 hero.root.rotation.y=PI-a
 camera.fov=54;camera.updateProjectionMatrix()
 foe=rail=null
}
const cam=(x,y,z,tx,ty,tz,fov=46)=>{
 camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)
 camera.fov=fov;camera.updateProjectionMatrix()
}
const press=(code,on=true)=>{if(on){if(!keys.has(code)){keys.add(code);handle(code)}}else keys.delete(code)}
const tap=k=>{press(k);press(k,false)}
function beginSet(name){
 const morning=16.55
 if(name==='spire'||name==='face'||name==='run'||name==='coda'){
   standby(0,12,0,morning,.018)
   if(name==='face')hero.root.rotation.y=0
   if(name==='spire')rail=u=>cam(-4+6*u,16-10*u,24-12*u,0,5.7-2*u,-18,54-9*u)
   if(name==='face')rail=u=>cam(.99-1.49*u,p.y+1.61+.13*u,14.02+.73*u,.1,p.y+1.71-.20*u,12,33+4*u)
   if(name==='coda')rail=u=>cam(-.7-3.3*u,p.y+1.55+2*u,16.7+1.3*u,0,p.y+2.1,-1,48)
 }else if(name==='rain'||name==='court'){
   standby(0,155,PI,name==='rain'?20.66:17.1,-.012)
 }else if(name==='winter'){
   standby(168,0,PI/2,13)
   rail=u=>cam(174+8*u,6+3*u,14-3*u,180,4,0,52)
 }else if(name==='king'||name==='embers'||name==='root'||name==='grove'){
   const ash=name==='king'||name==='embers'
   const subject=enemies.find(o=>ash?o.boss===1:o.seal===1)
   const a=ash?-1.53:-.42
   const d=name==='king'?19:ash?26:19.4
   standby(subject.x-d*sin(a),subject.z+d*cos(a),a,ash?16.72:17.46,.038,5.52)
   if(name==='grove'||name==='embers'){
     const {x,z}=subject,h=subject.h
     rail=u=>{
       const r=h*(1.83-u*.58),theta=(ash?.25:.34)+.65*(u-.5)
       cam(x+sin(theta)*r,subject.pos.y+h*(.23+.24*u),z+cos(theta)*r,x,subject.pos.y+h*(.61+.20*u),z,50-9*u)
     }
   }else{
     foe=subject
     if(foe.dead||foe.hp!==foe.max)throw Error('Encounter already started')
     fighting.equip('magic')
     lastWind=null;lastCounter=-100;nextCast=ash?2.34:2.55;counter=0;deathAt=-1;dodging=0;phaseSeen=1
   }
 }
 for(let i=0;i<(foe?0:39);i++){filming=false;frame(last+1000/60)}
 if(foe)lock(foe)
}
function duel(i){
 const s=i/60
 if(foe.dead){
   if(deathAt<0){deathAt=i;keys.clear()}
   if(i-deathAt>86&&dist(foe.pos)>5)press('KeyW')
   else keys.clear()
   return
 }
 if(dist(foe.pos)>32||hp<=0)throw Error('Lost duel '+foe.name)
 phaseSeen=Math.max(phaseSeen,foe.phase||1)
 const boss=!!foe.boss,d=dist(foe.pos),wind=foe.attack?foe.wind:10
 const walk=code=>{for(const k of ['KeyW','KeyA','KeyS','KeyD'])press(k,k===code)}
 const inDanger=wind<.125&&wind>0&&foe.attack!==lastWind
 if(inDanger&&!dodge&&parry<.2&&!fighting.action?.m.ultimate){
   lastWind=foe.attack
   counter++
   if(counter%3===2&&parryReady<=t&&stamina>=15&&(!foe.beat||foe.beat===foe.phase)){
     walk(null);tap('KeyX')
   }else{
     walk(boss&&Math.hypot(p.x-foe.x,p.z-foe.z)>12?'KeyW':counter%2?'KeyA':'KeyD');tap('KeyF')
   }
   lastCounter=s
 }
 if(s-lastCounter>.38){
   const outside=boss&&Math.hypot(p.x-foe.x,p.z-foe.z)>12
   walk(s<(boss?1.85:1.1)?'KeyW':d<5.5&&!outside?'KeyS':d>12||outside&&d>6?'KeyW':s<2.8?null:(Math.floor(s/2.4)%2?'KeyA':'KeyD'))
 }
 press('KeyC',d>7&&wind>.46&&(s>1.32&&s<3.25||boss&&s%8>5.65))
 if(boss&&foe.phase===2&&!foe.beat&&d<8&&s<15.8&&!fighting.action&&cast===0)fighting.equip('sky')
 if(save.style==='sky'){
   if(s>17||foe.phase>2){if(!fighting.action)fighting.equip('magic')}
   if(save.style==='sky'){
     if(i%22===0)tap('Digit'+[2,1,3,4,1][Math.floor(i/22)%5])
     return
   }
 }
 if(hp<48&&save.meals)tap('KeyQ')
 if(foe.beat&&foe.phase===3&&foe.beat<3)return
 if(s<nextCast||wind<.34||dodge||parry>.4||cast>.45||fighting.action||queued)return
 if(fighting.charge>=100){tap('KeyZ');nextCast=s+1.4;return}
 const order=boss?[1,2,4,5,3,1,2,1]:[1,1,3,1,1,1,5]
 const choice=order[dodging%order.length]
 const index=[choice,2,4,5,3,1].find(k=>cool[k-1]<=0&&mana>=manaCost(skills,k-1))
 if(index){
   tap('Digit'+index)
   dodging++;nextCast=s+(boss?1.26:1.41)
 }
}
if(typeof window!=='undefined')window.crown={
 begin:beginSet,
 tick(name,i,total,render){
   const u=i/(total-1)
   if(foe&&i>=39)duel(i-39)
   if(name==='court'||name==='rain'||name==='run'){
     press('KeyW')
     if(name==='run'){if(i===47)press('ShiftLeft');if(i===88)tap('Space')}
     if(name==='rain')press('ShiftLeft')
   }
   if(name==='coda')save.worldTime=(17.55+u*2.7)*40
   filming=render
   if(rail)window.cameraMove=()=>rail(u)
   // Ease over the player's shoulder while rolling past the willow.
   else if(name==='root'&&i>640&&i<739)window.cameraMove=()=>{
     const k=sin(PI*(i-640)/99)**2
     camera.position.lerp({x:p.x,y:p.y+1.83,z:p.z},.66*k)
     camera.position.y+=k*.41
     camera.lookAt(look)
   }
   else window.cameraMove=null
   frame(last+1000/60)
   if(!foe)return null
   return {name:foe.name,hp:foe.hp,max:foe.max,hero:hp,maxHero:maxHp(),phase:phaseSeen,attack:foe.telegraph,deathAt,ended:deathAt>=0&&i-deathAt>=149}
 }
}
