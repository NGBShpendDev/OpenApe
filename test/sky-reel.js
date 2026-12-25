import {writeFile} from 'node:fs/promises'
import {join} from 'node:path'

// Capture the game's canvas without the HTML HUD. The opening shot spans
// 24 world hours. The four village cuts use separate weather/time cues.
export async function skyReel(page,folder){
 await page.setViewport({width:1280,height:720})
 const result=await page.evaluate(async()=>{
   const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
   const canvas=document.querySelector('#view')
   const mimeType=['video/mp4;codecs=avc3.42002a','video/webm;codecs=vp9'].find(t=>MediaRecorder.isTypeSupported(t))
   await sleep(500)
   const stream=canvas.captureStream(30)
   const recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:9500000}),chunks=[]
   recorder.ondataavailable=e=>chunks.push(e.data)
   const done=new Promise(resolve=>recorder.onstop=resolve)
   const shot=async(ms,hours,end,...pose)=>{
     checkSky.go(hours*40,...pose)
     if(recorder.state==='inactive'){await sleep(460);recorder.start()}
     const start=performance.now()
     await new Promise(resolve=>{
       function roll(now){
         const u=Math.min(1,(now-start)/ms)
         checkSky.setTime((hours+(end-hours)*u)*40)
         if(u>=1)resolve()
         else requestAnimationFrame(roll)
       }
       requestAnimationFrame(roll)
     })
   }
   await shot(16000,16,40,0,9,0,.022)
   await shot(2700,16.4,21,-172,1,-Math.PI/2,.016)
   await shot(2700,18.6,21.99,172,0,Math.PI/2,.016)
   await shot(2700,16.9,19.95,0,172,Math.PI,.018)
   await shot(2700,16.9,19.95,0,-172,0,.02)
   recorder.stop();await done;stream.getTracks().forEach(t=>t.stop())
   const blob=new Blob(chunks,{type:mimeType})
   const video=document.createElement('video')
   video.muted=true
   const ready=new Promise((resolve,reject)=>{video.onloadeddata=resolve;video.onerror=()=>reject(Error('Recorded clip did not decode'))})
   video.src=URL.createObjectURL(blob);await ready
   const meta=[video.videoWidth,video.videoHeight,video.duration,blob.size,mimeType]
   const probe=document.createElement('canvas')
   probe.width=32;probe.height=18
   const context=probe.getContext('2d',{willReadFrequently:true})
   for(const t of [1,5,12,17,20,23,26]){
     await new Promise((done,fail)=>{
       video.onseeked=done;video.onerror=()=>fail(Error('Seek failed at '+t));video.currentTime=t
     })
     context.drawImage(video,0,0,32,18)
     const rgb=context.getImageData(0,0,32,18).data
     const luma=rgb.reduce((a,b,i)=>a+(i%4===3?0:b),0)/(32*18*3)
     if(luma<4)throw Error('Empty frame at '+t)
     meta.push(Math.round(luma))
   }
   URL.revokeObjectURL(video.src)
   const data=await new Promise(resolve=>{
     const reader=new FileReader()
     reader.onload=()=>resolve(reader.result.split(',')[1])
     reader.readAsDataURL(blob)
   })
   return {meta,data,ext:mimeType.includes('mp4')?'mp4':'webm'}
 })
 console.log('Sky capture',result.meta)
 await writeFile(join(folder,'mudtopia-skies.'+result.ext),Buffer.from(result.data,'base64'))
}
