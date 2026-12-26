// Unmarked islands lie between chart bearings. Coordinates inside a cell are
// in metres, north = -Z. Keep this module independent of rendering and saves.
const {sin,cos,atan2,hypot,min,max,abs,PI}=Math
export const ease=v=>{v=min(1,max(0,v));return v*v*(3-2*v)}
export const isles=[
 ['Windchime Reach',0xac9bf8,'Astral','Cedar','The bellwrights cut the anchors and took their houses into the sky.','The last bell hangs above the broken chains.',[1,2,0]],
 ['The Rime Archive',0x9edfff,'Rime','Fir','Each winter the scribes sealed a new verse beneath the glacier.','Read the blue columns where the river first falls.',[2,1,0]],
 ['Choir of Tides',0x48e0d4,'Shell','Fan','The pearl divers sank the chapel to keep the tide singing.','Follow the shells beneath the broken choir.',[0,2,1]],
 ['Suncleft',0xf3ae54,'Sun','Palm','Potters fired the canyon walls until they rang like glass.','Behind the last kiln an old road passes through the cliff.',[2,0,1]],
 ['Underbloom',0x7ddc92,'Bloom','Cap','An orchard grew upside down when the old mine swallowed the sun.','Walk under the roots. Look for a little blue flame.',[0,1,2]],
 ['Crown of Cinders',0xff6943,'Forge','Thorn','They cast the first warning bell from the crown of a volcano.','The black arch points to the cold side of the caldera.',[1,0,2]],
 ['Widow’s Anchorage',0xbba0d9,'Wake','Cedar','Eight ships set out in the mist. Only the carved prows came back.','The last captain slept under an arch of bone.',[2,1,0]],
 ['Hartshollow',0xb9df6a,'Hart','Elm','At first light the deer walk through the veil of water.','Find the trail that runs behind the waterfall.',[1,2,0]]
].map(([name,color,tower,tree,tale,hint,order],i)=>{
 const a=(i+.5)*PI/4
 return {i,name,color,tower,tree,tale,hint,order,x:Math.round(804*sin(a)/2)*2,z:Math.round(-804*cos(a)/2)*2}
})
export function driftAt(x,z){
 const d=x*x+z*z
 if(d<698**2||d>910**2)return
 const a=isles[(Math.floor(atan2(x,-z)*4/PI)+8)%8]
 if(a&&(x-a.x)**2+(z-a.z)**2<=102**2)return a
}
export const seals=[[-43,14],[0,-27],[45,10]]
export const falls=i=>i===1||i===2||i===7
export const brook=z=>23+5*sin(max(0,z+16)*.113)
export function relief(a,x,z,road){
 const i=a.i,r=hypot(x,z),ridge=hypot(x*1.06,z+6)
 const bend=5*sin(z*.095+i)*ease(abs(z)/16)
 const trail=min(abs(x-bend)+max(0,-z-30),abs(ridge-46)+max(0,-z-26),
   abs(z-11-3*cos(.135*x))+max(0,abs(x)-45),abs(x-1.18*(z+27))*.69+max(0,z+27,-z-45))
 if(road)return ease((4.6-trail)/3.4)*ease((76-r)/15)
 const jag=sin(.087*x+i)*cos(.073*z)+.36*sin(.22*z+.16*x)+.21*cos(.29*x-.19*z)
 const coast=ease((87+9*jag-r)/22)
 let clearing=min(hypot(x,z-57),hypot(x,z))
 for(const [u,v] of seals)clearing=min(clearing,hypot(x-u,z-v))
 const wild=ease((trail-3)/15)*ease((clearing-5)/13)
 const crown=ease((ridge-32)/24)*ease((83-ridge)/21)
 const cliffs=[9,16,5,26,20,29,14,22][i]
 let y=3.2+1.75*sin(z*.05)*cos(x*.06)+wild*(crown*(.78+.55*jag)*cliffs+2.7*jag)
 if(i===3||i===5)y+=wild*crown*(i===3?Math.floor(4+3*jag):4)
 if(i===2)y-=5.2*ease((30-hypot(x+25,z-30))/15)
 if(falls(i)){
   const d=abs(x-brook(z))
   y+=(.2-d*0.07-y)*ease((10-d)/7)*ease((z+23)/7)
   y-=1.08*ease((4-d)/2)*ease((z+20)/5)
   y+=(15-y)*ease((14-abs(x-23))/9)*ease((-z-18)/5)*ease((z+60)/22)
 }
 // A sunken nave with stone shoulders and a walkable passage on both sides.
 if(i===4||i===3||i===6){
   const side=abs(x+20),cut=ease((18-side)/4)*ease((27-abs(z+43))/9)
   y+=(1.1+16*ease((side-8)/7)-y)*cut
 }
 return -4+coast*(y+4)
}
// Start the pier at the first half-metre contour on the same 2 m grid used
// by seaHeight. Walking the boards must not trigger the swimming controller.
for(const a of isles){
 let v=68
 while(v<90&&relief(a,0,v,false)>.52)v+=2
 const prev=relief(a,0,v-2,false),end=relief(a,0,v,false)
 a.pier=v-2+2*(prev-.52)/(prev-end)
}
export function pierFloor(x,z){
 const a=driftAt(x,z)
 return a&&Math.abs(x-a.x)<1.5&&z-a.z>=a.pier-.22&&z-a.z<=a.pier+7.43?.615:-Infinity
}
export const decks=[[0,0,14],[-32,0,10],[0,-35,12]]
export function shelf(x,z,y){
 if(y<31.85)return -Infinity
 x-=isles[0].x;z-=isles[0].z
 return decks.some(([a,b,r])=>(x-a)**2+(z-b)**2<(r-.15)**2)||
   (x>=-32&&x<=0&&abs(z)<2)||(z>=-35&&z<=0&&abs(x)<2)?32:-Infinity
}
// Blend local weather and light through the intervening sea, including the
// boundary of each chart sector. Interiors are handled by the vault renderer.
export function province(x,z){
 const r=hypot(x,z)
 if(r<=340||r>1550)return {i:-1,mix:0}
 const u=atan2(x,-z)*4/PI,k=Math.round(u),a=driftAt(x,z)
 const w=ease((r-340)/93)*ease((.5-abs(u-k))/.16)
 if(a){
   const d=hypot(x-a.x,z-a.z)
   if(d<=94)return {i:a.i,mix:ease((94-d)/16)}
   return {i:(k+8)%8,mix:w*ease((d-94)/8)}
 }
 return {i:(k+8)%8,mix:w}
}
export const relics=[[-32,0,32],[23,-29],[-21,5],[-20,-53],[-20,-50],[-27,-46],[-20,-51],[23,-25]]
export const names=['Ring','Fork','Peak']
export const happenings=['Silk caravan','Broken axle','Feast of lanterns','Fallen star','White hind','Wandering cook','Brush fire']
export function moment(t,id){
 const turn=Math.floor(t/160)
 return {turn,kind:(turn+id*5)%happenings.length}
}
export function strike(state,a,key){
 const n=state.steps[a.i]||0
 if(n===3)return 3
 // A repeated first note can start a fresh attempt.
 return state.steps[a.i]=a.order[n]===key?n+1:+(key===a.order[0])
}

