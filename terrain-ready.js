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
// Safari can evaluate importers before a top-level await settles, which left
// world.js reading an uninitialized map. Export a promise and wait for it
// before importing the game. Direct importers build the same map themselves.
export let grid
let pending
export function terrainReady(){
 return pending??=prepare().then(value=>grid=value)
}
