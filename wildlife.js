// SwampMon wildlife. Only nearby animals borrow a model from the pool.
// Each location retains its own flight, landing, and home state.
import {Vector3} from 'three'
import {fit,glow} from './scene.js'
import {habitat} from './ecology.js'
const {sin,cos,atan2,hypot,PI,min,max}=Math
const species=['glowtoad','zipwing','ashfang']
const size=[.46,.34,.82]

function dress(model,type){
  const body=fit(model,size[type],-PI/2)
  const phase={value:0},stride={value:0}
  body.traverse(o=>{
    if(!o.isMesh)return
    const m=o.material=o.material.clone()
    m.roughness=.72;m.metalness=.04
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{lifePhase:phase,lifeStride:stride})
      s.vertexShader='uniform float lifePhase, lifeStride;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        #if SPECIES==1
          // Wings turn around the root of each leading edge.
          float span=max(0.,abs(position.z)-.20);
          float angle=(.26+.61*sin(lifePhase))*smoothstep(.14,.34,abs(position.z));
          transformed.z+=sign(position.z)*span*(cos(angle)-1.);
          transformed.y+=span*sin(angle);
        #elif SPECIES==2
          float leg=1.-smoothstep(-.54,-.01,position.y);
          float gait=lifePhase+3.14*step(0.,position.z)+2.64*step(0.,position.x);
          transformed.x+=sin(gait)*leg*.205*lifeStride;
          transformed.y+=max(0.,cos(gait))*leg*.172*lifeStride;
          transformed.z+=sin(lifePhase*.53)*.13*(1.-smoothstep(-.88,-.5,position.x));
        #else
          float limb=1.-smoothstep(-.61,-.15,position.y);
          transformed.x-=.28*limb*(1.-smoothstep(-.34,.12,position.x))*lifeStride;
          transformed.y+=.05*max(position.x,0.)*sin(lifePhase);
        #endif
      `)
      s.defines={...s.defines,SPECIES:type}
    }
    m.customProgramCacheKey=()=>'fauna'+type
  })
  const light=glow([0xffd86d,0x80ffe1,0xff7832][type],size[type]*1.7,.58)
  body.add(light);light.position.set(0,size[type]*.67,-size[type]*.2)
  return {body,phase,stride,light}
}

export async function createWildlife(scene,load,ground,fx,blocked){
  const assets=await Promise.all(species.map(load)),pools=assets.map(()=>[]),used=[0,0,0],animals=[]
  let seed=38937
  const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const colony=(type,x,z,n=2)=>{
    for(let i=0;i<n;i++){
      const a=2*PI*rng(),u=x+i*1.7*cos(a),v=z+i*1.7*sin(a)
      if(!habitat(u,v,1))continue
      animals.push({type,x:u,z:v,homeX:u,homeZ:v,yaw:a,phase:14*rng(),targetX:u,targetZ:v,
        vx:0,vz:0,next:rng()*2.7,air:0,scale:.8+rng()*.52,active:false})
    }
  }
  // On the path out of camp, pond banks, frozen terraces and deep glades.
  for(const [x,z] of [[-5,-1],[7,1],[13,8],[-13,22],[17,30],[19,-18],[-34,9],[-71,56],
    [-21,65],[12,97],[-11,126],[31,104],[21,218],[-9,235],[-51,251],[91,289],[8,321]])colony(0,x,z)
  for(const [x,z] of [[-6,-3],[11,7],[8,23],[-31,18],[23,53],[72,45],[2,93],[13,149],
    [-6,228],[7,242],[-103,214],[131,-8],[88,-22],[211,12],[234,-11],[287,-59],[306,47],
    [248,90],[-16,-123],[23,-223],[-19,-255],[72,-273],[-76,-257]])colony(1,x,z,3)
  for(const [x,z] of [[-85,-8],[-119,4],[-145,-5],[-212,-9],[-228,8],[-253,-73],
    [-222,44],[-326,36],[-180,-65],[-305,-78]])colony(2,x,z)

  function tick(t,dt,p,enemies,noise){
    used.fill(0)
    for(const a of animals){
      const d=hypot(p.x-a.x,p.z-a.z)
      a.active=d<34
      if(!a.active)continue
      const i=a.type,hover=i===1,frog=i===0
      let threat=d<noise?p:null,nearest=threat?d:6
      for(const e of enemies){
        if(e.dead||!e.roam)continue
        const gap=hypot(a.x-e.pos.x,a.z-e.pos.z)
        if(gap<nearest){threat=e.pos;nearest=gap}
      }
      const scared=!!threat
      if(t>=a.next||scared&&!a.flee){
        a.next=t+(scared?.53:.95+2*rng())
        a.flee=scared
        if(threat){
          const angle=atan2(a.x-threat.x,a.z-threat.z)+.72*(rng()-.5)
          a.targetX=a.x+sin(angle)*5;a.targetZ=a.z+cos(angle)*5
        }else{
          a.targetX=a.homeX+8*(rng()-.5);a.targetZ=a.homeZ+8*(rng()-.5)
        }
      }
      const dx=a.targetX-a.x,dz=a.targetZ-a.z,r=hypot(dx,dz)
      const amount=scared?4.95:hover?1.8:frog?2.6:1.22
      if(frog&&a.air<=0&&r>.52&&(scared||a.next-t>1))a.air=1
      const gain=min(1,10*dt),pace=frog&&!a.air?0:min(amount,r*3)
      a.vx+=gain*(dx*pace/max(.01,r)-a.vx);a.vz+=gain*(dz*pace/max(.01,r)-a.vz)
      const x=a.x+a.vx*dt,z=a.z+a.vz*dt
      if(habitat(x,z)&&!blocked(x,z,.14)&&Math.abs(ground(x,z)-ground(a.x,a.z))<.8){a.x=x;a.z=z}
      else{a.next=0;a.vx=a.vz=0}
      const speed=hypot(a.vx,a.vz)
      if(speed>.07){
        const diff=atan2(a.vx,a.vz)-a.yaw
        a.yaw+=atan2(sin(diff),cos(diff))*gain
      }
      const y=max(-.02,ground(a.x,a.z))
      if(a.air>0){
        a.air=max(0,a.air-dt*2.1)
        if(!a.air&&y<.13&&d<16)fx.emit(new Vector3(a.x,.05,a.z),0x7ce9d6,.55,2)
      }
      a.phase+=dt*(hover?35:frog?5:3+3.51*speed)
      if(used[i]>=8||d>30)continue
      const index=used[i]++
      let view=pools[i][index]
      if(!view){
        view=pools[i][index]=dress(assets[i].clone(true),i)
        scene.add(view.body)
      }
      const {body,phase,stride,light}=view
      const jump=4*a.air*(1-a.air)
      phase.value=a.phase;stride.value=frog?jump:min(1,speed*.66)
      light.material.opacity=.45+.18*sin(t*3+a.phase*.1)
      body.visible=true
      body.scale.setScalar(a.scale)
      const lift=hover?1.22+.20*sin(a.phase*.104)+(scared?.56:0):frog?jump*.57:.033*stride.value*sin(a.phase*2)
      body.position.set(a.x,y+lift,a.z)
      body.rotation.set(frog&&a.air?.53*(.5-a.air):0,a.yaw,hover?.19*sin(a.phase*.091):0,'YXZ')
    }
    for(let i=0;i<pools.length;i++)for(let j=used[i];j<pools[i].length;j++)pools[i][j].body.visible=false
  }
  return {animals,tick}
}
