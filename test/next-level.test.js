import test from 'node:test'
import assert from 'node:assert/strict'
globalThis.document??={addEventListener(){},getElementById:()=>null,body:{classList:{toggle(){}}},querySelector:()=>null}
globalThis.matchMedia??=()=>({matches:false});globalThis.location??={href:'http://x/',search:''}
globalThis.window??=globalThis;globalThis.addEventListener??=()=>{};globalThis.localStorage??={getItem:()=>null,setItem(){}}
const {registerHooks}=await import('node:module')
registerHooks({resolve:(id,ctx,next)=>next(id==='three'?new URL('../vendor/three.module.js',import.meta.url).href:id,ctx)})
const {encode,decode,checksum}=await import('../save-transfer.js')
const {feats,claim,ledger,masteryOf,titleOf}=await import('../feats.js')
const old=()=>({seals:3,house:0,tamed:[2],logs:0,pearls:0,kills:12,bosses:1,gold:5,skills:{magic:{xp:10}},chronicle:{defeats:{'Mire Widow':20}}})
test('A journey survives the trip and damaged codes are refused',async()=>{
  const save=old(),code=await encode(save)
  assert.deepEqual(await decode('  '+code.slice(0,40)+'\n'+code.slice(40)),save)
  await assert.rejects(decode(code.slice(0,-6)),/missing or changed/)
  await assert.rejects(decode('hello'),/not a Mudtopia/)
  const raw=t=>{const b=new TextEncoder().encode(t);return 'MUD1.r.'+checksum(b)+'.'+Buffer.from(b).toString('base64url')}
  await assert.rejects(decode(raw('[]')),/not a Mudtopia/)
  await assert.rejects(decode(raw('{"seals":1}')),/not a Mudtopia/)
  const bad=await decode(raw('{"seals":0,"kills":0,"bosses":0,"tamed":[],"__proto__":{"x":1},"name":"<img onerror=1>","a<b":1}'))
  assert.equal(bad.x,undefined);assert.equal(bad.name,'img onerror=1');assert.ok('ab' in bad)
})
test('An expanding code stops at the size limit',async()=>{
  const big=await encode({pad:'a'.repeat(5_000_000)})
  assert.ok(big.length<20000);await assert.rejects(decode(big),/too large/)
})
test('Feats credit earlier progress once and survive damaged records',()=>{
  const save=old(),first=claim(save)
  assert.ok(first.some(f=>f.id==='first'));assert.equal(save.gold,5+first.reduce((n,f)=>n+f.prize,0))
  assert.equal(claim(save).length,0)
  save.feats.title='first';assert.equal(titleOf(save),'the Muddy')
  save.feats={done:'x',title:'crown'};assert.deepEqual(ledger(save),{done:[],title:null})
  for(const f of feats)assert.ok(f.value({})<f.goal,f.id)
  assert.equal(new Set(feats.map(f=>f.id)).size,feats.length)
})
test('Mastery grows with defeats and never exceeds its cap',()=>{
  const save=old(),widow={name:'Mire Widow',id:'spider',seal:0,boss:0}
  assert.equal(masteryOf(save,widow).name,'Hunter')
  assert.equal(masteryOf(save,{name:'Vulkran',id:'pyreking',boss:1,seal:0}).rank,1)
  save.chronicle.defeats['Mire Widow']=9999;assert.equal(masteryOf(save,widow).bonus,.1)
  assert.equal(masteryOf({},widow).rank,0)
})
const {courses,passes,medalOf,parOf,recordRace,ghostAt,cleanPath}=await import('../sky-races.js')
test('Hoops count only when crossed forwards inside the rim',()=>{
  const h={x:0,y:10,z:0,nx:0,nz:1}
  assert.ok(passes({x:1,y:10,z:-1},{x:1,y:11,z:1},h))
  assert.ok(!passes({x:1,y:10,z:1},{x:1,y:10,z:-1},h));assert.ok(!passes({x:9,y:10,z:-1},{x:9,y:10,z:1},h))
})
test('Race records keep the best time and pay each medal once',()=>{
  const save={},c=courses[0],[bronze,,gold]=parOf(c),path=[0,0,0,10,0,10]
  assert.equal(recordRace(save,c,bronze,path).prize,20)
  assert.equal(recordRace(save,c,gold,path).prize,95)
  const slow=recordRace(save,c,bronze*3,path);assert.deepEqual(slow,{best:false,medal:0,prize:0});assert.equal(save.sky.mire.ms,gold)
  assert.equal(medalOf(c,gold+1),2);assert.equal(cleanPath([1,2,'x']),null);assert.equal(cleanPath(null),null)
  assert.equal(ghostAt(path,.125).x,.5);assert.ok(ghostAt(path,9).done)
})
const {waveOf,offerOf,boons,recordRun,prizeOf}=await import('../endless.js')
test('Waves grow, champions come every fifth, and records stay valid',()=>{
  for(let n=1;n<60;n++){
    const w=waveOf(n);assert.ok(w.foes.length>=2&&w.foes.length<=13&&w.together<=5&&w.power<=1.9&&w.tempo<=1.3)
    assert.equal(!!w.champion,n%5===0)
  }
  assert.ok(waveOf(9).hp>waveOf(2).hp)
  assert.equal(offerOf({}).length,3);assert.deepEqual(offerOf(Object.fromEntries(Object.keys(boons).map(k=>[k,3]))),[])
  const save={endless:{waves:'x',score:-4}};assert.ok(recordRun(save,3,500));assert.ok(!recordRun(save,1,100))
  assert.deepEqual(save.endless,{waves:3,score:500,runs:2});assert.equal(prizeOf(10),170)
})
