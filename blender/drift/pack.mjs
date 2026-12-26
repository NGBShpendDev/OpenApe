// Run after build.py and the Cycles preview. Keep world-space metres in the
// geometry: quantizing POSITION via a root scale would break the instances.
import {createRequire} from 'node:module'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const require=createRequire(process.env.GLTF_TOOLS_ROOT?process.env.GLTF_TOOLS_ROOT+'/package.json':import.meta.url)
const {NodeIO}=require('@gltf-transform/core')
const {EXTMeshoptCompression}=require('@gltf-transform/extensions')
const {MeshoptEncoder,MeshoptDecoder}=require('meshoptimizer')
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready])
const io=new NodeIO().registerExtensions([EXTMeshoptCompression])
 .registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder})
for(const filename of ['fields','monuments']){
 const url=new URL('../../art/wilds/'+filename+'.glb',import.meta.url)
 const source=await readFile(url),doc=await io.readBinary(source)
 doc.createExtension(EXTMeshoptCompression).setRequired(true)
 const out=await io.writeBinary(doc)
 const copy=await io.readBinary(out)
 for(const mesh of doc.getRoot().listMeshes()){
   const other=copy.getRoot().listMeshes().find(m=>m.getName()===mesh.getName())
   for(const attr of ['POSITION','NORMAL','COLOR_0']){
     const data=m=>m.listPrimitives()[0].getAttribute(attr).getArray()
     assert.deepEqual(data(other),data(mesh))
   }
 }
 console.log(filename,source.length,'->',out.length)
 await writeFile(url,out)
}
