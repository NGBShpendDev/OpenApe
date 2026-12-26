import test from 'node:test'
import assert from 'node:assert/strict'
import {edge,n} from '../terrain-grid.js'

test('Terrain fallback preserves the village road, spawn and four arenas when module workers are blocked',async t=>{
  const saved=globalThis.Worker
  t.after(()=>{
    if(saved===undefined)delete globalThis.Worker
    else globalThis.Worker=saved
  })
  let attempted=false
  globalThis.Worker=class {
    constructor(){
      attempted=true
      throw new Error('Module workers disabled')
    }
  }
  const grid=await (await import('../terrain-ready.js?fallback')).terrainReady()
  assert.ok(attempted)
  const {field,paths,sectors}=grid
  assert.equal(field.length,n*n)
  assert.equal(paths.length,n*n)
  assert.equal(sectors.length,4*n*n)
  const cell=(x,z)=>(edge+z)*n+x+edge
  assert.equal(paths[cell(0,12)],1)
  assert.equal(paths[cell(0,180)],1)
  assert.equal(field[cell(0,180)],Math.fround(1.6))
  const arenas=[[-270,0,6.2],[270,0,4.1],[0,270,2.1],[0,-300,7.6]]
  for(const [i,[x,z,h]] of arenas.entries()){
    const k=cell(x,z)
    assert.equal(field[k],Math.fround(h))
    assert.equal(sectors[4*k+i],255)
  }
})
