export const m=60000
export function decode(s){
 let i=0,x=0,y=0,out=[]
 function delta(){
  let v=0,b,k=0
  do{
   if(i>=s.length||k>30)throw Error('Geometrie')
   b=s.charCodeAt(i++)-63
   v|=(b&31)<<k
   k+=5
  }while(b>=32)
  return (v>>>1)^-(v&1)
 }
 while(i<s.length)out.push([(x+=delta())/1e6,(y+=delta())/1e6])
 return out
}
const distance=([a,b],[x,y])=>Math.hypot((a-x)*111200,(b-y)*74300)
const coord=s=>[s.lat,s.lon]
const gate=[48.1969,11.5245]
const cancelled=x=>x.cancelled||x.tripCancelled||x.place?.cancelled
const stamp=(s,k)=>Date.parse(s[k]||s['scheduled'+k[0].toUpperCase()+k.slice(1)])
// Project onto segments, measuring distance along the track in travel order.
function project(points,target){
 let best={error:Infinity},d=0
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],len=distance(a,b)
  if(!len)continue
  const f=Math.min(1,Math.max(0,((target[0]-a[0])*(b[0]-a[0])*111200**2+
   (target[1]-a[1])*(b[1]-a[1])*74300**2)/len**2))
  const error=distance(target,a.map((v,j)=>v+f*(b[j]-v)))
  if(error<best.error)best={error,d:d+f*len}
  d+=len
 }
 return best
}
export function crossing(l){
 if(cancelled(l)||!l.legGeometry?.points)return
 const p=decode(l.legGeometry.points)
 const g=project(p,gate)
 if(g.error>100)return
 const a=project(p,[48.1805,11.5055]),b=project(p,[48.2136,11.5406])
 if(a.error>230||b.error>230||(g.d-a.d)*(g.d-b.d)>=0||Math.abs(a.d-b.d)>5500)return
 const stops=[l.from,...l.intermediateStops,l.to].filter(s=>!cancelled(s))
 if(stops.some(s=>distance(coord(s),gate)<300))return
 const dir=a.d<b.d?'north':'city'
 for(let i=1;i<stops.length;i++){
  const x=stops[i-1],y=stops[i]
  if((x.lat-gate[0])*(y.lat-gate[0])>0)continue
  const u=project(p,coord(x)),v=project(p,coord(y))
  if(u.error>500||v.error>500||!(u.d<g.d&&g.d<v.d))continue
  const start=stamp(x,'departure'),end=stamp(y,'arrival')
  if(!(end>start&&end-start<=60*m))continue
  const fraction=(g.d-u.d)/(v.d-u.d)
  return {time:start+fraction*(end-start),fraction,dir,name:l.displayName+' → '+l.to.name+' · Durchfahrt geschätzt'}
 }
}
export function stationRows(rows){
 const groups=new Map()
 for(const x of rows){
  const s=x.place
  if(cancelled(x)||!s||distance(coord(s),gate)>400)continue
  const time=stamp(s,'departure'),plan=Date.parse(s.scheduledDeparture)
  if(!Number.isFinite(time))continue
  const line=(x.routeShortName||x.displayName||'Zug').replace(/\s/g,'')
  const dir=x.tripTo?.lat>48.205?'north':x.tripTo?.lat<48.19?'city':null
  const key=line==='S1'&&dir&&Number.isFinite(plan)?dir+plan:x.tripId
  const rt=x.realTime&&!!s.departure&&!['NO_RT_DATA','INCONSISTENT_RT'].includes(s.departureTimestampReason)
  const t=groups.get(key)??{line,dir,time,plan,arrival:time,targets:[],rt}
  t.arrival=Math.min(t.arrival,stamp(s,'arrival')||time,time)
  t.time=Math.max(time,t.time)
  t.rt=t.rt&&rt
  const target=x.headsign||x.tripTo?.name||'Ziel unbekannt'
  if(!t.targets.includes(target))t.targets.push(target)
  t.name=line+' → '+t.targets.join(' / ')
  groups.set(key,t)
 }
 return [...groups.values()]
}
// Environment values are seconds. The shared model uses milliseconds.
export function timing(env={}){
 const seconds=(key,fallback)=>{
  const raw=env[key]??fallback
  if(!/^\d{1,3}$/.test(raw)||Number(raw)>300)throw Error(key+' muss 0 bis 300 ganze Sekunden betragen')
  return Number(raw)
 }
 const before=seconds('CLOSURE_LEAD_SECONDS',180)
 const after=seconds('OPENING_DELAY_SECONDS',45)
 if(before+after===0)throw Error('Vor- und Nachlauf dürfen nicht beide null sein')
 return {before:before*1000,after:after*1000}
}
export function windows(rows,{before,after}=timing()){
 const result=[]
 for(const r of rows.map(t=>[(t.arrival??t.time)-before,t.time+after]).sort((a,b)=>a[0]-b[0])){
  const last=result.at(-1)
  if(last&&r[0]<=last[1])last[1]=Math.max(last[1],r[1])
  else result.push(r)
 }
 return result
}
export function next(rows,n,dir){
 return rows.filter(x=>x.line==='S1'&&x.dir===dir&&x.time>=n).sort((a,b)=>a.time-b.time).slice(0,2)
}

// Affected service periods, independent of when the message was published.
export function disruptions(alerts=[],target){
 return alerts.filter(a=>{
  if(['NO_EFFECT','ACCESSIBILITY_ISSUE'].includes(a.effect))return false
  if(!['NO_SERVICE','REDUCED_SERVICE','SIGNIFICANT_DELAYS','DETOUR','MODIFIED_SERVICE','STOP_MOVED'].includes(a.effect)
    &&!['WARNING','SEVERE'].includes(a.severityLevel))return false
  return !a.impactPeriod?.length||a.impactPeriod.some(r=>
    !(Date.parse(r.start)>target||Date.parse(r.end)<=target))
 })
}
export function outlook(rows,target,ready,{before,after}=timing()){
 // Keep the uncertain margins out of the estimated closure times.
 if(!ready)return 'unknown'
 const near=rows.some(t=>{
  const margin=t.fraction!=null?2*m:m
  return target>=(t.arrival??t.time)-before-margin&&target<t.time+after+margin
 })
 if(near)return 'near'
 return 'open'
}
export function covered(data,target){
 if(!data?.checked||data.warnings.length||!data.alerts||disruptions(data.alerts,target).length)return false
 return ['city','north'].every(dir=>data.rows.some(t=>t.dir===dir&&t.line==='S1'&&t.time>=target&&t.time<=target+35*m))
}

export function timeline(ranges,n){
 const end=n+120*m,parts=[]
 let cursor=n
 for(const [a,b] of ranges){
  if(b<=n||a>=end)continue
  if(a>cursor)parts.push({a:cursor,b:a,closed:false})
  parts.push({a,b,closed:true})
  cursor=b
 }
 if(cursor<end)parts.push({a:cursor,b:end,closed:false})
 return parts
}

export function axis(n){
 const ticks=[]
 for(let t=Math.ceil(n/(5*m))*5*m;t<=n+120*m;t+=5*m){
  ticks.push({time:t,percent:(t-n)/(120*m)*100,major:t%(15*m)===0,half:t%(30*m)===0})
 }
 return ticks
}
