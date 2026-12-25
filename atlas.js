import {trails} from './pilgrimage.js'
import {ports,portState} from './ports.js'
import {interior,vaults,depthIndex,layout,discovery} from './depths.js'
import {height,trailValue} from './world.js'
import {coasts,bearing} from './shoals.js'
import {radius,weights} from './biomes.js'
import {wrecks,territories,newBosses,checkpoints} from './frontier.js'
import {landmarks} from './realm.js'

// Two metres per atlas texel, one for the local radar. The cartographer uses the same elevation and path
// samples as the ground shader so the fords and ridges match the game.
let terrain
function relief(){
 if(terrain)return terrain
 return terrain=terrainPatch(-radius,-radius,radius,2)
}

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

export function drawAtlas(sheet,p,save,quest,pin,change,sites=[]){
 const inside=depthIndex(p.x)
 if(inside>=0)return underground(sheet,p,save,quest,inside)
 const canvas=document.createElement('canvas'),info=document.createElement('div')
 canvas.width=canvas.height=1024
 canvas.setAttribute('aria-label','Map of Mudtopia. Click to set a waypoint.')
 info.className='cartography'
 info.innerHTML='<span>'+(save.story?.roam?'Free roam':'◆ Objective')+' &nbsp; <i>● You</i> &nbsp; ✧ Passage &nbsp; · &nbsp; Click to mark</span> <button>Zoom in</button> <button>Clear pin</button>'
 sheet.append(canvas,info)
 const [zoom,clear]=info.querySelectorAll('button')
 const g=canvas.getContext('2d'),tau=Math.PI*2,base=relief()
 let close=false,x0=0,z0=0,k=1
 const X=x=>512+(x-x0)*k,Y=z=>512+(z-z0)*k
 function ring(x,y,r,color,width=2,fill){
   g.beginPath();g.arc(x,y,r,0,tau)
   if(fill){g.fillStyle=fill;g.fill()}
   g.lineWidth=width;g.strokeStyle=color;g.stroke()
 }
 function type(name,x,y,color='#fff0cc',size=25){
   g.fillStyle=color;g.font='600 '+size+'px Cinzel, serif';g.strokeStyle='#0a1018de';g.lineJoin='round'
   g.lineWidth=7;g.strokeText(name,x,y);g.fillText(name,x,y)
 }
 function mark(x,z,color,dim){
   g.save();g.translate(X(x),Y(z));g.rotate(.7854)
   g.fillStyle=color;g.strokeStyle='#0d171a';g.lineWidth=4
   g.fillRect(-dim,-dim,dim*2,dim*2);g.strokeRect(-dim,-dim,dim*2,dim*2)
   g.restore()
 }
 function render(){
   clear.disabled=!pin
   g.clearRect(0,0,1024,1024)
   g.textAlign='center';g.textBaseline='middle'
   ring(512,512,504,'#c1a16b99',1,'#09191e')
   g.save();g.beginPath();g.arc(512,512,490,0,tau);g.clip()
   g.drawImage(base,X(-radius),Y(-radius),2*k*radius,2*k*radius)
   g.strokeStyle='#ffeeaf26';g.lineWidth=1.5
   g.beginPath()
   for(let j=-750;j<=750;j+=50){
     g.moveTo(X(j),0);g.lineTo(X(j),1024);g.moveTo(0,Y(j));g.lineTo(1024,Y(j))
   }
   g.stroke()
   for(const d of coasts){
     const [x,z]=d.camp,known=save.coast?.camps&1<<d.i,lit=save.coast?.lit&1<<d.i
     const [u,v]=d.at(585)
     if(!close)type(d.name,X(u),Y(v)+(d.i===2||d.i===6?-31:0),lit?'#9cffcb':'#ffdfaa',24)
     type(known?'✧':'◇',X(x),Y(z),known?'#ffdb90':'#bbc5c0',32)
     type(lit?'✓':'♜',X(d.spire[0]),Y(d.spire[1]),lit?'#95efc5':'#ffe7c0',29)
     if(close){
       const village=ports[d.i],[a,b]=village.gate
       type(village.village,X(x),Y(z)+34)
       type(portState(save,d.i).taken?'✓':'◈',X(a),Y(b),'#b2ffee',31)
       type(village.name,X(a),Y(b)+30,'#b2ffee',19)
       type(d.task==='hunt'?'Hunt':d.task==='cipher'?'Dial':'Lens',X(d.trial[0]),Y(d.trial[1]))
     }
   }
   for(let i=0;i<4;i++){
    const r=territories[i],b=newBosses[i],x=X(b[2]),y=Y(b[3])
    if(!close)type(r.name,X(r.x*259),Y(r.z*260)+(r.x?-47:r.z>0?58:-60),r.css,20)
    type(save.bosses&(1<<i)?'✓':'♛',x,y,'#ffb79d',38)
    if(close)type(r.boss,x,y+35,'#fff2d5',21)
    const [,u,v]=checkpoints[i+1]
    type('✧',X(u),Y(v),save.story?.met&(1<<i)?'#ffdc91':'#c0c8c7',36)
    const d=vaults[i],state=discovery(save,i)
    if(close){
      type(d.village,X(u),Y(v)+39)
      type(r.npc,X(u),Y(v)+69,r.css,21)
    }
    if(state.known){
      const [a,b]=d.gate
      type(state.taken?'✓':'♜',X(a),Y(b),r.css,32)
      if(close)type(d.name,X(a),Y(b)+38,r.css,22)
    }
   }
   for(const a of sites){
     if(a.kind!=='trace')continue
     const i=a.district,s=discovery(save,i).witness
     if(!s?.started&&!(s?.seen&1<<a.j)||s?.done&&a.j)continue
     const tracked=save.chronicle?.focus==='trail:'+i
     if(!close&&!tracked&&!s.done)continue
     type(s.done?'⇄':s.marks&1<<a.j?'✓':'✦',X(a.x),Y(a.z),territories[i].css,close?32:22)
     if(close)type(trails[i].labels[a.j],X(a.x),Y(a.z)-22,territories[i].css,17)
   }
   wrecks.forEach(([name,x,z],i)=>{
     if(save.story?.pages&(1<<i))return
     type('⚓',X(x),Y(z),'#ffd797',29)
     if(close)type(name,X(x),Y(z)+35)
   })
   for(const [name,u,v] of landmarks.slice(0,9)){
     if(!close&&name!=='Lantern Mire')continue
     ring(X(u),Y(v),6,'#15201e',3,'#fff6c9')
     type(name,X(u),Y(v)+(v>0?32:-28),'#ffefc9',close?23:22)
   }
   if(!save.story?.roam)mark(quest[1],quest[2],'#ffca50',13)
   if(pin)mark(...pin,'#4efcd7',12)
   ring(X(p.x),Y(p.z),11,'#101e21',4,'#fff')
   ring(X(p.x),Y(p.z),21,'#fff',2)
   g.restore()
   ring(512,512,491,'#d1b77b',3)
   for(let i=0;i<72;i++){
     g.save();g.translate(512,512);g.rotate(tau*i/72)
     g.fillStyle='#dfbd80';g.fillRect(-1,-504,2,i%3?5:11);g.restore()
   }
   type('N',512,27,'#ffe6a7',29)
 }
 zoom.onclick=()=>{
   close=!close
   ;[x0,z0]=close?(pin||[p.x,p.z]):[0,0]
   k=close?3.45:490/radius
   zoom.textContent=close?'World':'Zoom in'
   render()
 }
 clear.onclick=()=>{pin=null;change(null);render()}
 canvas.onclick=e=>{
   const rect=canvas.getBoundingClientRect(),u=1024*(e.clientX-rect.left)/rect.width-512,v=1024*(e.clientY-rect.top)/rect.height-512
   const x=x0+u/k,z=z0+v/k
   pin=Math.hypot(u,v)<=490&&Math.hypot(x,z)<=radius?[x,z]:null
   change(pin);render()
 }
 k=490/radius;render()
}

function underground(sheet,p,save,quest,i){
 if(save.story?.roam)quest=['Free roam']
 const d=interior(i),state=i>=4?portState(save,i-4):discovery(save,i),{cx,cells,shrines,wing}=layout(i)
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
 if(!save.story?.roam)label('◆',X(quest[1]),Y(quest[2])+12,'#f3c359',34)
 g.beginPath();g.arc(X(p.x),Y(p.z),12,0,Math.PI*2)
 g.lineWidth=6;g.strokeStyle='#0b1819';g.fillStyle='#fff';g.fill();g.stroke()
}
