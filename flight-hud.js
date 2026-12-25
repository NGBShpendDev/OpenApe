// Flight instruments replace the on-foot action bar only while riding a dragon.
export function flightHud(handle,element){
 const {attack,tint,shade,core}=element
 const overlay=document.getElementById('overlay')
 const strip=document.createElement('div'),reticle=document.createElement('div')
 strip.id='flightBar';reticle.id='skyTarget'
 strip.innerHTML=`<div class="flightNumber"><b>0</b><small>m/s</small></div>
  <div class="pilot"><strong>Gliding</strong><div class="reserves"><i></i><i></i></div>
  <div class="flightKeys"><span><kbd>Space</kbd> Rise</span><span><kbd>C</kbd> Dive</span><span><kbd>Shift</kbd> Surge</span></div></div>
  <div class="flightNumber"><b>0</b><small>m up</small></div>
  <button aria-label="${attack}" title="${attack} · L or click" data-skill="KeyL"><svg viewBox="0 0 32 32"><path d="M16 2C20 11 8 11 12 19Q14 15 16 16Q18 20 21 18C24 14 21 12 21 9Q32 16 25 25Q20 32 11 28C3 25 3 15 10 10L8 16Q15 11 16 2Z"/><path d="M17 21Q10 27 17 29Q23 27 17 21" fill="#42190a"/></svg><em></em><kbd>L</kbd></button>
  <button aria-label="Dive strike" title="Dive strike · F from 4 m" data-skill="KeyF"><svg viewBox="0 0 32 32"><path d="M1 3L14 12L16 23L7 15L12 16L3 9L9 11ZM31 3L18 12L16 23L25 15L20 16L29 9L23 11ZM15 24L1 19L9 24L3 27L12 26L16 31L19 26L30 27L23 24L31 19L17 24Z"/></svg><em></em><kbd>F</kbd></button>
  <small class="landHint"></small>`
 overlay.append(strip,reticle)
 const [speed,alt]=strip.querySelectorAll('b'),[hp,boost]=strip.querySelectorAll('i')
 const mode=strip.querySelector('strong'),hint=strip.querySelector('.landHint')
 const actions=[...strip.querySelectorAll('button')]
 const magic=actions[0]
 magic.style.background='radial-gradient('+tint+','+shade+' 72%)'
 magic.style.color=core
 if(element.id==='ice')magic.querySelector('svg').innerHTML='<path d="M16 1 24 13 16 31 8 13ZM3 12 7 16 11 28 4 23ZM29 12 25 16 21 28 28 23Z"/>'
 if(element.id==='dark')magic.querySelector('svg').innerHTML='<path d="M16 2C5 11 7 24 23 19Q29 16 28 8C39 34 1 38 2 16Q3 6 16 2Z"/><circle cx="19" cy="11" r="5"/>'
 const fire=actions[0].querySelector('em'),strike=actions[1].querySelector('em')
 for(const btn of actions)btn.onclick=()=>{btn.blur();handle(btn.dataset.skill)}
 const text=(el,value)=>{if(el.textContent!==String(value))el.textContent=value}
 return {
   visible(on){overlay.classList.remove('flightPhoto');overlay.classList.toggle('ridingDragon',on);reticle.hidden=true},
   update(f,health,stamina){
     text(mode,f.mode);text(speed,Math.round(f.speed));text(alt,Math.round(f.alt))
     hp.style.transform='scaleX('+Math.max(0,health)+')'
     boost.style.transform='scaleX('+stamina/100+')'
     actions[0].disabled=f.fireCd>0
     actions[1].disabled=f.strikeCd>0||f.alt<4
     text(fire,f.fireCd>0?f.fireCd.toFixed(1):'')
     text(strike,f.strikeCd>0?f.strikeCd.toFixed(1):f.alt<4?'4m':'')
     text(hint,f.alt<=1?'Y  Dismount   ·   Space  Take off':f.exhausted?'Glide to recover':f.alt>=63?'Flight ceiling':'S  Brake   ·   L  '+attack+'   ·   F  Dive strike')
   },
   aim(q){
     reticle.hidden=!q||q.z>1||q.z< -1||Math.abs(q.x)>.96||Math.abs(q.y)>.92
     if(!reticle.hidden){reticle.style.left=(50+q.x*50)+'%';reticle.style.top=(50-q.y*50)+'%'}
   }
 }
}
