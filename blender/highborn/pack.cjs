// Offline only. Keep bone and equipment frames in Blender's original units.
const {NodeIO}=require('@gltf-transform/core')
const {ALL_EXTENSIONS,EXTMeshoptCompression}=require('@gltf-transform/extensions')
const {MeshoptDecoder,MeshoptEncoder}=require('meshoptimizer')
const {join}=require('node:path')
const {readFile,writeFile}=require('node:fs/promises')

async function pack(){
 await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready])
 const io=new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder})
 const dir=join(__dirname,'../../art/highborn')
 const names=[...require('./sources.json').map(m=>m.species),'crests','mantles']
 for(const name of names){
   const path=name+'.glb',source=await readFile(join(dir,path))
   const doc=await io.readBinary(source)
   // A second pass must not apply another octahedral filter to packed normals.
   if(doc.getRoot().listMeshes()[0].listPrimitives()[0].getAttribute('NORMAL').getNormalized())continue
   for(const mesh of doc.getRoot().listMeshes()){
     const prim=mesh.listPrimitives()[0]
     const indices=prim.getIndices(),order=new Uint32Array(indices.getArray())
     const [map,count]=MeshoptEncoder.reorderMesh(order,true,true)
     indices.setArray(new Uint16Array(order))
     for(const key of prim.listSemantics()){
       const attr=prim.getAttribute(key),a=attr.getArray(),k=attr.getElementSize()
       if(count>65535||map.length>attr.getCount())throw Error(name)
       const b=new a.constructor(count*k)
       for(let n=0;n<map.length;n++){
         if(map[n]===0xffffffff)continue
         for(let j=0;j<k;j++)b[map[n]*k+j]=a[n*k+j]
       }
       attr.setArray(b)
       if(key==='POSITION')for(let j=0;j<b.length;j++)b[j]=Math.round(b[j]*32768)/32768
       if(key==='TEXCOORD_0'&&b instanceof Float32Array&&b.every(x=>x>=0&&x<=1))
         attr.setArray(Uint16Array.from(b,x=>Math.round(x*65535))).setNormalized(true)
       if(key==='WEIGHTS_0'&&b instanceof Float32Array){
         const w=Uint8Array.from(b,x=>Math.round(x*255))
         for(let j=0;j<w.length;j+=4){
           let top=j,rest=255
           for(let i=j;i<j+4;i++){rest-=w[i];if(w[i]>w[top])top=i}
           w[top]+=rest
         }
         attr.setArray(w).setNormalized(true)
       }
     }
   }
   doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.FILTER})
   const result=await io.writeBinary(doc)
   const check=await io.readBinary(result)
   for(const m of check.getRoot().listMeshes()){
     const p=m.listPrimitives()[0],n=p.getAttribute('POSITION').getCount()
     if(p.getIndices().getArray().some(i=>i>=n))throw Error('Invalid index in '+name)
   }
   console.log(name,source.length,result.length)
   await writeFile(join(process.argv[2]||dir,path),result)
 }
}
pack().catch(e=>{console.error(e);process.exitCode=1})
