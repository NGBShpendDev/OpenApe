// Plays score.js on small synthesised instruments, and scatters the calls of
// each region. Both share the game's mute switch and hidden-tab suspension.
import {dialogueBus} from './foley.js'
import {bar,themeAt,themes,tension,tempo} from './score.js'

const hz=midi=>440*2**((midi-69)/12)
const {random,max,min}=Math
// The regional callers, with [seconds between calls, night only?].
export function callers(w,{night=0,rain=0,underground=false,water=false}={}){
  if(underground)return [['drip',3.2],['groan',17]]
  const [ash,frost,lumen,north]=w,out=[]
  const mire=max(0,1-ash-frost-lumen-north)
  if(mire>.4&&night>.45)out.push(['frog',2.1],['cricket',1.2])
  if(mire>.4&&night<.45&&rain<.5)out.push(['bird',4.2],['frog',11])
  if(ash>.4)out.push(['rumble',5.5],['spit',2.4])
  if(frost>.4)out.push(['gust',5],['crack',13])
  if(lumen>.4)out.push(['chime',2.6],['cricket',night>.45?1.4:5])
  if(north>.4)out.push(['groan',9],['gust',8])
  if(water)out.push(['lap',3.4])
  return out
}
export function createMusic(preferences){
  const settle=tension()
  let ac,out,wet,calls,noise,index=0,next=0,playing='mire',level=0,wanted='mire',danger=0,clock=0,night=0
  const due=new Map()
  function open(){
    const bus=dialogueBus()
    if(!bus||bus.ac.state!=='running')return false
    ac=bus.ac
    out=ac.createGain();out.gain.value=0;out.connect(bus.master)
    calls=ac.createGain();calls.gain.value=0;calls.connect(bus.master)
    // Two crossed echoes stand in for a hall at a fraction of the cost.
    wet=ac.createGain();wet.gain.value=.3
    const tone=ac.createBiquadFilter();tone.type='lowpass';tone.frequency.value=2100
    const left=ac.createDelay(1),right=ac.createDelay(1),back=ac.createGain()
    left.delayTime.value=.29;right.delayTime.value=.43;back.gain.value=.42
    wet.connect(tone).connect(left).connect(right).connect(back).connect(tone)
    left.connect(out);right.connect(out)
    noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate)
    const data=noise.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=random()*2-1
    next=ac.currentTime+.4
    return true
  }
  function env(t,peak,attack,hold,release,to,send=0){
    const g=ac.createGain()
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(peak,t+attack)
    g.gain.setValueAtTime(peak,t+max(attack,hold));g.gain.exponentialRampToValueAtTime(.0001,t+max(attack,hold)+release)
    g.connect(to)
    if(send){const s=ac.createGain();s.gain.value=send;g.connect(s).connect(wet)}
    return [g,t+max(attack,hold)+release+.02]
  }
  function osc(type,f,t,end,to,detune=0){
    const o=ac.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);o.detune.value=detune
    o.connect(to);o.start(t);o.stop(end);return o
  }
  function hiss(t,end,to,type,f,q=.7){
    const s=ac.createBufferSource(),b=ac.createBiquadFilter()
    s.buffer=noise;s.loop=true;b.type=type;b.frequency.setValueAtTime(f,t);b.Q.value=q
    s.connect(b).connect(to);s.start(t,random()*.8);s.stop(end);return b.frequency
  }
  const play={
    pad(f,t,d,v){
      const [g,end]=env(t,.15*v,.7,d*.8,1.3,out,.5),low=ac.createBiquadFilter()
      low.type='lowpass';low.frequency.value=min(1500,f*3);low.connect(g)
      osc('sawtooth',f,t,end,low,-6);osc('sawtooth',f,t,end,low,7)
    },
    bass(f,t,d,v){const [g,end]=env(t,.34*v,.02,d*.6,.35,out);osc('triangle',f,t,end,g);osc('sine',f*2,t,end,g)},
    pluck(f,t,d,v){
      const [g,end]=env(t,.4*v,.004,.01,.5+d*.35,out,.55);osc('triangle',f,t,end,g)
      const [h,stop]=env(t,.12*v,.002,.006,.16,out);osc('sine',f*3.01,t,stop,h)
    },
    glass(f,t,d,v){
      const [g,end]=env(t,.26*v,.012,.05,1+d*.6,out,.8);osc('sine',f,t,end,g)
      const [h,stop]=env(t,.09*v,.003,.02,.8,out,.4);osc('sine',f*2.76,t,stop,h)
    },
    flute(f,t,d,v){
      const [g,end]=env(t,.28*v,.07,d*.8,.22,out,.5),o=osc('triangle',f,t,end,g),wob=ac.createGain()
      wob.gain.value=f*.007;osc('sine',5.1,t+.18,end,wob);wob.connect(o.frequency)
    },
    horn(f,t,d,v){
      const [g,end]=env(t,.24*v,.09,d*.8,.3,out,.45),low=ac.createBiquadFilter()
      low.type='lowpass';low.frequency.setValueAtTime(f*1.4,t);low.frequency.linearRampToValueAtTime(f*4.2,t+.18);low.connect(g)
      osc('sawtooth',f/2,t,end,low);osc('sawtooth',f/2,t,end,low,8)
    },
    choir(f,t,d,v){
      const [g,end]=env(t,.4*v,.24,d*.8,.8,out,.7)
      for(const [hz,q] of [[620,6],[1080,8]]){
        const form=ac.createBiquadFilter();form.type='bandpass';form.frequency.value=hz;form.Q.value=q;form.connect(g)
        osc('sawtooth',f/2,t,end,form,-7);osc('sawtooth',f/2,t,end,form,6)
      }
    },
    pulse(f,t,d,v){
      const [g,end]=env(t,.24*v,.006,.05,.14,out),low=ac.createBiquadFilter()
      low.type='lowpass';low.frequency.value=f*3.2;low.connect(g);osc('sawtooth',f,t,end,low)
    },
    drum(f,t,d,v){
      const [g,end]=env(t,.85*v,.004,.02,.34,out,.12),o=osc('sine',f*2.6,t,end,g)
      o.frequency.exponentialRampToValueAtTime(f,t+.09)
      const [h,stop]=env(t,.16*v,.001,.004,.05,out);hiss(t,stop,h,'lowpass',900)
    },
    snap(f,t,d,v){const [g,end]=env(t,.26*v,.001,.01,.12,out,.2);hiss(t,end,g,'bandpass',1900,.8)}
  }
  function place(){const s=ac.createStereoPanner?.()||ac.createGain();if(s.pan)s.pan.value=random()*1.7-.85;s.connect(calls);return s}
  const call={
    frog(t,to){const f=150+random()*90;for(let i=0;i<2+random()*2;i++){const [g,end]=env(t+i*.21,.13,.012,.07,.06,to),o=osc('sawtooth',f,t+i*.21,end,g);o.frequency.linearRampToValueAtTime(f*1.35,t+i*.21+.09)}},
    cricket(t,to){const f=4100+random()*700;for(let i=0;i<4+random()*4;i++){const [g,end]=env(t+i*.062,.022,.006,.014,.018,to);osc('sine',f,t+i*.062,end,g)}},
    bird(t,to){const f=1700+random()*1500;let at=t;for(let i=0;i<2+random()*4;i++){const [g,end]=env(at,.045,.012,.05,.06,to),o=osc('sine',f*(1+.24*random()),at,end,g);o.frequency.exponentialRampToValueAtTime(f*(.8+.6*random()),at+.09);at+=.11+random()*.09}},
    rumble(t,to){const [g,end]=env(t,.5,.8,1.4,2.2,to);hiss(t,end,g,'lowpass',90)},
    spit(t,to){const [g,end]=env(t,.16,.01,.05,.28,to);hiss(t,end,g,'bandpass',500+random()*900,1.4).exponentialRampToValueAtTime(260,t+.3)},
    gust(t,to){const [g,end]=env(t,.15,1.3,1.9,2,to);hiss(t,end,g,'bandpass',420,2.4).linearRampToValueAtTime(800+random()*400,t+2)},
    crack(t,to){const [g,end]=env(t,.2,.002,.01,.5,to);osc('sine',900,t,end,g).frequency.exponentialRampToValueAtTime(170,t+.2);hiss(t,t+.05,g,'highpass',2600)},
    chime(t,to){const f=[1047,1175,1397,1568,2093][random()*5|0],[g,end]=env(t,.05,.004,.02,1.9,to);osc('sine',f,t,end,g);osc('sine',f*2.4,t,end,g,5)},
    groan(t,to){const [g,end]=env(t,.12,1,1.5,2.2,to);osc('triangle',62+random()*16,t,end,g).frequency.linearRampToValueAtTime(48,t+3)},
    drip(t,to){const f=900+random()*800,[g,end]=env(t,.09,.002,.008,.12,to);osc('sine',f,t,end,g).frequency.exponentialRampToValueAtTime(f*1.9,t+.06)},
    lap(t,to){const [g,end]=env(t,.1,.5,.8,1.1,to);hiss(t,end,g,'lowpass',520)}
  }
  // Called once a frame. The bar ahead is written about a quarter second early,
  // so slow frames never leave a gap. A paused game fades out by itself.
  function update(dt,scene){
    danger=settle(scene.danger,dt);night=scene.night;clock+=dt
    wanted=themeAt(scene.w,scene)
    if(!ac&&!open())return
    if(ac.state!=='running')return
    const now=ac.currentTime
    const volume=preferences.music===false?0:(preferences.musicVolume??70)/70
    for(const [node,value] of [[out,.62*volume*(scene.talking?.35:1)],[calls,preferences.ambience===false?0:scene.danger?.45:.9]]){
      node.gain.cancelScheduledValues(now)
      node.gain.setTargetAtTime(value,now,.4);node.gain.setTargetAtTime(0,now+.6,.5)
    }
    if(volume&&now>next-.25){
      if(now>next+.5)next=now+.08
      // A new place or a fight starts its tune at the top.
      if(wanted!==playing||danger>level){playing=wanted;index=0}
      level=danger
      const beat=60/tempo(themes[playing],level)
      for(const n of bar(playing,index,level,night))play[n.voice](hz(n.midi),next+n.at*beat,n.length*beat,n.gain)
      index++;next+=4*beat
    }
    if(preferences.ambience!==false)for(const [name,every] of callers(scene.w,scene)){
      if(!due.has(name))due.set(name,clock+random()*every)
      if(clock<due.get(name))continue
      due.set(name,clock+every*(.5+random()))
      call[name](now+.02,place())
    }
  }
  return {update,get state(){return {playing,level,index,open:!!ac}}}
}
