import test from 'node:test'
import assert from 'node:assert/strict'
import {themes,bar,pitch,themeAt,tension,tempo} from '../score.js'
test('Every region plays in range and in its own scale at every level',()=>{
  for(const [name,theme] of Object.entries(themes))for(const level of [0,1,2])for(let i=0;i<24;i++){
    const notes=bar(name,i,level)
    assert.ok(notes.length)
    for(const n of notes){
      assert.ok(n.at>=0&&n.at<4&&n.length>0&&n.gain>0&&n.gain<=1.1,name)
      assert.ok(n.midi>=24&&n.midi<=96,name+' '+n.midi)
      if(!['drum','snap'].includes(n.voice))assert.ok(theme.scale.includes((n.midi-theme.tonic+120)%12),name+' '+n.voice)
    }
  }
})
test('Fights add drums, bosses add more, travel has none and rests',()=>{
  const drums=l=>bar('mire',0,l).filter(n=>n.voice==='drum').length
  assert.equal(drums(0),0);assert.ok(drums(1)>0&&drums(2)>drums(1))
  assert.ok(tempo(themes.mire,2)>tempo(themes.mire,1)&&tempo(themes.mire,1)>themes.mire.bpm)
  assert.ok(![16,17,18].some(i=>bar('mire',i,0).some(n=>n.at>0&&n.voice==='pluck'&&i%4!==3)))
})
test('Places choose their tune',()=>{
  assert.equal(themeAt([0,0,0,0]),'mire');assert.equal(themeAt([.9,0,0,.1]),'ash')
  assert.equal(themeAt([0,0,0,1]),'eclipse');assert.equal(themeAt([0,1,0,0],{coast:true}),'coast')
  assert.equal(themeAt([1,0,0,0],{underground:true}),'deep');assert.equal(pitch(themes.mire,7),62)
})
test('Danger arrives at once and leaves after a quiet spell',()=>{
  const f=tension()
  assert.equal(f(1,.1),1);assert.equal(f(0,3),1);assert.equal(f(2,.1),2)
  assert.equal(f(0,5),2);assert.equal(f(0,2),0)
})
