import {createImpacts,elementalSurface} from './impact-fx.js'
import {elements} from './dragon-elements.js'
import {bolt} from './dragon-fx.js'
import * as T from 'three'
import {glow} from './scene.js'
import {spells,starfall} from './magic.js'
import {height} from './world.js'

const {sin,cos,PI,min,max}=Math
const v=(...args)=>new T.Vector3(...args)
const up=v(0,1,0)
const forward=v(0,0,1)
const ground=(x,z)=>max(.06,height(x,z))+.13
const light={transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}

// One dynamic mesh per bundle. Each strand has a narrow white core, a
// coloured fringe and a taper. Sample in metres so frame rate can't stretch it.
function strands(camera,color,count){
  const steps=44,columns=steps+1,indices=[],uv=[]
  const points=new T.BufferAttribute(new Float32Array(count*columns*6),3).setUsage(T.DynamicDrawUsage)
  for(let k=0;k<count;k++)for(let j=0;j<=steps;j++){
    const n=(columns*k+j)*2
    uv.push(0,j/steps,1,j/steps)
    if(j)indices.push(n-2,n-1,n,n,n-1,n+1)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',points)
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices)
  const material=new T.ShaderMaterial({...light,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{tint:{value:new T.Color(color)},fade:{value:1}},
    vertexShader:`varying vec2 q;
    void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 q;
    uniform vec3 tint;
    uniform float fade;
    void main(){
      float edge=abs(q.x*2.-1.);
      float hot=exp(-65.*edge*edge);
      gl_FragColor=vec4(mix(tint,vec3(1.),hot*.83),fade*(.85*exp(-4.*edge*edge)+hot*.5)*smoothstep(0.,.28,q.y));
      #include <colorspace_fragment>
    }`
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false
  const dir=v(),side=v(),normal=v(),eye=v(),pos=v(),width=v()
  function update(start,end,time,radius,spread,turns,bow=0,opacity=1){
    dir.subVectors(end,start).normalize()
    side.crossVectors(dir,Math.abs(dir.y)>.98?forward:up).normalize()
    normal.crossVectors(side,dir)
    material.uniforms.fade.value=opacity
    for(let k=0;k<count;k++)for(let j=0;j<=steps;j++){
      const u=j/steps
      const a=k*2*PI/count+u*turns*2*PI+time
      const r=spread*sin(PI*u)
      pos.lerpVectors(start,end,u).addScaledVector(side,cos(a)*r).addScaledVector(normal,sin(a)*r)
      pos.y+=sin(PI*u)*bow
      eye.subVectors(camera.position,pos)
      width.crossVectors(dir,eye).normalize().multiplyScalar(radius*Math.sqrt(u))
      const n=(columns*k+j)*2
      points.setXYZ(n,pos.x-width.x,pos.y-width.y,pos.z-width.z)
      points.setXYZ(n+1,pos.x+width.x,pos.y+width.y,pos.z+width.z)
    }
    points.needsUpdate=true
  }
  return {mesh,update}
}

export function createSpellFx(scene,camera,hero,fx,forms,reduced=()=>false){
  const active=new Set()
  const low=new URLSearchParams(location.search).get('low')==='1'
  // Projectile cores share their static Blender geometry. Only the trail,
  // transform and lifetime belong to an individual cast.
  const cores=[],shared=new Set()
  const impacts=createImpacts(scene,low,reduced)
  let elapsed=0
  function projectile(i){
    if(!cores[i]){
      const element=[null,elements.fire,elements.dark,elements.ice][i]
      const core=element&&forms?bolt(forms,element,[0,1.08,1.32,.84][i]):new T.Mesh(
        new T.OctahedronGeometry(.13),new T.MeshBasicMaterial({color:0xfff8eb,toneMapped:false}))
      if(!element)core.scale.set(.74,.74,2.5)
      if(forms&&(i===1||i===3)){
        core.material.dispose()
        core.material=elementalSurface(impacts.atlas,i===3)
      }
      cores[i]=core
      shared.add(core.geometry)
    }
    return cores[i].clone()
  }
  const loader=new T.TextureLoader()
  const sheets=spells.map((s,i)=>{
    if(i===1||i===3)return null
    const map=loader.load('art/x_'+s.icon+'.jpg')
    map.colorSpace=T.SRGBColorSpace
    return map
  })
  function release(root){
    scene.remove(root)
    root.traverse(o=>{
      if(o.isInstancedMesh)o.dispose()
      if(shared.has(o.geometry))return
      if(o.isMesh&&o.geometry!==glacier)o.geometry.dispose()
      o.material?.dispose()
    })
  }
  function after(root,duration,run){
    scene.add(root)
    active.add({root,age:0,duration,run})
    run(0)
  }
  function tick(dt){
    elapsed+=dt
    if(cores[1]?.material.uniforms)cores[1].material.uniforms.time.value=elapsed
    for(const a of active){
      a.age+=dt
      if(a.age>=a.duration||a.run(a.age/a.duration)===false){
        release(a.root)
        active.delete(a)
      }
    }
  }
  function clear(){
    impacts.clear()
    for(const a of active)release(a.root)
    active.clear()
  }
  // A shared sheet per element. Animate UVs on individual billboards so
  // simultaneous impacts can play at independent rates.
  function bloom(at,i,size,duration){
    const geo=new T.PlaneGeometry(1,1),uv=geo.attributes.uv
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({...light,map:sheets[i]}))
    mesh.position.copy(at)
    after(mesh,duration,u=>{
      const f=Math.floor(16*u),x=f%4,y=3-Math.floor(f/4)
      for(let j=0;j<4;j++)uv.setXY(j,(x+.01+.98*(j%2))/4,(y+.01+.98*(j<2?1:0))/4)
      uv.needsUpdate=true
      mesh.quaternion.copy(camera.quaternion)
      mesh.scale.setScalar(size*(.64+.55*Math.sqrt(u)))
      mesh.material.opacity=min(1,(1-u)*4)
    })
  }

  // Sample the actual surface once. The outer edge is the gameplay radius.
  function wave(at,radius,color,duration,inward=false,spell=-1){
    const segments=low?20:32
    const geo=new T.PlaneGeometry(2,2,segments,segments),p=geo.attributes.position
    const base=ground(at.x,at.z)
    for(let j=0;j<p.count;j++){
      const x=p.getX(j)*radius,z=-p.getY(j)*radius
      p.setXYZ(j,x,ground(at.x+x,at.z+z)-base,z)
    }
    const mesh=new T.Mesh(geo,new T.ShaderMaterial({...light,side:T.DoubleSide,forceSinglePass:true,
      uniforms:{tint:{value:new T.Color(color)},age:{value:0},reverse:{value:Number(inward)},kind:{value:spell}},
      vertexShader:`varying vec2 q;
      void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 q;
      uniform vec3 tint;uniform float age,reverse,kind;
      void main(){
        float r=length(q);
        if(r>1.)discard;
        float a=atan(q.y,q.x);
        float u=mix(1.-pow(1.-age,3.),1.-age,reverse);
        float d=abs(r-u);
        float teeth=pow(abs(sin(a*12.+age)),14.);
        float rings=exp(-95.*d)+.46*exp(-24.*d)+.6*exp(-130.*abs(r-u*.81));
        float rim=exp(-105.*(1.-r))*(.6+.4*cos(a*48.));
        float sparks=teeth*exp(-10.*d);
        // Forks inside the ice rim and rolling eddies inside the fire front.
        if(kind==3.){
          float arm=abs(sin(3.*a));
          float barb=abs(arm-.55*fract(4.*r));
          sparks+=smoothstep(.86,1.,u)*(.62*exp(-70.*arm)+.45*exp(-60.*barb));
        }else if(kind==1.){
          float spiral=abs(sin(4.*a+10.*r-age*5.));
          sparks+=.6*exp(-9.*spiral)*smoothstep(.0,.4,u-r);
        }
        gl_FragColor=vec4(tint+vec3(.6*exp(-92.*d)),(rings+rim+sparks)*(1.-smoothstep(.55,1.,age)));
        #include <colorspace_fragment>
      }`
    }))
    mesh.position.set(at.x,base,at.z)
    after(mesh,duration,u=>mesh.material.uniforms.age.value=u)
  }

  function launch(i,origin,goal){
    const {color,speed}=spells[i],storm=i===4
    const group=new T.Group(),head=new T.Group(),start=origin.clone()
    const tail=strands(camera,color,[2,3,3,3,2][i])
    const halo=glow(color,[1.7,3.8,2,2.3,3][i])
    head.add(halo)
    const core=projectile(i)
    head.add(core)
    group.add(head,tail.mesh)
    scene.add(group)
    if(storm){
      start.copy(goal)
      start.y+=15
      wave(goal,2.8,color,.33,true)
    }
    const pos=head.position.copy(start),from=v()
    let age=0
    function advance(dt,to){
      age+=dt
      const distance=pos.distanceTo(to),travel=dt*speed
      pos.lerp(to,min(1,travel/max(.001,distance)))
      head.lookAt(to)
      core.rotation.z=age*10
      const length=pos.distanceTo(start)
      from.lerpVectors(pos,start,i===2?1:min(1,(storm?11:5)/max(.01,length)))
      tail.update(from,pos,age*(i===3?0:14),[.08,.23,.10,.12,.18][i],
        min(length*.15,[.13,.28,.39,.66,.34][i]),[1.6,.7,1.35,0,1.8][i],i===2?.45:0)
      return distance<=travel||age>=1.6
    }
    function finish(){
      head.visible=false
      after(group,.13,u=>tail.mesh.material.uniforms.fade.value=1-u)
    }
    return {pos,advance,finish,cancel:()=>release(group)}
  }

  function siphon(at,dragon=false){
    const start=at.clone(),end=v(),bead=glow(0xe8cdff,1.7)
    const tail=strands(camera,dragon?0x9efd68:0xbe72ff,3)
    const group=new T.Group()
    group.add(tail.mesh,bead)
    after(group,.48,u=>{
      if(dragon){hero.root.getWorldPosition(end);end.y+=1.15}
      else hero.tip.getWorldPosition(end)
      const q=1-(1-u)**2
      bead.position.lerpVectors(start,end,q)
      bead.position.y+=sin(q*PI)*.8
      bead.material.color.setHex(u<.36?0xe3aaff:0x8fffe3)
      tail.update(start,end,-u*13,.125,.42*(1-u),1.35,.8,1-u*u)
    })
  }

  // A single draw for an entire ice crown. Tint the facets from deep blue
  // at the base to a bright edge so they stay legible against a bright sky.
  const glacier=forms?forms.getObjectByName('glacier').geometry:new T.OctahedronGeometry(.5)
  function ice(enemy,duration,broken=false){
    // Leave the broad base of each cluster just above the terrain.
    const count=broken?(low?10:18):(low?8:13)
    const mesh=new T.InstancedMesh(glacier,elementalSurface(impacts.atlas,true),count)
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    const transform=new T.Object3D(),center=enemy.pos.clone()
    const radius=min(2.5,enemy.h*.51)
    const shards=Array.from({length:count},(_,j)=>{
      const a=2*PI*j/count
      const r=radius*(.67+.36*Math.random())
      const x=r*sin(a),z=r*cos(a)
      return {x,z,a,h:.45+Math.random()*.58,speed:Math.random()*2+1,
        base:ground(center.x+x,center.z+z)-center.y}
    })
    if(broken)impacts.burst('shatter',center.clone().addScaledVector(up,radius*.6),radius*2)
    const until=enemy.frozen
    after(mesh,duration,u=>{
      if(!broken&&(enemy.dead||enemy.frozen!==until))return false
      mesh.position.copy(broken?center:enemy.pos)
      mesh.material.uniforms.fade.value=min(1,(1-u)*5)
      shards.forEach(({a,x,z,h,speed,base},j)=>{
        if(broken){
          const k=u*(2-u)*speed
          transform.position.set(x*(.54+k),base+h+u*(speed*2.4-6*u),z*(.54+k))
          transform.rotation.set(a+u*9,speed*u*3,a-u*6)
          transform.scale.set(.69,h*.67,.71).multiplyScalar(1-u)
        }else{
          const size=T.MathUtils.smoothstep(u*duration,.017*(j%4),.21)*min(1,(1-u)*6)
          const length=min(3.2,enemy.h*.81)*h*size
          transform.position.set(x,base+.396*length,z)
          transform.rotation.set(.29+.14*sin(5*a),a,.16*cos(a*7),'YXZ')
          transform.scale.set(1.36*length,length,1.65*length)
        }
        transform.updateMatrix()
        mesh.setMatrixAt(j,transform.matrix)
      })
      mesh.instanceMatrix.needsUpdate=true
    })
  }

  function impact(at,i,detonated,target){
    if(i===2)siphon(at)
    if(spells[i].radius)wave(at,spells[i].radius,spells[i].color,.65,false,i)
    // Put the contact flash on the near surface instead of inside a large foe.
    const contact=at.clone()
    if(target)contact.lerp(camera.position,min(.32,target.h*.29/max(.1,at.distanceTo(camera.position))))
    impacts.burst(['storm','fire','soul','ice','storm'][i],contact,[2,detonated?6:4.6,3.3,4.4,5][i],detonated)
    if(sheets[i])bloom(contact,i,[2.6,0,3.7,0,4.3][i],i===0?.36:.46)
  }

  function meteor(at){
    wave(at,starfall.radius,0xffc561,starfall.delay,true)
    const pos=at.clone(),from=v(),head=glow(0xffc854,4.8)
    const tail=strands(camera,0xffaf39,4)
    const group=new T.Group()
    group.add(head,tail.mesh)
    after(group,starfall.delay,u=>{
      const h=17*(1-u*u)
      head.position.copy(pos).addScaledVector(up,h)
      head.position.x+=h*.25
      from.copy(head.position);from.x+=2.25;from.y+=9
      tail.update(from,head.position,u*8,.32,.47,1.3)
    })
  }
  function land(at){
    wave(at,starfall.radius,0xffdf8a,.68)
    impacts.burst('fire',at,6,true)
    fx.emit(at,0xffbf4f,4,24)
  }
  function samples(){
    return [projectile(1),projectile(3),strands(camera,0xffffff,2).mesh,
      new T.InstancedMesh(glacier,elementalSurface(impacts.atlas,true),1)]
  }
  return {launch,impact,meteor,land,ice,siphon,tick,clear,impacts,samples}
}
