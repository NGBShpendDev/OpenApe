import test from 'node:test'
import assert from 'node:assert/strict'
import {createChallenge,difficultyOf,difficulties,counterBonus} from '../challenge.js'
test('Older and damaged saves keep the original balance',()=>{
  for(const save of [{},{difficulty:'toString'},{difficulty:7},{difficulty:'adventure'}]){
    const d=difficultyOf(save)
    assert.deepEqual([d.taken,d.dealt,d.pace,d.marks],[1,1,1,1])
  }
})
test('A perfect defence slows enemies and rewards only the first strike',()=>{
  const c=createChallenge({})
  assert.equal(c.strike(5),1);assert.equal(c.pace(5),1)
  c.open(5)
  assert.ok(c.pace(5.5)<.5);assert.equal(c.strike(5.2),counterBonus);assert.equal(c.strike(5.3),1)
  assert.equal(c.pace(6.2),1);c.open(9);assert.equal(c.strike(10.2),1)
})
test('Trials and rooms ignore the chosen difficulty',()=>{
  let fixed=false
  const c=createChallenge({difficulty:'nightmare'},()=>fixed)
  assert.equal(c.rules(),difficulties.nightmare);fixed=true;assert.equal(c.rules(),difficulties.adventure)
})
