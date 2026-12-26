import {handheld} from './device.js'
import {districts,record} from './marches.js'
import {marches,stones,surveyed,discoveries,passages,lengthLabel,heading} from './outlands.js'
import {trails} from './pilgrimage.js'
import {ports,portState} from './ports.js'
import {interior,vaults,depthIndex,layout,discovery} from './depths.js'
import {height,trailValue} from './world.js'
import {coasts,bearing} from './shoals.js'
import {radius,weights} from './biomes.js'
import {wrecks,territories,newBosses,checkpoints} from './frontier.js'
import {landmarks} from './realm.js'

// The HUD requests just its local patch, leaving the full atlas lazy.
export function terrainPatch(left,top,side,stride=1){
 const map=document.createElement('canvas')
 map.width=map.height=side
 const ctx=map.getContext('2d'),image=ctx.createImageData(side,side),data=image.data
 const hues=[[137,79,54],[114,150,165],[52,112,89],[89,74,109]]
 for(let v=0;v<side;v++)for(let u=0;u<side;u++){
   const x=u*stride+left,z=v*stride+top,d=Math.hypot(x,z)
   if(d>radius)continue
   const i=4*(u+side*v),h=height(x,z),road=h>=0?trailValue(x,z):0,w=d>402?null:weights(x,z)
   const grain=((Math.imul(x,132751)^Math.imul(z,497523))&31)*.6-9
   const light=Math.min(62,Math.max(-48,(h-height(x-2,z-2))*32))+grain+Math.min(42,h*4)
   for(let c=0;c<3;c++){
     const base=[95,105,66][c]
     let color=base
     if(!w)color=hues[coasts[bearing(x,z)].element-1][c]
     else for(let j=0;j<4;j++)color+=w[j]*(hues[j][c]-base)
     const land=color+light+(Math.floor(h*3)%6===0?6:0)
     const sea=[20,54,62][c]+grain*.4+Math.max(0,1+h*2)*25
     data[i+c]=h<0?sea:land+road*([211,172,100][c]-land)*.88
   }
   data[i+3]=255
 }
 ctx.putImageData(image,0,0)
 return map
}

