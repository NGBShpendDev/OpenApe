import test from 'node:test'
import assert from 'node:assert/strict'
import {createPacer,touchText,shrink} from '../device.js'

const run=(pacer,ms,seconds,start=0)=>{
 let now=start
 for(;now<start+seconds*1000;now+=ms)pacer.tick(now)
 return now
}
test('resolution falls on slow frames and recovers on fast ones',()=>{
 const pacer=createPacer()
 let now=run(pacer,16.7,20)
 assert.equal(pacer.scale,1)
 now=run(pacer,36,30,now)
 assert.ok(pacer.scale>=.58&&pacer.scale<.7)
 const low=pacer.scale
 now=run(pacer,16.7,60,now)
 assert.ok(pacer.scale>low&&pacer.scale<=1)
})
test('menus and app switches do not count as slow frames',()=>{
 const pacer=createPacer()
 for(let now=0;now<60000;now+=400)pacer.tick(now)
 assert.equal(pacer.scale,1)
})
test('a sharper setting that stutters is not tried again',()=>{
 const pacer=createPacer(),seen=[]
 let now=run(pacer,28,3)
 for(let i=0;i<8;i++){now=run(pacer,pacer.scale>.95?28:16.7,13,now);seen.push(pacer.scale)}
 assert.ok(Math.max(...seen.slice(-3))<.95,seen.join())
})
test('desktop keeps its keyboard hints and full-size textures',async()=>{
 assert.equal(touchText('Tap E in gold'),'Tap E in gold')
 const image={width:2048,height:2048}
 assert.equal(await shrink(image,512),image)
})
