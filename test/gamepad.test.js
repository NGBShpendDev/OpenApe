import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createPad,standardPad,stick,binding} from '../gamepad.js'
import {flightState,steer} from '../flight.js'

function device(){
 const pad=createPad()
 const input={mapping:'standard',index:0,id:'DualSense',connected:true,buttons:Array.from({length:17},()=>({pressed:false,value:0})),axes:[0,0,0,0]}
 let t=0
 function frame(ids=[],context='foot',elapsed=16){
   input.buttons.forEach((b,i)=>{b.pressed=ids.includes(i);b.value=+b.pressed})
   return pad.read(input,context,t+=elapsed)
 }
 frame()
 return {input,pad,frame}
}
test('Standard mapping only, dead zones, circular diagonal clamp and analog throttle',()=>{
 const {input,pad,frame}=device()
 assert.ok(standardPad(input))
 assert.ok(!standardPad({...input,mapping:''}))
 assert.ok(!standardPad(null))
 assert.deepEqual(stick(.09,-.1),[0,0])
 assert.deepEqual(stick(NaN,1),[0,0])
 assert.ok(Math.abs(Math.hypot(...stick(1,1))-1)<1e-6)
 input.axes=[0,-.57,1,-1]
 frame()
 assert.ok(Math.abs(pad.z-.5)<1e-6)
 assert.ok(pad.lookX>0&&pad.lookY<0)
})
test('Trigger hysteresis and single edges preserve the original chord until release',()=>{
 const {input,pad,frame}=device()
 const trigger=value=>{input.buttons[7].value=value;return pad.read(input,'foot',22)}
 assert.deepEqual(trigger(.25).down,[])
 assert.deepEqual(trigger(.6).down,['Digit1'])
 assert.deepEqual(trigger(.29).up,[])
 assert.deepEqual(trigger(.09).up,['Digit1'])
 assert.deepEqual(frame([5,6]).down,['Period'])
 assert.deepEqual(frame([5]).down,[])
 assert.deepEqual(frame().up,['Period'])
 assert.deepEqual(frame([0,6]).down,['Digit5'])
 assert.ok(!pad.keys.has('Space'))
 assert.deepEqual(frame([0]).down,[])
})
test('Closing a menu or reconnecting cannot automatically jump or fire',()=>{
 const {input,pad,frame}=device()
 frame([],'menu')
 assert.deepEqual(frame([0],'menu').down,['Select'])
 assert.deepEqual(frame([0]).down,[])
 frame()
 frame([7]);assert.ok(pad.keys.has('Digit1'))
 assert.equal(pad.read(null,'foot',120).cancel,true)
 assert.ok(!pad.keys.size)
 assert.deepEqual(pad.read(input,'foot',150).down,[])
 assert.equal(pad.keys.size,0)
 frame();assert.deepEqual(frame([7]).down,['Digit1'])
})
test('Context controls distinguish dragon, swimming, crafting and training actions',()=>{
 assert.equal(binding(1,'dragon',false),'KeyC')
 assert.equal(binding(1,'water',false),'KeyC')
 assert.equal(binding(1,'work',false),'Escape')
 assert.equal(binding(2,'dragon',true),'KeyB')
 assert.equal(binding(7,'practice',false),'Period')
 const {frame,pad}=device()
 frame([],'dragon')
 frame([6],'dragon')
 assert.ok(pad.keys.has('Strafe')&&!pad.keys.has('KeyZ'))
 assert.deepEqual(frame([6,2],'dragon').down,['KeyB'])
})
test('Click sprint stays engaged until the stick returns to neutral',()=>{
 const {frame,pad,input}=device()
 input.axes[1]=-1;frame([10]);frame()
 assert.ok(pad.keys.has('ShiftLeft'))
 input.axes[1]=0;frame();frame([],'foot',300)
 assert.ok(!pad.keys.has('ShiftLeft'))
})
test('Menu repeat delay suppresses double navigation and confirmation never repeats',()=>{
 const {frame}=device()
 frame([],'menu')
 assert.deepEqual(frame([13],'menu').down,['Down'])
 assert.deepEqual(frame([13],'menu',160).down,[])
 assert.deepEqual(frame([13],'menu',240).down,['Down'])
 assert.deepEqual(frame([0],'menu').down,['Select'])
 assert.deepEqual(frame([0],'menu',1200).down,[])
})
test('Analog flight speed increases with stick travel and full tilt keeps keyboard cruise',()=>{
 function cruise(forward){
   const f=flightState(),v={x:0,z:0}
   f.alt=12
   for(let i=0;i<240;i++)steer(f,1/60,{x:0,z:0},v,{yaw:0,forward,rate:14,rise:0,turn:0,stamina:100})
   return Math.hypot(v.x,v.z)
 }
 assert.ok(Math.abs(cruise(1)-18.9)<.01)
 assert.ok(Math.abs(cruise(.5)-9.45)<.01)
})
