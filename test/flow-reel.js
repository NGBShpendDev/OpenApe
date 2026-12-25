import {writeFile} from 'node:fs/promises'
import {join} from 'node:path'

export async function flowReel(page,folder){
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

   const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}))
   const tap=code=>{key(code,true);key(code,false)}
   const approach=async (hours,z,pitch,fast=false)=>{
     checkFlow.go(hours*40,0,z,Math.PI,pitch)
     if(recorder.state==='inactive'){await sleep(520);recorder.start()}
     key('KeyW',true)
     if(fast)key('ShiftLeft',true)
     while(checkFlow.pose().z<174)await new Promise(requestAnimationFrame)
     key('KeyW',false);key('ShiftLeft',false)
     await sleep(420)
   }
   await approach(16.9,155,.026)
   await approach(20.5,155,-.025,true)
   checkFlow.stage(15)
   await sleep(800)
   key('KeyC',true)
   await sleep(820)
   key('Digit1',true)
   await sleep(1230)
   key('Digit1',false);key('KeyC',false)
   key('KeyA',true);tap('KeyF')
   await sleep(540);key('KeyA',false)
   await sleep(440)
   checkFlow.engage()
   key('KeyC',true)
   await sleep(390);tap('Digit2');await sleep(1000)
   key('KeyC',false)
   key('KeyW',true);key('ShiftLeft',true)
   await sleep(480);key('KeyW',false);key('ShiftLeft',false)
   tap('Digit5')
   await sleep(1660)
   recorder.stop();await done;stream.getTracks().forEach(t=>t.stop())
   const blob=new Blob(chunks,{type:mimeType})
   const video=document.createElement('video')
   video.muted=true
   const ready=new Promise((resolve,reject)=>{video.onloadeddata=resolve;video.onerror=()=>reject(Error('Recorded clip did not decode'))})
   video.src=URL.createObjectURL(blob);await ready
   if(video.duration<12)throw new Error("Short recording "+video.duration+"s")
   const meta=[video.videoWidth,video.videoHeight,video.duration,blob.size,mimeType]
   const probe=document.createElement('canvas')
   probe.width=32;probe.height=18
   const context=probe.getContext('2d',{willReadFrequently:true})
   for(const t of [1,4,7,10,12]){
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
 console.log('Movement capture',result.meta)
 await writeFile(join(folder,'mudtopia-flow.'+result.ext),Buffer.from(result.data,'base64'))
}
