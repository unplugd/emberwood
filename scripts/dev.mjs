import './build.mjs'
import {createServer} from 'node:http'
import {database} from './database.mjs'
const {default:site}=await import('../dist/server/index.js')
const env={DB:database()}
const arg=k=>process.argv.includes(k)?process.argv[process.argv.indexOf(k)+1]:null
createServer(async(req,res)=>{
 try{
 const body=[];for await(const chunk of req)body.push(chunk)
 const r=await site.fetch(new Request('http://localhost'+req.url,{method:req.method,headers:req.headers,body:body.length?Buffer.concat(body):undefined}),env)
 res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))
 }catch(e){console.error(e);res.writeHead(500);res.end()}
}).listen(Number(arg('--port')||process.env.PORT||4173),arg('--host')||'0.0.0.0')