let base
export function drawAtlas(sheet,p,save,quest,route,change,sites=[],travel,back){
 const inside=depthIndex(p.x)
 if(inside>=0)return underground(sheet,p,save,quest,inside)
 const wrap=document.createElement('div')
 wrap.className='worldMap'
 wrap.innerHTML=`<section>
  <canvas width="1280" height="1280" tabindex="0" aria-label="Atlas. Drag or use arrows to pan, plus and minus to zoom. Click or press Enter to mark a point."></canvas>
  <div class="mapTools"><button data-tool="minus" aria-label="Zoom out">−</button><button data-tool="plus" aria-label="Zoom in">+</button><button data-tool="home">World</button><button data-tool="here">Locate me</button><button data-tool="goal">Quest</button></div>
 </section><aside>
  <header><small>THE HIGH ROAD</small><b>${discoveries(save)} / 24 surveyed</b></header>
  <div class="chapterView" hidden><b></b><button data-tool="journal">‹ Journal</button><button data-tool="pin">Mark stop</button></div>
  <input type="search" aria-label="Find a place" placeholder="Search the atlas" maxlength="48">
  <div class="mapTabs"><button>Landmarks</button><button>Places</button><button>Travel</button></div>
  <div class="mapList"></div>
  <div class="routeStops" aria-label="Planned stops"></div>
  <div class="mapStatus" role="status"></div>
  <div class="mapTools"><button data-tool="add" aria-pressed="false">Add stop</button><button data-tool="undo">Undo</button><button data-tool="clear">Clear</button></div>
 </aside>`
 sheet.append(wrap)
 const $=s=>wrap.querySelector(s),tool=s=>$('[data-tool="'+s+'"]')
 const canvas=$('canvas'),g=canvas.getContext('2d'),list=$('.mapList'),status=$('.mapStatus'),search=$('input')
 const tabs=[...wrap.querySelectorAll('.mapTabs button')]
 const travelList=passages(save).map((a,index)=>({...a,index,type:'Passage'}))
 const wild=stones.map(a=>({...a,type:marches[a.i].name,done:surveyed(save,a)}))
 const places=[]
 const place=(name,[x,z],type,done=false)=>places.push({x,z,name,type,done})
 place('Lantern Mire',[0,12],'Home')
 place('Cypress Rise',[0,32],'Home')
 for(const d of coasts){
   const region=districts[d.i],log=record(save,d.i)
   place(region.village,region.residents[0],region.npc+' · Village',log.helped)
   place(region.name,region.gate,'Dungeon',log.taken)
   place(region.beast,region.nests[0],'Hunt')
   const town=ports[d.i]
   place(town.village,d.camp,d.name,save.coast?.camps&1<<d.i)
   place(town.name,town.gate,'Dungeon',portState(save,d.i).taken)
   place(d.name+' beacon',d.spire,'Beacon',save.coast?.lit&1<<d.i)
   place(d.task==='hunt'?d.beast:d.name+' '+(d.task==='cipher'?'dial':'lens'),d.trial,d.task==='hunt'?'Hunt':d.task==='cipher'?'Dial':'Lens',save.coast?.keys&1<<d.i)
 }
 for(const [i,d] of vaults.entries()){
   const v=discovery(save,i)
   place(d.village,checkpoints[i+1].slice(1),territories[i].npc)
   if(v.known)place(d.name,d.gate,'Vault',v.taken)
   place(territories[i].boss,newBosses[i].slice(2,4),'Boss',save.bosses&1<<i)
 }
 for(const [i,[name,x,z]] of wrecks.entries())if(!(save.story.pages&1<<i))place(name,[x,z],'Wreck')
 for(const a of sites)if(a.kind==='trace'){
   const s=discovery(save,a.district).witness
   if(s?.started&&(!s.done||!a.j))place(trails[a.district].labels[a.j],[a.x,a.z],'Trail',s.done||s.marks&1<<a.j)
 }
 for(const [name,x,z] of landmarks.slice(1,9))if(!places.some(a=>a.name===name))place(name,[x,z],'Mire')
 const groups=[wild,places,travelList],distance=a=>Math.hypot(a.x-p.x,a.z-p.z)
 groups.forEach(group=>group.sort((a,b)=>distance(a)-distance(b)))
 const mid=640,R=598,scale=R/radius,tau=2*Math.PI
 let x0=0,z0=0,k=scale,tab=0,add=false,chosen,drag,pending=false,shown=[],targets=[]
 const X=x=>mid+(x-x0)*k,Y=z=>mid+(z-z0)*k
 const limit=(x,r=radius)=>Math.max(-r,Math.min(r,x))
 const label=(a)=>heading(a.x-p.x,a.z-p.z)+' · '+lengthLabel(distance(a))
 function dot(x,y,r,fill,line,width=3){
   g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=fill;g.fill();g.strokeStyle=line;g.lineWidth=width;g.stroke()
 }
 function text(title,x,y,color='#ffedbf',size=28){
   g.font='600 '+size+'px Cinzel,serif';g.lineJoin='round';g.lineWidth=8;g.strokeStyle='#071421'
   g.strokeText(title,x,y);g.fillStyle=color;g.fillText(title,x,y)
 }
 function draw(){
   pending=false
   g.clearRect(0,0,1280,1280);g.textAlign='center';g.textBaseline='middle'
   dot(mid,mid,R+14,'#09121f','#b18c53')
   g.save();g.beginPath();g.arc(mid,mid,R,0,tau);g.clip()
   g.fillStyle='#081724';g.fillRect(0,0,1280,1280)
   if(base?.naturalWidth||base?.getContext)g.drawImage(base,X(-radius),Y(-radius),radius*2*k,radius*2*k)
   g.strokeStyle='#e6c98b24';g.lineWidth=1.5;g.beginPath()
   const grid=k>2?50:200
   for(let j=-1400;j<=1400;j+=grid){
     g.moveTo(X(j),0);g.lineTo(X(j),1280);g.moveTo(0,Y(j));g.lineTo(1280,Y(j))
   }
   g.stroke()
   const detail=k>.98
   if(!detail){
     for(const m of marches){
       const [x,z]=coasts[m.i].at(908)
       text(m.name,X(x),Y(z)-(m.i===2||m.i===6?35:8),'#ffe09d',31)
       const [u,v]=coasts[m.i].at(568)
       text(coasts[m.i].name,X(u),Y(v)+(m.i%2?0:8),'#c7eee1',26)
     }
   }
   targets=[]
   const visible=search.value.trim()?shown:tab===2?travelList:detail?[...wild,...places]:tab===0?wild:places.filter(a=>a.type==='Dungeon'||a.type==='Home'||a.type==='Vault')
   const boxes=[]
   for(const a of visible){
     const x=X(a.x),y=Y(a.z)
     if(Math.hypot(x-mid,y-mid)>R-10)continue
     const color=a.done?'#91f7d6':a.index!=null?'#a7eafa':a.type==='Dungeon'||a.type==='Vault'?'#e2b2ff':'#ffcf7c'
     targets.push(a)
     dot(x,y,a===chosen?21:14,'#111926',color)
     if(a.done||a.index!=null)text(a.done?'✓':'✧',x,y+2,color,22)
     else if(a.j===1||a.type==='Dungeon'||a.type==='Vault')text('◇',x,y+1,color,22)
     else dot(x,y,a.j===0?7:4,color,color,1)
     if(detail||a===chosen||tab===2||search.value){
       const width=a.name.length*8+16
       if(!boxes.some(([u,v,w])=>Math.abs(u-x)<width+w&&Math.abs(v-y)<34)){
         text(a.name,x,y+38,color,26);boxes.push([x,y,width])
       }
     }
   }
   g.beginPath();g.moveTo(X(p.x),Y(p.z))
   for(const [x,z] of route)g.lineTo(X(x),Y(z))
   g.strokeStyle='#091d28';g.lineWidth=8;g.stroke();g.lineWidth=4;g.strokeStyle='#7affea';g.setLineDash([13,8]);g.stroke();g.setLineDash([])
   text('◆',X(quest[1]),Y(quest[2]),'#ffd04a',40)
   route.forEach(([x,z],i)=>{dot(X(x),Y(z),21,'#104843','#86ffe8');text(i+1,X(x),Y(z)+1,'#dffff1',26)})
   dot(X(p.x),Y(p.z),12,'white','#0c1824',4);dot(X(p.x),Y(p.z),21,'transparent','#fff',2)
   g.restore()
   for(let j=0;j<120;j++){
     g.save();g.translate(mid,mid);g.rotate(tau*j/120)
     g.fillStyle='#e9c288';g.fillRect(-1.5,-R-10,3,j%5?6:16);g.restore()
   }
   for(const [i,n] of ['N','E','S','W'].entries())text(n,mid+620*Math.sin(tau*i/4),mid-620*Math.cos(tau*i/4),'#ffe7af',31)
   tool('minus').disabled=k<=scale;tool('plus').disabled=k>=6
 }
 function redraw(){if(!pending){pending=true;requestAnimationFrame(draw)}}
 function focus(x,z,zoom){x0=x;z0=z;k=zoom;redraw()}
 const undo=[]
 function edit(next,message){
   undo.push(route)
   if(undo.length>16)undo.shift()
   route=next;change(route);update(message)
 }
 function update(message){
   let sum=0,a=p.x,b=p.z
   for(const [x,z] of route){sum+=Math.hypot(x-a,z-b);a=x;b=z}
   status.textContent=message||(route.length?route.length+' / 5 stops · '+lengthLabel(sum)+' direct':(handheld?'Tap to pin · Drag to pan · + and − to zoom':'Click to pin · Drag to pan · Scroll to zoom'))
   const stops=$('.routeStops')
   stops.replaceChildren()
   stops.hidden=tab===2||!route.length
   for(const [i,[x,z]] of route.entries()){
     const row=document.createElement('div')
     const point=wild.find(a=>a.x===x&&a.z===z)||places.find(a=>a.x===x&&a.z===z)
     const title=point?.name||'Waypoint '+(i+1)
     row.innerHTML='<button><i>'+(i+1)+'</i><span></span></button><button aria-label="Remove stop '+(i+1)+'">×</button>'
     row.querySelector('span').textContent=title
     row.firstChild.onclick=()=>focus(x,z,2.5)
     row.lastChild.onclick=()=>edit(route.filter((_,j)=>i!==j))
     stops.append(row)
   }
   tool('clear').disabled=!route.length
   tool('undo').disabled=!undo.length
   tool('add').setAttribute('aria-pressed',add)
   redraw()
 }
 function mark(x,z,extra=false){
   if(Math.hypot(x,z)>radius)return update('Outside the charted waters')
   if((extra||add)&&route.length===5)return update('Five stops marked · Undo to change the last')
   if((extra||add)&&route.some(([u,v])=>Math.hypot(x-u,z-v)<4))return update('Already on your route')
   edit(extra||add?[...route,[x,z]]:[[x,z]])
 }
 function browse(){
   const term=search.value.toLowerCase().trim()
   search.placeholder=tab===2?'Find an unlocked passage':'Search the atlas'
   chosen=null;list.replaceChildren()
   shown=(term&&tab!==2?[...wild,...places]:groups[tab]).filter(a=>(a.name+' '+a.type).toLowerCase().includes(term))
   tabs.forEach((b,j)=>b.setAttribute('aria-pressed',String(tab===j)))
   for(const a of shown){
     const row=document.createElement('button')
     row.innerHTML='<span><b>'+a.name+'</b><small>'+a.type+' · '+label(a)+'</small></span><i>'+(a.done?'✓':tab===2?'⇄':'◇')+'</i>'
     row.onclick=()=>{
       chosen=a
       const zoom=a.id==null?2.5:1.65
       const anchor=a.id==null?a:marches[a.i].points[0]
       focus((a.x+anchor.x)/2,(a.z+anchor.z)/2,zoom)
       for(const r of list.children)r.removeAttribute('aria-current')
       row.setAttribute('aria-current','true')
       if(tab!==2)return mark(a.x,a.z)
       update()
       const go=document.createElement('button')
       go.textContent='Travel to '+a.name+' · Set return point'
       go.onclick=()=>{if(!travel(a.index))update('Land, dismount and finish combat or timed events first.')}
       status.replaceChildren(go)
     }
     list.append(row)
   }
   if(!shown.length)list.textContent='No matches. Try another place name.'
   list.scrollTop=0
   update(tab===2?'Select a passage to travel. Survey orreries to unlock more.':null)
 }
 tabs.forEach((b,i)=>b.onclick=()=>{tab=i;search.value='';browse()})
 search.oninput=browse
 search.onkeydown=e=>{if(e.code==='Enter'){e.preventDefault();list.querySelector('button')?.click()}}
 tool('clear').onclick=()=>{add=false;edit([])}
 tool('undo').onclick=()=>{route=undo.pop();change(route);update()}
 tool('add').onclick=()=>{add=!add;update(add?'Appending stops · Select a place or click the map':null)}
 tool('goal').hidden=false
 tool('goal').onclick=()=>{focus(quest[1],quest[2],3);update(quest[0])}
 tool('home').onclick=()=>focus(0,0,scale)
 tool('here').onclick=()=>focus(p.x,p.z,3.6)
 function zoom(factor,u=0,v=0){
   const next=Math.min(6,Math.max(scale,k*factor))
   if(next===scale)return focus(0,0,scale)
   focus(limit(x0+u/k-u/next),limit(z0+v/k-v/next),next)
 }
 tool('minus').onclick=()=>zoom(.63);tool('plus').onclick=()=>zoom(1.6)
 function coords(e){
   const b=canvas.getBoundingClientRect()
   return [1280*(e.clientX-b.left)/b.width-mid,1280*(e.clientY-b.top)/b.height-mid]
 }
 canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-limit(e.deltaY,200)*.004),...coords(e))}
 canvas.onpointerdown=e=>{
   if(e.button||drag)return
   canvas.setPointerCapture(e.pointerId)
   const [u,v]=coords(e);drag={u,v,x0,z0,id:e.pointerId}
 }
 canvas.onpointermove=e=>{
   const [u,v]=coords(e)
   if(!drag){
     const hit=targets.find(a=>Math.hypot(X(a.x)-mid-u,Y(a.z)-mid-v)<26)
     canvas.title=hit?hit.name+' · '+label(hit):''
     return
   }
   if(e.pointerId!==drag.id)return
   if(Math.hypot(u-drag.u,v-drag.v)>9)drag.moved=true
   if(drag.moved)focus(limit(drag.x0+(drag.u-u)/k),limit(drag.z0+(drag.v-v)/k),k)
 }
 canvas.onpointercancel=()=>drag=null
 canvas.onpointerup=e=>{
   if(!drag||e.pointerId!==drag.id)return
   const tap=!drag.moved;drag=null
   const [u,v]=coords(e)
   if(!tap||Math.hypot(u,v)>R)return
   const hit=targets.find(a=>Math.hypot(X(a.x)-mid-u,Y(a.z)-mid-v)<26)
   if(hit&&tab===2){
     const button=list.children[shown.indexOf(hit)]
     button?.click();button?.scrollIntoView({block:'nearest'})
     return
   }
   mark(hit?.x??x0+u/k,hit?.z??z0+v/k,e.shiftKey)
 }
 canvas.onkeydown=e=>{
   const pan={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.code]
   if(pan)focus(limit(x0+pan[0]*95/k),limit(z0+pan[1]*95/k),k)
   else if(e.key==='+'||e.key==='=')zoom(1.6)
   else if(e.key==='-')zoom(.63)
   else if(e.key==='Enter')mark(x0,z0,e.shiftKey)
   else return
   e.preventDefault();e.stopPropagation()
 }
 if(!base){
   base=new Image()
   base.onerror=()=>{base=terrainPatch(-radius,-radius,radius/2,4);redraw()}
   base.src='art/high-road.webp'
 }
 if(!base.complete&&base.decode)base.decode().then(redraw,redraw)
 if(back){
   const panel=$('.chapterView')
   panel.hidden=false
   panel.querySelector('b').textContent=quest[0]
   tool('journal').onclick=back
   tool('pin').onclick=()=>mark(quest[1],quest[2])
   focus(quest[1],quest[2],3)
 }
 browse();draw()
}

