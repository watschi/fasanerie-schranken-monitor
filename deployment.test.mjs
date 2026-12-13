import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {legal} from './legal.mjs'
import {passages,m} from './api.mjs'

test('Öffentliche Seiten brauchen Angaben und maskieren HTML',()=>{
 assert.throws(()=>legal({PUBLIC_SITE:'true'}))
 const pages=legal({PUBLIC_SITE:'true',OPERATOR:'Test <x>',ADDRESS:'Testort',PUBLIC_EMAIL:'test@example.invalid',HOSTING_NOTICE:'Test',SOURCE_URL:'https://example.org/'})
 assert.match(pages['/impressum'],/Test &lt;x&gt;/)
 assert.match(pages['/datenschutz'],/Widerspruch/)
})
test('Docker kopiert nur freigegebene Laufzeitdateien',()=>{
 const files=readFileSync('Dockerfile','utf8').match(/^COPY (.+) \.\/$/m)[1].split(' ')
 const allowed=readFileSync('.dockerignore','utf8').trim().split('\n')
 assert.equal(allowed[0],'**')
 for(const f of files){
  assert.ok(existsSync(f)&&allowed.includes('!'+f))
  assert.doesNotMatch(f,/env|json|test|validation/)
 }
})
test('Projektion wiederverwenden, bei Änderung, Alter und Nähe neu laden',{skip:!existsSync('validation/000357.local.json')},async t=>{
 const mock=t.mock.method(globalThis,'fetch',async()=>new Response(readFileSync('validation/000357.local.json')))
 const x={tripId:'fixture',place:{}}
 const n=Date.parse('2026-12-13T09:10Z')
 const a=await passages(x,n)
 assert.equal(a.items.length,1)
 await passages(x,n+2*m)
 assert.equal(mock.mock.callCount(),1)
 x.place.arrival='2026-12-13T10:08Z'
 await passages(x,n+4*m)
 await passages(x,n+14*m)
 assert.equal(mock.mock.callCount(),3)
 await passages(x,n+36*m)
 await passages(x,n+36*m+30000)
 assert.equal(mock.mock.callCount(),4)
 await passages(x,n+38*m)
 assert.equal(mock.mock.callCount(),5)
})
test('Softwarelizenzen und vollständige Testpaket-Hinweise sind verlinkt',()=>{
 const read=name=>readFileSync(name,'utf8')
 for(const file of ['index.html','kiosk.html'])assert.match(read(file),/href="\/lizenzen"/)
 const page=read('lizenzen.html')
 for(const file of ['playwright-LICENSE.txt','playwright-NOTICE.txt','playwright-ThirdPartyNotices.txt']){
  assert.ok(page.includes('/lizenzen/'+file))
  assert.ok(read(file).length>200)
 }
 assert.match(page,/nodejs\/node\/blob\/\{\{NODE_VERSION\}\}\/LICENSE/)
 assert.match(page,/href="\/LICENSE"/)
})
