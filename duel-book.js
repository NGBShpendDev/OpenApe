import {styles,schools} from './styles.js'
import {allWeapons} from './art/armory/catalog.js'
import {ledger,disciplines,specializations,grips,apexEffects,reactions} from './duel-kit.js'

export function combatBook(save,persist,enter,release){
 const dialog=document.createElement('dialog')
 dialog.id='duelBook'
 dialog.setAttribute('aria-label','Combat disciplines')
 document.body.append(dialog)
 let id,tab=0,busy=false
 const button=(field,value,text,selected=false,locked=false)=>
   '<button type="button" data-'+field+'="'+value+'" aria-pressed="'+selected+'" '+(locked?'disabled':'')+'>'+text+'</button>'
 function render(){
   const {style,arm,key,weapon,expert}=ledger(save,id),s=disciplines[id],n=s.names
   const track=allWeapons.find(x=>x.id===key)
   const options=[s.passives,specializations[id].map((text,i)=>(i?'Timed H → H · ':'Evade attack → finisher · ')+text),
     apexEffects[id].map((description,i)=>(i?n.crown:n.apex)+' · '+description)]
   const sections=options.map((choices,i)=>{
     const need=[0,8,24][i]
     return '<section><h3>'+['Foundation','Advanced technique','Apex · Z'][i]+' <small>'+(style.xp>=need?'Choose one':need+' insight')+'</small></h3><div class="duelPair">'+
       choices.map((text,j)=>button('pick',i+','+j,text,style.picks[i]===j,style.xp<need)).join('')+'</div></section>'
   }).join('')
   const moves=[['L → L → L','LLL'],['H → L → L','HLL'],['H → H','HH'],['L → H','LH'],['Air L','air'],['Air H','dive'],['LL / HL → H','drive'],['+ A or D','wheel'],['+ S','retreat'],['Hold H','charge'],['0.62 – 0.84 s','perfect'],['Evade → L','evade'],['Block → L','punish'],['Perfect → L','counter']]
   const pages=[
    '<p>'+s.identity+'</p>'+sections+'<footer>'+button('pick','2,-1','Use standard Z',style.picks[2]===-1)+'<small>Earn insight with confirmed strikes and first drill clears.</small></footer>',
    '<p><b>,</b> Light (L) &nbsp; <b>.</b> Heavy (H) &nbsp; <b>X</b> Parry or hold to block &nbsp; <b>F</b> Evade</p><div class="duelList">'+moves.map(([key,r])=>'<div><b>'+key+'</b>'+n[r]+'</div>').join('')+'</div><p>Press 95–225 ms after contact for +16% damage and 4 energy. A timed finisher reopens the heavy branch. Heavy attacks cost 10 energy. Blocking spends stamina per hit.</p>',
    '<p>'+track.name+' · '+track.kind+' &nbsp; / &nbsp; '+weapon.xp+' confirmed strikes</p><h3>'+arm[0]+' · '+arm[2]+'</h3><p>'+grips[arm[1]][3]+'. Press <b>;</b> for 16 energy. Recovers in 3 s.</p><progress max="24" value="'+weapon.xp+'"></progress><p>'+(weapon.xp<6?'Land '+(6-weapon.xp)+' more strikes to learn this art.':'Weapon art learned.')+' '+(expert?'Mastered · use after a combo opener or defense for a second hit.':'At 24 strikes, complete all three seals to gain a second hit after a combo opener or defense.')+'</p><div class="duelList">'+['finish','counter','perfect'].map((x,i)=>'<div><b>'+(weapon.seals.includes(x)?'◆':'◇')+'</b>'+['Finisher','Retaliation','Perfect charge'][i]+'</div>').join('')+'</div><p>Switch weapons with [ and ] outside the court. Each weapon keeps its own record.</p>',
    '<p>Mix two different elements on one target within 4 seconds. Each reaction consumes both. Spells, dragon breath and weapon arts share the same target.</p><div class="duelList">'+Object.entries(reactions).map(([k,v])=>'<div><b>'+k.replace('-',' + ')+'</b>'+v.name+' · '+v.effect+'</div>').join('')+'</div><small>Break pressures guard. Shell grants protection. Vigor restores stamina. Mark primes Fireburst.</small>'
   ]
   dialog.style.setProperty('--duelTone',styles[id].color)
   const mouse=save.duelMouse?'<small>Click to strike · Shift + click for heavy · Middle click for weapon art · 1 for your original attack</small>':''
   dialog.innerHTML='<header><div><small>MUDTOPIA &nbsp; / &nbsp; COMBAT DISCIPLINES</small><h2>'+styles[id].title+'</h2></div><span>'+style.xp+' insight</span>'+button('dismiss',1,'Close · Esc')+'</header>'+
     '<nav>'+schools.map(key=>button('school',key,styles[key].name,key===id)).join('')+'</nav>'+
     '<nav>'+['Specialize','Move list','Weapon','Elements'].map((text,i)=>button('page',i,text,i===tab)).join('')+'</nav>'+
     '<article>'+pages[tab]+'</article><footer>'+button('mouse',1,'Mouse combos · '+(save.duelMouse?'On':'Off'),save.duelMouse)+'<span><b>Tidecourt</b> &nbsp; '+style.drills.length+' / 8 drills</span>'+button('enter',1,'Enter training  ›')+'</footer>'+mouse+'<output></output>'
 }
 dialog.onclick=async e=>{
   const b=e.target.closest('button')
   if(!b||busy)return
   const {dismiss,school,page,pick,enter:start}=b.dataset
   if(dismiss)return dialog.close()
   if(b.dataset.mouse){save.duelMouse=!save.duelMouse;persist()}
   if(start){
     busy=true;b.textContent='Preparing…'
     try{await enter(id,()=>dialog.open);dialog.close()}
     catch(error){dialog.querySelector('output').textContent=error.message;b.textContent='Enter training  ›'}
     finally{busy=false}
     return
   }
   if(pick){
     const [row,choice]=pick.split(',').map(Number)
     ledger(save,id).style.picks[row]=choice;persist()
   }
   if(school)id=school
   if(page!=null)tab=+page
   render()
 }
 return {dialog,show(school=save.style){
   if(busy)return
   id=school;tab=0;release();render();dialog.showModal()
 }}
}
