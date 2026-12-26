// World metres. A wall's local X runs along the masonry, Z across it.
// Keep the broad-phase radius so the same nearby list serves feet and camera.
const {sin,cos,abs,min,max,hypot,atan2}=Math
const clamp=(x,a,b)=>min(b,max(a,x))
const mix=(a,b,u)=>a+(b-a)*u
const ease=u=>{u=clamp(u,0,1);return u*u*(3-2*u)}
export function wall(x,z,w,d,top,yaw=0,profile=null){
  return {x,z,w,d,top,c:cos(yaw),s:sin(yaw),r:hypot(w,d),profile}
}
const along=(a,x,z)=>(x-a.x)*a.c-(z-a.z)*a.s
const across=(a,x,z)=>(x-a.x)*a.s+(z-a.z)*a.c
function heightAt(a,x,z){
  if(a.stairs){
    const u=clamp((a.x+a.w-x)/(2*a.w),0,1)
    return a.top-a.stairs*u
  }
  if(!a.profile)return a.top
  return a.profile[column(along(a,x,z))]
}
const column=i=>clamp(Math.round(i/1.16)+3,0,6)
export function distanceTo(a,x,z){
  if(!a.w)return hypot(x-a.x,z-a.z)-a.r
  return max(abs(along(a,x,z))-a.w,abs(across(a,x,z))-a.d)
}
export function cameraBlocked(a,q,floor){
  return (a.bottom==null||q.y>a.bottom-.12)&&distanceTo(a,q.x,q.z)<.12&&q.y<(heightAt(a,q.x,q.z)??floor(a.x,a.z)+(a.h??6))+.04
}
// Outward normal and the depth of the obstacle in that direction.
function face(a,x,z){
  if(!a.w){
    const d=hypot(x-a.x,z-a.z)
    return {nx:d?(x-a.x)/d:0,nz:d?(z-a.z)/d:1,depth:2*a.r,room:a.r}
  }
  const i=along(a,x,z),j=across(a,x,z)
  if(abs(i)-a.w>abs(j)-a.d){
    const k=i<0?-1:1
    return {nx:a.c*k,nz:-a.s*k,depth:2*a.w,room:a.d-abs(j)}
  }
  const k=j<0?-1:1
  return {nx:a.s*k,nz:a.c*k,depth:2*a.d,room:a.w-abs(i)}
}
export function repel(p,a){
  const gap=distanceTo(a,p.x,p.z)
  if(gap>=.4)return
  const {nx,nz}=face(a,p.x,p.z)
  p.x+=nx*(.4-gap)
  p.z+=nz*(.4-gap)
}

