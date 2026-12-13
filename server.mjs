import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {sharedSnapshot} from './api.mjs'
import {legal} from './legal.mjs'
import {timing} from './model.mjs'
const offsets=timing(process.env)
const pages=legal(process.env)
const host=process.env.HOST||'127.0.0.1'
if(!process.env.CONTACT?.trim())throw Error('CONTACT fehlt')
const snapshot=sharedSnapshot()
let quota=120,reset=0
const files={'/favicon.svg':'favicon.svg','/lizenzen':'lizenzen.html','/LICENSE':'LICENSE','/kiosk':'kiosk.html','/kiosk.mjs':'kiosk.mjs','/kiosk.css':'kiosk.css','/':'index.html','/app.mjs':'app.mjs','/model.mjs':'model.mjs','/style.css':'style.css'}
for(const name of ['playwright-LICENSE.txt','playwright-NOTICE.txt','playwright-ThirdPartyNotices.txt']){
 files['/lizenzen/'+name]=name
}
const port=Number(process.env.PORT||3000)
createServer(async(req,res)=>{
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
 res.setHeader('Cross-Origin-Resource-Policy','same-origin')
 try{
  if(!['GET','HEAD'].includes(req.method))return res.writeHead(405).end()
  const path=req.url.split('?')[0]
  if(path==='/healthz')return res.writeHead(204).end()
  if(Object.hasOwn(pages,path))return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(pages[path])
  if(path==='/data'){
   if(req.method!=='GET'||req.headers['sec-fetch-site']==='cross-site')return res.writeHead(403).end()
   if(Date.now()>=reset){quota=120;reset=Date.now()+60000}
   if(--quota<0)return res.writeHead(429,{'Retry-After':'60'}).end()
   res.setHeader('Link','</lizenzen#daten>; rel="describedby"')
   const data=await snapshot(req.headers['x-manual-refresh']==='1')
   return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({...data,offsets,now:Date.now()}))
  }
  if(!Object.hasOwn(files,path))return res.writeHead(404).end()
  const body=await readFile(new URL(files[path],import.meta.url))
  const type=path==='/favicon.svg'?'image/svg+xml':path==='/LICENSE'||path.endsWith('.txt')?'text/plain':files[path].endsWith('.html')?'text/html':path.endsWith('.css')?'text/css':'text/javascript'
  res.writeHead(200,{'Content-Type':type+'; charset=utf-8'}).end(path==='/lizenzen'?body.toString().replaceAll('{{NODE_VERSION}}',process.version):body)
 }catch(e){res.writeHead(503).end('Abruf fehlgeschlagen')}
}).listen(port,host,()=>console.log('http://'+host+':'+port))
