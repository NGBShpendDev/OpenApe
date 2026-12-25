import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
const types={'.mp3':'audio/mpeg','.html':'text/html','.js':'text/javascript','.css':'text/css','.glb':'model/gltf-binary','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2','.png':'image/png','.svg':'image/svg+xml','.mp4':'video/mp4'}
const port=Number(process.env.PORT||4173)
createServer(async(req,res)=>{
  try {
    const path=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html'
    if(!/^[\w./-]+$/.test(path)||path.includes('..')||!types[extname(path)]) throw Error()
    const data=await readFile(new URL(path,import.meta.url))
    res.writeHead(200,{'Content-Type':types[extname(path)],'Cache-Control':/^(art|vendor)\//.test(path)?'max-age=3600':'no-store'})
    res.end(data)
  }catch{res.writeHead(404);res.end()}
}).listen(port,'127.0.0.1',()=>console.log('Mudtopia at http://127.0.0.1:'+port))
