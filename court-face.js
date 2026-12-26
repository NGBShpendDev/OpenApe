import * as T from 'three'

// The three apes share the same muzzle landmarks in bind space (metres).
// Build relative shape keys only on the cinematic copies. Vertex order and
// skin weights stay intact, including the player's fitted accessories.
const ease=T.MathUtils.smoothstep
const names=['Jaw','Round','Spread','Smile','Brow','Blink','Furrow']
const shapes=new WeakMap()
// Separate teeth are disconnected mesh islands, even on Sage's combined
// head mesh. Translate each lower tooth as a rigid unit.
function lowerBite(g){
 const p=g.attributes.position,edges=g.index.array
 const parent=Int32Array.from({length:p.count},(_,i)=>i)
 function find(i){
  while(i!==parent[i])i=parent[i]=parent[parent[i]]
  return i
 }
 for(let i=0;i<edges.length;i+=3){
  const a=find(edges[i])
  parent[find(edges[i+1])]=a
  parent[find(edges[i+2])]=a
 }
 const lo=new Float32Array(p.count).fill(Infinity),hi=new Float32Array(p.count).fill(-Infinity)
 const front=new Float32Array(p.count)
 for(let i=0;i<p.count;i++){
  const j=find(i)
  front[j]=Math.max(front[j],p.getZ(i))
  lo[j]=Math.min(lo[j],p.getY(i));hi[j]=Math.max(hi[j],p.getY(i))
 }
 return i=>{
  const j=find(i)
  // Keep the wide gum plate tucked behind the chin at full travel.
  if(hi[j]<1.70)return 1-.92*ease(Math.abs(p.getX(i)),.021,.05)
  return lo[j]<1.688&&hi[j]<1.719?ease(front[j],.147,.192):0
 }
}
export function sculpt(base,part){
 if(shapes.has(base))return shapes.get(base)
 const g=base.clone(),points=g.attributes.position
 const keys=names.map(name=>{
  const delta=new T.BufferAttribute(new Float32Array(points.count*3),3)
  delta.name=name
  return delta
 })
 const glass=part==='BAYC_Eyes_Heart_MAT'
 // The lower roll and its upper counterpart nearly coincide behind
 // the visible lip. Follow the triangle edges inward to separate them.
 const roll=new Set()
 if(g.index){
  const triangles=g.index.array
  for(let j=0;j<triangles.length;j+=3){
   const tri=[triangles[j],triangles[j+1],triangles[j+2]]
   if(tri.some(k=>{
    const u=Math.abs(points.getX(k)),y=points.getY(k),rim=points.getZ(k)+.0074*(u/.032)**2
    return y>1.684&&y<1.6885&&rim>.205&&rim<.2103&&u<.054
   }))for(const k of tri)if(points.getY(k)<1.693)roll.add(k)
  }
 }
 const bite=['BAYC_Mouth_Bored_MAT','mouth','V29 Texture'].includes(part)?lowerBite(g):null
 const cigar=part==='BAYC_Mouth_BoredCigarette_MAT'
 for(let i=0;i<points.count;i++){
  const x=points.getX(i),y=points.getY(i),z=points.getZ(i),u=Math.abs(x)
  if(y<1.64||y>1.96||z<.046||u>.116||glass)continue
  if(bite&&y<1.746&&u<.077){
   const travel=bite(i)
   keys[0].setXYZ(i,0,.004-.04*travel,-.009*travel)
   continue
  }
  const snout=(1-ease(u,.058,.109))*ease(z,.056,.174)*(1-ease(y,1.726,1.82))
  const mouth=snout*(1-ease(Math.abs(y-1.69),.025,.069))
  const corner=ease(u,0,.064)*mouth
  // These lips overlap in the rest pose. The inner roll of the bottom
  // lip is higher than the rim above it, so a single Y cut tears the seam.
  const rim=z+.0074*(u/.032)**2
  const seam=rim>.2103?1.6834:1.6887
  const lower=cigar?.65:roll.has(i)?1:1-ease(y,seam-.00065,seam+.00065)
  // Lower lip rolls down and back about the jaw hinge. Lift the upper
  // edge a little so the original inner mouth and teeth become visible.
  const jaw=snout*(1-ease(u,.008,.069))
  keys[0].setXYZ(i,0,jaw*(.006-.045*lower),jaw*(.002-.012*lower))
  keys[1].setXYZ(i,-x*.31*mouth,.004*corner,.021*mouth)
  keys[2].setXYZ(i,x*.155*mouth,.003*corner,-.003*mouth)
  keys[3].setXYZ(i,x*.072*mouth,.015*corner-.002*mouth,.003*corner)
  const eye=ease(u,.001,.021)*(1-ease(u,.067,.102))*ease(z,.069,.121)*(1-ease(z,.154,.187))
  const brow=eye*ease(y,1.868,1.9)*(1-ease(y,1.907,1.94))
  keys[4].setXYZ(i,0,.016*brow,.002*brow)
  const lid=eye*(1-ease(Math.abs(y-1.874),.029,.053))
  keys[5].setXYZ(i,0,(1.872-y)*lid*.94,-.006*lid)
  keys[6].setXYZ(i,-x*.08*brow,Math.min(.007,(u-.05)*.48)*brow,.004*brow)
 }
 g.morphTargetsRelative=true;g.morphAttributes.position=keys
 shapes.set(base,g)
 return g
}

