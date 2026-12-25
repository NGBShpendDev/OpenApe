// The same map is used by rendering, movement and the minimap. A module
// worker transfers ownership once, without copying the three large buffers.
import {generateGrid} from './terrain-grid.js'
async function prepare(){
 if(typeof Worker==='undefined')return generateGrid()
 let worker
 try{
   worker=new Worker(new URL('./terrain-worker.js',import.meta.url),{type:'module'})
   return await new Promise((resolve,reject)=>{
     worker.onmessage=e=>resolve(e.data)
     worker.onerror=e=>{e.preventDefault();reject(e)}
     worker.onmessageerror=reject
   })
 }catch{
   // Local viewers may prohibit module workers.
   return generateGrid()
 }finally{worker?.terminate()}
}
export const grid=await prepare()
