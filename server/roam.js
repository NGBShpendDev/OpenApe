// Room-owned patrols. A rounded home coordinate identifies each existing
// overworld actor without importing the browser's world/assets into Node.
// Tests check the roster against the game's actual spawn tables.
const {min,max,sin,cos,hypot,atan2,round,PI}=Math
export const roamKey=(x,z)=>round(x)+','+round(z)
const profiles={
  hunter:{pace:4.2,reach:2.8,r:2.25,wind:.97,harm:12},
  caster:{pace:2.65,reach:13,r:2.9,wind:1.48,harm:16},
  breaker:{pace:3.1,reach:3.4,r:4.3,wind:1.33,harm:21}
}
const lairs=[]
function add(kind,hp,points){
  for(const [x,z] of points)lairs.push({key:roamKey(x,z),x,z,hp,kind})
}
// The first hunts and the five optional trophies of Lantern Mire.
add('hunter',92,[[3,-9],[-20,-7],[25,-12],[0,-36],[-38,46],[44,48]])
add('breaker',280,[[-75,60],[-111,-81],[-36,129],[85,117]])
add('caster',245,[[112,-91]])
// Ashen Caldera, Frostveil, Lumenwild and Eclipse Reach.
add('breaker',170,[[-211,8],[-269,-65],[-202,104],[-318,71],[-326,-7]])
add('hunter',108,[[-149,-12],[-202,-7],[-246,68],[-226,-122],[-307,-66],[-334,37]])
add('breaker',208,[[233,5],[297,-96],[284,68],[185,112],[317,14]])
add('hunter',125,[[153,7],[204,-4],[229,-60],[236,95],[300,-37],[338,18]])
add('breaker',142,[[7,149],[-6,201],[77,224],[-94,242],[32,316],[-35,340]])
add('caster',158,[[0,232],[-93,188],[122,268],[-67,321],[0,345]])
add('hunter',108,[[-9,-154],[6,-202],[64,-238],[92,-170],[-82,-254],[14,-345]])
add('caster',218,[[0,-233],[-20,-252],[72,-288],[-87,-197],[-21,-338]])
// Five Choir families, then the eight island and eight high-road nests.
const choir=['breaker','caster','breaker','caster','hunter']
for(const [i,[x,z]] of [[-234,42],[239,57],[48,236],[52,-225],[-67,31]].entries()){
  add(choir[i],i?144:345,[[x,z]])
  add(choir[i],144,[[x+3,z+1]])
  add(choir[(i+2)%5],144,[[x+10,z+4]])
}
for(let i=0;i<8;i++){
  const a=i*PI/4,side=i%2?1:-1,k=choir[[3,1,4,0,2,0,3,2][i]]
  add(k,i===4?345:144,[[606*sin(a)+side*37*cos(a),-606*cos(a)+side*37*sin(a)]])
  add(k,144,[[1229*sin(a)+side*133*cos(a)+8,-1229*cos(a)+side*133*sin(a)-4]])
}

const refuges=[[0,12,11],[0,32,10],[-180,0,24],[180,0,24],[0,-180,24],[0,180,24],
  [-40,-18,12],[43,-25,12],[0,-57,15],[0,-73,12],[-270,0,27],[270,0,27],[0,-300,27],[0,270,27]]
const safe=(x,z)=>refuges.some(([a,b,r])=>(x-a)**2+(z-b)**2<=r*r)
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const damage=[20,32,28,36,34,25,40,30,22,25]
const fresh=(p,now)=>p.peer&&p.seq>=0&&p.pose.hp>0&&now-p.moved<=2000
const quant=x=>round(x*100)/100

function spawn(lair,generation=1){
  return {lair,x:lair.x,z:lair.z,yaw:0,hp:lair.hp,generation,focus:null,ready:0,
    contributors:new Set(),lastHit:-Infinity,wind:null,stop:0,visible:false}
}

