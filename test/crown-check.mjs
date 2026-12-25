// Check the actual exports in Chrome, including seeks across the splice points.
// Use an in-memory URL since serve.js serves whole files without byte ranges.
import assert from 'node:assert/strict'
if(!process.env.NODE_TEST_CONTEXT)await checkMovies()

async function checkMovies(){
 const {default:puppeteer}=await import(process.env.PUPPETEER_CORE||'puppeteer-core')
 const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--no-first-run','--no-default-browser-check']})
 try{
   for(const [film,channels,points] of [
     ['Full-Hunt',1,[.14,6,11,14,19,22,25,30,35,39,41,44.4,52,58.7,67.5,69.3,73,75]],
     ['The-Mudwater-Crown',2,[.1,3.51,6,8.1,10.1,11.6,13.1,15.55,17.65,19.6,21.58,23.2,25.05,27.1,30,31.95]]
   ]){
     const page=await browser.newPage()
     await page.goto((process.env.GAME_URL||'http://127.0.0.1:4173')+'/previews/crown/Mudtopia-'+film+'.mp4',{waitUntil:'domcontentloaded'})
     await page.waitForFunction(()=>document.querySelector('video')?.readyState>=2)
     const result=await page.evaluate(async points=>{
       const video=document.querySelector('video')
       video.pause()
       const buffer=await fetch(video.src||location.href).then(r=>r.arrayBuffer())
       video.src=URL.createObjectURL(new Blob([buffer],{type:'video/mp4'}))
       await new Promise((r,j)=>{video.onloadeddata=r;video.onerror=j})
       for(const pos of points){
         const ready=new Promise((r,j)=>{video.onseeked=r;video.onerror=()=>j(Error('seek '+pos+' '+video.error?.message))})
         video.currentTime=pos
         await ready
         if(Math.abs(video.currentTime-pos)>.02)throw Error('seek '+pos+' failed')
       }
       const audio=await new OfflineAudioContext(2,48000,48000).decodeAudioData(buffer)
       const samples=audio.getChannelData(0)
       const rms=Math.sqrt(samples.reduce((s,n)=>s+n*n,0)/samples.length)
       return {channels:audio.numberOfChannels,width:video.videoWidth,height:video.videoHeight,duration:video.duration,audio:audio.duration,rms,seeks:points.length}
     },points)
     console.log(film,result)
     assert.equal(result.channels,channels)
     assert.equal(result.width,1920)
     assert.equal(result.height,1080)
     assert.ok(result.rms>.001 && Math.abs(result.audio-result.duration)<.14)
     await page.close()
   }
 }finally{await browser.close()}
}
