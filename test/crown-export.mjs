// After test/crown-reel.mjs, run with Node on macOS. Cuts are direct AVC
// copies from the take, each beginning on an independently decodable frame.
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
if(!process.env.NODE_TEST_CONTEXT)exportCuts()

function exportCuts(){
 const folder=resolve(process.env.TAKES||'/private/tmp/mud-crown')
 const out=resolve('previews/crown')
 mkdirSync(out,{recursive:true})
 const meta=JSON.parse(read(join(folder,'edit.json')))
 const {fps,cuts}=meta
 assert.equal(fps,60)
 for(const [boss,phases] of [['root',2],['king',3]]){
   const log=JSON.parse(read(join(folder,boss+'.json')))
   assert.equal(new Set(log.map(row=>row[1])).size,phases)
   assert.ok(log[0][2]>0 && log.at(-1)[2]===0 && log.at(-1)[3]>0)
 }
 const frames=Buffer.concat(meta.order.map(n=>read(join(folder,n+'.h264'))))
 const offsets=[0]
 for(const n of meta.sizes)offsets.push(offsets.at(-1)+n)
 assert.equal(offsets.at(-1),frames.length)
 const fx=read(join(folder,'foley.pcm'))
 const samples=48000/fps
 assert.equal(fx.length,meta.sizes.length*samples*2)
 function mux(path,target,channels){
   execFileSync(process.execPath,['test/lantern-export.mjs'],{stdio:'inherit',env:{
     ...process.env,TAKES:path,REEL_OUT:target,REEL_CHANNELS:String(channels)
   }})
 }
 function select(id,target,list,score=false){
   const dir=join(folder,'edit-'+id)
   mkdirSync(dir,{recursive:true})
   const sizes=[],sync=[],parts=[],audio=[]
   for(const [name,start,count] of list){
     const lo=cuts[name][0]+start,hi=lo+count
     assert.ok(start>=0 && hi<=cuts[name][1] && meta.sync.includes(lo+1),name)
     for(const k of meta.sync)if(k>lo && k<=hi)sync.push(k-lo+sizes.length)
     sizes.push(...meta.sizes.slice(lo,hi))
     parts.push(frames.subarray(offsets[lo],offsets[hi]))
     const sound=Buffer.from(fx.subarray(lo*samples*2,hi*samples*2))
     if(score&&name==='rain'){
       for(let j=0;j<sound.length;j+=2)sound.writeInt16LE(Math.round(sound.readInt16LE(j)*.25),j)
     }
     // Smooth discontinuities between the separate sets.
     for(let i=0;i<1440;i++)for(const j of [i*2,sound.length-2-i*2]){
       sound.writeInt16LE(Math.round(sound.readInt16LE(j)*i/1440),j)
     }
     audio.push(sound)
   }
   const times=sizes.map((_,i)=>Math.round(i*1e6/fps))
   write(join(dir,'edit.json'),JSON.stringify({...meta,order:['cut'],sizes,times,sync,cuts:{cut:[0,sizes.length]}}))
   write(join(dir,'cut.h264'),Buffer.concat(parts))
   const bed=Buffer.concat(audio)
   if(score){
     const wav=read('production/crown/marsh.wav')
     assert.equal(wav.readUInt16LE(22),2)
     assert.equal(wav.readUInt32LE(24),48000)
     assert.equal(wav.readUInt16LE(34),16)
     const mix=Buffer.alloc(bed.length*2)
     assert.equal(wav.length,mix.length+44)
     for(let i=0;i<mix.length;i+=2){
       const music=wav.readInt16LE(i+44),live=bed.readInt16LE((i>>2)*2)
       const fade=Math.min(1,(mix.length-i)/24000)
       mix.writeInt16LE(Math.round(32767*fade*Math.tanh((music*1.28+live*.9)/32768)),i)
     }
     write(join(dir,'foley.pcm'),mix)
   }else write(join(dir,'foley.pcm'),bed)
   mux(dir,target,score?2:1)
 }
 mux(folder,join(out,'Mudtopia-Full-Hunt.mp4'),1)
 select('promo',join(out,'Mudtopia-The-Mudwater-Crown.mp4'),[
   ['spire',60,210],['face',30,150],['run',30,120],
   ['court',60,120],['rain',30,90],['winter',60,90],['grove',30,150],
   ['root',120,120],['root',510,120],['embers',60,120],
   ['king',300,90],['king',780,120],['king',1230,121],['coda',30,299]
 ],true)
 const clips=[]
 for(const [name,label] of Object.entries({spire:'Abbey',face:'Wizard',run:'Causeway',court:'Lanterns',rain:'Nightfall',grove:'Rootbound',winter:'Snow-Village',embers:'Vulkran'})){
   const target=join(folder,'Mudtopia-'+label+'.mp4')
   select(name,target,[[name,0,cuts[name][1]-cuts[name][0]]])
   clips.push(target)
 }
 execFileSync('/usr/bin/zip',['-0','-j',join(out,'Mudtopia-Cinematic-Clips.zip'),...clips])
}