export function createRoam(room,emit){
  const mobs=new Map(lairs.map(l=>[l.key,spawn(l)]))
  let previous=room.created,nextCast=0
  const time=now=>(now-room.created)/1000
  function tick(now){
    const dt=min(.15,max(0,(now-previous)/1000)),t=time(now)
    previous=now
    const players=room.mode==='world'?[...room.players.values()].filter(p=>fresh(p,now)):[]
    const prey=players.filter(p=>p.pose.alt<2.5&&!safe(p.pose.x,p.pose.z))
    let i=0
    for(const [key,m] of mobs){
      i++
      const l=m.lair,k=profiles[l.kind]
      if(!m.hp&&t>=m.revive){
        mobs.set(key,spawn(l,m.generation+1))
        continue
      }
      m.visible=players.some(p=>dist(m,p.pose)<66)
      if(!m.visible||!m.hp){
        m.focus=null;m.wind=null
        if(m.hp&&t-m.lastHit>15){m.hp=l.hp;m.contributors.clear()}
        continue
      }
      if(m.wind){
        // The threatened ground stays fixed after the tell begins. Resolve
        // both players from one tick, allowing a side-step to spare either.
        const w=m.wind
        if(t>=w.at){
          const victims=prey.filter(p=>dist(w,p.pose)<=k.r).map(p=>p.id)
          emit({type:'roam',event:'strike',key,x:w.x,z:w.z,victims,harm:k.harm})
          m.wind=null;m.stop=t+.52;m.ready=t+2.1
        }
        continue
      }
      if(t<m.stop)continue
      let target=null,nearest=Infinity
      for(const p of prey){
        const d=dist(m,p.pose)
        if(dist(p.pose,l)>22||d>(p===m.focus?19:12))continue
        const priority=d-(m.focus===p?2:0)-(p===m.last&&t-m.lastHit<2?3:0)
        if(priority<nearest){nearest=priority;target=p}
      }
      m.focus=target
      // Each lair has its own figure-eight route and pace. A short leash
      // lets fleeing players lose pursuit without dragging foes into town.
      const a=t*(.25+.04*(i%4))+i*2.4
      const goal=target?.pose??{x:l.x+3.8*sin(a),z:l.z+2.2*sin(2*a)}
      const d=dist(goal,m)
      if(d>.04)m.yaw=atan2(goal.x-m.x,goal.z-m.z)
      if(target&&d<=k.reach){
        if(t>=m.ready&&t>=nextCast){
          const point=l.kind==='breaker'?m:goal
          m.wind={x:quant(point.x),z:quant(point.z),at:quant(t+k.wind)}
          nextCast=t+.65
        }
        continue
      }
      if(!target&&t-m.lastHit>15&&m.hp<l.hp){
        m.hp=min(l.hp,m.hp+dt*18)
        if(m.hp===l.hp)m.contributors.clear()
      }
      if(d<.09)continue
      const step=min(1,dt*(target?k.pace:d>6?2.35:1.4)/d)
      const x=m.x+(goal.x-m.x)*step,z=m.z+(goal.z-m.z)*step
      if(!safe(x,z)){m.x=x;m.z=z}
    }
  }

  function receive(player,m,now){
    if(room.mode!=='world'||m.type!=='roam'||!fresh(player,now)||now<player.nextAttack)return
    const enemy=mobs.get(m.key),spell=m.spell
    if(!enemy?.hp||enemy.generation!==m.round||!Number.isInteger(spell)||!damage[spell])return
    if(hypot(dist(player.pose,enemy),player.pose.alt)>26)return
    const t=time(now),chain=enemy.last&&enemy.last!==player&&t-enemy.lastHit<=2
    player.nextAttack=now+260
    enemy.last=player;enemy.lastHit=t;enemy.contributors.add(player)
    enemy.focus=player
    const amount=min(Math.ceil(enemy.hp),damage[spell]+(chain?10:0))
    enemy.hp=max(0,enemy.hp-amount)
    const interrupt=!!(chain&&enemy.wind)
    if(interrupt){enemy.wind=null;enemy.stop=t+.65;enemy.ready=t+1.5}
    emit({type:'roam',event:'hit',key:m.key,id:player.id,spell,damage:amount,hp:Math.ceil(enemy.hp),chain:!!chain,interrupt})
    if(enemy.hp)return
    enemy.revive=t+28;enemy.wind=null;enemy.focus=null
    // Object identity survives a resume, but never transfers credit to
    // a new visitor who happens to inherit the same seat number.
    const winners=[]
    for(const p of room.players.values())if(enemy.contributors.has(p)){
      p.wins++;winners.push(p.id)
    }
    enemy.contributors.clear()
    emit({type:'roam',event:'kill',key:m.key,winners})
  }

  function snapshot(){
    const result=[]
    if(room.mode==='world')for(const [key,m] of mobs)if(m.visible){
      const item={key,x:quant(m.x),z:quant(m.z),yaw:quant(m.yaw),hp:Math.ceil(m.hp),max:m.lair.hp,round:m.generation}
      if(m.focus)item.target=m.focus.id
      if(m.wind){
        const k=profiles[m.lair.kind]
        item.cast={...m.wind,r:k.r,duration:k.wind,kind:m.lair.kind}
      }
      result.push(item)
    }
    return result
  }
  function disconnect(player){
    for(const m of mobs.values()){
      if(m.focus===player)m.focus=null
      if(m.last===player)m.last=null
    }
  }
  return {tick,receive,snapshot,disconnect}
}