export function facialRig(root){
 const parts=[]
 root.traverse(o=>{
  if(!o.isSkinnedMesh||!(/^(Kawaii_(Body|Head)_Custom|bayc_(eyes_main|body_robot|mouth_main)|BAYC_(Eyes|Mouth|Head)_)/i.test(o.name)||/^BAYC_(Eyes|Mouth)_/.test(o.material.name)))return
  parts.push({mesh:o,base:o.geometry})
 })
 function attach(){
  for(const {mesh,base} of parts){
   mesh.geometry=sculpt(base,mesh.material.name)
   mesh.updateMorphTargets()
  }
 }
 function detach(){
  for(const {mesh,base} of parts){
   mesh.geometry=base
   delete mesh.morphTargetInfluences;delete mesh.morphTargetDictionary
  }
 }
 function pose(mouth,smile,brow,blink,furrow){
  for(const {mesh} of parts){
   const w=mesh.morphTargetInfluences
   w[0]=mouth?.jaw||0;w[1]=mouth?.round||0;w[2]=mouth?.spread||0
   w[3]=smile;w[4]=brow;w[5]=blink;w[6]=furrow
  }
 }
 return {attach,detach,pose}
}

// Jaw travel, lip rounding, horizontal spread. Both stops and gaps have
// genuine closures. Overlap neighbouring vowels for coarticulation.
const visemes={}
for(const [group,...pose] of [
 ['P B M',0,0,0],['F V',.1,0,.25],['TH DH',.26,0,.29],
 ['T D S Z N',.14,0,.37],['SH CH ZH JH',.22,.56,0],
 ['K G NG HH',.32,0,.08],['L',.37,0,.19],['R ER',.31,.46,0],
 ['W UW',.24,.99,0],['OW OY',.58,.86,0],['UH',.4,.69,0],
 ['AO',.72,.55,0],['AA AW AY',.98,.02,.08],['AH',.77,.06,.05],
 ['AE',.84,0,.69],['EH EY',.57,0,.7],['IH Y',.34,0,.62],['IY',.27,0,1]
])for(const phone of group.split(' '))visemes[phone]=pose
export const smooth=x=>x<0?0:x>1?1:x*x*(3-2*x)
export function articulate(phones,seconds,level=1){
 let jaw=0,round=0,spread=0,total=0,seal=0
 const t=seconds*100+2.5
 for(const [start,duration,name] of phones){
  if(t<start-5)break
  const end=start+duration
  if(t>end+4)continue
  const [a,b,c]=visemes[name]
  const w=smooth((t-start+5)/6)*smooth((end-t+4)/6)
  jaw+=a*w;round+=b*w;spread+=c*w;total+=w
  if(!a)seal=Math.max(seal,smooth((t-start+4)/4)*smooth((end-t+2)/4))
 }
 const gain=(1-seal)/Math.max(1,total)*level
 return {jaw:jaw*gain,round:round*gain,spread:spread*gain}
}

