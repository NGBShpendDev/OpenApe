import test from 'node:test'
import assert from 'node:assert/strict'
import {createDuo} from '../server/duo.js'
import {ring,standWave,distanceOf,lastWave} from '../server/stand.js'
function pair(){
  let now=1e6;const duo=createDuo({clock:()=>now}),log=[[],[]],seq=[0,0]
  const join=(i,m)=>{const c=duo.connect({send:x=>log[i].push(x),close(){}});c.receive(m);return c}
  const c=[join(0,{type:'create',name:'A'})],code=log[0].find(m=>m.type==='welcome').code
  c.push(join(1,{type:'join',code,name:'B'}))
  const w=()=>log[1].findLast(m=>m.type==='world')
  const at=[[-1.5,12],[1.5,12]]
  const step=(ms=50)=>{now+=ms;c.forEach((p,i)=>p?.receive({type:'state',seq:++seq[i],x:at[i][0],y:0,z:at[i][1],yaw:0,ride:-1,hp:1}));duo.tick()}
  return {c,log,w,step,at,code,join,start(){step();c[0].receive({type:'stand',action:'invite'});step();c[1].receive({type:'stand',action:'accept',run:w().stand.run});at[0]=[ring.x-2,ring.z];at[1]=[ring.x+2,ring.z];step();step()}}
}
test('The invite needs both players and only the friend can accept',()=>{
  const g=pair();g.step();g.c[0].receive({type:'stand',action:'invite'});g.step()
  const {run}=g.w().stand;assert.equal(g.w().mode,'stand')
  g.c[0].receive({type:'stand',action:'accept',run});g.step();assert.equal(g.w().stand.phase,'offer')
  g.c[1].receive({type:'stand',action:'exit',run});g.step();assert.equal(g.w().stand,null);assert.equal(g.w().mode,'world')
})
test('An undefended bell falls, and both players can return',()=>{
  const g=pair();g.start();assert.equal(g.w().players[0].x,ring.x-2)
  for(let i=0;i<6000&&g.w().stand.phase==='active';i++)g.step()
  assert.equal(g.w().stand.phase,'lost');assert.equal(g.w().players[0].wins,0)
  g.c[0].receive({type:'stand',action:'exit',run:g.w().stand.run});g.step();assert.equal(g.w().mode,'world')
})
test('Two steady defenders can hold all ten waves and win once',()=>{
  const g=pair();g.start();let most=0
  for(let i=0;i<20000&&g.w().stand.phase==='active';i++){
    const s=g.w().stand;most=Math.max(most,s.foes.length)
    // Each defender lands about two and a half blows a second.
    if(i%8===0)for(const p of [0,1]){
      const f=[...s.foes].sort((a,b)=>distanceOf(a,s.clock)-distanceOf(b,s.clock))[Math.min(p,s.foes.length-1)]
      if(f)g.c[p].receive({type:'stand',action:'attack',run:s.run,foe:f.id,spell:0})
    }
    g.step()
  }
  const s=g.w().stand;assert.equal(s.phase,'won',JSON.stringify(s));assert.equal(s.wave,lastWave)
  assert.deepEqual(g.w().players.map(p=>p.wins),[1,1]);assert.ok(most<=6);console.log('bell left',s.bell,'time',s.clock)
})
test('Attacks are rate limited, ranged and validated',()=>{
  const g=pair();g.start();while(!g.w().stand.foes.length)g.step()
  const s=g.w().stand,f=s.foes[0],swing=(x={})=>g.c[0].receive({type:'stand',action:'attack',run:s.run,foe:f.id,spell:0,...x})
  swing({spell:99});swing({foe:9999});swing({run:77});swing();swing();g.step()
  assert.equal(g.w().stand.foes.find(o=>o.id===f.id).hp,f.max-20)
})
test('A dropped player pauses the stand and can return to it',()=>{
  const g=pair();g.start();while(!g.w().stand.foes.length)g.step()
  const token=g.log[0].find(m=>m.type==='welcome').token
  g.c[0].disconnect();g.c[0]=null;g.step();const held=g.w().stand;assert.ok(held.pausedUntil)
  for(let i=0;i<100;i++)g.step();assert.equal(g.w().stand.clock,held.clock);assert.equal(g.w().stand.bell,held.bell)
  g.c[0]=g.join(0,{type:'resume',code:g.code,token});g.step();g.step();g.step()
  assert.equal(g.w().stand.pausedUntil,0);assert.ok(g.w().stand.clock-held.clock<.5)
})
test('Waves grow',()=>{for(let n=1;n<lastWave;n++)assert.ok(standWave(n+1).hp>standWave(n).hp)})
