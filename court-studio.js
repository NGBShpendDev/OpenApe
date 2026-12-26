import {building,doorways,modules,guild,palettes,emblems,finishes,colors,finishState,path} from './architecture.js'
import {artisanFurniture,palaceFurniture} from './castle-layout.js'
import {roomTypes,roomSets,attach,roomKit,repeatLine} from './court-plans.js'

export const picture=id=>'<img alt="" draggable="false" src="art/home/atelier/'+id+'.webp">'
export const btn=(id,title,hint=title)=>'<button type="button" data-op="'+id+'" title="'+hint+'">'+title+'</button>'
const labels={walls:'Walls',roof:'Roof shape',tiles:'Roof tiles',windows:'Windows',glass:'Glazing',floor:'Floor pattern',stone:'Floor finish',trim:'Metalwork'}
export function styleMenu(style,room){
 const themes=Object.entries(palettes).map(([id,p])=>'<button data-theme="'+id+'"><i style="background:linear-gradient(110deg,'+colors.walls[p.walls]+' 50%,'+colors.tiles[p.tiles]+' 50%)"></i>'+id+'</button>').join('')
 const badges=emblems.map((id,n)=>'<button data-finish="crest" data-value="'+n+'" aria-pressed="'+((style.crest||0)===n)+'">'+(n?picture(id):'')+id+'</button>').join('')
 const options=Object.entries(finishes).map(([k,values])=>{
   if(room&&(k==='roof'&&modules[room.type][4]||k==='windows'&&!['Orangery','GrandHall','Belfry','Horloge','Moonspire','Citadel','Manor','Smithhall'].includes(room.type)))return ''
   const swatches=colors[k]
   const buttons=values.map((name,i)=>'<button type="button" data-finish="'+k+'" data-value="'+i+'" title="'+name+'" aria-label="'+name+'" aria-pressed="'+(style[k]===i)+'">'+(swatches?'<i style="background:'+swatches[i]+'"></i>':name)+'</button>').join('')
   return '<section><div>'+labels[k]+'<span>'+(swatches?values[style[k]]:'')+'</span></div><div class="'+(swatches?'swatches':'shapes')+'">'+buttons+'</div></section>'
 }).join('')
 return (room?'<strong>'+room.name+' only</strong>'+btn('inherit','Match estate again'):'')+
  '<section><div>Palettes</div><div class="themeChoices">'+themes+'</div></section>'+
  (room?'':'<section><div>Front crest</div><div class="badgeChoices">'+badges+'</div></section>')+options+
  (room?'':btn('resetDesign','Original finishes'))
}
export function category(id,build){
 if(!build)return artisanFurniture[id]?'Artisans':palaceFurniture[id]?'Palace':'Classic'
 if(building(id))return 'Rooms'
 if(guild[id]||id==='Bazaar')return 'Workshop'
 return ['Span','Footing','Wardwall','Portcullis','Sentry','Balustrade','MoonGate','Rampart'].includes(id)?'Walls':'Garden'
}
export function courtTools(keep,check){
 let exit=0,amount=3,proposals=[]
 function draw(mode,o,style){
   proposals=[]
   const back=btn('catalog','← Catalog')
   if(mode==='paint')return back+styleMenu(o.finish||style,o)
   const card=(label,id,info,rows)=>{
     const n=proposals.push(rows)-1,warning=check(rows)
     return '<button class="setCard" data-proposal="'+n+'" '+(warning?'disabled':'')+'>'+picture(id)+'<span>'+label+'<small>'+(warning||info)+'</small></span></button>'
   }
   if(mode==='extend'){
     const doors=doorways(o)
     if(exit>=doors.length)exit=0
     const nav=doors.map((d,i)=>'<button data-exit="'+i+'" aria-pressed="'+(i===exit)+'">'+['Back','Front','Right','Left'][i]+'</button>').join('')
     return back+'<strong>Connect to '+o.name+'</strong><nav>'+nav+'</nav><small>Pick an arch, then choose a new room. Use a cloister for a turn.</small>'+
       roomTypes.map(id=>card(modules[id][0],id,modules[id][1]+' × '+modules[id][2]+' m',[attach(o,exit,keep.make(id,'proposal'))])).join('')
   }
   if(mode==='dress'){
     return back+'<strong>Furnish '+o.name+'</strong><small>Place a whole set. Move its pieces separately or undo them together.</small>'+
       Object.entries(roomSets).map(([name,[id,info]])=>card(name,id,info,roomKit(o,name,keep.make))).join('')
   }
   const nav=[1,2,3,5,8].map(i=>'<button data-amount="'+i+'" aria-pressed="'+(amount===i)+'">'+i+'</button>').join('')
   const dirs=[['Left',-1,0],['Right',1,0]]
   if(path(o.type))dirs.push(['Forward',0,-1],['Back',0,1])
   return back+'<strong>Repeat '+o.name+'</strong><small>Extra pieces</small><nav>'+nav+'</nav><small>Directions follow the piece’s rotation.</small>'+
     dirs.map(([name,x,z])=>card(name,o.type,'Add '+amount+' · '+((x?o.w:o.d)*amount).toFixed(1)+' m',repeatLine(o,x,z,amount))).join('')
 }
 return {draw,choice:n=>proposals[n],side:i=>{exit=i},count:n=>{amount=n}}
}
export function recolor(target,b){
 if(b.dataset.theme)return {...target,...palettes[b.dataset.theme]}
 return finishState({...target,[b.dataset.finish]:Number(b.dataset.value)})
}
