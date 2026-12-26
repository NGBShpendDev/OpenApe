import {Vector3} from 'three'
import {createFighting} from './fighting.js'
import {applyMix,ledger} from './duel-kit.js'
import {combatBook} from './duel-book.js'
import {styles} from './styles.js'
import {touchText} from './device.js'
const drills=[
 ['LLL','First string','Tap comma three times. Wait for each hit.'],
 ['wheel','Circular finish','Light twice, then hold A or D and tap period.'],
 ['dive','Air pursuit','Light → heavy launches. Tap light in the air, then heavy to dive.'],
 ['perfect','Perfect charge','Hold period and release at the gold cue (0.62–0.84 s).'],
 ['timed','Cadence','Tap light 95–225 ms after your last contact.'],
 ['block','Hold the line','Hold X early. Stay in guard through the strike.'],
 ['parry','Turn the blade','Press X in the final third of a second.'],
 ['counter','Reversal','Dodge with F just before impact, then tap light. A parry works too.']
]
const {min,max,sin,PI,atan2,round}=Math
export function createTraining({save,p,scene,camera,hero,visual,fx,combat,load,persist,allowed,release,reduced,bonus}){
 const panel=document.createElement('aside')
 panel.id='tidePractice';panel.hidden=true;document.body.append(panel)
 panel.innerHTML='<header><div><small>TIDECOURT  /  SPARRING</small><h2></h2></div><span></span><button>Leave · Esc</button></header>'+
 '<section><small></small><h3></h3><p></p><button data-next>Next drill · N</button></section>'+
 '<div class="tideCue"><b></b><progress max="1"></progress></div><footer><strong></strong><p>Move WASD　 Light ,　 Heavy .　 Art ;　 Apex Z　 Switch apex V　 Reset R</p></footer>'
 const find=s=>panel.querySelector(s)
 let group,targets,live=false,snapshot,local,fight,time=0,dy,air,roll,parry,ready,resources,step=0,next,
   sum,hits,start,combo,best,last,notice='',noticeEnd=0,airChain=0,apex=0
 const keys=new Set(),aim=new Vector3(0,0,-1),origin=new Vector3(1950,1.6,0)
 const direction=new Vector3(),dash=new Vector3()
 const {dialog,show}=combatBook(save,persist,enter,release)
 const say=msg=>{notice=msg;noticeEnd=time+1.18}
 const held=k=>+keys.has('Key'+k)
 const jump=up=>{dy=up;air=true}
 const target=()=>targets.reduce((a,e)=>p.distanceToSquared(e.pos)<p.distanceToSquared(a.pos)?e:a)
 const restore=(k,n)=>{if(k in resources)resources[k]=min(100,resources[k]+n)}
 function strike(e,power,label,color,profile,id){
   const mix=applyMix(e,profile.element,time,restore,profile,id)
   const amount=round(round(power*bonus())*(mix?.mult||1)*(e.openUntil>time?1.25:1))
   if(!hits)start=time
   combo=time-last<2.2?combo+1:1;last=time;best=max(best,combo)
   hits++;sum+=amount;e.recoil=.24;e.lift=profile.lift||0
   if(e===target()||label)say((mix?mix.name+' · ':'')+(label||'Hit')+'  +'+amount)
   return true
 }
 function lesson(){
   const [key,name,tip]=drills[step],done=ledger(save,local.style).style.drills.includes(key)
   find('section small').textContent='DRILL  0'+(step+1)+' / 08'+(done?'    ◆ CLEARED':'   +3 INSIGHT')
   find('h3').textContent=name;find('section p').textContent=touchText(tip)
   next=time+3.15;airChain=0
 }
 function record(key,timed){
   if(key==='LH')airChain=1
   else if(key==='air'&&airChain)airChain=2
   const goal=drills[step][0]
   if(goal==='dive'&&(airChain!==2||key!=='dive'))return
   if(key!==goal&&!(timed&&goal==='timed'))return
   const {style}=ledger(save,local.style)
   if(!style.drills.includes(goal)){
     style.drills.push(goal);style.xp+=3;persist()
     say('◆   Drill cleared   +3 insight');lesson()
   }
 }
 function reset(){
   p.copy(origin);p.z+=2.95;aim.set(0,0,-1);hero.root.position.copy(p);hero.root.rotation.y=PI
   dy=roll=parry=ready=combo=hits=sum=start=best=0;air=false;last=-10;noticeEnd=0
   resources={mana:100,stamina:100}
   keys.clear();fight.reset()
   for(const e of targets){e.duelAura=e.burn=null;e.charged=e.openUntil=e.recoil=0}
   lesson()
 }
 async function enter(id,stillOpen){
   if(!allowed())throw Error('Finish your current action and stand on safe ground to train.')
   if(!group){
     group=await load('tidecourt/court')
     group.position.copy(origin)
     group.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}})
     const center=group.getObjectByName('Sentinel')
     targets=[0,-1,1].map(side=>{
       const mesh=side?center.clone():center
       if(side)group.add(mesh)
       mesh.position.set(3.3*side,0,side?-1.5:0)
       return {mesh,pos:origin.clone().add(mesh.position),h:2.25,hp:10000,max:10000,recoil:0}
     })
   }
   if(!stillOpen())return
   snapshot={p:p.clone(),camera:camera.position.clone(),rotation:camera.quaternion.clone(),pos:hero.root.position.clone(),facing:hero.root.quaternion.clone()}
   local={style:id,gear:save.gear,disciplines:structuredClone(save.disciplines),proficiency:structuredClone(save.proficiency)}
   const data=ledger(local)
   apex=max(0,data.style.picks[2]);data.style.xp=24;data.style.picks[2]=apex
   data.weapon.xp=24;data.weapon.seals=['finish','counter','perfect']
   fight=createFighting({save:local,p,aim,visual,practice:true,record,book:{has:()=>false,earn(){},moveFor:()=>({name:'Apex'})},
     enemies:targets,combat,target,blocked:()=>false,fail:say,notify:say,hit:(_,msg)=>say(msg),launch:jump,strike,
     restore,spend:(k,n)=>resources[k]-=n,
     read:()=>({...resources,air,guard:!!held('X'),side:held('D')-held('A'),back:held('S'),recovery:max(0,roll*.46,(parry-.36)*.55)})})
   time=0;step=max(0,drills.findIndex(([key])=>!ledger(save,id).style.drills.includes(key)))
   panel.classList.toggle('mouse',!!save.duelMouse)
   scene.add(group);panel.hidden=false;document.body.classList.add('sparring');live=true
   find('h2').textContent=styles[id].name
   reset();tick(.001)
 }
 function exit(){
   if(!live)return
   live=false;keys.clear();scene.remove(group);fight.reset();combat.tick(2,time,null,camera);fx.tick(2)
   p.copy(snapshot.p);camera.position.copy(snapshot.camera);camera.quaternion.copy(snapshot.rotation)
   hero.root.position.copy(snapshot.pos);hero.root.quaternion.copy(snapshot.facing)
   document.body.classList.remove('sparring');panel.hidden=true;release()
 }
 function input(code,up=false){
   if(up){keys.delete(code);if(code==='Period')fight.duel.input('up');return}
   if(code==='Escape')return exit()
   if(code==='KeyN'){step=(step+1)%drills.length;lesson();return}
   if(code==='KeyR')return reset()
   if(code==='KeyV'){apex=1-apex;ledger(local).style.picks[2]=apex;say(fight.duel.apex().name);return}
   keys.add(code)
   if(code==='KeyZ')return fight.press(5)
   if(code==='Comma')fight.duel.input('L')
   if(code==='Semicolon')fight.duel.input('S')
   if(code==='Period')fight.duel.input('down')
   if(fight.action?.m.ultimate)return
   if(code==='Space'&&!air&&!fight.action)jump(8)
   if(code==='KeyX'&&time>=ready&&!roll&&resources.stamina>=15){
     fight.cancel();resources.stamina-=15;ready=time+.92;parry=1
   }
   if(code==='KeyF'&&!roll&&resources.stamina>=20){
     fight.cancel();resources.stamina-=20;roll=1;parry=0
     dash.set(held('D')-held('A'),0,held('S')-held('W')).normalize()
     if(!dash.lengthSq())dash.set(1,0,0)
   }
 }
 let mouseKey
 panel.onpointerdown=e=>{
   if(!live||!save.duelMouse||e.target.closest('button')||e.button===2)return
   panel.setPointerCapture(e.pointerId);e.preventDefault()
   mouseKey=e.button===1?'Semicolon':e.shiftKey?'Period':'Comma'
   input(mouseKey)
 }
 panel.onpointerup=()=>{if(mouseKey&&live)input(mouseKey,true);mouseKey=null}
 panel.onpointercancel=()=>{mouseKey=null;fight?.clearBuffer()}
 find('header button').onclick=exit;find('[data-next]').onclick=()=>input('KeyN')
 addEventListener('blur',()=>{if(live){keys.clear();fight.clearBuffer()}})
 function tick(dt){
   time+=dt;parry=max(0,parry-dt/.55);roll=max(0,roll-dt/.46)
   if(!fight.duel.blocking())restore('stamina',dt*18)
   restore('mana',dt*14)
   fight.advance(dt,time)
   const a=fight.action,r=hero.root
   direction.set(held('D')-held('A'),0,held('S')-held('W')).normalize()
   p.addScaledVector(roll?dash:direction,dt*(roll?6:5*(a?a.freedom:1)))
   if(a)p.addScaledVector(a.dir,a.stride*dt)
   for(const e of targets){
     const dx=p.x-e.pos.x,dz=p.z-e.pos.z,d=Math.hypot(dx,dz)
     if(d<1.2&&d>.0001){p.x+=dx*(1.2/d-1);p.z+=dz*(1.2/d-1)}
   }
   p.x=origin.x+min(7,max(-7,p.x-origin.x));p.z=min(5.3,max(-6,p.z))
   if(air){
     if(['comet','dive'].includes(a?.m.form)&&a.age>=a.m.contact*.55)dy=-16
     p.y+=(dy-=dt*24)*dt
     if(p.y<=origin.y){air=false;p.y=origin.y;dy=0}
   }
   aim.copy(target().pos).sub(p);aim.y=0;aim.normalize()
   r.position.copy(p)
   const look=a?.dir||aim
   r.rotation.y=atan2(look.x,look.z)
   hero.update(dt,time,{technique:a||fight.duel.windup,guarded:fight.guarded,style:local.style,speed:direction.length()*4,airborne:air,
     vertical:dy,clearance:p.y-origin.y,floor:()=>origin.y,dodge:roll,parry,dodgeYaw:atan2(dash.x,dash.z)-r.rotation.y})
   fight.resolve(dt)
   if(!air&&a?.m.route!=='dive')airChain=0
   const incoming=step>=5?next-time:Infinity
   if(incoming<=0){
     next=time+3.15
     if(roll){fight.duel.evade(roll>.65);say(roll>.65?'Perfect dodge':'Evaded')}
     else if(parry>.39){fight.duel.parry();say('Parry · counter now')}
     else if(!fight.duel.block(target())){say('Hit · try again');fight.hurt()}
   }
   for(const e of targets){
     e.recoil=max(0,e.recoil-dt)
     e.mesh.rotation.order='YXZ'
     e.mesh.rotation.x=-sin(PI*e.recoil/.24)*.19
     e.mesh.rotation.y=atan2(p.x-e.pos.x,p.z-e.pos.z)
     e.mesh.position.y=(e.lift||0)*sin(PI*e.recoil/.24)*.85
     if(e===target()&&incoming<1)e.mesh.rotation.x+=.24*min(1,1-incoming)
   }
   const zoom=a?.m.ultimate&&!reduced()?sin(PI*a.age/a.m.duration):0
   const pull=max(0,-p.z+1)*.6
   camera.position.set(p.x+1.8+zoom,origin.y+2.51+(p.y-origin.y)*.48+zoom+pull,p.z+4.62+zoom+pull)
   camera.lookAt(p.x+.02,origin.y+1.18+(p.y-origin.y)*.36,p.z-2.45+pull*.8)
   combat.tick(dt,time,null,camera);fx.tick(dt)
   find('header span').textContent=sum+' damage   /   '+round(sum/max(1,last-start))+' DPS   /   '+(time-last<2.2?combo:0)+' hits   /   Best '+best
   find('.tideCue b').textContent=incoming<1?'Impact in '+max(0,incoming).toFixed(2)+' s':time<noticeEnd?notice:''
   find('progress').hidden=step<5;find('progress').value=max(0,1-incoming)
   find('footer strong').style.color=fight.duel.hint()==='Release now!'?'#ffcc55':''
   find('footer strong').textContent=(fight.duel.hint()||fight.duel.apex().name)+'   ·   '+round(resources.stamina)+' stamina   /   '+round(resources.mana)+' mana'
 }
 return {get active(){return live},get open(){return dialog.open},book:show,input,exit,tick,clearInput(){keys.clear();fight?.clearBuffer()}}
}
