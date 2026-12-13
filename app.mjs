import {timing,m,next,windows,timeline,axis,covered,outlook,disruptions} from './model.mjs'
const $=id=>document.getElementById(id)
const clock=new Intl.DateTimeFormat('de-DE',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Berlin'})
const fmt=t=>clock.format(t)
function el(tag,text){
 const e=document.createElement(tag)
 e.textContent=text
 return e
}
let offsets=timing(new URLSearchParams(location.search))
function updateTiming(){
 $('vor').value=offsets.before/1000
 $('nach').value=offsets.after/1000
 $('timingLabel').textContent=$('vor').value+' s / '+$('nach').value+' s'
 $('kioskLink').href='/kiosk?vor='+$('vor').value+'&nach='+$('nach').value
}
function applyTiming(reset){
 const url=new URL(location.href)
 if(reset){
  url.searchParams.delete('vor')
  url.searchParams.delete('nach')
 }else{
  if($('vor').valueAsNumber+$('nach').valueAsNumber===0){
   $('timingInfo').textContent='Mindestens ein Wert muss größer als null sein. Bisherige Werte bleiben aktiv.'
   return
  }
  for(const key of ['vor','nach'])url.searchParams.set(key,$(key).valueAsNumber)
 }
 history.replaceState(null,'',url)
 offsets=timing(url.searchParams)
 pinned=null
 updateTiming()
 $('timingInfo').textContent=reset?'Standardwerte wieder aktiv.':'Übernommen. Den Seitenlink als Lesezeichen speichern, um die Einstellung zu behalten.'
 render()
}
$('timingForm').onsubmit=e=>{e.preventDefault();applyTiming(false)}
$('resetTiming').onclick=()=>applyTiming(true)
updateTiming()
let data,manual=[],demo=false,busy=false,error='',offset=0,request
const now=()=>Date.now()+offset
const bar=$('bar'),interval=$('interval')
let mouseX=null,parts=[],origin=0,selected=null,pinned=null
function showPart(index){
 const part=parts[index]
 for(const [i,node] of Array.from(bar.children).entries())node.classList.toggle('chosen',index===i)
 selected=part?index:null
 interval.dataset.kind=part?(part.closed?'closed':'gap'):'hint'
 if(!part){
  interval.textContent=''
  return
 }
 const start=part.closed?Math.floor(part.a/m)*m:Math.ceil(part.a/m)*m
 const end=part.closed?Math.ceil(part.b/m)*m:Math.floor(part.b/m)*m
 const label=part.closed?'Geschätzt geschlossen':'Keine Schließung erfasst'
 const from=part.a===origin?'Jetzt':fmt(start)
 const until=part.b===origin+120*m?fmt(part.b):fmt(end)
 const duration=Math.round((part.b-part.a)/1000)
 const length=duration<60?duration+' Sek.':Math.floor(duration/60)+' Min.'+(duration%60?' '+duration%60+' Sek.':'')
 interval.textContent=(end<=start?'Kurze Lücke um '+fmt(part.a):from+' – '+until+' Uhr')+' · '+length+' · '+label
}
function locate(time){
 return parts.findIndex(p=>time>=p.a&&time<p.b)
}
function atPointer(e){
 const rect=bar.getBoundingClientRect()
 return origin+Math.max(0,Math.min(120*m-1,(e.clientX-rect.left)/rect.width*120*m))
}
function restore(){
 if(pinned!==null&&pinned<origin)pinned=null
 showPart(pinned===null?-1:locate(pinned))
}
bar.onpointermove=e=>{
 if(e.pointerType==='mouse'){mouseX=e.clientX;showPart(locate(atPointer(e)))}
}
bar.onpointerleave=()=>{mouseX=null;restore()}
bar.onclick=e=>{
 mouseX=null
 const time=atPointer(e)
 pinned=pinned!==null&&locate(pinned)===locate(time)?null:time
 restore()
}
bar.onkeydown=e=>{
 if(e.key==='Escape'){pinned=null;restore();return}
 if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
 e.preventDefault()
 const last=parts.length-1
 const i=e.key==='Home'?0:e.key==='End'?last:e.key==='ArrowRight'?Math.min(last,(selected??-1)+1):Math.max(0,(selected??last+1)-1)
 const p=parts[i]
 pinned=(Math.max(origin,p.a)+Math.min(origin+120*m,p.b))/2
 restore()
}
function render(){
 const n=now(),age=data?n-data.loaded:Infinity,valid=demo||(age>=0&&age<3*m)
 const rows=[...(valid?data.rows:[]),...(demo?[]:manual)].sort((a,b)=>a.time-b.time)
 const target=n+Number($('walk').value)*m
 const ranges=windows(rows,offsets).filter(([a,b])=>b>n&&a<n+120*m)
 const hit=ranges.find(([a,b])=>target>=a&&target<b)
 const ok=$('walk').validity.valid
 $('eta').textContent=ok?'Ankunft um '+fmt(target):'Fußweg prüfen'
 const alerts=valid?disruptions(data.alerts,target):[]
 const state=!ok?'unknown':hit?'closed':outlook(rows,target,demo||(valid&&!error&&covered(data,target)),offsets)
 const upcoming=ranges.find(([a])=>a>target)
 const label={closed:'Voraussichtlich geschlossen',near:'Schließzeit unsicher',open:'Vermutlich offen',unknown:'Status unbekannt'}
 $('hero').dataset.state=state
 $('status').textContent=(demo?'DEMO · ':'')+(ok?label[state]:'0 bis 60 ganze Minuten eingeben')
 $('detail').textContent=state==='closed'?'Geschätztes Ende gegen '+fmt(Math.ceil(hit[1]/m)*m)+' Uhr':
  state==='open'?(upcoming?'Nächste geschätzte Schließung gegen '+fmt(upcoming[0])+' Uhr. ':'')+'Keine Messung. Güterzüge können fehlen.':
  state==='near'?'Die Ankunft liegt nahe an einer geschätzten Schließzeit.':
  alerts.length?'Verkehrsmeldung für die Ankunftszeit.':'Für eine Prognose fehlen verlässliche Zugdaten.'
 $('alerts').textContent=[...new Set(alerts.map(a=>a.headerText||'Störung im Zugverkehr'))].slice(0,2).join(' · ')
  $('source').textContent=demo?'Simulation · keine echten Zugzeiten':[
  busy?'Abruf läuft …':error,
  valid?'Transitous · Abruf vor '+Math.floor(age/1000)+' s · '+data.checked+' Zugläufe geprüft':data?'Daten veraltet':'',
  valid&&data.oldest<data.loaded?'Ältester Zuglauf vor '+Math.ceil((n-data.oldest)/m)+' Min.':'',
  paused()?'Automatik pausiert · zum Fortsetzen aktualisieren':'',
  ...(valid?data.warnings:[])
 ].filter(Boolean).join(' · ')
 for(const dir of ['city','north']){
  const box=$(dir)
  box.replaceChildren()
  for(const t of next(rows,n,dir)){
   const d=Math.round((t.time-t.plan)/m)
   box.append(el('strong',fmt(t.time)),el('p',t.targets.join(' / ')),
    el('span','in '+Math.ceil((t.time-n)/m)+' Min. · '+(t.rt&&Number.isFinite(t.plan)?(d>0?'+':'')+d+' Min.':'Plan')))
  }
  if(!box.children.length)box.textContent='Keine Daten'
 }
 origin=n
 parts=timeline(ranges,n)
 bar.replaceChildren(...parts.map(({a,b,closed})=>{
  const e=el('i','')
  e.className=closed?'closure':'gap'
  e.style.left=Math.max(0,(a-n)/(120*m)*100)+'%'
  e.style.right=Math.max(0,(n+120*m-b)/(120*m)*100)+'%'
  return e
 }))
 if(mouseX!==null)showPart(locate(atPointer({clientX:mouseX})))
 else restore()
 $('ticks').replaceChildren(...axis(n).map(({time,percent,major,half})=>{
  const tick=el('span','')
  tick.style.left=percent+'%'
  if(major){
   tick.className=half?'half':'quarter'
   const label=el('b',fmt(time))
   label.style.left='clamp(20px, '+percent+'%, 100% - 20px)'
   return [tick,label]
  }
  return [tick]
 }).flat())
 $('windows').replaceChildren(...ranges.map(([a,b])=>el('li',fmt(a)+' – '+fmt(Math.ceil(b/m)*m))))
 $('trains').replaceChildren(...rows.filter(t=>t.time+offsets.after>n&&(t.arrival??t.time)<n+120*m+offsets.before).map(t=>el('li',fmt(t.time)+' · '+t.name)))
}
async function refresh(manualRequest=false){
 if(busy)return
 if(demo){pinned=null;demo=false;data=null;$('info').textContent=''}
 busy=true
 $('reload').disabled=true
 const ctrl=request=new AbortController()
 const timer=setTimeout(()=>ctrl.abort(),65000)
 render()
 try{
  const r=await fetch('/data',{signal:ctrl.signal,headers:manualRequest?{'X-Manual-Refresh':'1'}:{}})
  if(!r.ok)throw Error('HTTP '+r.status)
  const result=await r.json()
  if(request!==ctrl)return
  offset=result.now-Date.now()
  data=result
  error=''
 }catch(e){error='Abruf fehlgeschlagen · '+e.message}
 finally{
  clearTimeout(timer)
  if(request===ctrl){busy=false;$('reload').disabled=false;render()}
 }
}
$('demo').onclick=()=>{
 request?.abort()
 request=null
 busy=false
 $('reload').disabled=false
 pinned=null
 demo=true
 const n=now()
 data={loaded:n,rows:[6,12,26,32,46,52,66,72,86,92,106,112].map((x,i)=>({
  line:'S1',time:n+x*m,dir:i%2?'city':'north',targets:[i%2?'Leuchtenbergring':'Freising'],name:'S1 · Beispiel'
 }))}
 render()
 window.scrollTo(0,0)
}
$('manualForm').onsubmit=e=>{
 e.preventDefault()
 const n=Math.floor(now()/m)*m
 for(let i=0;i<120&&!demo;i++){
  const time=n+i*m
  if(fmt(time)!==$('extra').value)continue
  if(!manual.some(t=>t.time===time))manual.push({time,name:'Manuelle Durchfahrt'})
  $('info').textContent='Hinzugefügt für '+fmt(time)
  render()
  return
 }
 $('info').textContent=demo?'Zuerst Live-Daten aktualisieren.':'Bitte eine Zeit innerhalb der nächsten 120 Minuten wählen.'
}
$('clear').onclick=()=>{manual=[];$('info').textContent='';render()}
$('reload').onclick=()=>refresh(true)
$('walk').oninput=render
function tick(){
 if(document.hidden)return
 render()
 if(!demo&&!paused()&&(!data||now()-data.loaded>=120000)&&Date.now()-lastAttempt>=30000){
  lastAttempt=Date.now()
  refresh()
 }
}
let lastAttempt=Date.now(),lastActive=Date.now()
function paused(){return Date.now()-lastActive>=3*m}
function activate(){
 const resume=paused()
 lastActive=Date.now()
 if(resume)tick()
}
for(const event of ['pointerdown','keydown','wheel'])document.addEventListener(event,activate,{passive:true})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)activate()})
setInterval(tick,5000)
document.addEventListener('visibilitychange',tick)
refresh()