// Older bell country has four weather shrines. Each has two routes to sea
// and a separate offering, so the voyage is never gated by a specific hour.
export const shrines=[
 [-198,85,2.3,5,3,'The Last Pour','Give the bell its shadow when the sky turns copper.','A smith stamped two distant shores into the hot bronze.','construction'],
 [222,75,12.5,1,2,'The White Loom','When the air spins white thread, touch the shuttle.','Frozen threads run across the sea to two unwritten coasts.','fishing'],
 [-97,210,6.1,4,7,'The Seed Library','A shaft of daylight opens the oldest seed.','The seed contains a map of two lost orchards.','foraging'],
 [-45,-240,9,0,6,'The Blind Lens','Only the moon can read the back of the sky.','Stars reflect in the hollow glass. Two of them move like ships.','magic']
].map(([x,z,y,i,other,title,riddle,tale,skill],j)=>({x,z,y,i,other,title,riddle,tale,skill,j}))
export const aligned=(j,f)=>[f.twilight>.45,f.snow>.15,f.night<.1&&f.cloudCover<.5,f.night>.8][j]
export function shelter(x,z,y){
 const a=driftAt(x,z)
 if(!a||![3,4,6].includes(a.i))return 0
 return ease((17-Math.abs(z-a.z+43))/5)*ease((8-Math.abs(x-a.x+20))/2)*ease((11-y)/2)
}
