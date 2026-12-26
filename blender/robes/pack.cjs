// Keep the Blender weights and UV seams, quantize before meshopt packing.
const {NodeIO}=require('@gltf-transform/core')
const {EXTMeshoptCompression,KHRMeshQuantization}=require('@gltf-transform/extensions')
const {MeshoptEncoder,MeshoptDecoder}=require('meshoptimizer')
const fs=require('node:fs')
async function pack(input,output,count){
  await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready])
  const io=new NodeIO().registerExtensions([EXTMeshoptCompression,KHRMeshQuantization]).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder})
  const doc=await io.read(input)
  doc.createExtension(KHRMeshQuantization).setRequired(true)
  for(const m of doc.getRoot().listMeshes()){
    const [p]=m.listPrimitives()
    const pos=p.getAttribute('POSITION').getArray()
    for(let i=0;i<pos.length;i++)pos[i]=Math.round(pos[i]*4096)/4096
    // A sub-grid radius at the tip of a cut stone snaps to one point.
    // Retain the fan and omit collapsed triangles after quantization.
    const indices=p.getIndices(),src=indices.getArray(),out=[]
    for(let i=0;i<src.length;i+=3){
      const a=src[i]*3,b=src[i+1]*3,c=src[i+2]*3
      const x=pos[a]-pos[c],y=pos[a+1]-pos[c+1],z=pos[a+2]-pos[c+2]
      const u=pos[b]-pos[c],v=pos[b+1]-pos[c+1],w=pos[b+2]-pos[c+2]
      if(y*w!==z*v||z*u!==x*w||x*v!==y*u)out.push(src[i],src[i+1],src[i+2])
    }
    indices.setArray(new src.constructor(out))
    const normals=p.getAttribute('NORMAL'),uv=p.getAttribute('TEXCOORD_0'),weights=p.getAttribute('WEIGHTS_0')
    normals.setArray(Int8Array.from(normals.getArray(),x=>Math.round(127*x))).setNormalized(true)
    uv.setArray(Uint16Array.from(uv.getArray(),x=>Math.round(65535*x))).setNormalized(true)
    if(weights){
      const w=Uint8Array.from(weights.getArray(),x=>Math.round(255*x))
      for(let i=0;i<w.length;i+=4)w[i]=255-w[i+1]-w[i+2]-w[i+3]
      weights.setArray(w).setNormalized(true)
    }
    const c=p.getAttribute('COLOR_0'),a=c.getArray()
    c.setArray(Uint8Array.from(a,x=>Math.round(x*(a instanceof Uint16Array?1/257:255)))).setNormalized(true)
  }
  doc.createExtension(EXTMeshoptCompression).setRequired(true)
  const buf=await io.writeBinary(doc)
  const check=await io.readBinary(buf)
  if(check.getRoot().listMeshes().length!==count)throw Error('Missing cuts')
  fs.writeFileSync(output,buf)
  console.log(buf.length,'bytes')
}
module.exports=pack
if(require.main===module)pack(process.argv[2]+'/cuts.glb','art/hero/robes.glb',13)
