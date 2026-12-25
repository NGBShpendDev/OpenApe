import test from 'node:test'
import assert from 'node:assert/strict'
import {wallet,transact,marks} from '../wallet.js'
import {createEquipment} from '../equipment.js'
import {progression} from '../talents.js'

function game(save={}){
 const gear=createEquipment(save,progression(save,()=>{}))
 return {save,gear,inv:gear.inventory,rewards:gear.rewards}
}
const reload=save=>game(JSON.parse(JSON.stringify(save)))

test('Mudmarks retain the old balance, reject overspending and cap history independently of totals',()=>{
 const save={gold:85},purse=wallet(save)
 assert.equal(marks(1),'1 Mudmark')
 assert.equal(marks(3045),'3,045 Mudmarks')
 assert.equal(save.gold,85)
 assert.equal(purse.earned,0)
 for(const invalid of [-86,NaN,1.5,0,Infinity])assert(!transact(save,invalid,'test'))
 for(let i=0;i<20;i++)transact(save,5,'Reward')
 assert(transact(save,-75,'Purchase'))
 assert.equal(save.gold,110)
 assert.equal(purse.earned,100)
 assert.equal(purse.spent,75)
 assert.equal(purse.entries.length,16)
 assert.deepEqual(reload(save).save.purse.entries[0],{amount:-75,source:'Purchase',balance:110})
})
test('Boss bounty and corpse bonus pay separately, even with a full inventory',()=>{
 const {save,gear,inv,rewards}=game()
 const pos={x:0,z:1},e={boss:1,pos,name:'Vulkran'}
 gear.spoils(e,()=>0)
 const drop=rewards.kill(e,true)
 assert.equal(save.gold,60)
 const bonus=drop.rows.find(x=>x.id==='mudmarks').quantity
 assert(bonus>=10&&bonus<=20)
 inv.add('herbs',28*50)
 assert.equal(rewards.take(pos),bonus)
 assert.equal(save.gold,60+bonus)
 assert.equal(rewards.take(pos),0)
 assert(drop.rows.some(x=>x.id==='token'))
 const next=reload(save)
 assert.equal(next.rewards.take(pos),0)
 assert.equal(next.save.gold,save.gold)
})
test('Quest payouts and vault coin rows cannot be claimed twice after save or reload',()=>{
 const {save,rewards}=game({crowned:true,story:{complete:1}})
 const pos={x:0,z:0}
 rewards.progress();rewards.progress()
 assert.equal(save.gold,190)
 assert(rewards.once('vault:0','chest',pos))
 const n=rewards.take(pos,save.inventory.loot[0].id,0)
 assert(n>=25&&n<=50)
 const next=reload(save)
 next.rewards.progress()
 next.rewards.take(pos)
 assert(!next.rewards.once('vault:0','chest',pos))
 assert.equal(next.save.gold,190+n)
})
test('Bulk junk sale protects bound pieces and only credits the sold quantities',()=>{
 const {save,inv,gear}=game()
 inv.add('scale',39)
 inv.add('scale',2,true)
 inv.add('logs',5)
 assert.equal(gear.junk(),156)
 assert.equal(gear.junk(true),156)
 assert.equal(gear.junk(true),0)
 assert.equal(inv.count('scale'),2)
 const x=inv.find('logs')
 assert(!gear.sellSupply('logs',x,6))
 assert(gear.sellSupply('logs',x,3))
 assert.equal(inv.count('logs'),2)
 assert.equal(save.gold,165)
 assert(gear.buyBag('satchel'))
 assert.equal(save.gold,140)
 assert(gear.trade('buy','lotus'))
 assert(gear.trade('sell','lotus'))
 assert(gear.trade('recover','lotus'))
 assert.equal(save.gold,108)
 assert.equal(save.purse.earned-save.purse.spent,108)
})
test('Partial deposit, partial withdrawal and sort conserve quantities and unique ids',()=>{
 const {inv}=game()
 const {pack,bank}=inv.state
 inv.add('logs',35)
 inv.add('fish',3)
 assert.equal(inv.deposit(pack,0,6),6)
 assert.equal(inv.withdraw(0,2),2)
 assert.equal(pack[0].quantity,31)
 assert.equal(bank[0].quantity,4)
 assert.equal(inv.withdraw(0,0),0)
 assert.equal(inv.deposit(pack,0,32),0)
 pack[7]=inv.instance('logs',4)
 inv.add('logs',2,true)
 inv.sort(pack)
 assert.equal(inv.count('logs'),37)
 assert.equal(inv.find('logs').quantity,35)
 const all=[...pack,...bank].filter(Boolean)
 assert.equal(new Set(all.map(x=>x.instance_id)).size,all.length)
})

