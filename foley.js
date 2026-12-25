// Effects and cinematic dialogue. Begin on a user gesture and suspend in hidden tabs.
let ac,master,noise
let enabled=true
try{enabled=localStorage.getItem('openape.sound')!=='off'}catch{}
const level=()=>master?.gain.setTargetAtTime(enabled?.31:0,ac.currentTime,.035)
function wake(){
 if(!window.AudioContext)return
 if(ac){if(ac.state==='suspended')ac.resume();return}
 ac=new AudioContext()
 prepareCry()
 master=ac.createGain();master.gain.value=enabled?.31:0;master.connect(ac.destination)
 noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate)
 const data=noise.getChannelData(0)
 for(let j=0;j<data.length;j++)data[j]=Math.random()*2-1
 for(const [freq,amp] of [[190,.055],[2700,.005]]){
  const n=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain()
  n.buffer=noise;n.loop=true;f.type='lowpass';f.frequency.value=freq;g.gain.value=amp
  n.connect(f).connect(g).connect(master);n.start()
 }
}
for(const type of ['pointerdown','keydown'])window.addEventListener(type,wake,{once:true})
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()})
export function toggleAudio(){
 enabled=!enabled;level()
 try{localStorage.setItem('openape.sound',enabled?'on':'off')}catch{}
 return enabled
}
function voice(freq,end,duration,amount,grain=false,delay=0){
 if(!ac||!enabled||ac.state!=='running')return
 const t=ac.currentTime+delay,env=ac.createGain()
 env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(amount,t+.012)
 env.gain.exponentialRampToValueAtTime(.0001,t+duration);env.connect(master)
 const src=grain?ac.createBufferSource():ac.createOscillator()
 const filter=grain?ac.createBiquadFilter():src
 if(grain){src.buffer=noise;filter.type='bandpass';src.connect(filter)}
 filter.frequency.setValueAtTime(freq,t);filter.frequency.exponentialRampToValueAtTime(end,t+duration*.8)
 filter.connect(env);src.start(t);src.stop(t+duration+.02)
}
// Short gestures for the staff, then a separate transient at contact.
const castSounds=[
 ()=>{voice(220,1450,.18,.14);voice(970,6700,.22,.19,true)},
 ()=>{voice(145,62,.29,.24);voice(260,3100,.41,.48,true)},
 ()=>{voice(730,118,.46,.13);voice(3100,260,.58,.21,true)},
 ()=>{voice(1150,2900,.23,.058);voice(2200,7300,.27,.28,true)},
 ()=>{voice(100,620,.26,.17);voice(240,6300,.33,.35,true)}
]
const contacts=[
 ()=>{voice(240,63,.16,.22);voice(7600,860,.18,.38,true)},
 ()=>{voice(136,31,.59,.41);voice(2450,70,.72,.68,true);voice(690,119,.48,.3,true,.09)},
 ()=>{voice(102,760,.54,.18);voice(330,3700,.49,.28,true)},
 ()=>{voice(190,50,.29,.24);voice(8200,720,.35,.52,true)
   for(let j=0;j<5;j++)voice(1290+Math.random()*2400,680,.19,.04,false,.034*j)},
 ()=>{voice(4900,155,.24,.6,true);voice(112,26,.8,.43);voice(470,61,1.06,.55,true,.054)}
]
export function sound(event,spell){
 if(event==='ferry'){
   const gain=spell??1
   for(const delay of [0,.22,.61]){
     const decay=delay>.5?1.9:.19
     voice(1540,870,.07,.24*gain,true,delay)
     for(const [hz,level] of [[416,.17],[911,.086],[1682,.042]])voice(hz,hz*.997,decay,level*gain,false,delay)
   }
 }
 if(event==='relic'){
   voice(2800,8600,.44,.18,true)
   voice(760,764,.82,.09)
   voice(2210,2180,1.16,.047,false,.07)
   voice(4380,4360,.63,.032,false,.12)
 }
 if(event==='promotion'){
   voice(2400,6600,.46,.12,true)
   voice(560,1230,.54,.094)
   voice(2780,2786,1.05,.042,false,.12)
 }
 if(event==='cast')castSounds[spell??0]()
 if(event==='impact'){
   if(contacts[spell])contacts[spell]()
   else{voice(152,32,.38,.35);voice(2000,95,.38,.46,true)}
 }
 if(event==='gate'){
   if(slab&&enabled&&ac?.state==='running'){
     const source=ac.createBufferSource(),amp=ac.createGain()
     source.buffer=slab;source.playbackRate.value=.86;source.connect(amp);amp.gain.value=1.28
     amp.connect(master);source.start()
   }
   voice(132,34,2.5,.72,true);voice(74,29,2.4,.12)
   for(let j=0;j<7;j++)voice(780,131,.29,.12,true,j*.26)
 }
 if(event==='hatch'){voice(2200,240,.18,.38,true);voice(5300,630,.24,.19,true,.08)}
 if(event==='hatch'||event==='chirp'){voice(460,1060,.15,.095,false,.11);voice(930,570,.22,.081,false,.21)}
 if(event==='breath'){voice(175,48,.68,.32);voice(4200,138,.81,.62,true,.12)}
 if(event==='roll')voice(840,225,.45,.21,true)
 if(event==='take'){voice(385,1650,.2,.066);voice(2300,4600,.3,.042,true)}
 if(event==='splash')voice(680,3600,.38,.13,true)
 if(event==='step'){voice(125+Math.random()*22,42,.105,.14);voice(650,175,.16,.12,true)}
}
export const audioEnabled=()=>enabled

// Dialogue shares the user-activated context, mute setting and tab suspension.
export function dialogueBus(){
 wake()
 return ac&&{ac,master}
}

