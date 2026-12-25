import test from 'node:test'
import assert from 'node:assert/strict'
import {initRoad,recordHunt,routes,recap,minutes} from '../roadbook.js'
test('First light gives legacy players credit without taking over campaign tracking',()=>{
 const save={herbs:3,kills:2,story:{track:3}}
 const c=initRoad(save,false)
 assert.equal(c.first,6)
 assert.equal(c.focus,undefined)
 assert.equal(save.story.track,3)
 c.focus='dial';c.dials=13
 assert.deepEqual(initRoad(JSON.parse(JSON.stringify(save)),false),c)
 assert.equal(initRoad({},true).focus,'first')
})
test('Every contract requires its full sequence, and pays once with a separate flawless record',()=>{
 const c=initRoad({},true)
 for(const [index,[,limit,gold,list]] of routes.entries()){
  const run={index,elapsed:limit,step:0,clean:true}
  assert.equal(recordHunt(c,run,list[0]),undefined)
  run.elapsed=10
  assert.equal(recordHunt(c,run,list[1]),undefined)
  assert.equal(run.step,0)
  const finish=()=>list.map(name=>recordHunt(c,run,name)).pop()
  assert.deepEqual(finish(),{seconds:10,gold:gold+Math.ceil(gold/2),record:true})
  assert.equal(finish(),undefined)
  run.step=0;run.clean=false;run.elapsed=12.6
  assert.deepEqual(finish(),{seconds:13,gold,record:false})
  assert.equal(c.times[index],10)
  assert.ok(c.clean&1<<index)
 }
 assert.equal(minutes(121),'2:01')
})
test('The chronicle remembers the chosen village fate, final ending and clock blessing',()=>{
 const save={story:{light:'home',ending:'share'},chronicle:{gift:'kin'}}
 const text=()=>recap(save).flat().join(' ')
 assert.match(text(),/Two small coats/)
 assert.match(text(),/shared dawn/)
 assert.match(text(),/another minute/)
 save.story.light='glade';save.story.ending='bind';save.chronicle.gift='road'
 assert.match(text(),/glade blooms/)
 assert.match(text(),/petition/)
 assert.match(text(),/anyone who runs/)
 assert.doesNotMatch(text(),/shared dawn|Two small coats/)
})
