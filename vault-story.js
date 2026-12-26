import {trails} from './pilgrimage.js'
import {layout,vaults,discovery} from './depths.js'
import {sound} from './foley.js'

// A village accepts supplies once. In return the local guild gives a
// permanent route clue, restoration supplies and experience in its trade.
const trades=[
 ['logs',3,'construction','The smiths need three logs for the bellows.','Timber for the forge'],
 ['fish',2,'fishing','Two fish will keep the night crew fed.','Fish for the ice cutters'],
 ['herbs',3,'foraging','Three herbs might save the last of this month’s seedlings.','Herbs for the nursery'],
 ['meals',2,'cooking','The sentries have had nothing warm for a week. Could you spare two meals?','Meals for the watch']
]
export function vaultStory({relations,journeys,save,skills,hud,teleport,persist,talk,close,finish}){
 const s=save.story
 function trail(i){
   const state=discovery(save,i)
   state.known=true
   if(!state.taken){s.vault=i;s.track=7}
   finish(state.taken?'Relic recovered · '+vaults[i].relic:'Trail marked · '+vaults[i].name)
 }
 function resident(actor){
   const i=actor.region,d=vaults[i],state=discovery(save,i)
   const [key,n,k,request,title]=trades[i]
   const rumor=()=>talk(d.village,d.name,[d.clue,state.taken?'You already carry the '+d.relic+'.':"Two sentinels keep the shrines. Light both and the inner gate will rise."],
     state.taken?[['Close',close]]:[['Mark this trail',()=>trail(i)],['Back',()=>resident(actor)]])
   const errand=()=>talk(actor.name,title,[request,'Your pack holds '+save[key]+' '+key+'. The guild offers 3 wards and 100 '+k+' XP.'],[
    ['Give '+n+' '+key,()=>{
      if(save[key]<n||state.helped)return
      state.helped=true;save[key]-=n;save.ward+=3;skills.award(k,100)
      finish(d.village+' · +3 wards · +100 '+k+' XP')
    },save[key]<n],['Back',()=>resident(actor)]])
   const choices=[['Ask about the old ruins',rumor]]
   if(!state.helped)choices.push(['Help the village',errand])
   if(journeys&&actor.name===trails[i].voice){
     choices.push([(state.witness?.done?'✓ ':state.witness?.solved?'Return · ':'◆ ')+trails[i].name,()=>journeys.offer(i)])
   }
   choices.push(['Farewell',close])
   const lines=[...actor.lines]
   if(state.helped)lines.push('We still remember what you brought us. You have friends here.')
   relations?.(actor.name,lines,choices)
   talk(d.village+' · '+actor.role,actor.name,lines,choices,undefined,actor.name)
 }
 return function interact(a){
   if(a.kind==='villager'){resident(a.actor);return true}
   if(a.vault==null)return false
   const i=a.vault,state=discovery(save,i),d=vaults[i]
   if(a.kind==='vaultDoor'){
     state.known=true;persist()
     talk(d.village+' · Hidden passage',d.name,[d.clue,state.taken?'The vault stands empty. You can still explore its halls.':'Defeat the two sentinels. Awaken the shrines they protect to open the inner gate. Your progress here is saved.'],[
      ['Descend',()=>{
        state.entered=true
        if(!state.taken){s.vault=i;s.track=7}
        teleport(layout(i).cx,-1)
        finish('M · Vault map    /    E · Interact');hud.reveal(d.name)
      }],['Stay outside',close]])
   }else if(a.kind==='vaultExit'){
      teleport(d.gate[0],d.gate[1]+3)
      close();sound('roll');hud.reveal(d.village+' outskirts')
   }else if(a.kind==='shrine'){
      const bit=1<<a.index
      if(state.lit&bit)hud.toast(d.wing[a.index]+' is awake')
      else if(!(state.fallen&bit))hud.toast('Defeat the '+d.wing[a.index]+' sentinel')
      else{
        state.lit=(state.lit||0)|bit
        finish(state.lit===3?'Both shrines awakened':'One shrine remains')
        if(state.lit===3){sound('gate');hud.reveal('The inner gate rises')}
      }
   }else if(a.kind==='treasure'){
      if(state.taken)hud.toast('You carry the '+d.relic)
      else if(state.lit!==3||!(state.fallen&4))hud.toast('The warden still holds the relic')
      else talk(d.name,d.relic,[d.memory,'Permanent blessing · '+d.gift],[
        ['Claim relic',()=>{
           if(state.taken)return
           state.taken=true;save.ward+=2
           skills.equipment?.rewards.once('vault:'+i,'chest',a)
           skills.award('magic',125)
           if(s.track===7)s.track=null
           finish(d.gift+' · 2 wards · 125 magic XP · Shift U for chest');hud.reveal(d.relic)
        }],['Leave',close]])
   }
   return true
 }
}
