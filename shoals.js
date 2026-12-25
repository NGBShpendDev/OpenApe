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
export const coastAt=(x,z)=>x<=800&&x*x+z*z>412**2?coasts[bearing(x,z)]:null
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
const rows=[]
function node(x,z,road=false){
 if(abs(x)>850||abs(z)>850)return road?0:-4
 const j=432+z/2,k=432+x/2
 let row
 if(!road){
   row=rows[j]??=new Float32Array(865)
   if(row[k])return row[k]
 }
 const r=hypot(x,z)
 if(r<346||r>772)return road?0:-4
 const i=bearing(x,z),a=i*PI/4,u=x*cos(a)+z*sin(a),v=x*sin(a)-z*cos(a)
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
