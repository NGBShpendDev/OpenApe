// The lobby uses the same native dialog as the slot chooser. Keep room
// identities in memory and only copy the public invitation, never a seat token.
import {dialog,icon} from './ui.js'

const $=id=>document.getElementById(id)
const marks={
 party:'M12 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM1 21v-2a7 6 0 0 1 14 0v2M16 4a4 4 0 0 1 0 8m2 2q5 1 5 7',
 link:'M10 7l3-3a5 5 0 0 1 7 7l-3 3m-3 3-3 3a5 5 0 0 1-7-7l3-3m1 6 8-8',
 rally:'M4 22V3q4-3 8 0t8 0v11q-4 3-8 0t-8 0',
 wave:'M3 14q0 7 7 7t7-7V8q0-2-2-1l-1 4V5q-1-2-3 0v6-8q-2-2-3 0v8-5q-2-2-3 0v8l-2-2Q0 11 3 16M18 3l3-2m-1 5h3',
 leave:'M10 4H3v16h7m-2-8h13m-5-5 5 5-5 5'
}
const mark=id=>`<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="${marks[id]}"/></svg>`
const localOnly=url=>['localhost','127.0.0.1','[::1]'].includes(new URL(url,location.href).hostname)
const cleanCode=value=>value.trim().toUpperCase().replace(/[ ·-]/g,'')
const set=(el,value)=>{if(el.textContent!==String(value))el.textContent=value}

