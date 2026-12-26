// Staged at api/mudtopia.js in the Swamp Dock checkout.
import {createServer} from 'node:http'
import {attachDuo} from '../server/mudtopia/duo-socket.js'
const server=createServer((_req,res)=>{
  res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'})
  res.end(JSON.stringify({game:'Mudtopia',transport:'websocket',seats:2,version:2}))
})
attachDuo(server,undefined,{dock:true})
export default server
