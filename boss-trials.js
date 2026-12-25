import {transact} from './wallet.js'
// Use the original AI and arena. Only previously defeated bosses can be
// restored. Live encounters are deliberately never written into a save.
export const ranks=[
 {name:'Bronze',scale:1,tempo:1,prize:30},
 {name:'Silver',scale:1.35,tempo:1.08,prize:65},
 {name:'Gold',scale:1.7,tempo:1.16,prize:110}
]
export function scoreTrial(records,key,rank,seconds,clean){
 const ms=Math.max(1,Math.round(seconds*1000))
 const row=records[key]??=[]
 const old=row[rank]
 row[rank]={ms:Math.min(old?.ms??Infinity,ms),clean:clean||!!old?.clean,wins:(old?.wins||0)+1}
 return {prize:old?0:ranks[rank].prize,best:!old||old.ms>ms}
}
const clock=ms=>(ms/1000).toFixed(2)+'s'
export function createTrials({save,p,hud,ready,travel,reset,prepare,persist}){
 const records=save.trials??={}
 let run
 function stop(){
  if(!run)return
  const {e,max}=run
  run=null
  reset(e)
  e.max=max;e.hp=0;e.dead=Infinity;e.deathAge=2;e.o.visible=false;e.ring.visible=false
  delete e.trial
 }
 function finish(won){
  const {e,x,z,rank,age,clean}=run
  stop()
  travel(x,z)
  prepare(null)
  if(!won){hud.toast('Trial ended · J → Echo trials to retry');return}
  const {prize,best}=scoreTrial(records,e.id,rank,age,clean)
  transact(save,prize,'Trial · '+e.name);persist()
  hud.reveal(ranks[rank].name+' · '+clock(age*1000)+(clean?' · Flawless':''))
  hud.toast(e.name.split(',')[0]+(best?' · New record':' · Victory')+(prize?' · +'+prize+' Mudmarks':''))
 }
 function start(e,rank,close){
  if(!ready()||run||e.dead!==Infinity||rank>0&&!records[e.id]?.[rank-1])return
  const {x,z}=p
  close()
  travel(e.x,e.z+11)
  run={e,x,z,rank,max:e.max,age:0,clean:true}
  reset(e);e.trialTime=0;e.max=e.hp=Math.round(run.max*ranks[rank].scale)
  e.dead=0;e.o.visible=true;e.deathAge=0;e.trial=ranks[rank];e.cd=1.65
  prepare(e)
  hud.reveal(ranks[rank].name+' trial · '+e.name.split(',')[0])
 }
 function offer(e,talk,close){
  if(run)return talk('Arena · '+ranks[run.rank].name,run.e.name.split(',')[0],
   ['Time · '+clock(run.age*1000)+'  /  '+(run.clean?'Flawless':'Hit taken')],[['Resume',close],['Retire from trial',()=>{close();finish(false)}]])
  const lines=['Win to unlock the next rank. Silver adds 35% health and 8% speed. Gold adds 70% health and 16% speed. Stay within 34 m of the arena centre.']
  if(!ready())lines.push('End active contracts, finish work, leave combat and dismount on the surface first.')
  const choices=ranks.map((r,i)=>{
   const best=records[e.id]?.[i]
   const locked=i>0&&!records[e.id]?.[i-1]
   return [r.name+' · '+(locked?'Locked':best?clock(best.ms)+(best.clean?' ◆':''):'+'+r.prize+' Mudmarks'),()=>start(e,i,close),locked||!ready()]
  })
  talk('Echo trials · ◆ Flawless',e.name.split(',')[0],lines,[...choices,['Leave',close]])
 }
 return {get active(){return !!run},stop,offer,
  victory(e){
   if(run?.e!==e)return false
   run.win=1.15;return true
  },
  hurt(){if(run)run.clean=false},
  defeat(){if(run)finish(false)},
  tick(dt){
   if(!run)return
   const {e}=run
   if(run.win){run.win-=dt;if(run.win<=0)finish(true);return}
   if(Math.hypot(e.x-p.x,e.z-p.z)>34){finish(false);return}
   run.age+=dt
   e.trialTime=run.age
  }
 }
}
