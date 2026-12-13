import assert from 'node:assert/strict'
const base=process.argv[2]||'http://127.0.0.1:3000'
for(const [path,status,site] of [['/healthz',204],['/?from=test',200,'cross-site'],['/impressum',200],['/datenschutz',200],['/data',403,'cross-site'],['/.env',404],['/server.mjs',404],['/legal.mjs',404]]){
 const response=await fetch(base+path,{headers:site?{'Sec-Fetch-Site':site}:{}})
 assert.equal(response.status,status,path)
 console.log(path,response.status)
}
