// Mastery of each foe, and the feats and titles page. Both read the existing
// save, so earlier progress counts the first time an older journey opens.
import {transact} from './wallet.js'
import {discoveries} from './outlands.js'
import {levelForXP} from './experience.js'

export const masteryRanks=[{name:'Studied',field:5,major:1,bonus:.03},{name:'Hunter',field:20,major:4,bonus:.06},{name:'Master',field:50,major:9,bonus:.1}]
const whole=n=>Number.isSafeInteger(n)&&n>0?n:0
export function defeatsOf(save,e){
  const seen=whole(save.chronicle?.defeats?.[e.name])
  if(!e.boss&&!e.seal)return seen
  const fallen=e.boss?(save.bosses||0)>>e.boss-1&1:save.seals&e.seal?1:0
  const echoes=Array.isArray(save.trials?.[e.id])?save.trials[e.id].reduce((n,r)=>n+whole(r?.wins),0):0
  return Math.max(seen,fallen)+echoes
}
export function masteryOf(save,e){
  const count=defeatsOf(save,e),key=e.boss||e.seal?'major':'field'
  let rank=0
  while(rank<3&&count>=masteryRanks[rank][key])rank++
  return {count,rank,name:rank?masteryRanks[rank-1].name:'Unstudied',bonus:rank?masteryRanks[rank-1].bonus:0,next:masteryRanks[rank]?.[key]??null}
}
const bits=n=>{let k=0;for(n=n>>>0;n;n&=n-1)k++;return k}
const values=o=>o&&typeof o==='object'?Object.values(o):[]
const wins=save=>values(save.trials).filter(Array.isArray)
export const feats=[
  ['first','Combat','First Blood','Defeat 10 foes',10,s=>s.kills,10,'the Muddy'],
  ['hunter','Combat','Mire Hunter','Defeat 150 foes',150,s=>s.kills,40,'the Hunter'],
  ['reaper','Combat','Tide of Teeth','Defeat 750 foes',750,s=>s.kills,120,'the Relentless'],
  ['counter','Combat','Stillness','Land 25 counters after a perfect dodge or parry',25,s=>s.tally?.counters,40,'the Still'],
  ['duelist','Combat','Read Every Blow','Land 200 counters',200,s=>s.tally?.counters,120,'the Unhurried'],
  ['seals','Story','Seal Breaker','Free all three guardian seals',3,s=>bits(s.seals&7),40,'Sealbreaker'],
  ['crown','Story','The Borrowed Sun','Claim the crown',1,s=>s.crowned?1:0,60,'the Crowned'],
  ['embers','Story','Four Embers','Defeat all four sovereigns',4,s=>bits(s.bosses&15),120,'Sovereign’s Bane'],
  ['echo','Combat','Second Hearing','Win an Echo trial',1,s=>wins(s).length,30,'the Echo'],
  ['flawless','Combat','Untouched','Win three Echo trials without a scratch',3,s=>wins(s).flat().filter(r=>r?.clean).length,100,'the Untouched'],
  ['gold','Combat','Golden Echoes','Clear gold rank on five Echo trials',5,s=>wins(s).filter(r=>r[2]).length,150,'the Gilded'],
  ['mire5','Survival','Five Bells','Survive 5 waves of the Endless Mire',5,s=>s.endless?.waves,60,'Ringkeeper'],
  ['mire12','Survival','Undrowned','Survive 12 waves',12,s=>s.endless?.waves,150,'the Undrowned'],
  ['mire20','Survival','The Mire Blinks First','Survive 20 waves',20,s=>s.endless?.waves,300,'the Endless'],
  ['bond','Dragon','Wing and Word','Reach full bond with your dragon',100,s=>Math.floor(s.dragon?.bond||0),50,'Dragonfriend'],
  ['drake','Dragon','Elder Wing','Reach Dragon level 10',10,s=>levelForXP(s.skills?.dragon?.xp||0),80,'Dragonlord'],
  ['race','Dragon','Clear Air','Finish a sky race',1,s=>values(s.sky).filter(r=>r?.ms).length,30,'the Skybound'],
  ['races','Dragon','Every Hoop','Earn gold in all five sky races',5,s=>values(s.sky).filter(r=>r?.medal===3).length,250,'Stormracer'],
  ['tamer','World','Good Company','Tame two mounts',2,s=>s.tamed?.length,30,'the Kindly'],
  ['road6','World','Off the Map','Survey 6 high-road landmarks',6,s=>discoveries(s),50,'the Wayfarer'],
  ['road24','World','Every Stone Named','Survey all 24 landmarks',24,s=>discoveries(s),200,'the Cartographer'],
  ['house','Home','Four Walls','Finish the house at Cypress Rise',3,s=>s.house,60,'of Cypress Rise'],
  ['trade','Home','Honest Work','Reach level 10 in any trade',10,s=>Math.max(0,...['fishing','cooking','woodcutting','foraging','construction','mining'].map(k=>levelForXP(s.skills?.[k]?.xp||0))),60,'the Handy'],
  ['wealth','Home','Heavy Purse','Earn 2,500 Mudmarks in all',2500,s=>s.purse?.earned,80,'the Prosperous']
].map(([id,group,name,note,goal,read,prize,title])=>({id,group,name,note,goal,prize,title,value:s=>Math.min(goal,Math.max(0,Number(read(s))||0))}))

export function ledger(save){
  const old=save.feats,known=Array.isArray(old?.done)?feats.filter(f=>old.done.includes(f.id)).map(f=>f.id):[]
  const title=known.includes(old?.title)?old.title:null
  return save.feats={done:known,title}
}
export const titleOf=save=>feats.find(f=>f.id===save.feats?.title&&save.feats.done?.includes?.(f.id))?.title||''
// Pays each feat once and returns the ones earned now.
export function claim(save){
  const book=ledger(save),now=feats.filter(f=>!book.done.includes(f.id)&&f.value(save)>=f.goal)
  for(const f of now){book.done.push(f.id);transact(save,f.prize,'Feat · '+f.name)}
  return now
}
export function openFeats(save,dialog,persist,back){
  claim(save)
  const book=ledger(save)
  const box=dialog('Feats & titles',`<p>${book.done.length} / ${feats.length} earned. Tap an earned feat to wear its title.</p><div class="featList">`+feats.map(f=>{
    const n=f.value(save),done=book.done.includes(f.id)
    return `<button data-feat="${f.id}" ${done?'':'disabled'} aria-pressed="${book.title===f.id}"><b>${f.name}</b><small>${f.note}</small><progress max="${f.goal}" value="${n}" aria-label="${f.name}"></progress><span>${done?'“'+f.title+'”':Math.floor(n).toLocaleString('en-US')+' / '+f.goal.toLocaleString('en-US')+' · '+f.prize+' Mudmarks'}</span></button>`
  }).join('')+'</div>',back)
  for(const b of box.querySelectorAll('[data-feat]'))b.onclick=()=>{
    book.title=book.title===b.dataset.feat?null:b.dataset.feat;persist()
    for(const o of box.querySelectorAll('[data-feat]'))o.setAttribute('aria-pressed',String(o.dataset.feat===book.title))
  }
}
