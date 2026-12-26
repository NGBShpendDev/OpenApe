import test from 'node:test'
import assert from 'node:assert/strict'
import {initHome} from '../homestead.js'
import {initConstruction} from '../construction.js'
import {createEquipment} from '../equipment.js'
import {progression} from '../talents.js'
import {initSettlement,mastery,farm,fieldStatus,gather,craft,recipe,recipes,have,invite,assign,settle,collect,storage,quote,deal,charter,exportOrder,treatment,socialize,roostSockets} from '../settlement.js'
import {blocks,modules} from '../architecture.js'
import {invalid,snapPlacement} from '../castle-layout.js'

function setup(save={house:3,worldTime:0,logs:30,fish:10,meals:9,herbs:25,gold:650}){
 const gear=createEquipment(save,progression(save,()=>{}))
 initHome(save);initConstruction(save);initSettlement(save)
 return {save,gear}
}
const all={Allotment:2,Croft:1,Bazaar:1,Desk:1,Smithhall:1,Loom:1,Alembic:1,Kitchen:1,Runestone:1,Tea:1,Strongbox:1,Archives:1}
test('Soil, season, water at time zero, compost, save round trip and no repeated harvest',()=>{
 const {save:s}=setup()
 assert.equal(farm(s,all,0,'water'),false)
 assert.ok(farm(s,all,0,'till'))
 assert.equal(farm(s,all,0,'berry'),false)
 assert.ok(farm(s,all,0,'flax'))
 assert.ok(craft(s,all,'Woodworking',3))
 assert.ok(farm(s,all,0,'feed'))
 assert.ok(farm(s,all,0,'water'))
 const {save:r}=setup(JSON.parse(JSON.stringify(s)))
 r.worldTime=42
 assert.equal(fieldStatus(r,r.settlement.fields[0]).stage,'Flowering')
 assert.equal(farm(r,all,0,'harvest'),false)
 r.worldTime=70
 assert.equal(farm(r,{},0,'harvest'),false)
 assert.match(farm(r,all,0,'harvest'),/Prized/)
 assert.equal(have(r,'flax'),3)
 assert.equal(have(r,'fine'),1)
 assert.equal(mastery(r,'Farming'),2)
 assert.equal(farm(r,all,0,'harvest'),false)
 assert.equal(r.herbs,22)
})
test('Profession chains feed the main inventory, tool yields and the guild',()=>{
 const {save:s}=setup()
 gather(s,'mining',{x:-221,z:7,rare:true},false,1)
 assert.equal(have(s,'emberSalt'),1)
 assert.equal(have(s,'crystal'),3)
 for(let i=0;i<2;i++)gather(s,'mining',{x:0,z:0},false,1)
 assert.equal(craft(s,{},'Blacksmithing',0),false)
 assert.ok(craft(s,all,'Blacksmithing',0))
 assert.ok(craft(s,all,'Blacksmithing',1))
 assert.equal(craft(s,all,'Blacksmithing',1),false)
 gather(s,'mining',{x:211,z:0},true,9)
 assert.equal(have(s,'ore'),3)
 assert.equal(have(s,'ice'),2)
 assert.ok(craft(s,all,'Woodworking',0))
 assert.ok(craft(s,all,'Woodworking',1))
 assert.ok(craft(s,all,'Blacksmithing',2))
 assert.equal(s.logs,27)
 gather(s,'foraging',{x:0,z:0},false,1)
 assert.equal(have(s,'fiber'),2)
 for(const [profession,list] of Object.entries(recipes)){
   assert.ok(list.length>=6)
   for(const [i] of list.entries())assert.ok(recipe(s,all,profession,i))
 }
})
test('Jobs require workplaces and rations. Restocking cannot replay a missed shift',()=>{
 const {save:s}=setup()
 assert.equal(invite(s,{}),false)
 assert.ok(invite(s,all));assert.equal(invite(s,all),false)
 assert.ok(socialize(s,all));assert.ok(invite(s,all))
 assert.equal(assign(s,{},0,'Merchant'),false)
 assert.ok(assign(s,all,0,'Merchant'));assert.equal(assign(s,all,1,'Merchant'),false)
 assert.ok(assign(s,all,1,'Grower'))
 s.worldTime=360;settle(s,all)
 assert.equal(have(s,'provisions'),8)
 assert.equal(have(s,'grain'),0)
 // Six merchant marks, six hospitality bonuses and two tax payments.
 assert.equal(s.settlement.treasury,14)
 const before=s.gold
 assert.ok(collect(s));assert.equal(collect(s),false)
 assert.equal(s.gold,before+14)
 s.settlement.stock.provisions=0;s.worldTime=480;settle(s,all)
 s.settlement.stock.provisions=4;settle(s,all)
 assert.equal(s.settlement.treasury,0)
 s.worldTime=600;settle(s,{})
 assert.equal(have(s,'provisions'),4)
})
test('Regional stock, dynamic bid and ask, route costs, demand and recovery',()=>{
 const {save:s}=setup()
 assert.equal(deal(s,1,'emberSalt',true),false)
 assert.equal(charter(s,all,1),false)
 assert.ok(craft(s,all,'Woodworking',0))
 assert.ok(charter(s,all,1))
 assert.equal(charter(s,all,1),false)
 const start=s.gold,before=quote(s,1,'emberSalt')
 assert.ok(deal(s,1,'emberSalt',true))
 assert.ok(quote(s,1,'emberSalt').buy>before.buy)
 assert.ok(deal(s,1,'emberSalt',false))
 assert.ok(s.gold<start)
 for(let i=0;i<before.stock;i++)assert.ok(deal(s,1,'emberSalt',true))
 assert.equal(deal(s,1,'emberSalt',true),false)
 s.worldTime=240
 assert.equal(quote(s,1,'emberSalt').stock,1)
 assert.equal(quote(s,1,'emberSalt').local,true)
 assert.equal(quote(s,2,'emberSalt').local,false)
})
test('Vault round trip, legendary upgrade, binding and item identity survive reload',()=>{
 const {save:s,gear:g}=setup()
 const id=s.inventory.worn.main_hand.instance_id
 assert.ok(storage(s,all,'logs',false));assert.equal(s.logs,29)
 assert.equal(storage(s,{},'logs',true),false)
 assert.ok(storage(s,all,'logs',true));assert.equal(s.logs,30)
 const apply=k=>treatment(s,all,'weapon',k,true)
 Object.assign(s.settlement.stock,{steel:5,glass:1,oil:1,sigil:2,essence:1,haft:1,emberSalt:2})
 s.ward=1
 assert.equal(apply('legend'),false)
 assert.ok(apply('steel'));assert.ok(apply('sigil'));assert.ok(apply('plan'))
 assert.equal(apply('legend'),false)
 for(let rank=1;rank<=3;rank++)assert.ok(g.forge('mire',rank))
 assert.ok(apply('legend'));assert.equal(apply('legend'),false)
 const {save:r,gear:bag}=setup(JSON.parse(JSON.stringify(s)))
 assert.equal(r.inventory.worn.main_hand.instance_id,id)
 assert.equal(r.inventory.worn.main_hand.is_bound,true)
 assert.equal(bag.stats.damage,22)
 assert.equal(r.settlement.plans.weapon,1)
})
test('Bridge keeps a walkable lane and roost sockets follow rotated layouts',()=>{
 const span={key:'a',type:'Span',x:13,z:34,a:Math.PI/2,w:4,d:2.4,h:1.7,y:0,level:0}
 const next={...span,key:'b',z:38}
 assert.equal(invalid(span,[next],setup().save),'')
 assert.equal(blocks(span).length,2)
 const roost={...span,type:'Eyrie',w:modules.Eyrie[1]}
 assert.deepEqual(roostSockets([roost,{...roost,stored:true}])[0].approach,{x:10,z:34})
})
test('Snap follows a rotated row and leaves the arch threshold open',()=>{
 const room={key:'one',type:'Croft',x:10,z:44,w:4,d:4,a:Math.PI/2,level:0}
 const child={...room,key:'two',x:14.2,z:44.16}
 assert.deepEqual(snapPlacement(child,[room]),{x:14.4,z:44})
 const start={...room,type:'Span',w:4,d:2.4}
 assert.deepEqual(snapPlacement({...start,key:'end',x:10.3,z:40},[start]),{x:10,z:40})
})
test('Merchant sales honour minimum prices and match batched active shifts',()=>{
 const {save:s}=setup()
 assert.ok(invite(s,all));assign(s,all,0,'Merchant')
 Object.assign(s.settlement.stock,{provisions:10,scale:10})
 assert.ok(exportOrder(s,all,0,'scale'))
 const {save:r}=setup(JSON.parse(JSON.stringify(s)))
 for(let t=1;t<=8;t++){s.worldTime=120*t;settle(s,all)}
 r.worldTime=960;settle(r,all)
 assert.deepEqual(r.settlement,s.settlement)
 assert.ok(s.settlement.shipments>0)
 assert.equal(have(s,'scale')+s.settlement.shipments,10)
 assert.ok(exportOrder(s,all,0,'scale'))
 assert.equal(s.settlement.exportOrder,null)
})