function underground(sheet,p,save,quest,i){
 const d=interior(i),state=i>=12?record(save,i-12):i>=4?portState(save,i-4):discovery(save,i),{cx,cells,shrines,wing}=layout(i)
 const canvas=document.createElement('canvas'),info=document.createElement('div')
 sheet.querySelector('h2').textContent=d.name
 canvas.width=canvas.height=1024
 canvas.style.cursor='default'
 canvas.setAttribute('aria-label',d.name+' floor plan. '+quest[0])
 info.className='cartography'
 info.textContent='◆  '+quest[0]+'    ·    '+(state.taken?d.relic+' recovered':'Reward · '+d.gift)
 sheet.append(canvas,info)
 const g=canvas.getContext('2d'),X=x=>512+(x-cx)*10,Y=z=>872+z*10
 const accent=i>=4?'#'+d.hue.toString(16).padStart(6,'0'):territories[i].css
 g.fillStyle='#04131ab3';g.fillRect(0,0,1024,1024)
 for(const n of [8,0]){
   g.fillStyle=n?'#8f784f':'#1a3637'
   for(const [u,z] of cells)g.fillRect(X(cx+u)-60-n,Y(z)-60-n,121+2*n,121+2*n)
 }
 g.fillStyle='#ffffff0a'
 for(let x=32;x<1024;x+=40)for(let z=32;z<1024;z+=40)g.fillRect(x,z,3,3)
 g.fillStyle='#8f784f';g.fillRect(320,Y(-42)-4,384,8)
 g.fillStyle=state.lit===3?'#1a3637':'#d4785f';g.fillRect(452,Y(-42)-4,121,8)
 function label(name,x,y,color='#eed3a0',size=26){
   g.textAlign='center';g.font='600 '+size+'px Cinzel,serif';g.lineJoin='round'
   g.lineWidth=7;g.strokeStyle='#08141b';g.strokeText(name,x,y)
   g.fillStyle=color;g.fillText(name,x,y)
 }
 label('N',512,48,accent)
 label(d.relic,512,Y(-74)-20)
 label(d.warden.split(',')[0]+(state.fallen&4?'  ✓':''),512,Y(-62)+18)
 label(state.lit===3?'Unsealed':'Sealed',512,Y(-42)-24,state.lit===3?accent:'#f89577',21)
 for(const [n,[x,z]] of shrines.entries()){
   label(d.wing[n],X(x),Y(z)-85,accent)
   label(state.lit&(1<<n)?'✓':'✧',X(x),Y(z)+11,accent,38)
 }
 if(wing){
   const u=X(wing.x),s=state.witness
   g.fillStyle=s?.open?'#81e5ba':'#cf735a'
   g.fillRect(u-59,Y(wing.door)-4,118,8)
   label(s?.solved?'⇄':s?.open?'✦':'◇',u,Y(wing.z)+9,accent,35)
   label(trails[i].hall,u,Y(wing.z)+92,accent,22)
 }
 label('Exit',512,975)
 label('◆',X(quest[1]),Y(quest[2])+12,'#f3c359',34)
 g.beginPath();g.arc(X(p.x),Y(p.z),12,0,Math.PI*2)
 g.lineWidth=6;g.strokeStyle='#0b1819';g.fillStyle='#fff';g.fill();g.stroke()
}