// Short transients give each discipline a distinct attack and decay.
export function techniqueSound(id,phase,i=0){
 const [body,air]=({staff:[126,930],elements:[88,2300],warden:[416,3400],sky:[270,1450],magic:[610,4400]})[id]
 if(phase==='rise'||phase==='swing'){
   const d=phase==='rise'?.82:.29
   voice(air*.25,air*1.7,d,.38,true)
   voice(body*.53,body*(1+i*.14),d,.105)
   if(i===5)voice(52,108,.97,.17,false,.08)
   return
 }
 const heavy=phase==='crash'
 voice(heavy?146:body,heavy?28:58,heavy?.73:.23,heavy?.47:.26)
 voice(air*1.8,170,heavy?.62:.19,.5,true)
 if(id==='warden'||id==='magic'||phase==='block'){
   voice(body*2.43,body*2.35,.82,.11,false,.012)
   voice(body*3.82,body*3.67,.53,.055,false,.036)
 }else if(id==='staff')voice(940,265,.095,.21,false,.015)
 else voice(air*.3,air,.42,.26,true,.046)
 if(heavy)voice(320,60,.92,.52,true,.11)
}

// A short contact transient under the individual weapon and spell sounds.
export function impactSound(weight,breakthrough){
 voice(185+110*weight,50-weight*17,.11+.16*weight,.14+.17*weight)
 voice(3750,520,.084+.066*weight,.16+.24*weight,true)
 if(breakthrough)voice(920,112,.34,.31,true,.035)
}

// Wind is a single filtered noise bed routed through the game's mute bus.
// A brief release after the last frame also silences it when a menu pauses play.
let wind
export function flightSound(speed,lift,thump){
 if(!ac||ac.state!=='running')return
 if(!wind){
   if(!lift)return
   const src=ac.createBufferSource(),gain=ac.createGain(),filter=ac.createBiquadFilter()
   src.buffer=noise;src.loop=true;filter.type='bandpass';filter.Q.value=.46;gain.gain.value=0
   src.connect(filter);filter.connect(gain);gain.connect(master);src.start()
   wind={gain:gain.gain,freq:filter.frequency}
 }
 const now=ac.currentTime,r=Math.min(speed/40,1)
 wind.freq.setTargetAtTime(260+1200*r,now,.17)
 wind.gain.cancelScheduledValues(now)
 wind.gain.setTargetAtTime(lift*(.017+.25*r*r),now,.1)
 wind.gain.setTargetAtTime(0,now+.14,.09)
 if(thump){
   voice(590,87,.63,.36,true)
   voice(98,37,.37,.095)
 }
}

// Two layers of filtered ambience share the existing effects bus. The
// scheduled release silences both layers when simulation ticks stop.
let shower,lastFlash=false
export function weatherSound(front){
 const {rain,wind,flash}=front
 if(!ac||ac.state!=='running')return
 if(!shower){
   if(rain<.01&&wind<.3)return
   shower=[3400,330].map(hz=>{
     const src=ac.createBufferSource(),filter=ac.createBiquadFilter(),out=ac.createGain()
     src.buffer=noise;src.loop=true;filter.type='bandpass'
     filter.frequency.value=hz;filter.Q.value=.62;out.gain.value=0
     src.connect(filter).connect(out).connect(master);src.start(0,Math.random()*2)
     return out.gain
   })
 }
 const t=ac.currentTime
 for(const [i,gain] of shower.entries()){
   gain.cancelScheduledValues(t)
   gain.setTargetAtTime(i?.153*wind*wind:.092*rain,t,.13)
   gain.setTargetAtTime(0,t+.24,.11)
 }
 // Use an immediate short rumble followed by its lower, distant tail.
 if(flash>.43&&!lastFlash){
   voice(168,43,2.25,1.32,true,.18)
   voice(98,31,2.7,.84,true,.32)
 }
 lastFlash=flash>.43
}

// Decode only after the first gesture. Keep the creature on the user's
// existing master bus so mute, volume and hidden-tab behaviour stay intact.
let cry,lastCry=-20,slab,loadingGate
export function prepareGate(){
 if(!ac||slab||loadingGate||!enabled)return
 loadingGate=import('./art/pilgrimage/slab.js').then(({default:data})=>
   ac.decodeAudioData(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer)
 ).then(buffer=>slab=buffer).catch(()=>{loadingGate=null})
}
function prepareCry(){
 import('./art/fieldcraft/warcry.js').then(({default:data})=>{
   const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
   return ac.decodeAudioData(bytes.buffer)
 }).then(buffer=>cry=buffer).catch(()=>{})
}
export function fieldSound(kind,pan=0,pitch=1){
 if(!ac||!enabled||ac.state!=='running')return
 if(kind==='roar'){
  if(ac.currentTime-lastCry<4)return
  lastCry=ac.currentTime
  if(!cry){voice(175,41,.83,.5,true);return}
  const source=ac.createBufferSource(),gain=ac.createGain(),pos=ac.createStereoPanner()
  source.buffer=cry;source.playbackRate.value=pitch
  gain.gain.value=.81;pos.pan.value=Math.max(-1,Math.min(1,pan))
  source.connect(gain).connect(pos).connect(master);source.start()
 }else if(kind==='fracture'){
  voice(4900,320,.36,.34,true);voice(241,44,.31,.28);voice(870,170,.27,.16,true,.085)
 }else if(kind==='link'){
  voice(190,1600,.31,.16,true);voice(1600,520,.3,.085,false,.11)
 }else if(kind==='alarm'){
  voice(620,1010,.18,.054);voice(860,410,.17,.046,false,.1)
 }
}
