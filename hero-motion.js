import {Euler,MathUtils,Quaternion,Vector3} from 'three'
import {wildPose} from './wild-pose.js'
import {concordPose} from './concord-motion.js'
import {combatPose,carryMotion} from './technique-motion.js'
import {shoulderRig} from './art/hero/shoulders.js'
import {traversalPose,handContacts,releaseBlend} from './parkour-pose.js'
import {saddleMotion,saddleHands} from './saddle-motion.js'

const {PI,sin,cos,min,max,abs,hypot,atan2}=Math
const {clamp,damp,lerp,smoothstep}=MathUtils
const tau=PI*2
const pulse=(u,start,peak,hold,end)=>smoothstep(u,start,peak)*(1-smoothstep(u,hold,end))

// The bolt leaves the socket 95 ms into a 550 ms cast. Hold extension through
// the first frame past release, including the game's longest simulation step.
export const castDuration=.55, releaseTime=.095
function spellPose(u,spell,branch) {
  const wind=pulse(u,0,.035,.035,.092)
  const strike=pulse(u,.036,releaseTime,.16,.44)
  const follow=pulse(u,.115,.22,.245,castDuration)
  const fire=spell===2, drain=spell===3, ice=spell===4, storm=spell===5
  // Load the rear leg, drive the shoulder and then return the shaft in
  // an arc. The last two accents begin after the 95–155 ms release hold.
  const drive=pulse(u,.024,.103,.142,.325)
  const check=pulse(u,.158,.232,.246,.36)
  const returnArc=pulse(u,.221,.358,.376,.55)
  const side=ice||drain?-1:1
  // Spell-specific recoil begins after the socket's guaranteed release hold.
  const recoil=pulse(u,.16,.205,.222,.345)
  // A linked burst pushes the casting arm back. Moonwell closes the
  // free hand across the chest as the returning motes reach the caster.
  const burst=branch&&fire?pulse(u,.157,.223,.26,.47):0
  const draw=branch&&drain?pulse(u,.172,.315,.354,.55):0
  // Once the projectile is clear, lead the returning wrist with the
  // off-hand. A snap cast recovers earlier than a raised storm strike.
  const catchStaff=branch?0:pulse(u,.16,storm?.31:fire?.235:.205,.32,.51)
  const turnBack=(fire?-.17:storm?.23:ice?.14:drain?-.13:.1)*catchStaff
  const kick=storm?.23:fire?.19:ice?.13:drain?-.085:.085
  // Let the guiding hand lead the recovery after the projectile is clear.
  // Stormcall releases from overhead, Siphon draws back into the palm.
  const settle=pulse(u,.182,storm?.337:drain?.32:.258,.35,.53)
  const rebound=(fire?.13:storm?.17:ice?-.11:drain?-.14:.07)*settle
  return {
    wind,strike,follow,drive,check,returnArc,
    // The free hand guides each element while the right wrist holds the socket.
    bank:(fire?-.21:drain?.19:ice?-.24:storm?.16:.09)*follow+.095*side*returnArc-.17*burst+.14*draw,
    guide:(drain?.24:fire?-.47:ice?-.61:storm?-.86:-.25)*strike-.28*returnArc+side*kick*check-.37*burst-.55*draw-turnBack*1.47+rebound,
    recoil:(.19+(branch?.15*smoothstep(u,.155,.22):0))*follow+kick*recoil+.16*burst,
    spiral:turnBack-.61*rebound+.46*burst+.47*draw+side*kick*(recoil-.65*check)+(fire?.44:drain?-.51:ice?.36:storm?-.39:.14)*follow+(drain?.32:ice?-.29:storm?.29:-.14)*returnArc,
    lift:storm ? strike+.65*follow : 0,
    sweep:ice ? follow : 0,
    pull:drain ? follow+.24*draw : 0,
    slam:fire ? follow : 0
  }
}

