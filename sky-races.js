// Dragon races through hoops. The best run is kept as a small list of whole
// numbers and flown again as a ghost.
import * as T from 'three'
import {transact} from './wallet.js'
import {createBoard} from './run-board.js'
import {dialog} from './ui.js'

const {hypot,sin,cos,min,max,round,PI,atan2}=Math
// Hoops: x, z and height above the ground. The first is the starting line.
export const courses=[
  {id:'mire',name:'Lantern Loop',place:'Lantern Mire',hoops:[[30,40,16],[72,12,22],[62,-62,26],[8,-88,18],[-58,-70,14],[-92,-10,22],[-66,56,28],[-12,88,18],[30,40,16]]},
  {id:'ash',name:'Caldera Run',place:'Ashen Caldera',hoops:[[-170,30,18],[-220,66,26],[-282,82,34],[-336,40,26],[-330,-36,18],[-272,-92,28],[-214,-70,38],[-176,-24,22]]},
  {id:'ice',name:'Frostveil Spiral',place:'Frostveil',hoops:[[170,-20,16],[214,-66,24],[274,-94,32],[330,-54,40],[334,20,30],[286,76,22],[232,70,14],[212,14,26],[258,-14,38]]},
  {id:'wild',name:'Lumen Weave',place:'Lumenwild',hoops:[[0,172,16],[46,212,24],[10,252,16],[-46,284,26],[-8,328,34],[52,316,22],[92,268,14],[78,206,24],[24,176,16]]},
  {id:'night',name:'Hollow Sun Dive',place:'Eclipse Reach',hoops:[[0,-170,40],[-38,-214,26],[-84,-250,14],[-52,-306,24],[6,-340,38],[66,-310,46],[92,-250,30],[52,-206,16],[8,-176,24]]}
]
export const hoopRadius=7.4
export const lengthOf=c=>c.hoops.slice(1).reduce((n,[x,z,y],i)=>n+hypot(x-c.hoops[i][0],z-c.hoops[i][1],y-c.hoops[i][2]),0)
// Bronze asks for a finish at a relaxed glide, gold for surging nearly throughout.
export const parOf=c=>[13,17.5,22].map(v=>round(lengthOf(c)/v*10)*100)
export const medalOf=(c,ms)=>parOf(c).filter(par=>ms<=par).length
export const medals=['Finished','Bronze','Silver','Gold']
// A hoop counts when this frame's path crosses its plane inside the rim.
export function passes(from,to,hoop){
  const a=(from.x-hoop.x)*hoop.nx+(from.z-hoop.z)*hoop.nz,b=(to.x-hoop.x)*hoop.nx+(to.z-hoop.z)*hoop.nz
  if(a>0||b<=0)return false
  const u=a===b?0:a/(a-b)
  return hypot(from.x+(to.x-from.x)*u-hoop.x,from.y+(to.y-from.y)*u-hoop.y,from.z+(to.z-from.z)*u-hoop.z)<=hoopRadius
}
export const sampleEvery=.25
export function ghostAt(path,time){
  const last=path.length/3-1,u=min(last,max(0,time/sampleEvery)),i=min(last,Math.floor(u)),j=min(last,i+1),k=u-i
  const at=n=>(path[i*3+n]+(path[j*3+n]-path[i*3+n])*k)/10
  return {x:at(0),y:at(1),z:at(2),dx:path[j*3]-path[i*3],dz:path[j*3+2]-path[i*3+2],done:u>=last}
}
export const cleanPath=path=>Array.isArray(path)&&path.length>=6&&path.length%3===0&&path.length<=3600&&path.every(n=>Number.isInteger(n)&&Math.abs(n)<20000)?path:null
export const clock=ms=>Math.floor(ms/60000)+':'+(ms%60000/1000).toFixed(2).padStart(5,'0')
export function recordRace(save,c,ms,path){
  const book=save.sky&&typeof save.sky==='object'&&!Array.isArray(save.sky)?save.sky:save.sky={}
  const old=book[c.id],best=!(old?.ms>0)||ms<old.ms,medal=medalOf(c,ms),before=old?.medal||0
  // Each medal pays once, and a first gold pays for the ones it skipped.
  let prize=0
  for(let i=before+1;i<=medal;i++)prize+=[0,20,35,60][i]
  book[c.id]=best?{ms,medal:max(before,medal),path:cleanPath(path)||[]}:{...old,medal:max(before,medal)}
  return {best,medal,prize}
}
function wisp(){
  const g=new T.BufferGeometry(),s=[0,0,1.9, .34,0,-.5, 0,.3,-.3, -.34,0,-.5, 3.3,.4,-1, -3.3,.4,-1, 0,0,-2.4]
  g.setAttribute('position',new T.Float32BufferAttribute(s,3));g.setIndex([0,1,2,0,2,3,1,4,2,3,2,5,0,4,1,0,3,5,1,6,3])
  const o=new T.Mesh(g,new T.MeshBasicMaterial({color:0x9fe8ff,transparent:true,opacity:.42,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,fog:false}))
  o.scale.setScalar(1.25);o.visible=false;return o
}
export function createRaces(g){
  const {save,p,hud,fx,scene,load,ground}=g
  const board=createBoard('raceBoard')
  let kit=null,run=null,ghost=null,loading=false
  const from=new T.Vector3()
  async function prepare(){
    const model=await load('world/sky-hoop')
    kit=[0,1].map(i=>{
      const o=new T.Group()
      const frame=new T.Mesh(model.getObjectByName('Hoop').geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.65,transparent:i>0,opacity:i?.4:1}))
      const halo=new T.Mesh(model.getObjectByName('Halo').geometry,new T.MeshBasicMaterial({color:i?0x7fb8c4:0x7dffd4,transparent:true,opacity:i?.35:1,toneMapped:false,fog:false}))
      o.add(frame,halo);o.halo=halo;o.visible=false;scene.add(o);return o
    })
    ghost=wisp();scene.add(ghost)
  }
  function stop(){
    if(!run)return
    run=null;for(const o of kit)o.visible=false
    ghost.visible=false;board.hide();document.body.classList.remove('onRun')
  }
  function lay(c){
    const at=c.hoops.map(([x,z,y])=>({x,z,y:max(0,ground(x,z))+y}))
    return at.map((h,i)=>{
      const a=at[max(0,i-1)],b=at[min(at.length-1,i+1)],d=hypot(b.x-a.x,b.z-a.z)||1
      return {...h,nx:(b.x-a.x)/d,nz:(b.z-a.z)/d}
    })
  }
  function place(){
    kit.forEach((o,i)=>{
      const h=run.hoops[run.next+i]
      o.visible=!!h
      if(h){o.position.set(h.x,h.y,h.z);o.rotation.y=atan2(h.nx,h.nz)}
    })
  }
  async function start(c){
    if(run||loading||!g.ready())return hud.toast('Finish what you are doing and stand safely on foot first')
    if(!g.grown())return hud.toast('Reach 100 bond with your dragon to race')
    loading=true
    try{if(!kit)await prepare()}catch(e){console.warn(e);return hud.toast('The race hoops could not be loaded')}finally{loading=false}
    if(!g.ready())return
    const hoops=lay(c),h=hoops[0]
    // Begin 26 m short of the line, already in the air and facing it.
    g.launch(h.x-h.nx*26,h.z-h.nz*26,h.y,atan2(h.nx,-h.nz))
    run={c,hoops,next:0,time:0,path:[],sample:0,wait:3,live:false,old:cleanPath(save.sky?.[c.id]?.path),grounded:0}
    from.copy(p);from.y=g.altitude();place()
    hud.reveal(c.name);document.body.classList.add('onRun')
  }
  function finish(){
    const {c,time,path}=run,ms=max(1,round(time*1000)),{best,medal,prize}=recordRace(save,c,ms,path)
    stop()
    if(prize)transact(save,prize,'Sky race · '+c.name)
    g.onEnd?.();g.persist();g.sound('take')
    hud.reveal(medals[medal]+' · '+clock(ms))
    hud.toast(c.name+(best?' · New best time':' · Best '+clock(save.sky[c.id].ms))+(prize?' · +'+prize+' Mudmarks':''),5000)
  }
  function offer(back){
    const ready=g.ready()&&g.grown()
    const box=dialog('Sky races','<p>Fly through every hoop in order. Surge on the straights and brake before a tight turn. A pale wisp flies your best run beside you.</p>'+
      (g.grown()?'':'<p><b>Reach 100 bond with your dragon to race.</b></p>')+'<div class="pauseList">'+courses.map(c=>{
        const r=save.sky?.[c.id],par=parOf(c),aim=par[min(2,r?.medal||0)]
        return `<button data-race="${c.id}" ${ready?'':'disabled'}><span>${c.name}<small>${c.place} · ${r?.ms?medals[r.medal||0]+' · '+clock(r.ms):'Not flown'}${r?.medal===3?'':' · '+medals[min(3,(r?.medal||0)+1)]+' '+clock(aim)}</small></span></button>`
      }).join('')+'</div>'+(ready||!g.grown()?'':'<p>Stand safely on foot in the open world to begin.</p>'),back)
    for(const b of box.querySelectorAll('[data-race]'))b.onclick=()=>{box.close();start(courses.find(c=>c.id===b.dataset.race))}
  }
  return {
    offer,start,stop,get active(){return !!run},get state(){return run},
    get target(){return run?.hoops[run.next]},
    // Hold the rider at the line until the count ends.
    get holding(){return !!run&&run.wait>0},
    tick(dt,t){
      if(!run)return
      const y=g.altitude()
      if(run.wait>0){
        const n=Math.ceil(run.wait);run.wait-=dt
        board.show(run.c.name,run.wait>0?String(n):'Go!','Fly through the bright hoop')
        if(run.wait<=0){g.sound('take');from.set(p.x,y,p.z)}
        return
      }
      if(!g.riding()){stop();return hud.toast('Race ended · Pause to try again')}
      run.grounded=y-max(0,ground(p.x,p.z))<.3?run.grounded+dt:0
      if(run.grounded>4){stop();return hud.toast('Race ended on the ground')}
      if(run.live){
        run.time+=dt
        while(run.time>=run.sample*sampleEvery&&run.path.length<3600){run.path.push(round(p.x*10),round(y*10),round(p.z*10));run.sample++}
      }
      const to={x:p.x,y,z:p.z},h=run.hoops[run.next]
      if(passes(from,to,h)){
        if(!run.live){run.live=true}
        run.next++;fx.emit(new T.Vector3(h.x,h.y,h.z),0x7dffd4,5,26);g.sound('take')
        if(run.next===run.hoops.length)return finish()
        place()
      }
      from.set(p.x,y,p.z)
      kit[0].halo.material.opacity=.75+.25*sin(t*6)
      const target=run.hoops[run.next],gap=round(hypot(target.x-p.x,target.y-y,target.z-p.z))
      board.show('Hoop '+(run.next+1)+' of '+run.hoops.length,clock(round(run.time*1000)),gap+' m'+(target.y-y>4?' · climb':target.y-y<-4?' · dive':''))
      if(run.old&&run.live){
        const at=ghostAt(run.old,run.time)
        ghost.visible=!at.done
        ghost.position.set(at.x,at.y,at.z)
        if(at.dx||at.dz)ghost.rotation.y=atan2(at.dx,at.dz)
        ghost.scale.y=1.25*(1+1.1*sin(t*7))
      }
    }
  }
}
