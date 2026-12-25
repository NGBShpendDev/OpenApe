// Temporary, Blender-readable copies of runtime rigs for fitting.
const {NodeIO}=require('@gltf-transform/core')
const {ALL_EXTENSIONS}=require('@gltf-transform/extensions')
const {MeshoptDecoder}=require('meshoptimizer')
const sharp=require('sharp')
async function main(){
 await MeshoptDecoder.ready
 const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder})
 for(const id of ['world/regalia','hero/ape','hero/staff','dragon/starters/fire','dragon/starters/ice','dragon/starters/dark','dragon/cinder','monsters/brute','monsters/golem','monsters/heron','monsters/archer','monsters/imp','monsters/cultist','monsters/ghoul','monsters/bloat','pyreloup','serpent']){
  const doc=await io.read('art/'+id+'.glb')
  for(const t of doc.getRoot().listTextures())if(t.getMimeType()==='image/webp')t.setImage(await sharp(t.getImage()).png().toBuffer()).setMimeType('image/png')
  for(const ext of doc.getRoot().listExtensionsUsed())if(['EXT_texture_webp','EXT_meshopt_compression'].includes(ext.extensionName))ext.dispose()
  await io.write(process.argv[2]+'/'+id.split('/').pop()+'.glb',doc)
 }
}
main()
