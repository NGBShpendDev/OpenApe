import {contents,carry,blueprint,sameTransform} from './building-layouts.js'
import {designXP,level} from './construction.js'
import {btn,picture,styleMenu,category,courtTools,recolor} from './court-studio.js'
import {guild,inside,linear,finishState,building,structure,modules,plot} from './architecture.js'
import * as T from 'three'
import {snapPlacement,transform,collection,levels,deck,invalid,repeatable,changes,rug,hanging,maxCopies} from './castle-layout.js'

const {sin,cos,min,max,round,PI}=Math
const clamp=(x,a,b)=>max(a,min(b,x))
export function createDesigner({scene,camera,estate,save,p,hud,skills,persist,hero,dragon,clear}){
 const keep=estate.keep
 const box=document.createElement('dialog')
 box.id='decorator';box.setAttribute('aria-label','Cypress Rise estate editor')
 box.innerHTML=`<aside><header><small>CYPRESS RISE</small><h2>Estate studio</h2></header>
   <nav class="studioModes">${btn('furnish','Furnish')}${btn('build','Build')}${btn('design','Finishes')}</nav>
   <button data-op="slots" type="button">Saved layouts</button><div class="drawingSlots" hidden></div>
   <div class="finishes" hidden></div>
   <nav>${btn('new','Catalog')}${btn('placed','My items')}${btn('stored','Stored')}</nav>
   <input type="search" aria-label="Find furniture" placeholder="Find a piece…">
   <nav class="catalogFilters" hidden></nav>
   <div class="pieces"></div><footer>Drag a piece to move it. Drag empty space to pan. Scroll to zoom.</footer>
   </aside>
   <section class="blueRoom"><header><div class="floors"></div><div>${btn('cancel','Cancel')}${btn('save','Save layout')}</div></header>
   <div class="surface" aria-label="3D furniture placement area"></div>
   <div class="editTools">${btn('undo','↶','Undo · Ctrl Z')}${btn('redo','↷','Redo · Ctrl Shift Z')}${btn('out','−','Zoom out')}${btn('in','+','Zoom in')}${btn('orbit','⟳','Rotate view')}${btn('center','Center')}${btn('snap','Snap','Snap to nearby doorways, edges and the 0.5 m grid')}${btn('outside','Exterior')}${btn('top','Plan')}</div>
   <div class="editNote" role="status"></div>
   <div class="editTray"><div class="itemName"></div><div class="fine"><label>Rotation <output></output><input type="range" aria-label="Rotation" min="0" max="359" step="1"></label>
   <label>Height <output></output><input type="range" aria-label="Height" min="0" max="4.5" step=".025"></label></div>
   <div class="pieceActions">${btn('quarter','90°','Quarter turn · Q')}${btn('turn','Rotate','Rotate 15° · R')}${btn('copy','Copy')}${btn('carry','Move floor')}${btn('paint','Style room')}${btn('dress','Room sets')}${btn('extend','Connect')}${btn('row','Repeat row')}${btn('loadRoom','Move contents')}${btn('west','West wing')}${btn('east','East wing')}${btn('store','Store')}${btn('done','Done')}</div></div>
   <div class="carryList" hidden></div></section>`
 document.body.append(box)
 const $=sel=>box.querySelector(sel),op=id=>$('[data-op="'+id+'"]'),surface=$('.surface'),find=$('input[type=search]')
 const plane=new T.Plane(new T.Vector3(0,1,0)),ray=new T.Raycaster(),point=new T.Vector3(),pointer=new T.Vector2()
 const guide=new T.Group(),grid=new T.GridHelper(40,80,0xffdf9c,0x9be2ce)
 const border=new T.LineLoop(new T.BufferGeometry().setFromPoints([[-1,plot.min],[1,plot.min],[1,plot.max],[-1,plot.max]].map(([s,z])=>new T.Vector3(s*plot.half,deck[0]+.12,z))),
   new T.LineBasicMaterial({color:0xfcd78e,transparent:true,opacity:.77}))
 const ghost=new T.Group()
 const previewPaint=new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.68,emissive:0x145550,roughness:.7})
 guide.add(border,ghost)
 function preview(b){
   ghost.clear()
   if(!b||b.disabled||reason)return
   for(const row of tools.choice(+b.dataset.proposal)||[]){
     const obj=keep.piece(row)
     obj.traverse(child=>{if(child.isMesh){child.material=previewPaint;child.castShadow=false}})
     ghost.add(obj)
   }
 }
 const options=$('.finishes')
 options.onpointerover=options.onfocusin=e=>preview(e.target.closest('[data-proposal]'))
 options.onpointerleave=options.onfocusout=()=>ghost.clear()
 grid.material.transparent=true;grid.material.opacity=.29
 const mat=new T.MeshBasicMaterial({depthTest:false,depthWrite:false,transparent:true,opacity:.94})
 const selection=new T.Group()
 for(let i=0;i<4;i++){
   const bar=new T.Mesh(new T.BoxGeometry(),mat);bar.renderOrder=62;selection.add(bar)
 }
 const fill=new T.Mesh(new T.BoxGeometry(),mat.clone());fill.renderOrder=61;fill.material.opacity=.14
 selection.add(fill);guide.add(grid,selection);guide.visible=false;scene.add(guide)
 let style,expose=false,slots,room,group=[],linked=true
 function library(){
   $('.drawingSlots').innerHTML=slots.map((s,i)=>'<div><span>Plan '+(i+1)+'<small>'+(s?s.rows.filter(o=>o&&!o.stored).length+' pieces':'Empty')+'</small></span><button data-write="'+i+'">'+(s?'Replace':'Store')+'</button><button data-read="'+i+'" '+(s?'':'disabled')+'>Load</button></div>').join('')+'<small>Save layout to keep changes to your plans. Undo reverses a replacement.</small>'
 }
 function loadPlan(slot){
   const restored=keep.fromLayout(slot.rows),old=new Map(keep.layout.map(o=>[o.key,o]))
   const seeds=new Map(keep.fromLayout([]).map(o=>[o.key,o]))
   const changed=restored.filter(o=>!o.stored&&!sameTransform(o,seeds.get(o.key)))
   for(const o of restored){
     if(o.stored||sameTransform(o,old.get(o.key)))continue
     const why=invalid(o,restored,save,p,keep.level)
     if(why){
       // Original fixtures can touch in the authored arrangement. Compare
       // them to the factory plan before treating those contacts as new.
       if(sameTransform(o,seeds.get(o.key))&&!why.includes('character')&&!changed.some(it=>invalid(it,[o],save,p,keep.level)))continue
       status='Cannot load '+o.name+' · '+why;update();return
     }
   }
   if([...restored,...sleeping].filter(o=>o.key.startsWith('copy')).length>maxCopies){status='Too many copies for this estate';update();return}
   record();rows=restored;selected=null;style=finishState(slot.style);index=0;top=false;expose=true;tab='build'
   status='Plan loaded · Save layout to keep it';center();refresh()
 }
 const catalogTab=()=>tab==='new'||tab==='build'
 let index=0,rows=[],sleeping=[],selected,drag,tab='new',a=0,distance=17,top=false,snap=false,serial=0
 let drawer='',filter='All'
 const tools=courtTools(keep,checkProposal)
 function checkProposal(items){
   if(!items?.length||items.includes(null))return 'No matching opening'
   if([...rows,...sleeping].filter(o=>o.key.startsWith('copy')).length+items.length>maxCopies)return 'Copy limit reached'
   const list=[...rows,...items]
   for(const o of items){
     const why=invalid(o,list,save,p,keep.level)
     if(why)return why
     if(drawer==='dress')for(const sign of [-1,1])for(const side of [-1,1]){
       if(!inside(selected,transform(o,sign*o.w/2,side*o.d/2),-.28))return 'Needs a larger room'
     }
   }
   return ''
 }
 const copyKey=()=>'copy'+Date.now()+'x'+serial++
 function placeGroup(items){
   if(reason||!items?.length)return
   const why=checkProposal(items)
   if(why){status=why;catalog();update();return}
   record()
   for(const o of items){o.key=copyKey();rows.push(o)}
   if(drawer==='dress'){
     room=null;expose=false;top=false;distance=11
   }else{
     selected=items.at(-1);distance=drawer==='extend'?23:Math.max(14,distance)
   }
   cx=selected.x;cz=selected.z
   status=items.length+' added · Undo to remove the set'
   drawer='';refresh()
 }
 let cx=0,cz=40,previous,reason='',status='',editStart,dirty=false
 const undo=[],redo=[],copy=list=>list.map(o=>({...o}))
 const snapState=()=>({rows:copy(rows),slots:[...slots],linked,index,style:{...style},expose,tab,top,key:selected?.key})
 function record(before=snapState()){undo.push(before);if(undo.length>60)undo.shift();redo.length=0}
 function history(from,to){
   if(!from.length)return
   to.push(snapState())
   const s=from.pop();rows=s.rows;slots=s.slots;linked=s.linked;index=s.index;style=s.style;expose=s.expose;tab=s.tab;top=s.top;selected=rows.find(o=>o.key===s.key)
   drawer='';filter='All'
   if(selected){cx=selected.x;cz=selected.z;if(expose)distance=max(distance,24)}
   else center()
   status='';refresh()
 }
 function center(){
   cx=0;cz=index?42.5:expose?42:40
   distance=index?15:expose?36:top?36:29
   a=0
 }
 function frame(){
   if(!box.open)return
   const r=surface.getBoundingClientRect(),pitch=top?1.568:expose?.62:1.04
   const scale=distance*max(1,r.height/max(1,r.width)*1.19)
   const h=deck[index]+(expose&&!top?4.6:0)
   camera.fov=53
   camera.setViewOffset(innerWidth,innerHeight,-r.left*.5,(innerHeight-r.bottom-r.top)/2,innerWidth,innerHeight)
   camera.position.set(cx+sin(a)*scale*cos(pitch),h+scale*sin(pitch),cz-cos(a)*scale*cos(pitch))
   camera.lookAt(cx,h,cz);camera.updateMatrixWorld()
   grid.position.set(0,deck[index]+.128,42);grid.visible=snap;border.visible=!index&&(tab==='build'||snap||top)
   if(dirty){estate.editView(rows,index,camera.position,style,expose);dirty=false}
   else keep.floorView(index,camera.position,true)
 }
 function rayAt(e){
   pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
   ray.setFromCamera(pointer,camera)
   plane.constant=-deck[index]
   return ray.ray.intersectPlane(plane,point)
 }
 function problem(o){
   const before=keep.layout.find(row=>row.key===o.key)
   if(sameTransform(before,o))return ''
   return invalid(o,rows,save,p,keep.level)
 }
 function catalog(){
   ghost.clear()
   if(!selected||(!building(selected.type)&&drawer!=='row')||(drawer==='row'&&!linear(selected.type)))drawer=''
   const design=tab==='design',build=tab==='build',special=design||!!drawer
   const panel=$('.finishes'),filters=$('.catalogFilters')
   panel.hidden=!special
   $('.pieces').hidden=find.hidden=special
   op('new').parentElement.hidden=build||special
   filters.hidden=special||!catalogTab()
   op('furnish').ariaPressed=String(!build&&!design)
   op('build').ariaPressed=String(build)
   op('design').ariaPressed=String(design)
   $('footer').textContent=design?'Finishes apply to the estate. Use Exterior or Plan to inspect your changes.':build?'Snap joins arches and edges. Q turns 90°. Repeat foundations and bridges in rows.':'Drag a piece to move it. Drag empty space to pan. Scroll to zoom.'
   if(special){
     if(drawer)$('footer').textContent=drawer==='paint'?'A custom finish stays with this room. Match estate to restore shared finishes.':'Hover to preview. Click to place. Undo removes the whole group.'
     const scroll=panel.scrollTop
     panel.innerHTML=design?styleMenu(style):tools.draw(drawer,selected,style)
     panel.scrollTop=scroll
     return
   }
   if(!filters.hidden){
     const groups=build?['All','Rooms','Walls','Garden','Workshop']:['All','Palace','Artisans','Classic']
     if(!groups.includes(filter))filter='All'
     filters.innerHTML=groups.map(k=>'<button data-filter="'+k+'" aria-pressed="'+(k===filter)+'">'+k+'</button>').join('')
   }
   for(const id of ['new','placed','stored'])op(id).ariaPressed=String(tab===id)
   let list=catalogTab()?Object.keys(build?modules:collection).map(id=>keep.make(id)):rows.filter(o=>!!o.stored===(tab==='stored'))
   list=list.filter(o=>(!catalogTab()||filter==='All'||category(o.type,build)===filter)&&o.name.toLowerCase().includes(find.value.toLowerCase()))
   const pane=$('.pieces'),scroll=pane.scrollTop
   pane.replaceChildren()
   for(const o of list){
     const button=document.createElement('button')
     const unlock=guild[o.type]?.[5]||0
     button.disabled=unlock>level(save)
     if(unlock)button.title=guild[o.type][6]
     button.dataset.kind=o.type;button.ariaPressed=String(!catalogTab()&&o.key===selected?.key)
     button.innerHTML=picture(o.type)+'<span>'+o.name+'</span><small>'+(button.disabled?'Level '+unlock:catalogTab()?'+ Place':tab==='stored'?'Restore':levels[o.level])+'</small>'
     button.onclick=()=>{
       if(reason)return
       if(catalogTab())return add(o.type)
       if(o.stored){record();o.stored=false;place(o);return}
       index=o.level;expose=structure(o.type);selected=o;cx=o.x;cz=o.z;distance=expose?23:min(12,distance);status='';refresh()
     }
     pane.append(button)
   }
   if(!list.length)pane.textContent=find.value?'No matching pieces.':'Stored furniture will appear here.'
   pane.scrollTop=scroll
 }
 function update(){
   if(room!==selected){
     room=selected;group=linked?contents(room,rows):[]
   }
   if(group.length)carry(room,group)
   reason=selected?problem(selected):''
   for(const {o} of group){
     const m=keep.placed.get(o.key)
     if(m)keep.move(o,m)
     const why=problem(o)
     if(why&&!reason)reason=o.name+' · '+why
   }
   op('slots').disabled=!!reason
   const note=$('.editNote')
   note.textContent=reason||status||(tab==='design'?'Choose finishes · Drag to pan · Scroll to zoom':selected?`X ${selected.x.toFixed(2)} · Z ${selected.z.toFixed(2)} m · Q 90° · R 15° · Arrows ${snap?"50":"5"} cm`:'Select a piece in the scene or choose one from the catalog')
   note.classList.toggle('invalid',!!reason)
   op('save').disabled=!!reason;op('undo').disabled=!undo.length;op('redo').disabled=!redo.length
   op('outside').ariaPressed=String(expose);op('outside').disabled=!!index;op('snap').ariaPressed=String(snap);op('top').ariaPressed=String(top)
   $('.editTray').hidden=!selected;selection.visible=!!selected
   if(!selected)return
   const o=selected,m=keep.placed.get(o.key)
   if(m)keep.move(o,m)
   selection.position.set(o.x,deck[index]+o.y+.105,o.z);selection.rotation.y=o.a
   mat.color.set(reason?0xff5a45:0x8affcd);fill.material.color.copy(mat.color)
   const w=o.w+.112,d=o.d+.112
   for(let i=0;i<4;i++){
     const b=selection.children[i],side=i<2,s=i%2?1:-1
     b.scale.set(side?w:.041,.033,side?.041:d);b.position.set(side?0:w*s/2,0,side?d*s/2:0)
   }
   fill.scale.set(w,.018,d)
   fill.material.opacity=reason ? .16 : building(o.type) ? .045 : .14
   op('copy').disabled=!repeatable(o.type)||!!reason
   for(const id of ['paint','dress','extend','row']){
     const b=op(id)
     b.hidden=id==='row'?!linear(o.type):!building(o.type)||id==='dress'&&o.type==='Crossing'
     b.disabled=!!reason;b.ariaPressed=String(drawer===id)
   }
   op('loadRoom').hidden=!building(o.type)
   op('loadRoom').ariaPressed=String(linked)
   op('loadRoom').disabled=!!reason
   op('loadRoom').textContent=linked?'Contents · '+group.length:'Shell only'
   op('loadRoom').title='Toggle moving furniture with this room'
   op('carry').hidden=save.house<3||structure(o.type)
   op('west').hidden=op('east').hidden=!building(o.type)
   $('input[aria-label=Height]').parentElement.hidden=structure(o.type)
   op('done').disabled=!!reason
   op('store').disabled=!!reason&&group.length>0
   op('store').textContent=o.key.startsWith('copy')?'Remove':'Store'
   const deg=(round(o.a*180/PI)%360+360)%360
   $('input[aria-label=Rotation]').value=deg;$('input[aria-label=Height]').value=o.y
   const outputs=box.querySelectorAll('output');outputs[0].textContent=deg+'°';outputs[1].textContent=o.y.toFixed(2)+' m'
 }
 function refresh(){
   dirty=true;frame()
   $('.carryList').hidden=true
   $('.floors').innerHTML=levels.slice(0,save.house===3?3:1).map((n,i)=>'<button data-level="'+i+'" aria-pressed="'+(index===i)+'">'+n+'</button>').join('')
   if(selected)$('.itemName').innerHTML=picture(selected.type)+'<strong>'+selected.name+'</strong>'
   library();update();catalog()
 }
 function place(o){
   if(structure(o.type)){index=0;if(!expose&&!top){expose=true;center()}}
   selected=o;o.level=index;o.stored=false;status=''
   o.y=structure(o.type)?0:hanging(o.type)?max(.44,min(o.y,3.85-o.h)):rug(o.type)?.06:.05
   const stride=structure(o.type)?.61:.31
   if(structure(o.type)&&Math.abs(cx)<2&&Math.abs(cz-42)<3){
     // Start on the camera side of the keep. Towers should never appear
     // directly behind the roof where the player cannot see the selection.
     for(const dx of [10,-10,16,-16,7,-7,13,-13])for(const depth of [7,9,5,0,-5]){
       o.x=cos(a)*dx-sin(a)*depth;o.z=42-sin(a)*dx-cos(a)*depth
       if(snap){o.x=round(o.x*2)/2;o.z=round(o.z*2)/2}
       if(!problem(o)){refresh();return}
     }
   }
   for(let j=0;j<(structure(o.type)?1450:600);j++){
     o.x=cx+Math.sqrt(j)*stride*cos(j*2.4);o.z=cz+Math.sqrt(j)*stride*sin(j*2.4)
     if(snap){o.x=round(o.x*2)/2;o.z=round(o.z*2)/2}
     if(!problem(o))break
   }
   if(problem(o)){o.x=cx;o.z=cz}
   refresh()
 }
 function add(type,rot=0){
   if(guild[type]?.[5]>level(save))return
   if([...rows,...sleeping].filter(o=>o.key.startsWith('copy')).length>=maxCopies){
     status='Remove a copy before adding another piece';update();return
   }
   record()
   const o=keep.make(type,copyKey())
   if(selected?.type===type&&selected.finish)o.finish={...selected.finish}
   o.a=rot;rows.push(o);place(o)
 }
 function finish(saveIt){
   let gained=0
   if(saveIt){
     if(reason)return
     save.homestead.layout=[...changes(rows),...sleeping]
     save.homestead.style={...style}
     save.construction.slots=slots
     estate.refresh()
     const xp=designXP(save,keep.layout)
     if(xp){gained=skills.reward('construction',xp);skills.award('construction',xp)}
     persist()
   }else estate.refresh()
   box.close();guide.visible=false;keep.finishEdit()
   hero.root.visible=previous.hero;dragon.root.visible=previous.dragon
   camera.clearViewOffset();camera.fov=previous.fov;camera.updateProjectionMatrix()
   camera.position.copy(previous.pos);camera.quaternion.copy(previous.q)
   clear();hud.toast(saveIt?'Layout saved'+(gained?' · +'+gained+' Construction XP':' · Cypress Rise'):'Layout unchanged')
 }
 function run(id){
   status=''
   if(id==='catalog'){drawer='';catalog();update();return}
   if(['paint','extend','dress','row'].includes(id)&&selected&&!reason){
     drawer=drawer===id?'':id
     if(drawer){
       top=false;expose=id!=='dress';cx=selected.x;cz=selected.z
       distance=id==='paint'?18:id==='dress'?11:26
       $('.drawingSlots').hidden=true
       $('.finishes').scrollTop=0
     }
     refresh();return
   }
   if(id==='inherit'&&selected){record();delete selected.finish;refresh();return}
   if(id==='slots'){const panel=$('.drawingSlots');panel.hidden=!panel.hidden;library();return}
   if(id==='loadRoom'&&!reason){linked=!linked;room=null;update();return}
   if(id==='cancel'||id==='save')return finish(id==='save')
   if(id==='undo'||id==='redo')return id==='undo'?history(undo,redo):history(redo,undo)
   if(['build','design','furnish'].includes(id)){
     if(reason)return
     drawer='';filter='All';$('.pieces').scrollTop=0;$('.finishes').scrollTop=0
     selected=null;tab=id==='furnish'?'new':id;find.value=''
     if(tab!=='new')index=0
     expose=tab!=='new';top=false;center();refresh();return
   }
   if(id==='resetDesign'){record();style=finishState();refresh();return}
   if(id==='outside'){expose=!expose;top=false;if(!drawer)center();refresh();return}
   if(['new','placed','stored'].includes(id)){tab=id;find.value='';catalog();return}
   if(id==='snap')snap=!snap
   if(id==='top'){top=!top;expose=!top&&!index&&(tab==='design'||tab==='build');refresh();return}
   if(id==='center')center()
   if(id==='orbit')a+=PI/4
   if(id==='in'||id==='out')distance=clamp(distance*(id==='in'?.8:1.25),4,53)
   if(selected){
     if(id==='west'||id==='east'){
       const side=id==='west'?-1:1
       const offset=save.house===3&&selected.w>6.3?1.36:.32
       record();selected.x=side*((save.house===1?4:5)+offset+selected.d/2);selected.z=42.5;selected.a=side*Math.PI/2
       cx=selected.x;cz=selected.z
     }
     if(id==='turn'){record();selected.a+=PI/12}
     if(id==='quarter'){record();selected.a=(round(selected.a*2/PI)+1)*PI/2}
     if(id==='copy'&&repeatable(selected.type)&&!reason)return add(selected.type,selected.a)
     if(id==='store'&&!op('store').disabled){
       record()
       if(selected.key.startsWith('copy'))rows.splice(rows.indexOf(selected),1)
       else selected.stored=true
       selected=null;refresh();return
     }
     if(id==='done'&&!reason){selected=null;refresh();return}
     if(id==='carry'){
       const el=$('.carryList');el.hidden=!el.hidden
       el.innerHTML=levels.map((n,i)=>i===index?'':'<button data-carry="'+i+'">Move to '+n+'</button>').join('')
     }
   }
   update()
   if(drawer)catalog()
 }
 box.onclick=e=>{
   const b=e.target.closest('button')
   if(!b)return
   if(b.dataset.write!=null&&!reason){
     record();slots[Number(b.dataset.write)]=blueprint(rows,style)
     status='Plan stored · Save layout to keep it';library();update();return
   }
   if(b.dataset.read!=null&&!reason)return loadPlan(slots[Number(b.dataset.read)])
   if(b.dataset.filter){filter=b.dataset.filter;$('.pieces').scrollTop=0;catalog();return}
   if(b.dataset.exit!=null){tools.side(+b.dataset.exit);catalog();return}
   if(b.dataset.amount!=null){tools.count(+b.dataset.amount);catalog();return}
   if(b.dataset.proposal!=null)return placeGroup(tools.choice(+b.dataset.proposal))
   if(b.dataset.finish||b.dataset.theme){
     const k=b.dataset.finish
     record()
     if(drawer==='paint')selected.finish=recolor(selected.finish||style,b)
     else style=recolor(style,b)
     if(k==='floor'||k==='stone'){expose=false;top=true}
     else{expose=true;top=false;index=0}
     if(!drawer)center()
     refresh();return
   }
   if(b.dataset.op)run(b.dataset.op)
   if(b.dataset.level!==undefined&&!reason){
     selected=null;expose=false;index=Number(b.dataset.level);center();status='';refresh()
   }
   if(b.dataset.carry!==undefined&&selected){record();index=Number(b.dataset.carry);expose=false;center();place(selected)}
 }
 box.oncancel=e=>{e.preventDefault();finish(false)}
 box.onkeydown=e=>{
   e.stopPropagation()
   if(e.target===find)return
   const key=e.code
   if((e.ctrlKey||e.metaKey)&&key==='KeyZ'){e.preventDefault();return run(e.shiftKey?'redo':'undo')}
   if(key==='KeyQ'&&selected)return run('quarter')
   if(key==='KeyR'&&selected)return run('turn')
   if(key==='Delete'||key==='Backspace'){e.preventDefault();return run('store')}
   if(selected&&key.startsWith('Arrow')&&e.target.type!=='range'){
     e.preventDefault();record()
     const n=snap?.5:e.shiftKey?.25:.05,dx=(key==='ArrowLeft')-(key==='ArrowRight'),dz=(key==='ArrowUp')-(key==='ArrowDown')
     selected.x+=n*(dx*cos(a)-dz*sin(a));selected.z+=n*(dz*cos(a)+dx*sin(a));update();if(drawer)catalog()
   }
 }
 find.oninput=catalog
 for(const input of box.querySelectorAll('input[type=range]')){
   input.onpointerdown=()=>editStart=snapState()
   input.oninput=()=>{if(!editStart)editStart=snapState();if(input.ariaLabel==='Rotation')selected.a=input.valueAsNumber*PI/180;else selected.y=input.valueAsNumber;update()}
   input.onchange=()=>{if(editStart)record(editStart);editStart=null;update();if(drawer)catalog()}
 }
 surface.oncontextmenu=e=>e.preventDefault()
 surface.onwheel=e=>{e.preventDefault();distance=clamp(distance*Math.exp(e.deltaY*.0012),4,53)}
 surface.onpointerdown=e=>{
   surface.setPointerCapture(e.pointerId)
   const at=rayAt(e);if(!at)return
   const hit=tab!=='design'&&e.button===0&&ray.intersectObjects(keep.detail.children,true).find(h=>h.object.visible&&(tab==='build'||!building(rows.find(it=>it.key===h.object.name)?.type)))
   let o=hit&&rows.find(it=>it.key===hit.object.name)
   if(reason&&o!==selected)o=selected
   if(o){
     if(o!==selected)drawer=''
     selected=o;status=''
     $('.carryList').hidden=true
     $('.itemName').innerHTML=picture(o.type)+'<strong>'+o.name+'</strong>'
     catalog();update()
   }
   drag={at:at.clone(),x:o?.x,z:o?.z,pan:!o,before:snapState(),moved:false}
 }
 surface.onpointermove=e=>{
   if(!drag)return
   const at=rayAt(e);if(!at)return
   const dx=at.x-drag.at.x,dz=at.z-drag.at.z
   if(drag.pan){
     cx=clamp(cx-dx,-plot.half,plot.half);cz=clamp(cz-dz,plot.min,plot.max);frame()
   }else{
     drag.moved=true
     selected.x=drag.x+dx;selected.z=drag.z+dz
     if(snap)Object.assign(selected,snapPlacement(selected,rows))
     update()
   }
 }
 surface.onlostpointercapture=()=>{if(drag?.moved)record(drag.before);drag=null;update();if(drawer)catalog()}
 function open(){
   clear();estate.stopSurvey();drag=null;selected=null;editStart=null;status=reason='';tab='new';find.value=''
   previous={hero:hero.root.visible,dragon:dragon.root.visible,fov:camera.fov,pos:camera.position.clone(),q:camera.quaternion.clone()}
   hero.root.visible=dragon.root.visible=false
   drawer='';filter='All';slots=[...save.construction.slots];$('.drawingSlots').hidden=true;room=null;group=[];linked=true
   style=finishState(save.homestead.style);expose=top=false;rows=copy(keep.layout);index=keep.level;undo.length=redo.length=0;center()
   const live=new Set(rows.map(o=>o.key))
   sleeping=(save.homestead.layout||[]).filter(o=>typeof o?.key==='string'&&!live.has(o.key))
   guide.visible=true;box.showModal();refresh();surface.tabIndex=-1;surface.focus()
 }
 return {open,frame,get active(){return box.open}}
}
