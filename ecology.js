import {surfaceLimit} from './biomes.js'
import {footfall} from './gait.js'
// Packs have a route in world metres, independent of the player's location.
// The first array is a list of original lairs, used as persistent identities.
// The second is a circuit. A fast scout ranges ahead of its slower companions.
import {checkpoints,crownHunts,newBosses} from './frontier.js'

const {sin,cos,min,max,hypot,abs,floor}=Math
const patrols=[
  // The kiln and the three bells remain within sight of their sentries.
  [[[-211,8],[-202,-7]],[[-211,8],[-222,1],[-233,-5],[-214,-8],[-202,0]]],
  [[[233,5],[204,-4]],[[232,5],[223,10],[202,2],[211,-7],[231,-5]]],
  [[[0,232],[-6,201]],[[0,233],[6,228],[3,222],[-6,221],[-6,231]]],
  [[[0,-233],[6,-202]],[[0,-233],[7,-218],[0,-205],[-8,-218]]],
  // Migrants follow the four approaches from the wetlands to the mountains.
  [[[-149,-12],[-202,104]],[[-149,-12],[-130,8],[-94,-1],[-67,-14],[-96,-22],[-134,-19]]],
  [[[153,7],[185,112]],[[151,7],[136,-7],[100,-16],[69,-23],[103,-11],[133,12]]],
  [[[7,149],[77,224]],[[7,149],[17,132],[-3,94],[3,66],[24,76],[22,107]]],
  [[[-9,-154],[-20,-252]],[[-9,-154],[-20,-128],[-14,-106],[-36,-114],[-32,-147]]],
  // Outlying packs alternate between the wrecks and the surrounding ridges.
  [[[-269,-65],[-307,-66],[-226,-122]],[[-269,-65],[-252,-77],[-215,-98],[-234,-132],[-306,-91]]],
  [[[-318,71],[-334,37],[-326,-7]],[[-318,71],[-336,34],[-317,-10],[-311,4],[-288,48]]],
  [[[297,-96],[229,-60],[317,14]],[[297,-96],[229,-60],[205,-96],[236,-127],[281,-114]]],
  [[[284,68],[236,95],[300,-37]],[[284,68],[261,82],[239,91],[228,53],[258,47],[298,61]]],
  [[[-93,188],[-94,242],[-35,340]],[[-93,188],[-101,238],[-120,248],[-115,286],[-66,274],[-55,224]]],
  [[[122,268],[32,316],[0,345]],[[122,268],[81,293],[28,310],[2,343],[62,324],[108,305]]],
  [[[64,-238],[92,-170],[72,-288]],[[64,-238],[98,-262],[104,-293],[50,-278],[45,-227],[61,-179]]],
  [[[-82,-254],[14,-345],[-21,-338]],[[-82,-254],[-56,-277],[-51,-324],[5,-348],[-67,-334],[-94,-288]]],
  [[[-246,68]],[[-246,68],[-238,39],[-207,54],[-182,79],[-201,90]]]
]
const scouts=new Set(['hellhound','frostclaw','dreadling','bogfiend'])
const hunters=new Set(crownHunts.map(h=>h[0]))
const keepers=checkpoints.slice(1).map(([,x,z])=>({x,z,r:24}))
const villages=[...keepers,{x:0,z:12,r:11},{x:0,z:32,r:10}]
const arenas=[...newBosses.map(([, ,x,z])=>({x,z,r:27})),
  {x:-40,z:-18,r:12},{x:43,z:-25,r:12},{x:0,z:-57,r:15},{x:0,z:-73,r:12}]
const excluded=[...villages,...arenas]
const within=(a,b,r)=>(a.x-b.x)**2+(a.z-b.z)**2<r*r
export const refuge=p=>villages.some(a=>within(p,a,a.r))
export const habitat=(x,z,margin=0)=>x*x+z*z<375*375&&!excluded.some(a=>(x-a.x)**2+(z-a.z)**2<(a.r+margin)**2)
export const dungeonMob=e=>!!e.dungeon||abs(e.x)>surfaceLimit
export function dungeonLeash(e){
  const dx=e.pos.x-e.x,dz=e.pos.z-e.z,d=hypot(dx,dz)
  if(d>11){
    e.pos.x=e.x+11*dx/d;e.pos.z=e.z+11*dz/d;e.rush=null
  }
  if(e.guard===0||e.guard===1){
    // Keep sentinels in their side aisles and clear of the offering fonts.
    e.pos.z=min(e.z+4.6,max(e.z-4.6,e.pos.z))
    e.pos.x=e.guard===0?max(e.x-3.25,e.pos.x):min(e.x+3.25,e.pos.x)
  }
}