export function createTraversal(floor){
  let action=null,airborne=false,dy=0,wallUsed=false,blocked=null,lockout=0,kick=0
  let support=null,near=[]
  // Timers use simulation time so a pause or hit stop cannot eat a press.
  let grace=0,queued=0,short=false,variable=false,spent=false,age=0
  function cancelInput(){queued=0;short=variable=false}
  function reset(){
    action=support=blocked=null
    airborne=wallUsed=false
    dy=kick=lockout=grace=age=0
    spent=false;cancelInput()
  }
  function surface(x,z){
    if(support?.stairs&&distanceTo(support,x,z)<.47){
      const u=clamp((support.x+support.w-x)/(2*support.w),0,.9999)
      return max(floor(x,z),support.top-support.stairs*Math.floor(u*16)/16)
    }
    if(support&&distanceTo(support,x,z)<.47)return max(floor(x,z),heightAt(support,x,z))
    return floor(x,z)
  }
  function free(x,z,y,ignore){
    return !near.some(a=>a!==ignore&&distanceTo(a,x,z)<.405&&(a.top==null||heightAt(a,x,z)>y+.06))
  }
  function launch(up){
    cancelInput();grace=age=0
    support=null
    airborne=true
    dy=up
  }
  function release(v,jump){
    const {kind,a,nx,nz,fx,fz,speed}=action
    const run=kind==='wall'
    blocked=a;lockout=.37
    action=null
    const out=jump?5:run?1.1:1.7
    v.x=nx*out+(run?fx*speed*(jump?.8:1):0)
    v.z=nz*out+(run?fz*speed*(jump?.8:1):0)
    kick=jump?.22:run?.045:.14
    launch(jump?6.8:run?1.2:-.8)
  }

  function detect(p,v,input){
    const {x,z}=input,speed=hypot(v.x,v.z)
    if(!input.enabled||input.drop||kick>.06||!(x||z))return
    for(const a of near){
      if(a.top==null||a===blocked||a.stairs||support?.stairs&&a.top===support.top)continue
      const gap=distanceTo(a,p.x,p.z)
      if(gap<.32||gap>2.05)continue
      const {nx,nz,depth,room}=face(a,p.x,p.z)
      const into=-x*nx-z*nz,top=heightAt(a,p.x,p.z),rise=top-p.y
      const ax=p.x-nx*gap,az=p.z-nz*gap
      const common={a,nx,nz,ax,az,top,x:p.x,z:p.z,y:p.y,age:0,fx:-nx,fz:-nz}
      if(into>.66&&room>.28){
        if(!airborne&&(input.sprint||input.jump)&&speed>1.3&&gap<1.47&&rise>.32&&rise<=1.36&&depth<=2.35){
          const endX=ax-nx*(depth+1.05),endZ=az-nz*(depth+1.05)
          const endY=floor(endX,endZ)
          if(abs(endY-p.y)>.72||!free(endX,endZ,endY,a))continue
          const length=gap+depth+1.05
          let clear=true
          for(let d=.2;d<length;d+=.18){
            const px=p.x-nx*d,pz=p.z-nz*d
            if(!free(px,pz,min(p.y,endY),a)||floor(px,pz)>top+.15){clear=false;break}
          }
          if(!clear)continue
          const duration=clamp(length/max(5,speed),.45,.76)
          action={...common,kind:'vault',duration,endX,endY,endZ,speed:length/duration}
          launch(0)
          return
        }
        if(rise>(airborne?.64:1.36)&&rise<3.34&&depth>1&&room>.35&&top-floor(ax,az)>1.36){
          if(!airborne&&input.sprint&&speed>2&&gap<1.95)launch(7.3)
          if(airborne&&gap<.65&&rise<=2.04&&dy>-9){
            const hangY=max(top-1.87,floor(ax+nx*.46,az+nz*.46))
            if(!free(ax+nx*.46,az+nz*.46,hangY,a))continue
            action={...common,kind:'hang',hangY,duration:.17,speed:clamp(speed,4,8)}
            dy=0
            return
          }
        }
      }
      // Project momentum onto the wall, in either direction. Require enough
      // uninterrupted masonry. Mastery allows a transfer to another wall.
      if(!a.w||(wallUsed&&(!(input.rank>=3)||wallUsed===a))||!(input.sprint||airborne)||speed<4||abs(into)>.56||gap>.94||rise<1.9||room<0||depth>2)continue
      const sign=x*nz-z*nx>0?1:-1,fx=sign*nz,fz=-sign*nx
      const length=a.w-sign*(p.x-a.x)*nz+sign*(p.z-a.z)*nx-.18
      if(length<1.65||heightAt(a,p.x+fx*1.4,p.z+fz*1.4)<p.y+1.75)continue
      const pace=clamp(speed,5.5,8.55)
      action={...common,kind:'wall',fx,fz,side:sign,speed:pace,duration:min(.93,length/pace),gap}
      wallUsed=a
      launch(0)
      return
    }
  }

  function traverse(p,v,dt,input){
    const m=action
    m.age+=dt
    m.u=min(1,m.age/m.duration)
    const {kind,u,a,nx,nz,ax,az,top,fx,fz,speed}=m
    const held=input.x*fx+input.z*fz
    if(kind==='wall'){
      if(input.jump||input.drop||held<.2||!input.enabled){
        release(v,input.jump)
        return
      }
      const d=speed*m.age,drift=(.59-m.gap)*ease(m.age/.14)
      const x=m.x+fx*d+nx*drift,z=m.z+fz*d+nz*drift
      const y=m.y+3.95*m.age-3.55*m.age*m.age
      if(!free(x,z,y,a)||heightAt(a,x,z)<y+.95){
        release(v,false)
        return
      }
      p.x=x;p.z=z;p.y=y
      v.x=fx*speed;v.z=fz*speed
      if(u===1)release(v,false)
      return
    }
    if(kind==='vault'){
      p.x=mix(m.x,m.endX,u);p.z=mix(m.z,m.endZ,u)
      // Feet tuck over the coping. Keep the hips low enough for hand support.
      const arc=4*u*(1-u)
      p.y=mix(m.y,m.endY,u)+arc*(top-.5*(m.y+m.endY)-.12)
      v.x=fx*speed;v.z=fz*speed
      if(u===1){action=null;airborne=false;wallUsed=false;dy=0}
      return
    }
    if(kind==='hang'){
      if(input.drop||held<-.48){release(v,false);return}
      if(input.jump)m.pull=true
      // Advance both hand anchors along an unbroken, clear coping.
      const lateral=input.x*nz-input.z*nx
      if(u===1&&a.w&&!m.pull&&held<=.45&&abs(lateral)>.2){
        const step=clamp(lateral,-1,1)*dt*1.72
        const x=ax+nz*step,z=az-nx*step
        if(face(a,x,z).room>.37&&abs(heightAt(a,x,z)-top)<.04&&
           free(x+nx*.46,z+nz*.46,m.hangY,a)&&floor(x+nx*.46,z+nz*.46)<m.hangY+.12){
          m.ax=x;m.az=z;m.shimmy=(m.shimmy||0)+step
        }
      }
      v.x=v.z=0
      const easeIn=1-(1-u)**3
      p.x=mix(m.x,m.ax+nx*.46,easeIn);p.z=mix(m.z,m.az+nz*.46,easeIn)
      p.y=max(floor(p.x,p.z),mix(m.y,m.hangY,easeIn)-.036*sin(u*Math.PI))
      if(u===1&&(m.pull||held>.45)&&free(ax-nx*.66,az-nz*.66,top,a)){
        m.kind='climb';m.u=m.age=0;m.duration=.55
      }
      return
    }
    // Lift the chest clear before bringing the pelvis across the lip.
    const forward=ease((u-.46)/.56)
    const d=mix(.46,-.67,forward)+.095*sin(Math.PI*u)
    p.x=ax+nx*d;p.z=az+nz*d
    p.y=mix(m.hangY,top,ease(u/.91))
    v.x=fx*speed*u;v.z=fz*speed*u
    if(u===1){
      support=a;action=null;airborne=wallUsed=false;dy=0
      if(held<.1)v.x=v.z=0
    }
  }

  function canStep(p){
    return airborne&&!action&&!spent&&!kick&&age>.09&&!grace&&
      (dy>0||p.y-surface(p.x,p.z)>.17-dy*.145)
  }
  function advance(dt,p,v,solids,input){
    near=solids
    let stepped=false,impact=0,leapt=false
    if(input.jump&&!action){queued=.145;short=false}
    if(input.cut){
      if(queued)short=true
      if(variable){dy=min(dy,3.55);variable=false}
    }
    // Limit the distance between contact checks even on slow frames.
    const steps=Math.ceil(dt*90),h=dt/steps
    for(let i=0;i<steps;i++){
      lockout-=h;kick=max(0,kick-h)
      if(lockout<=0)blocked=null
      if(!action){
        detect(p,v,input)
        if(action){input.jump=false;cancelInput()}
      }
      if(action)traverse(p,v,h,input)
      else{
        if(queued>0&&(!airborne||grace>0)&&(input.jump||input.enabled)){
          const tap=short
          leapt=!tap&&!!input.leap
          launch(tap?3.55:leapt?(input.rank>=1?9.5:8.6):7.3);variable=!tap
        }else if(input.jump&&input.enabled&&input.windstep&&canStep(p)){
          // Near touchdown, prefer a buffered ground jump to spending stamina.
          launch(6.55);spent=stepped=true
          // Redirect at the instant of the air step, including reversals.
          if(input.x||input.z){
            const pace=min(9.5,max(7.8,hypot(v.x,v.z)+1.2))
            v.x=input.x*pace;v.z=input.z*pace
          }
        }
        queued=max(0,queued-h);grace=max(0,grace-h);age+=h
        const velocity=input.dash||v,fromX=p.x,fromZ=p.z
        p.x+=h*velocity.x;p.z+=h*velocity.z
        let base=floor(p.x,p.z),under=null
        for(const a of near){
          if(distanceTo(a,p.x,p.z)>.4)continue
          let top=heightAt(a,p.x,p.z)
          // Only the feet need to cross the seam to the landing. A torso
          // radius of clearance here would push the ape off the last tread.
          if(support?.stairs&&a!==support&&a.top===support.top&&distanceTo(a,p.x,p.z)>.06)continue
          // When crossing a stepped wall, collide with the next riser
          // instead of ejecting the player out of the whole wall.
          const step=!airborne&&(input.enabled||a.stairs||support?.stairs)&&!a.home&&!a.person&&top!=null&&top-p.y<=.32
          if(!step&&a.profile&&p.y<top-.045&&p.y>=heightAt(a,fromX,fromZ)-.045){
            const i=along(a,fromX,fromZ),j=along(a,p.x,p.z)
            const edge=(column(i)-3)*1.16+Math.sign(j-i)*.5799
            p.x+=a.c*(edge-j);p.z-=a.s*(edge-j)
            top=heightAt(a,p.x,p.z)
          }
          if(step||top!=null&&p.y>=top-.045){
            if(top>=base){base=top;under=a}
          }else repel(p,a)
        }
        if(!airborne&&(support||p.y-base>6&&floor(fromX,fromZ)-base>6)&&p.y>base+.12){launch(0);grace=.105}
        if(airborne){
          const gravity=input.plunge&&dy<0&&dy>-14?44:20
          p.y+=h*(dy-.5*gravity*h);dy-=gravity*h
          if(p.y<=base&&dy<=0){impact=-dy;p.y=base;airborne=wallUsed=spent=variable=false;dy=grace=0}
        }else p.y=under?base:mix(p.y,base,1-Math.exp(-h*28))
        support=airborne?null:under
      }
      input.jump=false
    }
    if(!airborne)spent=false
    const pose=action&&{...action,face:atan2(action.fx,action.fz)}
    return {pose,airborne,dy,stepped,impact,leapt,ground:surface(p.x,p.z)}
  }
  return {advance,reset,canStep,cancelInput,surface,launch,get active(){return action},get coast(){return kick>0},get supported(){return !!support}}
}

// A continuous line south of the initial spawn. Shared with the motion viewer.
export function trainingLine(floor){
  return [
    wall(0,16.4,1.72,.34,floor(0,16.4)+1.06),
    wall(1.18,20.76,2.3,.50,floor(1.18,20.76)+4.35,-Math.PI/2),
    wall(0,24.92,1.65,1.13,floor(0,24.92)+3.12)
  ]
}
