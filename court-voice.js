import {dialogueBus} from './foley.js'
import {cues} from './court-cues.js'
import {articulate,smooth} from './court-face.js'

export function dialogue(){
 const cache=new Map()
 let token=0,source,volume,ac,started,duration,phones,waiting=false,failed=false,pcm
 function buffer(key){
  if(!cache.has(key)){
   if(cache.size>=7)cache.delete(cache.keys().next().value)
   cache.set(key,fetch('art/court/'+key+'.mp3').then(r=>{
    if(!r.ok)throw Error('Missing speech '+key)
    return r.arrayBuffer()
   }).then(data=>ac.decodeAudioData(data)).catch(()=>{cache.delete(key);return null}))
  }
  return cache.get(key)
 }
 function stop(){
  token++;waiting=false
  if(source){
   const now=ac.currentTime
   volume.gain.setTargetAtTime(0,now,.004)
   source.stop(now+.02)
   source=null
  }
  pcm=null
 }
 async function play(line,following){
  stop()
  if(!line.cue){
   // Approximate vowels and closed lips, leaving a rest at punctuation.
   const vowels={a:'AE',e:'EH',i:'IH',o:'OW',u:'UW',p:'P',m:'M',b:'B'}
   phones=[];failed=false
   let tick=14
   for(const letter of line.text.toLowerCase()){
     if(vowels[letter])phones.push([tick,9,vowels[letter]])
     tick+=/[.!?,]/.test(letter)?19:4
   }
   duration=tick/100
   return
  }
  const current=token,bus=dialogueBus(),cue=cues[line.cue]
  phones=cue?.phones||[]
  const last=phones.at(-1)
  duration=last?(last[0]+last[1])*.01:3
  failed=!bus||cue?.text!==line.text
  if(failed)return
  ac=bus.ac;waiting=true
  const clip=await buffer(line.cue)
  if(current!==token)return
  waiting=false
  if(!clip){failed=true;return}
  duration=clip.duration;pcm=clip.getChannelData(0)
  source=ac.createBufferSource();volume=ac.createGain()
  source.buffer=clip;volume.gain.value=1.86
  source.connect(volume);volume.connect(bus.master)
  started=ac.currentTime+.035;source.start(started)
  if(following?.cue)buffer(following.cue)
 }
 function sample(age){
  const t=source?Math.max(0,ac.currentTime-started):waiting?0:age
  // Gate the forced alignment against 36 ms of the decoded clip. A pause
  // inside a word must still close the mouth, even on a slow rendering frame.
  let level=1
  if(pcm){
   const rate=source.buffer.sampleRate,start=Math.floor(t*rate),end=Math.min(pcm.length,start+Math.ceil(.036*rate))
   let energy=0
   for(let i=start;i<end;i+=4)energy+=pcm[i]**2
   const rms=Math.sqrt(energy/Math.max(1,(end-start)/4))
   level=smooth(rms/.016)*(.68+.32*smooth(rms/.112))
  }
  return {t,duration,level,progress:Math.min(1,t/duration),mouth:articulate(phones,t,level)}
 }
 return {play,stop,sample,get failed(){return failed}}
}
