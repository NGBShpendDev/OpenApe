import test from 'node:test'
import assert from 'node:assert/strict'
import {createHaptics} from '../haptics.js'
import {nextTarget,flick} from '../targeting.js'
import {layoutOf,setLayout,glyph} from '../glyphs.js'

test('Vibration honours the setting and never lets a tap cut off a blow',()=>{
 const played=[];let on=true,now=0
 const h=createHaptics(()=>({playEffect:(kind,o)=>{played.push([kind,o]);return Promise.reject(new Error('busy'))}}),()=>on,()=>now)
 assert.ok(h.hurt(23))
 const [kind,blow]=played[0]
 assert.equal(kind,'dual-rumble')
 assert.ok(blow.strongMagnitude>.8&&blow.strongMagnitude<=1&&blow.duration<=300)
 assert.equal(h.hit(.32),false)
 now=blow.duration
 assert.ok(h.hit(.32));assert.equal(played[1][1].strongMagnitude,0)
 on=false;now=2000
 assert.equal(h.play('parry'),false);assert.equal(played.length,2)
 assert.equal(createHaptics(()=>null,()=>true).play('parry'),false)
})

test('A flick moves the lock to the closest foe on that side',()=>{
 const p={x:0,z:0},foe=(x,z,dead=0)=>({pos:{x,z},dead})
 const centre=foe(0,-8),right=foe(4,-8),far=foe(9,-3),left=foe(-3,-8),gone=foe(1,-8,5),distant=foe(6,-60)
 const list=[centre,far,right,left,gone,distant]
 assert.equal(nextTarget(p,centre,list,1),right)
 assert.equal(nextTarget(p,right,list,1),far)
 assert.equal(nextTarget(p,centre,list,-1),left)
 assert.equal(nextTarget(p,centre,[centre,gone,distant],1),null)
 // Bearings wrap behind the player.
 const back=foe(.5,8),across=foe(-2,8)
 assert.equal(nextTarget(p,back,[back,across],1),across)
})

test('One push of the stick switches once',()=>{
 const push=flick()
 assert.deepEqual([0,.2,.6,.9,.6,.1,-.7,-.7].map(push),[0,0,1,0,0,0,-1,0])
})

test('Prompts match the pad in use',()=>{
 assert.equal(layoutOf('Xbox 360 Controller (XInput STANDARD GAMEPAD)'),'xbox')
 assert.equal(layoutOf('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'),'playstation')
 assert.equal(glyph('L2 + □'),'L2 + □')
 assert.ok(setLayout('Xbox Wireless Controller (Vendor: 045e)'))
 assert.equal(glyph('Hold L2 / add □ · △ · ○ · ✕'),'Hold LT / add X · Y · B · A')
 assert.equal(setLayout('xbox'),false)
 assert.ok(setLayout('DualSense'))
})
