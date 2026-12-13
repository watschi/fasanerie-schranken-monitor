import {timing,m,axis,windows,next,covered,outlook,disruptions} from './model.mjs'

const clock=new Intl.DateTimeFormat('de-DE',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Berlin'})
const fmt=t=>clock.format(t)
const defaults='06:30-09:00,16:30-19:00'
export function settings(search){
 const p=new URLSearchParams(search)
 const walk=p.get('weg')??'5'
 const hours=p.get('zeiten')??defaults
 const slots=hours.split(',').map(span=>span.split('-'))
 const valid=slots.every(pair=>pair.length===2&&pair[0]!==pair[1]&&pair.every(t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t)))
 return {walk:/^\d{1,2}$/.test(walk)&&+walk<=60?+walk:5,slots:valid?slots:null}
}
export function active(slots,n){
 const time=fmt(n)
 return slots?.some(([a,b])=>a<b?time>=a&&time<b:time>=a||time<b)??false
}

function start(){
 const $=id=>document.getElementById(id)
 const {walk,slots}=settings(location.search)
 let data,error=false,offset=0,busy=false,retry=0,peekUntil=0,failedUntil=0
 function node(tag,text){
  const element=document.createElement(tag)
  element.textContent=text
  return element
 }
 function paint(n,on){
  const fresh=on&&data&&n>=data.loaded&&n-data.loaded<3*m
  const rows=fresh?data.rows:[]
  const target=n+walk*m
  const offsets=data?.offsets??timing()
  const ranges=windows(rows,offsets).filter(([a,b])=>b>n&&a<n+120*m)
  const hit=ranges.find(([a,b])=>a<=target&&target<b)
  const range=hit||ranges.find(([a])=>a>target)
  const state=!on?'sleep':hit?'closed':outlook(rows,target,fresh&&!error&&covered(data,target),offsets)
  document.body.dataset.state=state
  $('clock').textContent=fmt(n)
  $('eta').textContent=on?'Bei Ankunft um '+fmt(target)+' · '+walk+' Min. Fußweg':'Keine Datenabrufe'
  $('status').textContent={closed:'Voraussichtlich geschlossen',near:'Schließzeit unsicher',open:'Vermutlich offen',unknown:'Status unbekannt',sleep:slots?'Ruhezeit':'Zeiten prüfen'}[state]
  $('caption').textContent=!on?'Nächster Start':hit?'Geschlossen bei Ankunft':'Nächste geschätzte Schließung'
  const starts=slots?.map(([a])=>a).sort()||[]
  $('range').textContent=!on?(starts.find(t=>t>fmt(n))||starts[0]||'–'):
   range?fmt(range[0])+' – '+fmt(Math.ceil(range[1]/m)*m):'–'
  $('refresh').disabled=busy
  $('refresh').textContent=busy?'Lade …':on?'Aktualisieren':'Jetzt Daten abrufen'
  $('source').textContent=busy?'Lade Zugdaten …':!on?(Date.now()<failedUntil?'Abruf fehlgeschlagen':'Pausiert'):error?'Abruf fehlgeschlagen':
   !fresh?(busy?'Lade Zugdaten …':'Daten veraltet'):
   (disruptions(data.alerts,target).length?'Störung':data.warnings.length?'Datenlücke':active(slots,n)?'Stand':'Einmalig')+' · '+fmt(data.loaded)+':'+String(new Date(data.loaded).getUTCSeconds()).padStart(2,'0')
  for(const dir of ['city','north']){
   const box=$(dir)
   box.replaceChildren()
   for(const t of next(rows,n,dir)){
    const row=node('div','')
    row.className='row'
    const d=Math.round((t.time-t.plan)/m)
    const rt=t.rt&&Number.isFinite(t.plan)
    const delay=node('em',rt?(d>0?'+':d===0?'±':'')+d+'′':'Plan')
    if(rt&&d>0)delay.className='late'
    row.append(node('strong',fmt(t.time)),node('span',t.targets.join(' / ')),delay)
    box.append(row)
   }
   if(!box.childElementCount)box.textContent='Keine aktuellen Abfahrten'
  }
  $('bar').replaceChildren(...ranges.map(([a,b])=>{
   const e=node('b','')
   e.style.left=Math.max(0,(a-n)/(120*m)*100)+'%'
   e.style.right=Math.max(0,(n+120*m-b)/(120*m)*100)+'%'
   return e
  }))
  $('ticks').replaceChildren(...axis(n).flatMap(({time,major,percent})=>{
   const tick=node('span','')
   tick.style.left=percent+'%'
   if(!major)return [tick]
   const label=node('b',fmt(time))
   label.style.left='clamp(22rem, '+percent+'%, 100% - 22rem)'
   return [tick,label]
  }))
 }
 function visible(n){
  return active(slots,n)||n<peekUntil
 }
 async function tick(manual=false){
  if(document.hidden)return
  const n=Date.now()+offset
  paint(n,visible(n))
  if(busy)return
  if(!manual&&(!active(slots,n)||Date.now()<retry||(data&&n>=data.loaded&&n-data.loaded<2*m)))return
  busy=true
  paint(n,visible(n))
  try{
   const r=await fetch('/data',{signal:AbortSignal.timeout(65000),headers:manual?{'X-Manual-Refresh':'1'}:{}})
   if(!r.ok)throw Error()
   const value=await r.json()
   if(!Array.isArray(value.rows)||!Array.isArray(value.warnings)||![value.loaded,value.now].every(Number.isFinite))throw Error()
   data=value
   offset=data.now-Date.now()
   peekUntil=manual&&!active(slots,data.now)?data.now+2*m:0
   failedUntil=0
   error=false
   retry=Date.now()+15000
  }catch{
   failedUntil=Date.now()+30000
   error=true
   retry=Date.now()+60000
  }finally{
   busy=false
   const current=Date.now()+offset
   paint(current,visible(current))
  }
 }
 setInterval(tick,5000)
 $('refresh').onclick=()=>tick(true)
 document.addEventListener('visibilitychange',()=>tick())
 tick()
}
if(typeof document!=='undefined')start()
