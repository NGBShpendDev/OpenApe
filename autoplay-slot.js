import {navigatorFor} from './autoplay-travel.js'

// Derive the next action from the actual inventory and objectives each time.
// Stopping leaves no separate route cursor to get out of sync with manual play.
export function* playSlot(game,show,{requireStep}){
 const {save,handle,keys,beasts,bounties}=game
 const {travel,land,clear,use}=navigatorFor(game,show)
 const tamed=i=>save.tamed.includes(i)
 const price=i=>game.tameCost(beasts[i])
 function* gather(type){
   // Use ready resources close to camp, including after a quick stop/restart.
   const site=game.sites.find(s=>s.type===type&&Math.abs(s.x)<10&&s.z>0&&s.ready<=game.time)
   if(site)yield* use(type,site.x,site.z)
   else yield .5
 }
 function* fish(amount,chapter){
   while(save.fish<amount){
     show('Fisher’s Bend','Collect fish  ·  '+save.fish+' / '+amount,chapter)
     yield* use('fishing',9,7,Math.PI/2,0)
   }
 }
 function* tame(i,chapter){
   const b=beasts[i]
   show('Befriend '+b.name,'Feed '+price(i)+' '+b.food,chapter)
   yield* use('taming',b.x,b.z,[Math.PI,0,-Math.PI/3][i])
   requireStep(tamed(i),'Finish taming '+b.name)
 }
 function* battle(enemy,chapter,hunt=false){
   const name=enemy.name.split(',')[0]
   const ranged=save.style==='magic'||save.style==='elements'
   for(let attempt=0;attempt<2&&!enemy.dead;attempt++){
     if(save.house&&(game.hp<85||attempt)){
       show('Rest at camp','Prepare to face '+name,chapter)
       yield* travel({x:0,z:32},'Cypress Rise',3.7)
       yield .8
       for(let i=0;i<24&&game.inCombat;i++)yield .25
       handle('KeyG')
       yield .6
     }
     show(name,hunt?'Royal hunt  ·  Claim the bounty':'Break the guardian seal',chapter)
     yield* travel(enemy.pos,name,ranged?11:2.7,()=>!!enemy.dead,enemy)
     if(game.ride===3&&!enemy.dead){
       show(name,game.starter.name+' · '+game.starter.attack,chapter)
       game.face(enemy.pos)
       for(let n=0;n<90&&!enemy.dead&&game.ride===3&&game.alt>3;n++){
         if(game.aligned&&game.sky.fireCd<=0)handle('KeyL')
         if(n>35&&game.aligned&&game.sky.strikeCd<=0&&game.distance(enemy.pos)<32){
           show(name,game.starter.name+' · Dive strike',chapter)
           handle('KeyF')
           while(game.sky.plunge)yield .05
           break
         }
         yield .1
       }
       clear()
       yield* land()
     }
     if(enemy.dead)break
     show(name,hunt?'Royal hunt  ·  Claim the bounty':'Break the guardian seal',chapter)
     game.lock(enemy)
     yield .22
     for(let n=0;n<40&&!enemy.dead&&game.distance(enemy.pos)<32;n++){
       if(!ranged&&game.distance(enemy.pos)>3)keys.add('KeyW')
       else keys.delete('KeyW')
       if(n%10===0)handle('KeyL')
       handle(n%8===2?'Digit2':n%8===5&&!ranged?'Digit4':n%13===6&&game.hp<80?'Digit3':'Digit1')
       if(game.hp<64&&save.meals)handle('KeyQ')
       yield ranged ? .6 : .43
     }
     keys.clear();game.lock(null)
   }
   requireStep(enemy.dead,'Finish the fight with '+name)
   yield 1.2
 }

 if(save.crowned){
   // Finish the current round of royal hunts, then hand back control.
   const count=bounties.length
   do{
     const index=save.hunt%count
     const enemy=game.enemies.find(e=>e.name===bounties[index])
     const before=save.hunt
     if(enemy.dead){
       show('Royal hunt','Waiting for '+enemy.name+' to return',index+1)
       while(enemy.dead&&enemy.dead!==Infinity)yield .5
     }
     yield* battle(enemy,index+1,true)
     requireStep(save.hunt>before,'Check the royal hunt in your journal')
   }while(save.hunt%count)
   return
 }

 if(!save.dragon.hatched){
   show('A dragon wakes','Meet '+game.starter.name+' in Lantern Mire',1)
   yield 5
 }
 if(save.seals!==7){
   if(!tamed(0)){
     while(save.herbs<price(0)){
       show('Marsh herbs','Gather herbs  ·  '+save.herbs+' / '+price(0),2)
       yield* gather('foraging')
     }
     yield* tame(0,2)
   }
   if(!tamed(1)){
     yield* fish(price(1),3)
     yield* tame(1,3)
   }
   if(!tamed(2)){
     yield* fish(Math.max(0,price(2)-save.meals),3)
     while(save.meals<price(2)){
       show('Campfire supper','Cook meals for the Lantern Owl',3)
       yield* use('cooking',-6,10)
     }
   }
   while(save.house<3){
     const tier=save.house,building=['Timber cottage','Stone hall','Crown keep'][tier]
     while(save.logs<game.homeCost()){
       show('Cypress Rise',building+'  ·  '+save.logs+' / '+game.homeCost()+' logs',4+tier)
       yield* gather('woodcutting')
     }
     show('Build the '+building.toLowerCase(),'Construction at Cypress Rise',4+tier)
     yield* use('construction',0,32,Math.PI,2.6)
     requireStep(save.house>tier,'Finish building the '+building)
     yield .7
   }
   if(!tamed(2)){
     yield* tame(2,7)
   }
   for(const [i,seal] of [1,2,4].entries()){
     if(save.seals&seal)continue
     yield* battle(game.enemies.find(e=>e.seal===seal),8+i)
   }
 }
 show('The Mudwater Crown','Claim the throne at the clubhouse',11)
 yield* use('throne',0,-70)
 requireStep(save.crowned,'Claim the crown')
 yield 3.8
}
