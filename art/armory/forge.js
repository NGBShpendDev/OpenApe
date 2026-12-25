import {fluting} from './fluting.js'
import {finish as reliefFinish} from '../world/detail.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const {PI,sin,cos}=Math, tau=2*PI
const vec=(...p)=>new T.Vector3(...p)
const polar=(a,r,y,z=0)=>[sin(a)*r,y+cos(a)*r,z]
const finish={
  tideglass:[0x257981,0xffdf9c,0x0ea897,0x103a46,0x1c243b],
  stormbell:[0x695479,0xffbb63,0x481576,0x31213a,0x401c37],
  // metal, highlight, enamel, haft, leather
  orrery:[0xba6d28,0xffd278,0x153374,0x17243b,0x55322c],
  moth:[0xbd783f,0xffce81,0x15987d,0x4d2e24,0x123d36],
  lotus:[0xc07c64,0xffdaa2,0xd24889,0x264442,0x553248],
  ember:[0x71312b,0xef9a43,0xae260e,0x292332,0x4c1b1a],
  frost:[0x53718d,0xd9edff,0x218bdc,0x192d4e,0x21468a]
}
export function texture(url){
  const map=new T.Texture()
  map.ready=new Promise(resolve=>{
    new T.ImageLoader().load(url.href,image=>{
      map.image=image
      map.needsUpdate=true
      resolve()
    },undefined,()=>resolve())
  })
  return map
}
let grain
function patina(){
  if(!grain){
    grain=texture(new URL('patina.webp',import.meta.url))
    grain.wrapS=grain.wrapT=T.RepeatWrapping
    grain.anisotropy=4
  }
  return grain
}