// Add a layer to the combat pose without modifying its transition history.
// Work time is normalized so tool impacts stay aligned as trade speed grows.
function taskPose(u,type,act,petting) {
  const reach=pulse(u,0,.2,.76,1)
  if(!reach)return {reach,stroke:0}
  if(petting)return {reach,stroke:.43*reach}
  const sweep=sin(tau*u*2),pull=pulse(u,.6,.78,.82,1)
  if(type==='craft'){
    // Hold the workpiece with the near palm, striking twice with the tool.
    const beat=(u*2)%1,hit=pulse(beat,.28,.51,.58,1)*reach
    act.lean+=.27*reach+.17*hit
    act.twist-=.29*reach-.18*hit
    act.left-=.85*reach;act.right-=.56*reach-.46*hit
    act.pitch+=.83*hit;act.sink+=.07*hit
    return {reach,stroke:hit}
  }
  if(type==='fishing'){
    const cast=pulse(u,.01,.11,.12,.23)
    act.twist+=.29*cast-.3*pull
    act.pitch+=.44*reach-.71*cast-.49*pull
    act.right-=.55*cast+.31*pull
    act.left+=.28*cast-.26*pull
    act.bank+=.14*pull
    return {reach,stroke:pulse(u,.12,.24,.58,.84)-.61*pull}
  }
  if(type==='foraging'){
    act.sink+=.13*reach
    act.lean+=.23*reach
    act.twist-=.35*reach-.38*pull
    act.left+=.82*reach-.73*pull
    act.roll+=.42*reach
    return {reach,stroke:.58*reach-.57*pull}
  }
  if(type==='taming'){
    act.left+=reach*(.27+.22*sweep)
    act.open+=.14*reach
    act.bank+=.12*sweep*reach
    act.sink+=.1*reach
    return {reach,stroke:reach*(.52+.18*sweep)}
  }
  if(type==='cooking'){
    act.roll+=.42*sweep*reach
    act.pitch+=reach*(1.1+.24*cos(tau*u*2))-.46*pull
    act.twist+=.24*sweep*reach
    act.left+=.24*reach
    return {reach,stroke:reach*(.51+.19*sweep)-.39*pull}
  }
  const build=type==='construction',beat=(u*(build?4:2))%1
  const wind=pulse(beat,0,.22,.27,.55)*reach
  const hit=pulse(beat,.3,.55,.61,1)*reach
  act.right-=(build?.71:.43)*wind
  act.reach+=.26*hit
  act.pitch+=1.18*hit-.48*wind
  act.roll+=(build?.18:.54)*(wind-hit)
  act.bank-=.14*wind
  act.twist+=(build?.16:.48)*(hit-wind)
  act.left+=.44*hit
  return {reach,stroke:hit-.48*wind}
}