// Broad-phase index for steering and line of sight. Each object is added to
// all cells covered by its footprint, including a stride of clearance.
function obstacles(solids){
  const map=new Map(),key=(x,z)=>floor(x/8)*4096+floor(z/8)
  for(const o of solids){
    const r=o.r+2
    for(let x=floor((o.x-r)/8);x<=floor((o.x+r)/8);x++)
      for(let z=floor((o.z-r)/8);z<=floor((o.z+r)/8);z++){
        const k=x*4096+z
        if(!map.has(k))map.set(k,[])
        map.get(k).push(o)
      }
  }
  return (x,z,pad)=>{
    const list=map.get(key(x,z))
    if(!list)return false
    for(const a of list){
      const dx=x-a.x,dz=z-a.z
      if(a.w){
        if(abs(dx*a.c-dz*a.s)<a.w+pad&&abs(dx*a.s+dz*a.c)<a.d+pad)return true
      }else if(dx*dx+dz*dz<(a.r+pad)**2)return true
    }
    return false
  }
}
function projectOut(q){
  for(const a of excluded){
    if(!within(a,q,a.r+.25))continue
    const x=q.x-a.x,z=q.z-a.z,d=hypot(x,z)
    q.x=a.x+(d?x/d:1)*(a.r+.25)
    q.z=a.z+(d?z/d:0)*(a.r+.25)
  }
}
function circuit(route,group){
  const distance=(a,b)=>hypot(a[0]-b[0],a[1]-b[1])
  const legs=route.map((a,i)=>distance(a,route[(i+1)%route.length]))
  const total=legs.reduce((s,v)=>s+v)
  function sample(q,s,side){
    let i=0
    s=(s%total+total)%total
    while(i<legs.length-1&&s>legs[i])s-=legs[i++]
    const a=route[i],b=route[(i+1)%route.length],u=(b[0]-a[0])/legs[i],v=(b[1]-a[1])/legs[i]
    // Close ranks before a bend to avoid an instantaneous change of side.
    const flank=side*min(1,s*.32,(legs[i]-s)*.32)
    q.x=a[0]+s*u+v*flank;q.z=a[1]+s*v-u*flank
    q.yaw=Math.atan2(u,v)
    projectOut(q)
  }
  group.sample=sample
  group.length=total
}

