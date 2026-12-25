// Like hero HP, health is encounter state. Switching slots never carries
// wounds into a different journey or changes a companion's training record.
export function vitality(level){
 let now=0,guard=0,regen=0,wake=0
 const maximum=()=>60+4*Math.min(20,level()-1)+Math.max(0,level()-21)
 let hp=maximum()
 function heal(amount){
   hp=Math.min(maximum(),hp+amount)
   if(hp>0)wake=0
 }
 return {
   get hp(){return hp},get max(){return maximum()},
   get resting(){return hp<=0},get wait(){return Math.ceil(Math.max(0,wake-now))},
   hurt(amount){
     if(hp<=0||now<guard||!(amount>0))return 0
     const taken=Math.min(Math.ceil(hp),Math.round(amount))
     hp=Math.max(0,hp-taken)
     guard=now+.85;regen=now+5
     if(!hp)wake=now+7
     return taken
   },
   tick(dt){
     now+=dt
     if(!hp){
       if(now>=wake){heal(maximum()*.35);guard=now+2}
     }else if(now>=regen&&hp<maximum())heal(dt*maximum()*.055)
   },
   heal,feed(){heal(maximum()*.45)},
   levelUp(){heal(maximum())}
 }
}

export function dragonGauge(element,life,skills,cast){
 const el=document.createElement('div')
 el.id='drakeGauge'
 el.style.setProperty('--element',element.tint)
 el.innerHTML=`<img src="${element.portrait}" alt=""><div class="dgName">${element.name} <span></span></div>
   <div class="dgTrack"><div></div><span></span></div>
   <div class="dgTrack dgExp"><div></div><span></span></div>
   <button class="dgUltimate" hidden></button><div class="dgGain"></div>`
 const [rank,health,xp]=el.querySelectorAll('span')
 const [red,gold]=el.querySelectorAll('.dgTrack>div'),gain=el.lastElementChild
 const button=el.querySelector('button')
 button.onclick=()=>{button.blur();cast()}
 const foot=document.getElementById('battleDock')
 let stamp='',until=0
 function update(t,riding,ultimate,charge,remaining,ritual,combo){
   const label=ritual?(ritual.combo?.name??ritual.move[0])+(ritual.hit?' · Recovery':' · Casting'):
     !ultimate?'':combo?'6 · Concord '+Math.ceil(remaining)+'s · '+(charge===100?combo.name:charge+'%'):
     '6 · '+ultimate[0]+'  '+charge+'%'
   if(button.textContent!==label){
     button.hidden=!ultimate
     button.textContent=label
     button.title=combo?combo.name+' · +20% damage. '+combo.description:ultimate?.[2]||''
     button.disabled=!!ritual
     button.classList.toggle('charged',charge===100)
   }
   const dock=riding?document.getElementById('flightBar'):foot
   if(el.parentNode!==dock)dock.append(el)
   if(until&&t>=until){until=0;gain.textContent=''}
   const n=Math.ceil(life.hp),max=life.max
   const [earned,needed]=skills.progress('dragon'),lv=skills.level('dragon')
   const key=[n,max,earned,needed,lv,life.wait].join('/')
   if(stamp===key)return
   stamp=key
   rank.textContent='Lv. '+lv
   red.style.transform='scaleX('+n/max+')'
   gold.style.transform='scaleX('+(needed?earned/needed:1)+')'
   health.textContent=life.resting?'Resting '+life.wait+'s':n+' / '+max
   xp.textContent=needed?earned+' / '+needed+' XP':'MAX XP'
   el.classList.toggle('wounded',n<max*.3)
   el.setAttribute('aria-label',element.name+' level '+lv+', health '+health.textContent+', '+xp.textContent)
 }
 function reward(t,points,levels){
   gain.textContent=levels?'Level '+skills.level('dragon'):'+'+points+' XP'
   until=t+(levels?2.3:1.2)
 }
 return {update,reward}
}