export function heroMotion(rig,root,body,staff,flutter,flicker,shield) {
  const pose=new Map(),angles=new Euler(),articulate=shoulderRig(rig)
  pose.local=new Map()
  function set(name,x,y=0,z=0,order='YXZ',local=false) {
    const map=local?pose.local:pose
    if(!map.has(name))map.set(name,new Quaternion())
    return map.get(name).setFromEuler(angles.set(x,y,z,order))
  }
  const palm=new Vector3(),finger=new Vector3(),hip=new Vector3(),inverse=new Quaternion()
  const alignment=new Quaternion(),shaft=new Vector3(),across=new Vector3()
  const armChain=['pelvis','spine_01','spine_03','spine_05','upperarm_r','lowerarm_r','hand_r']
  const pelvis=rig.bones.pelvis,base=pelvis.position.clone()
  const sides=['l','r'],soles={l:{pitch:0,bank:0},r:{pitch:0,bank:0}}
  const fightingPose=combatPose(),castingMotion=carryMotion()
  const plant=handContacts(rig),release=releaseBlend(rig)
  const wild=wildPose(root,pose,plant)
  const riding=saddleMotion(),hold=saddleHands(rig,root)
  let stow=0,returnStaff=0
  let phase=0,speed=0,ride=0,air=0,turn=0,drive=0,ready=0
  let mx=0,mz=1,wasFlying=false,lead=1,landing=1,impact=0,lastVertical=0
  let reach=0,stroke=0,defense=0
  const axis=new Vector3(), pivot=new Vector3()
  let lastCast=0, lastBolt=-10, arc=0, previousSpell, interrupted
  let catchAge=1,catchX=0,catchZ=0

  // In model space the thigh and shin start 0.046 and -0.108 radians
  // forward of vertical. Solve to the ankle, then cancel the parent's delta
  // at each joint so the pelvis can twist without twisting a planted sole.
  function leg(side,s,pelvisQ,x,y,z,pitch,seat,bank=0,rider=null) {
    hip.set(s*.096,-.0157,.0031).applyQuaternion(pelvisQ).add(pelvis.position)
    const dx=x-hip.x,dz=z-hip.z,down=hip.y-y
    const roll=lerp(atan2(dx,down),s*(.52-.084*(rider?.clamp||0)),seat)
    const h=hypot(down,dx),a=.421,b=.4915
    const knee=Math.acos(clamp((h*h+dz*dz-a*a-b*b)/(2*a*b),-.985,.999))
    const flex=lerp(knee-.154,1.38+.19*(rider?.clamp||0)+s*.21*(rider?.tilt||0),seat)
    const angle=lerp(.046-atan2(dz,h)-atan2(b*sin(knee),a+b*cos(knee)),-1.27,seat)
    const upper=set('thigh_'+side,angle,0,roll,'ZXY')
    const lower=set('calf_'+side,angle+flex,0,roll,'ZXY')
    set('foot_'+side,lerp(pitch,.21,seat),0,bank,'ZXY').multiply(inverse.copy(lower).invert())
    lower.multiply(inverse.copy(upper).invert())
    upper.multiply(inverse.copy(pelvisQ).invert())
  }

  let linkWeight=0,pivotPhase=0,pivotWeight=0
  return function animate(dt,t,state) {
    const combat=fightingPose(state,dt),act=state.work||state.concord?{...combat}:combat
    const freeHands=state.concord&&!state.work&&!state.parkour&&!state.technique&&!state.dodge&&
      !state.cast&&!state.parry&&!state.hit
    linkWeight=damp(linkWeight,freeHands?(state.ride?.48:1):0,freeHands?14:38,dt)
    if(state.concord&&linkWeight>.001)concordPose(act,t,state.concord,linkWeight)
    const move=state.parkour,pk=traversalPose(move,t)
    const free=1-(pk?.fold||0)
    const rider=riding(dt,state.dragonFlight)
    wild.begin(dt,t,state)
    returnStaff=pk||state.petting||rider||wild.stow ? .15 : max(0,returnStaff-dt)
    stow=damp(stow,returnStaff>0&&!state.cast?1:0,pk||state.cast?35:17,dt)
    const {vertical=0,clearance=0,cast=0,dodge=0,hit=0,parry=0,work=0}=state
    if(state.wild&&(state.technique||state.guarded||parry||cast||work)&&!pk&&!rider){
      // Combat and trade tools must be at full scale when their sockets are sampled.
      returnStaff=stow=0
    }
    const running=min(state.wild?10.5:9,state.speed||0),flying=!!state.airborne&&!state.ride
    const grounded=!state.ride&&!flying
    const blend=release(move,flying&&!act.flip&&!cast&&!dodge,dt)
    const before=speed
    speed=damp(speed,running,18,dt)
    ride=damp(ride,state.ride?1:0,16,dt)
    ready=damp(ready,state.locked?1:0,9,dt)
    turn=damp(turn,clamp((state.turnRate||0)/5,-1,1),10,dt)
    drive=damp(drive,clamp((running-before)/3,-1,1),12,dt)
    if(running>.05&&!dodge){
      mx=damp(mx,state.moveX??0,23,dt)
      mz=damp(mz,state.moveZ??1,23,dt)
    }
    const task=taskPose(work,state.workType,act,state.petting)
    reach=damp(reach,task.reach,25,dt)
    stroke=damp(stroke,task.stroke,28,dt)
    const age=(1-cast)*castDuration
    const spell=spellPose(age,state.spell,state.spellBranch)
    // Chain directly from the last follow-through. Finish blending before
    // the projectile samples the new hand position.
    if(cast>lastCast+.12){
      interrupted=lastCast>0 ? previousSpell : null
      if(interrupted)castingMotion.capture()
      if(state.spell===1){
        arc=t-lastBolt<.88 ? (arc+1)%3 : 0
        lastBolt=t
      }
    }
    spell.combo=state.spell===1 ? [0,.62,-.58][arc]*spell.follow : 0
    if(interrupted&&age<releaseTime){
      const mix=smoothstep(age,0,releaseTime)
      for(const key in spell)spell[key]=lerp(interrupted[key],spell[key],mix)
      for(const key of ['guide','spiral','bank','recoil','combo'])spell[key]+=castingMotion.offset(key,age,releaseTime)
    }
    if(cast)castingMotion.sample(previousSpell,spell,dt)
    previousSpell=spell
    lastCast=cast
    const flow=state.footwork
    const quick=flow?.quick&&!state.ride?pulse(1-dodge,0,.2,.63,1):0
    const evade=state.ride||flow?.quick ? 0 : pulse(1-dodge,0,.24,.76,1)
    const natural=flow&&!pk&&!state.ride&&!state.technique&&!dodge&&!work&&!cast&&!parry&&!hit?1:0
    const deep=natural*(flow?.wade||0),careful=natural*(flow?.care||0)
    const riseOnRoad=natural*(flow?.grade||0)
    const plantStop=natural*sin(PI*(flow?.brake||0))
    const plunge=natural*(flow?.dive||0)
    const bound=natural*sin(PI*(flow?.bound||0))
    const spring=natural*sin(PI*(flow?.spring||0))
    const edge=natural*(flow?.edge||0)
    const greet=natural*grounded*(state.greeting||0)
    const pivoting=natural&&grounded&&running<.65&&abs(turn)>.13
    pivotWeight=damp(pivotWeight,pivoting?1:0,16,dt)
    if(pivoting)pivotPhase+=abs(state.turnRate||0)*dt*3.7
    // When a bolt is followed by a roll, fold in the casting arm after
    // launch. Keep a clean history for the next chained spell.
    const foldArms=evade*smoothstep(age,.155,.24)
    const gesture=foldArms?{...spell}:spell
    if(foldArms)for(const key in gesture)gesture[key]*=1-foldArms
    const {wind,strike,follow,lift,sweep,pull,slam,combo,drive:thrust,check,returnArc}=gesture
    const ward=state.guarded?.74*(1-linkWeight):0
    defense=damp(defense,state.technique?0:ward,22,dt)
    const guard=max(pulse(1-parry,0,.15,.58,1),defense)
    const flinch=pulse(1-hit,0,.16,.18,.94)
    const dx=sin(state.dodgeYaw||0),dz=cos(state.dodgeYaw||0)
    // Keep the landing direction through the recovery, even if the player
    // pivots immediately. Leave root travel and the next input untouched.
    if(dodge>0){
      catchAge=-dodge*.46
      catchX=dx;catchZ=dz
    }else catchAge+=dt
    if(!grounded||pk||state.technique||cast>.85||work)catchAge=1
    const catchWeight=pulse(catchAge,-.076,.008,.028,.22)
    // Push off before folding the legs. Reach across the lead shoulder
    // on entry, then open the feet early enough to catch the exit.
    const fold=(flow?.quick?0:1)*pulse(1-dodge,.11,.345,.665,.94)*(1-ride)
    const brace=pulse(1-dodge,.05,.23,.3,.51)*evade*max(0,dz)
    const exit=pulse(1-dodge,.57,.75,.8,1)*evade
    const sprint=smoothstep(speed,3,8)
    const moving=smoothstep(speed,.08,2.6)*(1-ride)
    const length=2.05+.27*speed-.78*careful-.47*deep
    const landed=wasFlying&&grounded
    // Continue from the foot that actually catches the landing.
    if(landed)phase=lead>0?0:.5
    const advance=grounded&&!dodge&&!landed ? dt*running/length : 0
    const contact=Math.floor((phase+advance)*2)!==Math.floor(phase*2)
    phase=(phase+advance)%1
    const stride=tau*phase
    if(flying&&!wasFlying)lead=sin(stride)<0?1:-1
    if(landed){landing=0;impact=clamp(-lastVertical/7,.38,1)}
    landing+=dt
    lastVertical=vertical
    wasFlying=flying
    air=damp(air,flying?1:0,24,dt)
    const cushion=impact*pulse(landing,0,.081,.09,.36)*(1-ride)
    const rise=smoothstep(vertical,0,6)
    const descent=smoothstep(-vertical,-1,6)*air
    const braceFall=state.wild?natural*smoothstep(-vertical,7,12)*(1-smoothstep(clearance,.12,1.55)):0
    const extend=vertical<0 ? 1-smoothstep(clearance,.03,.83) : 0
    const tuck=flying ? air*(1-extend)*(1-.58*rise-.28*descent)*(1-evade)*free*(1-(pk?.settle||0)) : 0
    const slide=(state.slide||0)*(1-evade)*(1-air)*(1-ride)
    const gait=moving*(1-air)*(1-evade)*(1-slide)
    const idle=(1-moving)*(1-air)*(1-ride)*(1-evade)*(1-ready)
    const breath=sin(2.32*t)+.24*sin(4.64*t-.7)
    const shift=idle*sin(1.13*t+.45)
    const swing=gait*cos(stride+.36)
    // Carry the sighting stance into the first few frames of the cast.
    const casting=cast?smoothstep(1-cast,0,.19)*smoothstep(cast,0,.38):0
    const sight=(state.aimWeight||0)*(1-evade)*(1-guard)*(1-stow)*(1-casting)*(state.technique?0:1)
    const bank=turn*moving
    const push=drive*(1-air)*(1-ride)
    const lean=.21*braceFall+.32*greet+.18*quick+.17*spring+.34*plunge-.14*bound+.46*riseOnRoad-.18*plantStop-.12*careful-.26*slide+(rider?.lean||0)+act.lean+.045+(pk?.lean||0)+.32*gait*mz+.18*push+.13*ride+.39*tuck+.48*cushion+
      .24*catchWeight-.082*wind-.073*check+.048*returnArc+
      1.25*evade+.1*ready+.15*strike+.17*slam-.15*lift-.22*flinch+.29*stroke+.016*breath
    const twist=-.31*bound+.22*turn*pivotWeight-.17*quick*dx+(rider?.twist||0)-.26*sight+act.twist+(pk?.twist||0)+.22*swing*mz+.17*lead*tuck-.09*wind+.42*strike-.26*pull+.39*sweep-.32*guard+
      .12*check-.19*returnArc+.21*catchWeight*catchX+
      .19*evade+.25*flinch+.15*stroke+.06*shift+.54*combo
    const tilt=-.56*wild.bank-.32*quick*dx-.29*edge*slide+.16*bound+(rider?.tilt||0)+act.bank+gesture.bank+(pk?.tilt||0)-.3*bank-.18*mx*gait-.16*evade*dx-.14*flinch+.055*swing+.045*shift-.29*brace-.18*catchWeight*catchX
    const weight=(1-air)*(1-ride)*(1-evade)*(1-.75*gait)*free
    const pelvisYaw=.11*sight+.24*act.twist-.115*swing*mz+.095*strike+.08*guard+.11*mx*gait+
      weight*(act.hipTurn+.12*thrust-.11*wind-.07*returnArc)
    const pelvisQ=set('pelvis',0,pelvisYaw,.052*gait*sin(stride)-.04*shift-.09*bank+wild.bank)
    const compression=.13*plantStop+.2*quick+.16*greet+.073*careful+.075*abs(riseOnRoad)+act.sink+.24*gesture.recoil+.031+.012*breath*idle+.04*ready+.036*guard+.041*strike+.052*slam+
      .104*catchWeight+.028*wind+.023*returnArc+
      .23*cushion+.31*evade+.105*reach+.055*stroke+.065*abs(push)+.07*flinch
    const lateral=abs(mx)*gait
    const stance=.71-.21*careful-.13*deep+.12*sprint-.34*lateral
    const beat=cos(2*stride-tau*stance/length)
    const sink=.485*slide+compression*(1-ride)+gait*(.078+.041*beat)
    pelvis.position.copy(base)
    pelvis.position.y-=sink+(pk?.sink||0)
    if(rider){
      pelvis.position.x-=.14*rider.tilt
      pelvis.position.y+=.047-rider.sink
      pelvis.position.z+=rider.slide
    }
    pelvis.position.x+=(pk?.sway||0)+.044*shift+.035*gait*sin(stride)+.066*bank+.11*evade*dx+.055*guard
    pelvis.position.z+=.082*push+.082*strike-.04*wind+.09*evade*dz+.044*reach
    pelvis.position.x+=weight*(act.hipX-.043*wind+.068*thrust-.029*returnArc+.084*catchX*catchWeight)
    pelvis.position.z+=weight*(act.hipZ+.039*thrust-.07*check+.086*catchZ*catchWeight)
    wild.hips(pelvis,stride,length)
    // Rotate the tucked body about the axis perpendicular to the dodge,
    // leaving root travel, facing, and follow camera under game control.
    const angle=state.ride||flow?.quick ? 0 : -tau*smoothstep(dodge,.075,.925)
    axis.set(dz,0,-dx)
    pivot.set(0,.83,.32*evade)
    body.quaternion.setFromAxisAngle(axis,angle)
    if(act.turn)body.quaternion.multiply(inverse.setFromAxisAngle(axis.set(0,1,0),act.turn))
    if(act.flip)body.quaternion.multiply(inverse.setFromAxisAngle(axis.set(1,0,0),act.flip))
    body.position.copy(pivot).applyQuaternion(body.quaternion).negate().add(pivot)
    body.position.y+=-1.008*ride+evade*(-.018+.13*sin(angle)*dz+.11*max(0,dx*sin(angle)))-.16*brace-.065*exit

    set('spine_01',.45*lean,.36*twist-pelvisYaw,.36*tilt)
    set('spine_03',.36*lean,.4*twist,.39*tilt)
    set('spine_05',.19*lean,.24*twist,.25*tilt)
    const glance=idle*(1-reach)*(1-guard)*(1-strike)*sin(.81*t)*smoothstep(cos(1.62*t+.55),-.15,.56)
    set('neck_01',-.35*lean,-.37*twist+.12*turn,-.28*tilt)
    set('head',.052+.41*greet+.06*plantStop+(rider?.nod||0)-.46*lean+.11*reach-.13*lift+.08*air-.13*flinch+1.25*evade-.36*(pk?.hands||0),
      (rider?.eyes||0)+.43*greet+.27*glance-.49*twist+.2*turn,-.32*tilt+.032*breath)

    const cinema=state.cinema
    if(cinema)set('head',cinema.pitch+.024*breath,cinema.yaw,cinema.tilt+.035*breath)
    for(const side of sides) {
      const s=side==='l'?1:-1,right=s<0
      const cycle=(phase+(right?.5:0))%1
      const support=stance/length
      const u=max(0,(cycle-support)/(1-support))
      // Backward travel in stance matches the distance advanced by the root.
      // During recovery the heel trails first, then the knee draws it through.
      const offset=u>0 ? stance*(smoothstep(u,.12,.88)-.5)-(.105-.083*lateral)*sin(tau*u) : .5*stance-cycle*length
      const heel=sin(PI*u)**2
      const kick=pulse(u,0,.32,.37,.84)
      // A shuffle needs a wider base and a shorter contact than a sprint.
      const width=.145-.04*gait+.05*ready+.06*reach+.153*lateral
      let x=s*max(.087,width+s*offset*gait*mx)
      // The hips shift above fixed ankles during a stationary cast.
      let z=-.035+offset*gait*mz+s*(.054*idle+.095*ready+.09*reach)
      let y=.112+gait*((.105+.21*sprint)*heel+.12*kick)*(1-.55*lateral)
      let pitch=gait*(.82*kick-.13*pulse(u,.68,.84,.87,1))*mz
      // A toe lifts on the inside of a pivot, the other boot carries the weight.
      const pivotLift=pivotWeight*max(0,s*sin(pivotPhase))
      z+=.085*pivotWeight*s*cos(pivotPhase)+.18*plantStop*s*lead
      y+=.117*pivotLift+heel*gait*(.185*deep+.16*max(0,riseOnRoad)-.086*careful)
      pitch+=.21*heel*deep-.19*plantStop*max(0,s*lead)
      const footLift=(right?act.trailLift:act.stepLift)*weight
      x+=s*act.spreadFeet*weight
      z+=s*act.plant*weight
      y+=footLift
      pitch+=(right?2.34:-.63)*footLift
      y=max(y,.112*cos(pitch)+.312*sin(pitch))
      // The leading knee rises while the takeoff leg extends behind. Both
      // feet return beneath the hips before impact, even on sloping ground.
      const front=s===lead
      x=lerp(x,s*.18,air)
      z=lerp(z,s*lead*.14-.04,air)+tuck*(front?.28:-.28)+s*lead*.085*descent
      y+=act.knee*air*(front?.21:.08)+tuck*(front?.47:.31)+air*rise*(front?.16:.014)
      pitch+=tuck*(front?.18:.74)
      const leading=s*(abs(dx)>.45?Math.sign(dx):1)
      x=lerp(x,s*.19+leading*.04*dx,evade)
      z=lerp(z,.206+leading*.083*dz,evade)
      y+=fold*(leading>0?.365:.306)+.105*brace+.075*exit
      pitch+=fold*(leading>0?-.13:.4)
      const strideSide=dx*s>0?1:-1
      x+=s*.084*quick+.065*quick*dx
      y+=quick*(.11+.08*strideSide)+bound*(front?.28:.065)+spring*(front?.095:.24)
      z+=s*.16*quick*dz+(front?1:-1)*(.13*bound+.16*spring)
      pitch+=.47*plunge+.23*bound
      z=lerp(z,right?.7:.02,slide)
      x=lerp(x,s*.21,slide)
      pitch=lerp(pitch,right?-.42:.13,slide)
      if(wild.run||wild.hang||wild.swim||wild.sit){
        ;({x,y,z,pitch}=wild.ankle(s,x,y,z,pitch))
      }
      const sole=soles[side]
      let footBank=0
      if(state.floor&&grounded&&wild.swim<.05){
        const a=root.rotation.y,p=root.position,c=cos(a),sn=sin(a)
        const X=p.x+x*c+z*sn,Z=p.z+z*c-x*sn
        const ground=state.floor(X,Z)
        y+=clamp(ground-p.y,-.21,.28)*(1-ride)
        if(state.wild&&gait>.12&&heel>.02){
          const ahead=state.floor(X+.21*sn*mz,Z+.21*c*mz)-ground
          if(ahead>.055&&ahead<=.32)y+=ahead*heel*gait
        }
        // Two short probes resolve the sole plane. Reject discontinuities
        // at the edge of a platform, release the ankle as the toe lifts.
        const toe=state.floor(X+.23*sn,Z+.23*c)-ground
        const edge=state.floor(X+s*.1*c,Z-s*.1*sn)-ground
        const weight=(1-slide)*(1-evade)*(1-heel*gait)*(1-ride)
        sole.pitch=damp(sole.pitch,abs(toe)<.11?-atan2(toe,.23):0,24,dt)
        sole.bank=damp(sole.bank,abs(edge)<.04?atan2(s*edge,.1):0,24,dt)
        pitch+=weight*sole.pitch;footBank=weight*sole.bank
      }else sole.pitch=sole.bank=0
      if(pk){
        const {vault,wall,side:sign,load,pull,breath}=pk
        const inside=s===sign,beat=cos(2*PI*pk.step+(inside?0:PI))
        const travel=smoothstep(move.u,.18,.78)
        // Clear the coping sideways with staggered knees and a trailing boot.
        x=lerp(x,-.39+s*.14,vault)
        y=lerp(y,.43+.1*s+.12*pk.flow,vault)
        z=lerp(z,-.44+.89*travel+.12*s,vault)
        pitch=lerp(pitch,.77-.9*travel,vault)
        // The inside sole turns to meet the wall. The outside knee cycles
        // forward for balance while the support leg drives backwards.
        x=lerp(x,inside?sign*(.405+.077*beat):s*.27,wall)
        y=lerp(y,(inside?.4:.52)-.13*beat,wall)
        z=lerp(z,.45*sin(2*PI*pk.step)*(inside?-1:1),wall)
        footBank=inside?sign*1.48*wall:0
        pitch=lerp(pitch,inside?0:.47,wall)
        x=lerp(x,s*.176,load)
        y=lerp(y,.21+s*.09+.016*breath,load)+pull*(right?.06:.39)
        z=lerp(z,.073,load)+pull*(right?-.52:.12)
        pitch=lerp(pitch,.32,load)-pull*.27
        if(!right&&move.kind==='climb'){
          const plant=smoothstep(move.u,.53,.66)*(1-smoothstep(move.u,.82,.99))
          y=lerp(y,move.top-root.position.y+.118,plant)
          z=lerp(z,.35-(move.u-.66)*2.1,plant)
          pitch*=1-plant
        }
      }
      leg(side,s,pelvisQ,x,y,z,pitch,ride,footBank,rider)

      const pump=(1-.74*sight)*s*swing*mz*(1-.77*strike-.72*guard)+(pk?pk.wall*pk.swing*s:0)
      const balance=s*lead*tuck*(1-strike)
      const arm=s*(.29*quick+.28*spring)+.28*plunge-.29*plantStop+(right ? -.26+.32*pump+.22*wind-.67*strike-.78*lift+.56*pull-.42*stroke-.54*guard-.29*cushion :
        -.08+.79*pump+.47*strike-.61*wind-.78*reach-.82*guard-.52*ride-.65*slam-.81*greet-.69*bound)
      // Open the elbow on recovery so the shaft clears the rear knee and hat.
      const spread=.26+.37*braceFall+.27*deep+.35*quick+.32*bound+.16*abs(edge)+.05*breath*idle+.12*ready+.13*gait+.34*air+.28*descent+.21*evade-.36*brace+
        (right?.18*wind+.34*sweep+.18*strike+.35*returnArc:.48*strike+.4*evade+.33*flinch)
      const reachUp=pk?1.82*pk.hands+.45*pk.pull:0
      const open=pk?.vault||0
      const catchArm=catchWeight*(.21*s*catchX-.23*catchZ)
      set('upperarm_'+side,arm+catchArm-sight*(right?.41:.91)+(right?act.right+gesture.recoil:act.left+gesture.guide)+.52*balance-.8*evade+.14*flinch+(right?0:.32*brace)-reachUp+(right?.99:.26)*open,
        -s*(.16+.28*guard+.14*reach),-s*(PI/2-act.open-spread*free-.22*(1-free)-.83*(right?open:0)-.5*(pk?.wall||0)),'XYZ')
      const elbow=right ? -.97+.68*strike-.25*wind-.48*pull+.23*stroke-.26*check-.21*returnArc :
        -.29+.22*greet-.77*gait+.24*pump-.38*ride-.51*guard+.09*reach-.43*tuck
      set('lowerarm_'+side,elbow+sight*(right?.24:-.3)+(right?act.reach:0)-.12*ready-.24*flinch-.76*evade+(right?0:.74*brace),-s*(right?.21+.36*guard:.31+.21*guard))
      set('hand_'+side,right?.13-.19*strike+.27*wind:.05+.18*pump,0,-s*(.09+.18*guard))
      if(cinema&&right&&!cinema.armed){
        set('upperarm_r',-.19-.93*cinema.gesture,.14,1.36-.36*cinema.gesture,'XYZ')
        set('lowerarm_r',-.32-.8*cinema.gesture,.22)
      }
      if(cinema&&!right){
        const weight=cinema.reach
        set('upperarm_l',-.12-.83*weight,-.16,-1.3-.21*weight,'XYZ')
        set('lowerarm_l',-.29-.44*weight,-.31-.05*weight)
        set('hand_l',.05,-.14*weight,-.09)
      }
      const grip=wild.grip>.16?wild.grip:cinema&&right&&!cinema.armed?.19:rider?.78+.14*rider.clamp:lerp(right?.88:max(.04,.23+.43*gait+.28*ride+.24*ready-.43*strike-.2*reach+.05*breath),.12+.23*(pk?.hands||0),stow)
      for(const digit of ['index','middle','ring','pinky','thumb']){
        for(let k=1;k<=3;k++){
          const thumb=digit==='thumb'
          set(digit+'_0'+k+'_'+side,0,thumb?s*grip*.42:0,-s*grip*(thumb?.34:k===1?.85:.79),'XYZ',true)
        }
      }
    }
    // Clear the hat brim with the broad axe and lantern while at rest.
    wild.upper()
    const carry=.125*idle*(1-strike)*(1-guard)*(1-reach)*free
    staff.rotation.set(act.pitch+.05+.04*breath-.67*gait+.11*swing-.6*evade-.48*wind-.65*cushion+
      (.21*descent-.53*tuck-.31*rise*air)*(1-strike)+
      (1.04+.63*gait)*strike+.38*follow-.95*lift-.68*pull+.49*slam+.81*stroke+.22*guard-.27*returnArc-.42*catchWeight,
      .07+.45*sweep+.31*combo,act.roll+gesture.spiral+.16+carry+.11*swing+.18*wind-.34*strike-.65*sweep-.99*guard+.25*air+combo+.34*cushion+.24*catchWeight,'ZXY')
    // Turn the line across the knuckles toward the shaft. Limit wrist
    // deviation and let the existing forearm twist joints share the rotation.
    across.set(0,0,1)
    for(const name of armChain)across.applyQuaternion(pose.get(name))
    shaft.set(0,1,0).applyQuaternion(staff.quaternion)
    alignment.setFromUnitVectors(across.normalize(),shaft)
    pose.get('hand_r').premultiply(inverse.identity().rotateTowards(alignment,.68*(1-stow)))
    articulate(pose,.55*breath,swing,strike,swing)
    rig.apply(pose)
    wild.contacts()
    if(pk)plant(move,pk)
    if(blend)blend()
    if(rider)hold(smoothstep(ride,.2,.91),rider.tilt)
    rig.bones.middle_01_r.getWorldPosition(palm)
    rig.bones.middle_03_r.getWorldPosition(finger)
    // Seat the leather in the hollow between the curled fingers and thumb.
    // All staves have a 26 mm offset from their parent to the shaft axis.
    palm.lerp(finger,.5)
    rig.bones.thumb_03_r.getWorldPosition(finger)
    body.worldToLocal(palm.lerp(finger,.47))
    staff.scale.setScalar((1-.91*evade)*max(.001,1-stow))
    finger.set(.026,-.026,0).applyQuaternion(staff.quaternion)
    staff.position.copy(palm).addScaledVector(finger,staff.scale.x)
    staff.visible=stow<.93
    flutter(dt,t,moving*(1-(pk?.load||0)),ride,evade+.58*tuck+.72*(pk?.vault||0)+.82*wild.sit+.55*wild.run+.47*wild.swim,stride)
    flicker(t,max(cast,.9*strike),state.spell,evade)
    shield(t,max(guard,ward))
    return wild.swim<.08&&!state.wild?.sit&&(landed||contact&&running>.7&&slide<.15&&!quick)
  }
}
