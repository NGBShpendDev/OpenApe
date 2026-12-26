import {driftAt,relief} from './wilds/regions.js'
import {surfaceLimit,radius} from './biomes.js'
// The eight bearings on Ivo's chart. Distances measured from Lantern Mire.
const {sin,cos,PI,round,atan2,abs,hypot,min,max}=Math
export const chartTitle='The Unwritten Coast'
export const coasts=[
 ['Starfall','Starfall ray','Ray',4,'hunt','I drew these lamps to guide the boats home. The king had me scratch out every house and write “empty water”.','The rays have swallowed the first mirror.'],
 ['Glasswing','Rime moth','Moth',2,'cipher','My daughter taught the moths to carry messages. I knew her letters by the frost on the folds.','The letter opens at dusk. Read from the setting sun.','West'],
 ['Saltspire','Pearl crusher','Crab',2,'supply','We built this lens from salt. When winter broke it we ground down our last jars of medicine for the glass.','herbs'],
 ['Saffron Cay','Sun stag','Stag',1,'hunt','I followed the hoofprints into the dunes. There were children here, old enough to carve their own names on the antlers.','One gold crown still carries the names.'],
 ['Mossbell','Briar moth','Moth',3,'hunt','The bells were warning us. Each time the crown rang in the mire, a little more light vanished from the coast.','The moths have wrapped the clapper in silk.'],
 ['Copperwake','Ember claw','Crab',1,'supply','I cut the lamp down myself. When the collectors came, all they could see was a pile of driftwood.','logs'],
 ['Gloam Reef','Dusk ray','Ray',4,'cipher','Under a black sail we brought every child to safety. Only the morning star saw where we landed.','The safe harbour faces sunrise.','East'],
 ['Fernwatch','Reed hart','Stag',3,'hunt','My daughter kept the watch. She still does. When the eight mirrors meet, tell her I never sold the chart.','The watch lost its looking glass in the thicket.']
].map(([name,beast,form,element,task,letter,clue,answer],i)=>{
 const a=i*PI/4
 const at=(r,u=0)=>[r*sin(a)+u*cos(a),-r*cos(a)+u*sin(a)]
 const side=i%2?1:-1
 return {i,name,beast,form,element,task,letter,clue,answer,at,side,
   camp:at(464),portal:at(634,side*84),survey:at(535,side*65),post:at(581,-side*77),trial:at(582,side*83),spire:at(696),den:at(640,-side*69)}
})
export const bearing=(x,z)=>(round(atan2(x,-z)*4/PI)+8)%8
export const coastAt=(x,z)=>x<=surfaceLimit&&x*x+z*z>412**2&&x*x+z*z<794**2?coasts[bearing(x,z)]:null
export const litCount=c=>coasts.filter(({i})=>c?.lit&1<<i).length
export function destination(c={}){
 const selected=coasts[c.route]
 return selected&&!(c.lit&1<<selected.i)?selected:coasts.find(({i})=>!(c.lit&1<<i))
}
export function chartGoal(save){
 const c=save.coast||{},d=destination(c)
 if(!d)return !c.guardian?['Face the Night Sail',...coasts[0].den]:['Bring the chart to Ivo',4.5,15.8]
 const bit=1<<d.i
 if(!(c.camps&bit))return ['Read the log at '+d.name,...d.camp]
 if(!(c.keys&bit))return [d.task==='hunt'?'Hunt the '+d.beast:d.task==='cipher'?'Align the '+d.name+' dial':'Repair the lens · 3 '+d.clue,...d.trial]
 return ['Light the '+d.name+' beacon',...d.spire]
}
const fade=v=>{v=max(0,min(1,v));return v*v*(3-2*v)}
// Keep the diagonal across each two-metre cell identical to Three's PlaneGeometry.
// Rows are allocated only as coastlines come into range or the player opens the atlas.
const rows=[],offset=radius/2
// Beyond each beacon a winding road meets the high road and forks to two
// lookouts. The ring is continuous where the eight angular sectors meet.
// Width, prevailing slope, ridge height and the two axes of each inlet.
const headlands=[
 [262,-.24,41,1310,162,118,82], [330,.24,28,1190,-240,68,145],
 [321,-.18,17,960,119,88,122], [272,.27,34,1290,-154,150,64],
 [362,-.23,21,1170,-101,102,84], [310,.28,46,1190,255,173,79],
 [335,.12,28,990,-155,123,98], [285,-.32,25,1240,142,83,129]
]
function upland(x,z,r,i,u,v,road){
 const sign=coasts[i].side,across=u*sign
 const meet=1090+24*sin(8*atan2(x,-z))
 const approach=abs(u-4*sin(v*.04)-sign*10*sin(Math.PI*fade((v-754)/336)))
 const fork=abs(across-(v-1090)*.96)*.72+max(0,1090-v,v-1260)
 const crest=abs(across+(v-1090)*.29)*.94+max(0,1090-v,v-1390)
 const ridge=abs(across-163+(v-1260)*250/130)*.47+max(0,1260-v,v-1390)
 const square=hypot(v-1090,u)
 const path=min(max(0,square-8),approach+max(0,v-1090),abs(r-meet),fork,crest,ridge)
 if(road)return fade((5-path)/3.5)
 const a=sin(.026*x+.014*z+i)*cos(.034*z-.007*x),b=cos(.061*x+.042*z)+sin(.083*z-.013*x)
 const [width,skew,ridgeHeight,v0,u0,vr,ur]=headlands[i]
 const inlet=hypot((v-v0)/vr,(u-u0)/ur)-1
 const shore=min(inlet*.63,1-hypot((v-1134)/(302+13*(i%3)),(u-(v-1134)*skew-52*a)/width)
   +.11*sin(.021*v+i)*cos(.023*u)+.074*a+.022*b)
 const slope=fade((v-792)/250)*fade((1445-v)/96)
 const site=min(max(0,square-16),hypot(v-1260,across-163),hypot(v-1390,across+87))
 const away=fade((site-12)/26)
 const roadBed=1.22+9*slope+away*(1.25*sin(.03*r)+.53*b)*slope
 const crag=fade((path-8)/54)*away*(ridgeHeight*max(0,.34+a+.19*b)+3.3*b)
 const h=max(-4,min(roadBed+crag,shore*83),roadBed-.58*max(0,min(path,site-6,abs(u)+2+max(0,v-1090))-9))
 return -4+fade((radius-r)/24)*(h+4)
}
function node(x,z,road=false){
 if(x*x+z*z>radius*radius)return road?0:-4
 const j=offset+z/2,k=offset+x/2
 let row
 if(!road){
   row=rows[j]??=new Float32Array(radius+1)
   if(row[k])return row[k]
 }
 const r=hypot(x,z)
 if(r<346)return road?0:-4
 const island=driftAt(x,z)
 if(island){
   const h=relief(island,x-island.x,z-island.z,road)
   if(!road)row[k]=h
   return h
 }
 const i=bearing(x,z),a=i*PI/4,u=x*cos(a)+z*sin(a),v=x*sin(a)-z*cos(a)
 if(r>764){
   const value=upland(x,z,r,i,u,v,road)
   if(road)return value
   return row[k]=value
 }
 const cross=abs(r-585-4*sin(abs(u)*.038)),spine=abs(u-4*sin(v*.04))
 const village=hypot(v-464,u),gate=hypot(v-634,u-84*coasts[i].side)
 const route=min(spine,cross,village<22?abs(village-6)+.52:99)
 if(road)return fade((4-route)/3)
 const ripple=sin(x*.081+z*.044)+cos(z*.098-x*.032)+.44*sin(.21*x+.17*z)
 const beach=1-hypot((v-583)/172,u/(179+22*cos(i*7)))+.046*ripple
 const cliffs=fade((beach+.04)*5)*fade((route-8)/40)*fade((abs(u)-12)/42)
 const crown=3+(i%3)*2+3.4*ripple+10*cos(v*.045+i)*sin(u*.04)+7*sin(v*.075)
 let h=max(-4,min(3.6,beach*43)+cliffs*max(-2,crown),1.24-.33*max(0,route-7))
 // Flats for the camp, trial and champion. The causeways rise out of the old shore.
 const site=v<523?464:v<611?582:v<668?640:696
 if(abs(v-site)<29){
   const side=site===582?83:site===640?-69:0
   h+=(2.5-h)*fade((29-hypot(v-site,u-side*coasts[i].side))/15)
 }
 // Terrace the waterfront and cut a level apron into the cliff at the gate.
 h+=(2.5-h)*fade((36-village)/12)
 h+=(3-h)*fade((26-gate)/12)
 for(const dist of [hypot(v-535,u-65*coasts[i].side),hypot(v-581,u+77*coasts[i].side)])h+=(3-h)*fade((16-dist)/9)
 h=-4+fade((r-346)/21)*(4+h+.15*ripple)
 return row[k]=h
}
function sample(x,z,road){
 const a=2*Math.floor(x/2),b=2*Math.floor(z/2),u=(x-a)/2,v=(z-b)/2
 return u+v<=1?node(a,b,road)*(1-u-v)+node(a+2,b,road)*u+node(a,b+2,road)*v:
 node(a+2,b+2,road)*(u+v-1)+node(a,b+2,road)*(1-u)+node(a+2,b,road)*(1-v)
}
export const seaHeight=(x,z)=>sample(x,z,false)
export const seaTrail=(x,z)=>sample(x,z,true)
