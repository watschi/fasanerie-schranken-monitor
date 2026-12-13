import assert from 'node:assert/strict'
const base=process.argv[2]||'http://127.0.0.1:3000'
for(const [path,status,site] of [['/healthz',204],['/kiosk?vor=150&nach=60',200],['/kiosk.mjs',200],['/kiosk.css',200],['/lizenzen',200],['/LICENSE',200],['/?from=test',200,'cross-site'],['/impressum',200],['/datenschutz',200],['/data',403,'cross-site'],['/.env',404],['/server.mjs',404],['/legal.mjs',404]]){
 const response=await fetch(base+path,{headers:site?{'Sec-Fetch-Site':site}:{}})
 assert.equal(response.status,status,path)
 console.log(path,response.status)
}
const licenses=await (await fetch(base+'/lizenzen')).text()
assert.match(licenses,/nodejs\/node\/blob\/v\d+\.\d+\.\d+\/LICENSE/)
for(const [,link] of licenses.matchAll(/href="(\/lizenzen\/[^"]+)"/g)){
 const r=await fetch(base+link)
 assert.equal(r.status,200)
 assert.match(r.headers.get('content-type'),/^text\/plain/)
 assert.ok((await r.text()).length>200)
}
const icon=await fetch(base+'/favicon.svg')
assert.equal(icon.status,200)
assert.match(icon.headers.get('content-type'),/^image\/svg\+xml/)
for(const path of ['/','/kiosk','/lizenzen','/impressum','/datenschutz']){
 const page=await (await fetch(base+path+'?vor=1&nach=2')).text()
 assert.match(page,/rel="icon" type="image\/svg\+xml" href="\/favicon.svg"/)
 assert.doesNotMatch(page,/timingForm|Schrankenzeiten einstellen/)
}