// The cue sheet gives each speech its own change of thought. Values are
// smile, raised brow, knit brow, chin pitch, head tilt and hand emphasis.
const moods={
 playful:[.85,.52,0,-.05,.12,.44],ask:[.09,.81,0,-.085,-.13,.62],
 tease:[.74,.14,.27,-.09,-.13,.47],warn:[-.23,.09,.68,.04,0,.3],
 rally:[.12,.26,.69,-.065,.04,.61],hurt:[-.55,.31,.35,.16,.09,.03],
 shy:[.41,.26,0,.11,-.13,.15],relief:[.77,.4,0,.045,.07,.22],
 kind:[.48,.23,0,.022,-.07,.2],proud:[.61,.31,.22,-.12,.05,.35],
 fear:[-.44,.92,.21,.045,-.12,.05],rage:[-.35,0,1,.09,-.09,.6]
}
const turns={
 mire1:'relief playful',mire2:'ask fear',mire3:'proud tease',mire4:'hurt warn',mire5:'warn tease',mire6:'warn rally',
 signal1:'playful kind',signal2:'ask',signal3:'ask warn',signal4:'warn kind',
 shield1:'rally playful',shield2:'fear ask',shield3:'proud tease',shield4:'warn rally',
 rescue1:'fear ask',rescue2:'warn rally',rescue3:'ask shy',rescue4:'hurt relief',rescue5:'playful shy',rescue6:'fear rally',
 crown1:'tease proud',crown2:'proud playful',crown3:'tease rage',crown4:'warn kind',
 parade1:'proud rage',parade2:'warn ask',parade3:'warn hurt',parade4:'kind hurt',parade5:'hurt warn',
 parade6:'kind rally',parade7:'rage',parade8:'warn rally',
 heart1:'fear hurt',heart2:'fear kind',heart3:'ask relief',heart4:'kind ask',heart5:'shy relief',heart6:'kind warn',
 home1:'playful tease',home2:'ask',home1b:'proud ask',home2b:'ask',home3:'kind relief',home4:'playful'
}
export function performance(beat,speech,still){
 const [start,end=start]=(beat.mood||turns[beat.cue]).split(' ')
 const {t,duration,progress,level}=speech
 const change=ease(progress,.32,.69)
 const [smile,brow,furrow,pitch,tilt,hand]=moods[start].map((v,i)=>T.MathUtils.lerp(v,moods[end][i],change))
 const weight=ease(t,0,.23)*(1-.6*ease(t,duration,duration+.65))
 const beat1=Math.exp(-(((t-.4)/.2)**2)),beat2=Math.exp(-(((progress-.66)/.092)**2))
 const motion=still?0:weight
 const nod=(beat1+beat2)*.083*motion
 const gesture=hand*motion*ease(t,0,.45)*(1-ease(progress,.68,.96))
 return {smile:smile*weight,brow:brow*weight,furrow:furrow*weight,pitch:pitch*motion+nod,
   tilt:motion*tilt,gesture,accent:motion*(.6*beat1+beat2),level}
}

// Convert model-space nods and leans to each imported joint's own axes.
// Always undo the previous layer before advancing the clip mixer.
export function bodyRig(root,royal){
 const joints=(royal?['Head','Spine2','LeftArm']:['head','spine_05','upperarm_r']).map(name=>{
  const bone=root.getObjectByName(name)
  const rest=bone.getWorldQuaternion(new T.Quaternion())
  return {bone,rest,inverse:rest.clone().invert(),saved:bone.quaternion.clone()}
 })
 const q=new T.Quaternion(),angles=new T.Euler()
 let posed=false
 function reset(){
  if(posed)for(const {bone,saved} of joints)bone.quaternion.copy(saved)
  posed=false
 }
 function offset(i,x,y,z){
  const {bone,rest,inverse,saved}=joints[i]
  saved.copy(bone.quaternion)
  bone.quaternion.multiply(q.setFromEuler(angles.set(x,y,z)).premultiply(inverse).multiply(rest))
 }
 function pose(act,speaking,lookUp){
  posed=true
  const nod=speaking?act.pitch:-.35*act.pitch
  offset(0,nod-(lookUp?.32:0),speaking?-.05*act.accent:0,speaking?act.tilt:-.4*act.tilt)
  offset(1,.48*nod,speaking?act.accent*.092:0,0)
  offset(2,speaking?-.42*act.gesture:0,0,speaking?act.gesture*(royal?.31:-.33):0)
 }
 return {reset,pose}
}
