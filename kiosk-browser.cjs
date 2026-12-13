const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:800,height:480},hasTouch:true,timezoneId:'America/New_York'})
  const url='http://127.0.0.1:3000/kiosk'
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const state=()=>p.locator('body').getAttribute('data-state')
  const n=Date.parse('2026-12-13T06:30Z')
  await p.clock.install({time:new Date(n)})
  let calls=0,broken=false,manual=0
  await p.route('**/data',async r=>{
   calls++
   if(r.request().headers()['x-manual-refresh']==='1')manual++
   if(broken)return r.abort()
   const now=await p.evaluate(()=>Date.now())
   const rows=[12,20,32,40,52,60,72,80,92,100,112,120].map((x,i)=>({
    time:now+x*60000,plan:now+(x-2)*60000,rt:i<2,dir:i%2?'north':'city',line:'S1',
    targets:i%2?['Freising','Flughafen München']:['Leuchtenbergring']
   }))
   return r.fulfill({json:{loaded:now,now,rows,checked:4,warnings:[],alerts:[]}})
  })
  await p.goto(url+'?zeiten=07:31-07:42')
  assert.equal(await state(),'sleep')
  assert.equal(calls,0)
  await p.clock.fastForward(65000)
  await p.waitForSelector('[data-state=open]')
  assert.equal(calls,1)
  await p.clock.fastForward(125000)
  await p.waitForFunction(()=>document.querySelector('#source').textContent.includes('07:33'))
  assert.equal(calls,2)
  broken=true
  await p.clock.fastForward(190000)
  await p.waitForSelector('[data-state=unknown]')
  assert.equal(await p.locator('.row').count(),0)
  broken=false
  await p.clock.fastForward(70000)
  await p.waitForSelector('[data-state=open]')
  await p.clock.fastForward(310000)
  assert.equal(await state(),'sleep')
  const before=calls
  await p.clock.fastForward(300000)
  assert.equal(calls,before)
  assert.equal(manual,0)
  await p.screenshot({path:'/tmp/kiosk-sleep.png'})
  await p.tap('#refresh')
  await p.waitForSelector('[data-state=open]')
  assert.equal(manual,1)
  assert.match(await p.innerText('#source'),/Einmalig/)
  await p.clock.fastForward(125000)
  assert.equal(await state(),'sleep')
  assert.equal(calls,before+1)
  broken=true
  await p.tap('#refresh')
  await p.waitForFunction(()=>document.querySelector('#source').textContent.includes('fehlgeschlagen'))
  assert.equal(await state(),'sleep')
  broken=false
  await p.goto(url+'?weg=12&vor=0&nach=0')
  await p.waitForSelector('[data-state=closed]')
  await p.tap('#refresh')
  await p.waitForFunction(()=>!document.querySelector('#refresh').disabled)
  assert.equal(manual,3)
  for(const [width,height] of [[800,480],[1280,720],[1024,600],[640,360],[1920,1080]]){
   await p.setViewportSize({width,height})
   assert(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight&&document.documentElement.scrollWidth<=innerWidth&&
     [...document.querySelectorAll('header,h1,section,.row,.row span,aside,article,footer')].every(e=>e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1)),width+' layout')
   if(width===800)await p.screenshot({path:'/tmp/kiosk-test.png'})
  }
  assert.deepEqual(errors,[])
  const live=await b.newPage({viewport:{width:800,height:480}})
  await live.goto(url+'?zeiten=00:00-23:59,23:59-00:00')
  await live.waitForFunction(()=>document.querySelectorAll('.row').length>0,null,{timeout:65000})
  console.log('Live rows',await live.locator('.row').count())
  await live.screenshot({path:'/tmp/kiosk-live.png'})
  await live.click('a[href="/lizenzen"]')
  await live.click('a[href="/lizenzen/playwright-NOTICE.txt"]')
  assert.match(await live.innerText('body'),/Microsoft Corporation/)
  console.log('Kiosk OK')
 }finally{await b.close()}
})()