export function createDuoUI({create,join,leave,ping,inviteCode,activity}){
 const entry=document.createElement('button')
 entry.id='duoPlay'
 entry.innerHTML=mark('party')+'<span>Play with a friend</span>'+icon('arrow')
 // Preserve the title's two-arrow shortcut to save slots.
 $('slots').after(entry)
 const hud=document.createElement('section')
 hud.id='duoHud'
 hud.setAttribute('aria-label','Clubhouse')
 hud.innerHTML=`
  <div class="duoHead">
   ${mark('party')}<span id="duoStatus"></span><span id="duoWins"></span>
   <button data-duo="leave" title="Leave room" aria-label="Leave room">${mark('leave')}</button>
  </div>
  <div class="duoPlayer">
   <strong id="duoPeer"></strong><span id="duoRange"></span>
   <progress id="duoHealth" aria-label="Friend health" max="1"></progress>
  </div>
  <div class="duoButtons">
   <button data-duo="code" title="Copy room code"></button>
   <button data-duo="copy" title="Copy invitation link">${mark('link')}<span>Invite</span></button>
   <button data-duo="rally" title="Rally here" aria-label="Rally here">${mark('rally')}</button>
   <button data-duo="wave" title="Wave" aria-label="Wave">${mark('wave')}</button>
  </div>
  <div class="duoActivities" hidden>
    <button data-duo="vaults">Co-op vaults</button>
    <button data-duo="stand">Last stand</button>
    <button data-duo="pvp">Duel</button>
  </div>
  <small id="duoControls"><span>R mount · Hold 1 to strike · F dodge</span><span>Space climb · C descend · F strike</span></small>
  <small id="duoHint"></small>
  <output id="duoNotice" role="status"></output>`
 const el=id=>hud.querySelector('#duo'+id)
 const action=id=>hud.querySelector('[data-duo="'+id+'"]')
 let room,timer,form,connecting=false,resumeCode='',restore,offlineReason=''
 function notice(message){
   clearTimeout(timer)
   el('Notice').textContent=message
   timer=setTimeout(()=>el('Notice').textContent='',4000)
 }
 function resuming(code=''){
   resumeCode=code
   restore=dialog('Returning to your room','<p role="status">Restoring your seat…</p>',null,'Clubhouse')
   restore.querySelector('.dismiss').hidden=true
   restore.oncancel=e=>e.preventDefault()
 }
 function closeRestore(){
   if(restore?.open)restore.close()
   restore=null
 }
 function lobby(){
   let mode=inviteCode||resumeCode?'join':'create'
   const box=dialog('Play with a friend',`
    <form id="duoForm">
     <div class="duoModes">
      <button type="button" data-mode="create">Host a room</button>
      <button type="button" data-mode="join">Join a friend</button>
     </div>
     <label>Your name<input id="duoName" placeholder="Choose a name" autocomplete="nickname" maxlength="20" spellcheck="false"></label>
     <label id="duoKey">Room code<input id="duoCode" placeholder="6 characters" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="10"></label>
     <div class="duoIntro">${icon('dragon')}<div><strong>Lantern Mire</strong>Hunt roaming monsters, raid four vaults, defend the Last Bell or challenge a friend in Tidecourt.</div></div>
     <div id="duoError" role="alert"></div>
     <button type="submit">Create room ${icon('arrow')}</button>
     <small>Temporary session · Solo saves untouched</small>
    </form>`,null,'Clubhouse · Two players')
   form=$('duoForm')
   const name=$('duoName'),code=$('duoCode')
   code.value=cleanCode(inviteCode||resumeCode)
   function select(next){
     mode=next
     for(const b of form.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
     name.placeholder=mode==='join'?'Reed':'Moss'
     $('duoKey').hidden=mode!=='join'
     const submit=form.querySelector('[type=submit]')
     submit.id=mode==='join'?'duoJoin':'duoCreate'
     submit.firstChild.textContent=mode==='join'?'Join room ':'Create room '
     $('duoError').textContent=''
   }
   select(mode)
   for(const b of form.querySelectorAll('[data-mode]'))b.onclick=()=>{
     select(b.dataset.mode)
     if(mode==='join'&&!code.value)code.focus()
     else name.focus()
   }
   form.onsubmit=e=>{
     e.preventDefault()
     if(connecting)return
     const key=cleanCode(code.value)
     if(mode==='join'&&!/^[A-Z0-9]{6}$/.test(key)){
       $('duoError').textContent='Enter the six characters on your friend’s invitation.'
       code.select()
       return
     }
     const handle=name.value.trim()||name.placeholder
     if(!/^[\p{L}\p{N} _'-]+$/u.test(handle.normalize('NFC'))){
       $('duoError').textContent='Use letters, numbers, spaces, apostrophes, underscores or dashes.'
       name.select()
       return
     }
     busy(true)
     if(mode==='join')join(handle,key)
     else create(handle)
   }
   box.oncancel=e=>{if(connecting)e.preventDefault()}
   name.focus({preventScroll:true})
 }
 function busy(value){
   connecting=value
   form.inert=value
   form.setAttribute('aria-busy',String(value))
   $('system').querySelector('.dismiss').disabled=value
   $('duoError').textContent=value?'Connecting to the clubhouse…':''
 }
 function error(message){
   if(room)return notice(message)
   closeRestore()
   if(!form?.isConnected||!$('system').open)lobby()
   busy(false)
   $('duoError').textContent=message
   const input=$('duoKey').hidden?$('duoName'):$('duoCode')
   input.focus()
   input.select()
 }
 function connected(data){
   room=data
   connecting=false
   closeRestore()
   if(form?.isConnected&&$('system').open)$('system').close()
   action('code').textContent=room.code
   action('code').setAttribute('aria-label','Copy room code '+room.code)
   $('loading').append(hud)
   update({online:true,peer:null})
 }
 function playing(){
   $('overlay').append(hud)
 }
 function lost(message){
   offlineReason=message||'This session ended.'
   hud.classList.add('ended')
   action('leave').textContent='Leave room'
   notice('')
   update({online:false})
 }
 function update({mode,peer,distance,bearing,drafting,wins,online}){
   if(!room)return
   if(offlineReason)online=false
   const together=online&&peer?.online
   hud.classList.toggle('together',!!together)
   hud.classList.toggle('lost',!online)
   set(el('Status'),offlineReason?'Session ended':online?'Clubhouse · '+(together?'2/2':'1/2'):'Reconnecting…')
   set(el('Wins'),wins&&!offlineReason?'◆ '+wins:'')
   el('Wins').title='Training wins'
   set(el('Peer'),offlineReason?'Return to title':peer?.name||'Invite a friend')
   set(el('Range'),!online?'Offline':!peer?'Seat open':!peer.online?'Returning…':peer.seq<0?'Arriving…':
    (drafting?'Slipstream · ':peer.ride===3?'Flying · ':peer.ride>=0?'Riding · ':'')+(Number.isFinite(distance)?Math.round(distance)+' m '+(bearing||''):'Joining…'))
   el('Health').hidden=!together
   if(together)el('Health').value=peer.hp??1
   for(const key of ['wave','rally'])action(key).hidden=!together
   hud.querySelector('.duoActivities').hidden=!together||mode!=='world'||peer.seq<0
   action('copy').hidden=!!together||!online
   action('code').hidden=!!offlineReason
   hud.querySelector('.duoButtons').hidden=!!offlineReason
   set(el('Hint'),offlineReason||(!online?'Trying to restore your seat.':peer?'':localOnly(room.url)?'Local only · Open the link on this device.':'Share the link or the room code.'))
 }
 async function copy(link){
   const value=link?room.url:room.code
   try{
     await navigator.clipboard.writeText(value)
     notice(link?'Invite link copied.':'Room code copied.')
   }catch{
     // Clipboard APIs are unavailable over ordinary LAN HTTP.
     const box=dialog(link?'Invite link':'Room code',`<div class="duoManual"><input readonly aria-label="Invitation"><p>Copy the selected text to share with your friend.</p></div>`,null,'Clubhouse')
     const input=box.querySelector('input')
     input.value=value
     input.focus()
     input.select()
   }
 }
 action('code').onclick=()=>copy(false)
 action('copy').onclick=()=>copy(true)
 for(const key of ['vaults','stand','pvp'])action(key).onclick=()=>activity(key)
 for(const key of ['wave','rally'])action(key).onclick=()=>ping(key)
 action('leave').onclick=()=>{
   const box=dialog('Leave the room?',`<div class="pauseList"><button id="duoStay">Stay in the world</button><button id="duoExit">Leave room</button></div><p>This releases your seat and ends your temporary adventure.</p>`,null,'Clubhouse')
   $('duoStay').onclick=()=>box.close()
   $('duoExit').onclick=()=>{box.close();leave()}
 }
 entry.onclick=()=>lobby()
 if(inviteCode)lobby()
 return {error,connected,update,notice,playing,resuming,lost}
}