export function createEcology(enemies,world,ground){
  const blocked=obstacles(world.solids)
  const groups=[]
  const add=(members,route,pace,local=false)=>{
    if(!members.length)return
    const pack={members,travel:0,pause:0,restAt:8+groups.length%6*3,pace,
      alert:0,start:0,attackAt:0,scatter:0,local,prey:null,nextHunt:0}
    groups.push(pack);circuit(route,pack)
    members.forEach((e,i)=>{
      const state=e.roam={pack,slot:i,goal:{x:e.x,z:e.z},scout:scouts.has(e.id)||['predator','ambusher'].includes(e.family?.role),
        side:i%2?1:-1,mode:'patrol',swivel:0,offset:i===0?0:i===1?3.8:-4.8}
      pack.sample(state.goal,state.offset,0)
      e.pos.set(state.goal.x,ground(state.goal.x,state.goal.z),state.goal.z)
      e.o.rotation.y=state.goal.yaw
    })
  }
  const mobile=enemies.filter(e=>!e.seal&&!e.boss&&!dungeonMob(e))
  for(const [starts,route] of patrols){
    const members=starts.map(([x,z])=>mobile.find(e=>e.x===x&&e.z===z)).filter(Boolean)
    add(members,route,1.27+.13*(groups.length%4))
  }
  // The hunters have map pins, so they only range within their own clearing.
  for(let i=0;i<5;i++){
    const group=mobile.filter(e=>e.territory===i&&e.faction==='Wardens')
    if(group.length){
      const {x,z}=group[0]
      add(group,[[x,z],[x+11,z+3],[x+6,z+8],[x-5,z+2]],1.46)
    }
  }
  for(const e of mobile)if(!e.roam){
    const r=hunters.has(e.name)?2.6:e.id==='spider'?5.5:6.7
    const {x,z}=e
    add([e],[[x,z],[x-r,z-r*.3],[x-r*.3,z-r],[x+r,z-r*.6],[x+r*.43,z+r*.37]],.83,true)
  }
  function sight(a,b){
    const n=Math.ceil(hypot(b.x-a.x,b.z-a.z))
    for(let j=1;j<n;j++){
      const f=j/n,x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f
      if(blocked(x,z,.03)||ground(x,z)>a.y+1.45+(b.y-a.y)*f)return false
    }
    return true
  }
  function signal(e,t,source){
    if(!e.roam)return
    const g=e.roam.pack
    if(g.alert<t)g.start=t
    g.alert=t+4.3
    if(source){g.lastX=source.x;g.lastZ=source.z;g.seen=t}
    g.prey=null
    if(e.hp<=0&&g.members.length>1)g.scatter=t+1.6
  }
  function update(t,dt,player,alt,speed,casting,prey=[],weather={}){
    const inRefuge=refuge(player),sanctuary=inRefuge||arenas.some(a=>within(player,a,a.r))
    const noisy=(casting>0?19:speed>6?14:speed>2?7:2.6)*(1-.32*(weather.rain||0))
    const vision=1-.23*(weather.night||0)-.19*(weather.mist||0)
    for(const pack of groups){
      if(sanctuary||alt>3.5){pack.alert=pack.investigate=0;pack.seen=-10}
      if(pack.alert<=t){
        if(pack.pause<=t){
          pack.travel+=dt*pack.pace
          if(pack.travel>pack.restAt){
            pack.pause=t+1.2+pack.pace
            pack.restAt=pack.travel+10+7*(1+sin(pack.travel))
          }
        }
        if(pack.nextHunt<t&&!pack.local){
          pack.nextHunt=t+1.3
          const scout=pack.members.find(e=>e.roam.scout&&!e.dead)
          if(scout){
            pack.prey=prey.find(a=>a.active&&within(scout.pos,a,11))
            if(pack.prey){pack.nextHunt=t+8;pack.until=t+2.5}
          }
        }
        if(t>pack.until)pack.prey=null
      }
      for(const e of pack.members){
        const ai=e.roam
        pack.sample(ai.goal,pack.travel+ai.offset,ai.slot?ai.side*1.55:.32*sin(.47*t))
        if(e.dead)continue
        const near=within(player,e.pos,66),d=hypot(player.x-e.pos.x,player.z-e.pos.z)
        if(!near){
          ai.mode='patrol'
          continue
        }
        const canSee=!sanctuary&&alt<2.5&&d<22&&sight(e.pos,player)
        const dot=((player.x-e.pos.x)*sin(e.o.rotation.y)+(player.z-e.pos.z)*cos(e.o.rotation.y))/max(.001,d)
        const watch=e.chasing?19:ai.scout?14:e.h>3?13:11
        // Eyes lie in wait until a noisy cast, a close pass or pack alarm.
        const lurking=e.family?.role==='ambusher'&&pack.alert<=t&&!e.angry&&casting<=0
        ai.lurking=!!(lurking&&canSee&&d>6&&d<15)
        const recognized=!ai.lurking&&canSee&&(d<3||d<watch*vision&&dot>-.27||pack.alert>t||e.angry>0)
        if(recognized){
          if(lurking&&d<=6){e.counterCast=true;e.cd=min(e.cd,.22)}
          signal(e,t,player)
        }
        else if(!sanctuary&&alt<2.5&&pack.alert<=t&&d<noisy&&!(pack.investigate>t)){
          // A footstep points to where it happened, not a live target.
          pack.investigate=t+2.8
          pack.lastX=player.x;pack.lastZ=player.z
        }
      }
      for(const e of pack.members){
        const ai=e.roam
        ai.safe=sanctuary
        ai.chase=!sanctuary&&alt<2.5&&within(player,ai.goal,pack.local?26:34)&&
          (pack.alert>t&&t-pack.start>=ai.slot*.16||e.angry>0)
        ai.searching=!sanctuary&&alt<2.5&&pack.seen!==t&&pack.lastX!=null&&
          (ai.chase||pack.investigate>t&&pack.alert<=t&&within(e.pos,player,25))
        if(ai.searching){
          ai.mode='search';ai.chase=false
          ai.search??={}
          ai.search.x=pack.lastX+ai.side*ai.slot*1.9
          ai.search.z=pack.lastZ+ai.slot*.9
          ai.search.yaw=ai.goal.yaw+1.3*sin(t*3)
        }
        else if(pack.scatter>t&&!ai.safe)ai.mode='retreat'
        else if(ai.chase)ai.mode=ai.slot?'flank':'pursue'
        else if(pack.prey?.active&&ai.scout)ai.mode='hunt'
        else ai.mode=pack.pause>t?'rest':'patrol'
      }
    }
  }
  function offscreen(e){
    const {goal}=e.roam
    e.pos.set(goal.x,ground(goal.x,goal.z),goal.z)
    e.o.rotation.y=goal.yaw
  }
  // Reactive local steering selects the least obstructed heading, with slope
  // and water costs. Pack members keep different sides when detouring.
  function steer(e,tx,tz,meters){
    const {pos,roam}=e
    const dx=tx-pos.x,dz=tz-pos.z,d=hypot(dx,dz)
    if(d<.0001||meters<=0)return 0
    const n=min(meters,d),ahead=max(n,.91),sign=roam.side
    let best=-Infinity,bx=0,bz=0
    for(const a of [0,.57,-.57,1.1,-1.1,1.55,-1.55,2.14,-2.14]){
      const c=cos(a),s=sin(a)*sign,u=(c*dx+s*dz)/d,w=(c*dz-s*dx)/d
      const x=pos.x+u*n,z=pos.z+w*n,x1=pos.x+u*ahead,z1=pos.z+w*ahead
      if((!e.outer&&!habitat(x,z))||blocked(x,z,.37))continue
      const h=ground(x1,z1)
      const score=c-abs(h-pos.y)*.75-(h<-.36&&pos.y>-.1?.61:0)-(blocked(x1,z1,.55)?1.65:0)
      if(score>best){best=score;bx=x;bz=z}
      if(score>.86)break
    }
    if(!Number.isFinite(best))return 0
    pos.x=bx;pos.z=bz;pos.y=ground(bx,bz)
    return n
  }
  function patrol(e,t,dt){
    const {pack,goal,slot,mode}=e.roam
    if(e.roam.lurking&&!e.roam.safe&&!pack.prey){
      e.o.animate('idle',dt,.17)
      return
    }
    const aim=mode==='search'?e.roam.search:mode==='hunt'?pack.prey:goal
    const x=e.pos.x,z=e.pos.z,d=hypot(aim.x-x,aim.z-z)
    const speed=mode==='search'?2.65:mode==='hunt'?4.2:min(3.8,pack.pace+max(0,d-.5)*.45)
    const walked=d>.42&&steer(e,aim.x,aim.z,dt*speed)
    const angle=walked?Math.atan2(e.pos.x-x,e.pos.z-z):(aim.yaw??0)+.64*sin(t*1.7+slot)
    const gap=angle-e.o.rotation.y
    e.o.rotation.y+=Math.atan2(sin(gap),cos(gap))*(1-Math.exp(-dt*8))
    const pace=walked?footfall(e,x,z,dt):.7
    e.o.animate(walked?'walk':'idle',dt,pace)
  }
  function permission(e,t){
    const g=e.roam?.pack
    if(!g)return true
    if(g.attackAt>t||e.roam.mode==='retreat')return false
    g.attackAt=t+(g.members.length>1?1.03:0)
    return true
  }
  return {groups,update,signal,offscreen,patrol,permission,sight,steer,blocked}
}