// Batch the chased wire, cut stones and blade sections by surface finish.
// Project continuous UVs after placement so narrow fillets keep their scale.
export function forge(item){
  const {id,color,focus:h}=item
  const low=new URLSearchParams(globalThis.location?.search).get('low')==='1'
  const [bronze,gold,ink,wood,hide]=finish[id]
  const group=new T.Group(),batches=new Map()
  group.name=item.name
  const surface=(c,m,r,e=0)=>{
    const map=e||low?null:patina()
    const mat=new T.MeshStandardMaterial({color:c,metalness:m,roughness:r,map,
      emissive:e?c:0,emissiveIntensity:e,side:T.DoubleSide})
    if(low&&!e)mat.color.multiplyScalar(.86)
    reliefFinish(mat,m>.6?5:3.1,e?.85:m>.6?.96:1.25,m>.6?.22:.85)
    batches.set(mat,[])
    return mat
  }
  const metal=surface(bronze,.74,.35),trim=surface(gold,.72,.26),enamel=surface(ink,.41,.24)
  const haft=surface(wood,.25,.47),leather=surface(hide,.08,.78)
  const light=surface(color,.49,.21,.4),fire=surface(new T.Color(color).lerp(new T.Color(0xffffff),.16),.32,.19,1.12)
  const put=(mat,g)=>{
    if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
    const {position:p}=g.attributes,uv=[]
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      uv.push((x+.69*z+.15*y)*1.95,(y+.31*z-.21*x)*1.95)
    }
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    batches.get(mat).push(g)
  }
  // Only the inner instrument turns. The outer dial stays fixed to the grip.
  function orbit(m,y,r,w,rx,ry,rz,speed){
    const pivot=new T.Group()
    const ring=new T.Mesh(new T.TorusGeometry(r,w,8,64),m)
    ring.rotation.set(rx,ry,rz,'ZYX')
    pivot.add(ring)
    pivot.position.y=y
    pivot.userData.orbit=speed
    group.add(pivot)
  }
  function lathe(m,profile,n=20){
    put(m,new T.LatheGeometry(profile.map(([y,r])=>new T.Vector2(r,y)),n))
  }
  function band(m,y,r,w=.012){
    const b=Math.min(w*.28,.003)
    lathe(m,[[y-w/2,r-.009],[y-w/2,r-b],[y-w/2+b,r],[y+w/2-b,r],[y+w/2,r-b],[y+w/2,r-.009]])
  }
  function stone(m,point,rx,ry=rx,rz=rx,angle=0,detail=0){
    put(m,new T.IcosahedronGeometry(1,Math.max(detail,rx>.04?3:rx>.018?1:0)).scale(rx,ry,rz).rotateZ(angle).translate(...point))
  }
  function hoop(m,y,r,w,z=0,rx=0,ry=0,rz=0){
    put(m,new T.TorusGeometry(r,w,8,56).rotateX(rx).rotateY(ry).rotateZ(rz).translate(0,y,z))
  }
  function wire(m,points,r=.003,n=16){
    const path=new T.CatmullRomCurve3(points.map(a=>vec(...a)))
    put(m,new T.TubeGeometry(path,n,r,6,false))
  }
  // Each ridge runs through [x,y,z,half-width,half-depth] sections. A
  // central keel and narrow bevels catch light independently on both faces.
  function blade(rows,face,edge,angle=0,inlay=null,level=false){
    const broad=rows.some(row=>row[3]>.03)
    const steps=!broad?1:id==='lotus'||low?2:4
    fluting(rows,face,edge,angle,inlay,level,put,steps)
  }
  const spiral=(mat,r,y,length,turns,offset,w)=>{
    const n=Math.ceil(turns*19)
    wire(mat,Array.from({length:n+1},(_,i)=>{
      const a=offset+tau*turns*i/n
      return [r*sin(a),y+length*i/n,r*cos(a)]
    }),w,n)
  }
  // Tapered ferrule, leather grip and a counterweight echoing the head.
  lathe(haft,[[-.795,.018],[-.71,.031],[-.55,.023],[-.28,.029],[.25,.029],[.47,.024],[.68,.032],[.8,.025]],24)
  lathe(metal,[[-.895,0],[-.81,.031],[-.775,.037],[-.724,.028],[-.69,.034],[-.65,.024]],12)
  lathe(enamel,[[-.813,.028],[-.776,.044],[-.742,.037],[-.67,.029]],12)
  lathe(leather,[[-.215,.029],[-.19,.032],[.188,.032],[.214,.029]])
  spiral(leather,.0315,-.191,.38,15,0,.002)
  for(const s of [-1,1]){
    band(metal,s*.21,.041,.047)
    for(const y of [.187,.228,.259])band(trim,s*y,y>.25?.031:.042,.007)
    spiral(trim,.029,s<0?-.46:.268,.19,1.5,s*PI/2,.0022)
  }
  for(const y of [-.81,-.736,-.69,-.49,-.464,.468,.493,.599,.624])band(trim,y,.034,.009)
  for(let i=0;i<8;i++){
    const a=tau*i/8
    stone(i%2?trim:light,[.042*sin(a),-.773,.042*cos(a)],.006,.018,.006)
    blade([[0,.516,.026,.001,0],[0,.63,.03,.012,.006],[0,.71,.044,.015,.009],[0,.798,.033,0,0]],i%2?metal:enamel,trim,a)
  }
  lathe(metal,[[.617,.032],[.687,.05],[.719,.05],[.745,.037],[.788,.04],[.831,.023],[.831,0]],16)
  for(const y of [.696,.718,.763,.781])band(trim,y,y<.74?.054:.043)
  if(id==='tideglass'){
    // A broad crescent curves around a suspended, caged pearl.
    const crescent=[[-.103,.544,0,0,0],[.033,.747,0,.043,.017],[.181,.904,0,.08,.036],
      [.206,1.086,0,.087,.035],[.129,1.266,0,.068,.028],[-.09,1.421,0,0,0]]
    blade(crescent,enamel,trim,0,light)
    blade([[-.257,.823,0,0,0],[-.117,.84,0,.046,.018],[.007,.789,0,.052,.035],[.169,.841,0,0,0]],metal,trim,0,light)
    for(const s of [-1,1]){
      wire(trim,crescent.map(([x,y,,w,d])=>[x+w*.57,y,s*d*.73]),.005,32)
      wire(trim,[[0,.761,s*.038],[-.095,.9,s*.02],[0,1.047,s*.075],[.065,1.208,s*.02],[.1,1.262,0]],.006)
      for(let j=0;j<7;j++){
        const a=(j-3)*.245
        stone(fire,[.235*cos(a)-.02,h+.236*sin(a),.035*s],.008,.016,.006,a)
      }
    }
    hoop(trim,h,.109,.008)
    hoop(metal,h,.138,.004,0,0,.4)
    stone(fire,[0,h,0],.054,.073,.054)
    for(const s of [-1,1])stone(trim,[0,h+s*.101,0],.019,.043,.019)
    wire(trim,[[-.207,.834,0],[-.223,.754,0],[-.221,.686,0]],.004)
    stone(light,[-.221,.686,0],.023,.048,.017)
  }else if(id==='stormbell'){
    const die=(mat,x,w,height,depth)=>{
      const r=height*.5
      const g=new T.CylinderGeometry(r,r,w,8,1,false,PI/8)
      put(mat,g.scale(1,1,depth/height).rotateZ(PI/2).translate(x,h,0))
    }
    die(metal,0,.555,.262,.212)
    die(enamel,0,.44,.277,.23)
    for(const s of [-1,1]){
      die(haft,.285*s,.127,.334,.301)
      die(trim,.226*s,.031,.361,.315)
      die(trim,.345*s,.029,.389,.337)
      die(metal,.37*s,.043,.378,.323)
      die(light,.31*s,.012,.352,.307)
      blade([[s*.055,.902,0,0,0],[s*.154,1.132,0,.063,.052],[s*.206,1.218,0,.028,.032],[s*.287,1.321,0,0,0]],metal,trim,0,light)
      for(const side of [-1,1]){
        wire(trim,[[.222*s,h+.11,side*.1],[.135*s,h,side*.118],[.22*s,h-.11,side*.1]],.011)
        stone(light,[.187*s,h,side*.119],.014,.031,.011)
      }
      hoop(trim,h,.138,.014,s*.116)
      hoop(light,h,.11,.005,s*.132)
      put(trim,new T.OctahedronGeometry(.113).scale(.86,1.12,.42).translate(0,h,s*.138))
      put(fire,new T.OctahedronGeometry(.094).scale(.76,1.12,.53).translate(0,h,s*.15))
    }
    lathe(trim,[[.731,.037],[.81,.076],[.867,.083],[.899,.112],[1.121,.112],[1.17,.079],[1.185,.04]],8)
    stone(light,[0,1.2,0],.041,.075,.041)
  }else if(id==='orrery'){
    for(const r of [.124,.207,.237])hoop(trim,h,r,.005)
    hoop(enamel,h,.222,.014)
    orbit(metal,h,.165,.009,.78,0,.6,.54)
    orbit(trim,h,.184,.005,-1.04,0,.48,-.35)
    orbit(trim,h,.158,.004,0,1.11,-.6,.21)
    for(let i=0;i<64;i++){
      const a=tau*i/64
      stone(i%4?trim:light,polar(a,.222,h,.014),.003,i%4?.007:.016,.003,-a)
      stone(trim,polar(a,.222,h,-.014),.003,.008,.003,-a)
    }
    for(let i=0;i<16;i++){
      const a=tau*i/16,r=i%4===0?.316:i%2?.188:.273
      const row=(dist,w,d)=>[...polar(a,dist,h),w,d]
      blade([row(.101,0,0),row(.148,.023,.012),row(.177,.016,.009),row(r,0,0)],i%2?metal:enamel,trim,0,trim)
      if(i%2===0){
        stone(trim,polar(a,.222,h),.025,.033,.025,-a)
        stone(light,polar(a,.222,h),.013,.021,.031,-a)
      }
    }
    stone(light,[0,h,0],.087,.087,.087,0,2)
    hoop(trim,h,.086,.004,0,.6,0,-.35)
    for(let i=0;i<10;i++){
      const a=tau*i/10
      stone(fire,polar(a,.088,h),.007,.019,.008,-a)
    }
  }else if(id==='moth'){
    // Two pairs of stained-glass wings, with an ocellus on each upper lobe.
    for(const s of [-1,1]){
      const arc=(m,p,r)=>wire(m,p.map(([x,y,z])=>[s*x,y,z]),r,30)
      arc(metal,[[0,.735,0],[.119,.88,0],[.11,1.06,0],[.04,1.185,0],[.072,1.258,0],[.143,1.297,0]],.015)
      arc(trim,[[.02,.795,.014],[.111,.911,.015],[.097,1.068,.015],[.038,1.181,.016],[.074,1.248,.015],[.14,1.296,0]],.004)
      const wing=rows=>blade(rows.map(([x,y,w,d])=>[s*x,y,-.012-x*.19,w,d]),enamel,trim,0,metal)
      wing([[.063,1.003,0,0],[.143,1.083,.046,.021],[.218,1.157,.075,.028],[.261,1.228,.047,.019],[.316,1.293,0,0]])
      wing([[.238,.796,0,0],[.179,.891,.053,.019],[.183,.948,.067,.025],[.137,.994,.042,.021],[.075,1.025,0,0]])
      for(const z of [-1,1]){
        const eye=(m,x,y,r,w,offset)=>stone(m,[x*s,y,-.012-x*.19+z*offset],r,w,.011,-s*.53,1)
        eye(trim,.224,1.165,.041,.052,.024)
        eye(haft,.224,1.165,.033,.043,.03)
        eye(light,.224,1.165,.021,.032,.039)
        eye(light,.185,.921,.016,.037,.023)
        for(let j=0;j<4;j++)eye(trim,.18+.018*j,1.064+.013*j,.006,.009,.025)
      }
      arc(trim,[[.021,.679,0],[.062,.8,0],[.045,.878,0],[0,.944,0]],.006)
      stone(light,[s*.143,1.297,0],.021,.03,.021,-s*1.2)
      arc(metal,[[.096,.953,0],[.139,.982,-.032],[.11,1.032,-.036],[.072,1.101,0]],.009)
      arc(trim,[[.109,.97,.003],[.172,1.035,-.025],[.274,1.092,-.054],[.316,1.293,-.071]],.004)
      arc(trim,[[.119,.991,-.024],[.269,.936,-.042],[.238,.796,-.06]],.004)
    }
    lathe(light,[[.9,0],[.937,.05],[1.043,.079],[1.128,.053],[1.159,0]],12)
    for(let i=0;i<6;i++){
      const a=tau*i/6
      wire(trim,[[.016,.9],[.058,.943],[.079,1.043],[.05,1.14],[0,1.19]].map(([r,y])=>[r*sin(a),y,r*cos(a)]),.0045)
    }
    for(const y of [.942,1.127])band(metal,y,.062)
    for(const y of [.898,1.166,1.193])band(trim,y,.043)
    stone(fire,[0,h,0],.052,.132,.052,0,1)
  }else if(id==='lotus'){
    for(let j=0;j<3;j++)for(let i=0;i<7;i++){
      const a=tau*(i+.5*j)/7
      const p=[
        [[0,.756,0,0,0],[0,.825,.061,.05,.023],[0,.882,.142,.072,.031],[0,.91,.212,.049,.018],[0,.946,.304,0,0]],
        [[0,.796,0,0,0],[0,.888,.088,.059,.022],[0,.94,.155,.073,.027],[0,.997,.181,.046,.02],[0,1.079,.233,0,0]],
        [[0,.811,0,0,0],[0,.929,.064,.047,.024],[0,.995,.124,.061,.023],[0,1.08,.14,.041,.014],[0,1.168,.171,0,0]]
      ][j]
      blade(p,[haft,enamel,light][j],trim,a,j===2?fire:trim)
      if(j===1){
        wire(trim,[[.1,.909],[.185,1.012],[.202,1.103],[.185,1.164]].map(([r,y])=>[r*sin(a),y,r*cos(a)]),.0035)
        stone(fire,[.185*sin(a),1.164,.185*cos(a)],.014,.023,.014)
      }
    }
    stone(fire,[0,h,0],.086,.134,.086,0,1)
    stone(light,[0,1.257,0],.028,.052,.028)
    for(let i=0;i<3;i++){
      const a=tau*i/3
      blade([[0,.344,.024,0,0],[0,.521,.034,.019,.009],[0,.659,.081,.039,.017],[0,.768,.132,0,0]],haft,trim,a,enamel)
    }
  }else if(id==='ember'){
    blade([[0,.754,0,0,0],[0,.956,0,.058,.045],[0,1.115,0,.069,.037],[.034,1.344,0,0,0]],haft,trim,0,light)
    // Swept axe edge with a second, inset cutting bevel.
    const axe=[[.211,.639,0,0,0],[.238,.775,0,.061,.021],[.218,.866,0,.112,.035],[.158,.947,0,.188,.048],
      [.154,1.024,0,.196,.051],[.196,1.094,0,.153,.041],[.241,1.157,0,.099,.029],[.312,1.26,0,0,0]]
    blade(axe,haft,metal,0,enamel,true)
    blade([[-.312,.844,0,0,0],[-.218,.969,0,.042,.025],[-.115,1.012,0,.061,.042],[0,1.023,0,.056,.055]],haft,trim,0,light)
    for(const s of [-1,1]){
      const seam=axe.map(([x,y,,w,d])=>[x+w*.8,y,s*d*.405])
      wire(light,seam,.005,28)
      for(let i=0;i<5;i++)stone(trim,[.077+.034*i,.988+.011*i,.052*s],.009,.021,.008,.41)
    }
    for(const r of [.079,.116])hoop(trim,h,r,.008)
    for(let i=0;i<8;i++){
      const a=tau*i/8
      stone(metal,polar(a,.092,h),.031,.055,.048,-a)
    }
    stone(light,[0,h,0],.105,.107,.087,0,1)
    for(const z of [-1,1]){
      hoop(trim,h,.078,.006,z*.057)
      stone(haft,[0,h,z*.082],.042,.077,.021)
      stone(fire,[0,h,z*.099],.018,.055,.012)
    }
  }else{
    blade([[0,.797,0,0,0],[0,.958,0,.069,.047],[0,1.07,0,.028,.018],[0,1.21,0,.064,.037],[0,1.423,0,0,0]],enamel,trim,0,light)
    for(const s of [-1,1]){
      blade([[0,.762,0,0,0],[.073*s,.846,0,.046,.033],[.181*s,.906,0,.052,.04],[.201*s,.997,0,.034,.023],[.188*s,1.114,0,.044,.021],[.223*s,1.299,0,0,0]],metal,trim,0,light)
      blade([[.178*s,.887,0,0,0],[.163*s,.982,0,.024,.012],[.111*s,1.116,0,0,0]],enamel,trim)
      blade([[0,.73,0,0,0],[.116*s,.785,0,.024,.013],[.268*s,.931,0,0,0]],enamel,trim)
      for(let j=0;j<3;j++)stone(light,[s*(.18+.008*j),1.048+.051*j,0],.012,.018,.026)
      wire(trim,[[0,.621,0],[.052*s,.739,0],[.145*s,.8,0],[.18*s,.856,0]],.006)
    }
    hoop(trim,h,.089,.009)
    stone(light,[0,h,0],.063,.107,.073)
    stone(fire,[0,h,0],.027,.081,.086)
  }
  for(const [material,parts] of batches){
    if(!parts.length)continue
    const mesh=new T.Mesh(mergeGeometries(parts),material)
    mesh.castShadow=true
    group.add(mesh)
  }
  return group
}
