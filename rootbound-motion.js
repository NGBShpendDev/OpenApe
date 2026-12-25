import {MathUtils,Quaternion,Euler} from 'three'
const {smoothstep,clamp}=MathUtils
const {PI,sin}=Math

// The original colossus clips were captured at different stage origins.
// Rebase the translations on private copies, keeping the small steps and
// planted-foot movement. The Tarnished Giant shares the same source tracks.
export function prepareRootbound(model){
  const q=new Quaternion(),delta=new Quaternion(),angles=new Euler()
  model.animations=model.animations.map(source=>{
    const name=source.name
    if(!['idle','attack','special'].includes(name))return source
    const clip=source.clone()
    const hips=clip.tracks.find(t=>t.name==='Hips.position')
    const x=hips.values[0],z=hips.values[2]
    for(let i=0;i<hips.values.length;i+=3){
      hips.values[i]-=x
      hips.values[i+2]-=z
    }
    // The overhead windup holds for almost a second. Wind the upper trunk
    // against the braced hips and let the head keep its line of sight.
    for(const track of clip.tracks){
      const head=track.name==='Head.quaternion'
      if(!head&&track.name!=='Spine01.quaternion')continue
      for(let i=0;i<track.times.length;i++){
        const f=track.times[i]*24
        let pitch,yaw,roll
        if(name==='idle'){
          const a=2*PI*track.times[i]/clip.duration
          pitch=.053*sin(a);yaw=.073*sin(a-.64);roll=.039*sin(a+.5)
        }else{
          const lift=name==='special'
          const coil=lift?smoothstep(f,3,30)*(1-smoothstep(f,30,38)):
            smoothstep(f,0,6)*(1-smoothstep(f,6,11))
          pitch=-.19*coil;yaw=-.31*coil;roll=.139*coil
        }
        const gain=head?-.82:1
        delta.setFromEuler(angles.set(gain*pitch,gain*yaw,gain*roll,'YXZ'))
        q.fromArray(track.values,i*4).multiply(delta).normalize().toArray(track.values,i*4)
      }
    }
    return clip
  })
  return model
}

// Land on the authored palm strike on the frame the warning resolves. The
// 24 fps source reaches the ground at frame 38 and sweeps at frames 10–12.
// The windup, attack shape and damage clock remain owned by combat.js.
function contactFrame(kind,u){
  if(kind==='special')return 29*u+8.84*smoothstep(u,.79,1)
  if(kind==='sweep')return 7*u+4.25*smoothstep(u,.66,1)
  return 7.5*u+4.27*smoothstep(u,.66,1)
}

export function bindRootbound(e){
  const animate=e.o.animate
  let active=null,kind,clip,frame=0,tail=0
  function sample(next,dt){
    // Feed the mixer the exact interval, including freeze, slow motion and
    // low frame rates. Crossfades still run at simulation speed.
    animate(clip,dt,dt?(next-frame)/(24*dt):0)
    frame=next
  }
  e.o.animate=(name,dt,rate=1)=>{
    const attacking=name==='special'||name==='attack'
    if(e.attack&&attacking){
      if(e.attack!==active){
        if(active||tail)animate('idle',0,0)
        active=e.attack
        kind=active.low?'sweep':active.special?'special':'strike'
        clip=kind==='special'?'special':'attack'
        frame=tail=0
      }
      sample(contactFrame(kind,clamp(1-e.wind/e.duration,0,1)),dt)
      return
    }
    if(active){
      // resolveStrike clears e.attack before the final animation sample.
      if(attacking&&e.wind===0){
        sample(contactFrame(kind,1),dt)
        active=null
        tail=.165
        return
      }
      active=null
    }
    if(tail&&name!=='hit'&&name!=='death'&&!attacking){
      tail=Math.max(0,tail-dt)
      // The buried half of the original animation extends below the
      // playable floor. Recoil from first claw contact instead.
      const settle=kind==='special'?-.65:kind==='sweep'?2.25:2.5
      sample(contactFrame(kind,1)+settle*smoothstep(.165-tail,0,.165),dt)
      if(tail===0)animate(clip,0,0)
      return
    }
    tail=0
    animate(name,dt,rate)
  }
}
