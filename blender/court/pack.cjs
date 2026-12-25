// Restore the supplied PBR bindings after Blender's geometry-only export.
// Requires sharp. Keep the original joint indices, UVs and inverse bind matrices.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
function read(file){
 const b=fs.readFileSync(file),end=20+b.readUInt32LE(12)
 return [JSON.parse(b.toString('utf8',20,end)),b.subarray(end+8)]
}
async function pack(name,id){
 const [g,bin]=read(path.join(process.env.COURT_TEMP||'/tmp/mudtopia-court',name+'.glb'))
 const [src,data]=read(path.join(process.env.COURT_INPUT||path.join(require('node:os').homedir(),'Downloads'),id+'.glb'))
 // Blender parents meshes to an identity armature. Put skinned nodes at
 // scene level as recommended by glTF, retaining the original skeleton.
 const scene=g.scenes[g.scene]
 for(const i of [...scene.nodes]){
  const root=g.nodes[i]
  if(root.matrix||root.rotation||root.translation||root.scale||!root.children)continue
  root.children=root.children.filter(child=>{
   if(g.nodes[child].skin==null)return true
   scene.nodes.push(child);return false
  })
 }
 const bot=name==='razz'
 g.materials=g.materials.map(m=>src.materials.find(s=>s.name===m.name.split('.')[0])||m)
 for(const m of g.materials)delete m.pbrMetallicRoughness?.metallicRoughnessTexture?.channel
 g.textures=src.textures;g.images=src.images;g.samplers=src.samplers
 // Blender emits constant channels even for every finger scale and IK target.
 const accessors=new Set()
 for(const a of g.animations){
  const samplers=[]
  a.channels=a.channels.filter(c=>{
   const s=a.samplers[c.sampler],acc=g.accessors[s.output]
   const node=g.nodes[c.target.node],key=c.target.path
   const rest=node[key]??({scale:[1,1,1],translation:[0,0,0],rotation:[0,0,0,1]})[key]
   const view=g.bufferViews[acc.bufferView],off=(view.byteOffset||0)+(acc.byteOffset||0)
   const values=new Float32Array(bin.buffer,bin.byteOffset+off,acc.count*rest.length)
   if(values.every((v,i)=>Math.abs(v-rest[i%rest.length])<.00001))return false
   c.sampler=samplers.push(s)-1
   return true
  })
  a.samplers=samplers
 }
 const links=[]
 const use=(o,k)=>{accessors.add(o[k]);links.push([o,k])}
 for(const m of g.meshes)for(const p of m.primitives){
  use(p,'indices')
  for(const k in p.attributes)use(p.attributes,k)
 }
 for(const s of g.skins)use(s,'inverseBindMatrices')
 for(const a of g.animations)for(const s of a.samplers){use(s,'input');use(s,'output')}
 const ids=[...accessors]
 for(const [o,k] of links)o[k]=ids.indexOf(o[k])
 g.accessors=ids.map(i=>g.accessors[i])
 const views=[],chunks=[],map=new Map()
 let size=0
 function append(b,old={}){
  const i=views.push({...old,buffer:0,byteOffset:size,byteLength:b.length})-1
  const pad=(-b.length)&3
  chunks.push(b,Buffer.alloc(pad));size+=b.length+pad
  return i
 }
 for(const a of g.accessors){
  const i=a.bufferView,v=g.bufferViews[i],off=v.byteOffset||0
  if(!map.has(i))map.set(i,append(bin.subarray(off,off+v.byteLength),v))
  a.bufferView=map.get(i)
 }
 for(const [i,im] of g.images.entries()){
  const v=src.bufferViews[im.bufferView],off=v.byteOffset||0
  const n=bot?(i===0?1536:i<3?1024:512):1024
  const b=await sharp(data.subarray(off,off+v.byteLength)).resize(n,n,{fit:'fill'}).jpeg({quality:89,chromaSubsampling:'4:4:4'}).toBuffer()
  im.bufferView=append(b);im.mimeType='image/jpeg'
 }
 g.bufferViews=views;g.buffers=[{byteLength:size}]
 let json=JSON.stringify(g)
 json=Buffer.from(json+' '.repeat((-Buffer.byteLength(json))&3))
 const words=(...a)=>Buffer.from(Uint32Array.from(a).buffer)
 const output=Buffer.concat([words(0x46546c67,2,28+json.length+size,json.length,0x4e4f534a),json,words(size,0x004e4942),...chunks])
 fs.writeFileSync(path.join(__dirname,'../../art/'+name+'.glb'),output)
 console.log(name,output.length,g.animations.map(a=>[a.name,a.channels.length]))
}
pack('sage','432').then(()=>pack('razz','553253e6e6763141495ea65c7c11e55b'))
