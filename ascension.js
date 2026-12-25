import {earned,progressAt} from './experience.js'
import {rewardsFor} from './milestones.js'
import * as T from 'three'
import {styles,schools,milestones} from './styles.js'
import {sound} from './foley.js'
import {preferences} from './ui.js'

// A single reusable particle buffer and a horizontal seal at the hero's feet.
// Both disappear from the render list between rewards.
function radiance(scene){
  const group=new T.Group()
  group.visible=false
  scene.add(group)
  const seal=document.createElement('canvas')
  seal.width=seal.height=512
  const ink=seal.getContext('2d'),tau=Math.PI*2
  ink.translate(256,256)
  ink.strokeStyle='#ffde78'
  ink.shadowColor='#ff9400'
  ink.shadowBlur=12
  for(const r of [165,176,225,237]){
    ink.lineWidth=r===225?6:2
    ink.beginPath();ink.arc(0,0,r,0,tau);ink.stroke()
  }
  for(let i=0;i<36;i++){
    ink.beginPath()
    ink.moveTo(0,180);ink.lineTo(7,203);ink.lineTo(0,i%3?212:246);ink.lineTo(-7,203)
    ink.closePath();ink.stroke()
    ink.rotate(tau/36)
  }
  const glow={transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}
  const ring=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({...glow,map:new T.CanvasTexture(seal),side:T.DoubleSide}))
  ring.rotation.x=-Math.PI/2
  ring.position.y=.08
  const count=96,points=new T.BufferGeometry()
  const position=new T.Float32BufferAttribute(new Float32Array(3*count),3)
  points.setAttribute('position',position)
  const star=document.createElement('canvas')
  star.width=star.height=64
  const c=star.getContext('2d')
  c.fillStyle='#ffe899';c.shadowColor='#ffb12d';c.shadowBlur=8
  c.beginPath()
  for(let i=0;i<8;i++){
    const a=i*tau/8,r=i%2?5:30
    c.lineTo(32+Math.cos(a)*r*.64,32+Math.sin(a)*r)
  }
  c.fill();c.fill()
  const sparks=new T.Points(points,new T.PointsMaterial({...glow,map:new T.CanvasTexture(star),size:.25}))
  sparks.frustumCulled=false
  group.add(ring,sparks)
  return (actor,time,big)=>{
    const u=time/(big?1.85:.77)
    group.visible=u<1&&!preferences.motion
    if(!group.visible)return
    group.position.copy(actor.position)
    const intensity=Math.min(1,10*u,(1-u)*2)
    ring.visible=big
    ring.scale.setScalar(1.5+1.65*(1-(1-u)**5))
    ring.rotation.z=u*1.8
    ring.material.opacity=.83*intensity
    const n=big?count:15
    points.setDrawRange(0,n)
    sparks.material.opacity=intensity
    sparks.material.size=big?.27:.16
    for(let i=0;i<n;i++){
      const a=i*2.4+u*(i%2?2:-1.8),r=(.52+(i*41%31)/38)*(big?1:.72)
      const y=((i*13%29)/29+u*1.2)%1
      position.setXYZ(i,Math.cos(a)*r,y*(big?3.4:1.7)+.14,Math.sin(a)*r)
    }
    position.needsUpdate=true
  }
}

const $=id=>document.getElementById(id)
export function createGrowth(save,skills,book,scene,actor,handle){
  const card=$('progressCard'),feed=$('xpFeed'),banner=$('promotion')
  const tracks=[...Object.keys(save.skills),...schools.slice(1)].map(id=>{
    const style=id!=='magic'&&schools.includes(id)
    const data=style?book.data[id]:save.skills[id]
    const rank=()=>style?book.level(id):skills.level(id)
    const name=style?styles[id].name:id[0].toUpperCase()+id.slice(1)
    return {id,data,name,style,rank,previous:rank(),xp:data.xp}
  })
  const heroLevel=skills.equipment.level
  const crest=$('level')
  let tracked=tracks.find(t=>t.id===save.style)??tracks[0]
  let shine,age=Infinity,big=false,remaining=0
  function display(t){
    tracked=t
    const level=t.previous
    const [amount,next]=t.style?progressAt(t.xp,milestones):skills.progress(t.id)
    crest.textContent=heroLevel()
    $('trackName').textContent=t.name+' · Lv. '+level
    $('trackCount').textContent=next?amount+' / '+next+' XP':'Max'
    card.querySelector('i').style.width=(next?100*amount/next:100)+'%'
    card.title='Hero level '+heroLevel()+' · Open '+t.name+' training'
  }
  display(tracked)
  card.onclick=()=>{
    card.blur()
    handle('KeyK')
    const tree=$('artBook')
    if(tracked.style!==tree.classList.contains('disciplines'))tree.querySelector('[data-styles]')?.click()
    tree.querySelector('[data-'+(tracked.style?'school':'art')+'="'+tracked.id+'"]')?.click()
  }
  function report(t,earned){
    const old=feed.querySelector('[data-source="'+t.id+'"]')
    const total=earned+Number(old?.dataset.amount||0)
    old?.remove()
    const row=document.createElement('div')
    row.dataset.source=t.id
    row.dataset.amount=total
    row.innerHTML='<b>+'+total+' XP</b> '+t.name
    feed.prepend(row)
    if(feed.childElementCount>3)feed.lastElementChild.remove()
    setTimeout(()=>row.remove(),2700)
  }
  function check(){
    let best,weight=0,talents=0,unlock=''
    const advanced=[]
    for(const t of tracks){
      if(t.data.xp===t.xp)continue
      const gained=t.data.xp-t.xp,before=t.previous
      t.xp=t.data.xp
      t.previous=t.rank()
      if(gained<=0)continue
      report(t,gained)
      const delta=t.previous-before
      if(delta>0){
        talents+=earned(t.previous)-earned(before)
        const reward=rewardsFor(t.id).findLast(([lv])=>lv>before&&lv<=t.previous)
        if(reward)unlock=reward[1]
        advanced.push(t.name+' Lv. '+t.previous)
      }
      const score=gained+(delta>0?10000:0)
      if(score>weight){best=t;weight=score}
    }
    if(!best)return
    display(best)
    if(advanced.length){
      const points=talents?'+'+talents+' pt'+(talents===1?'':'s'):''
      banner.innerHTML='<span class="rankCrest">'+heroLevel()+'</span><div><strong>Level up</strong><span>'+
        (advanced.length>2?advanced.length+' skills advanced':advanced.join(' · '))+'</span>'+
        '<small>'+[unlock,points,'K to train'].filter(Boolean).join(' · ')+'</small></div>'
      banner.hidden=false
      remaining=3.35
      sound('promotion')
    }
    if(!big||age>1.85||advanced.length){
      age=0
      big=advanced.length>0
    }
  }
  function tick(dt){
    if(remaining>0){
      remaining-=dt
      banner.style.opacity=Math.min(1,Math.max(0,remaining*3))
      if(remaining<=0)banner.hidden=true
    }
    if(age===Infinity)return
    age+=dt
    if(!preferences.motion)shine??=radiance(scene)
    shine?.(actor,age,big)
    if(age>=(big?1.85:.77))age=Infinity
  }
  return {check,tick}
}
