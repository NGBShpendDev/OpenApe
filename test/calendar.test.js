import {vaultCenter} from '../biomes.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {clockLabel,day,hour,readTime,nextHour,forecast,waitChoices} from '../calendar.js'

test('World time accepts legacy saves, crosses midnight and only skips forward',()=>{
 for(const t of [undefined,null,NaN,Infinity,-1,'tomorrow'])assert.equal(clockLabel(t),'16:30')
 assert.equal(clockLabel(0),'00:00')
 assert.equal(clockLabel(2*day-0.02),'23:59')
 assert.equal(nextHour(2*day,0),3*day)
 for(const t of [0,9*hour,day-.05,5.25*day]){
   for(const c of waitChoices(t,-180,0)){
     assert.ok(c.time>t&&c.time<=t+day)
     assert.equal(c.label,forecast(c.time,-180,0).label)
     assert.equal(readTime(JSON.parse(JSON.stringify(c.time))),c.time)
   }
 }
})

test('A front changes phase with the biome and stays outside all four vaults',()=>{
 const t=21*hour
 assert.equal(forecast(t,0,12).label,'Thunderstorm')
 assert.equal(forecast(t,-180,0).label,'Ashfall')
 assert.equal(forecast(t,180,0).label,'Blizzard')
 for(const x of [-180,180])assert.equal(forecast(t,x,0).rain,0)
 for(let i=0;i<4;i++){
   const current=forecast(t,vaultCenter(i),-30)
   assert.ok(current.underground)
   for(const k of ['night','rain','snow','ash','mist','cloudCover','wetness','flash'])assert.equal(current[k],0)
 }
 assert.ok(forecast(22.5*hour,0,12).wetness>0)
 assert.equal(forecast(22.5*hour,0,12).rain,0)
})
test('Sun and fronts blend continuously across boundaries without drifting on reload',()=>{
 for(let t=0;t<=4*day;t+=5){
   const a=forecast(t,0,12),b=forecast(t+.001,0,12)
   for(const k of ['night','twilight','rain','snow','ash','mist','cloudCover','wind','wetness','flash']){
     assert.ok(a[k]>=0&&a[k]<=1)
     assert.ok(Math.abs(a[k]-b[k])<.005,k+' at '+t)
   }
   assert.deepEqual(a,forecast(t,0,12))
 }
 assert.equal(forecast(day/2,0,12).night,0)
 assert.equal(forecast(day,0,12).night,1)
})
