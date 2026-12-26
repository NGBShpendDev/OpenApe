import {createServer} from 'node:http'
import {readFile,stat} from 'node:fs/promises'
import {gzip} from 'node:zlib'
import {promisify} from 'node:util'
import {extname} from 'node:path'
const types={'.mp3':'audio/mpeg','.html':'text/html','.js':'text/javascript','.css':'text/css','.glb':'model/gltf-binary','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2','.png':'image/png','.svg':'image/svg+xml','.mp4':'video/mp4'}
const port=Number(process.env.PORT||4173)
const host=process.env.HOST||'127.0.0.1'
const compress=promisify(gzip)
const server=createServer(async(req,res)=>{
  try {
    const path=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html'
    if(!/^[\w./-]+$/.test(path)||path.includes('..')||!types[extname(path)]||
      /^(server|node_modules)\//.test(path)||path==='serve.js') throw Error()
    const file=new URL(path,import.meta.url),ext=extname(path)
    const {size,mtimeNs}=await stat(file,{bigint:true})
    // Revalidate editable modules on each visit. Unchanged files need no
    // read or transfer, and edits are picked up on the next reload.
    const tag='W/"'+mtimeNs+'-'+size+'"'
    const headers={'Content-Type':types[ext],ETag:tag,
      'Cache-Control':/^(art|vendor)\//.test(path)?'max-age=3600':'no-cache'}
    const text=size>=1024n&&['.js','.css','.html','.svg'].includes(ext)
    if(text)headers.Vary='Accept-Encoding'
    if(req.headers['if-none-match']===tag){
      res.writeHead(304,headers)
      return res.end()
    }
    let data=await readFile(file)
    if(text&&req.headers['accept-encoding']?.split(',').some(enc=>enc.trim()==='gzip')){
      data=await compress(data,{level:3})
      headers['Content-Encoding']='gzip'
    }
    res.writeHead(200,{...headers,'Content-Length':data.length})
    res.end(data)
  }catch{res.writeHead(404);res.end()}
})
// Preserve dependency-free solo play in a fresh checkout.
try{
  const {attachDuo}=await import('./server/duo-socket.js')
  attachDuo(server,host)
}catch(error){
  if(error.code!=='ERR_MODULE_NOT_FOUND'||!error.message.includes("package 'ws'"))throw error
  console.warn('Solo only. Run npm ci and restart for two-player rooms.')
}
server.listen(port,host,()=>console.log('Mudtopia at http://'+host+':'+server.address().port))
