export const m=60000, iso=t=>new Date(t).toISOString()
let calls=0
export async function get(path,params){
 if(Date.now()<blocked)throw Error("HTTP 429 – Abfragepause")
 calls++
 const r=await fetch('https://api.transitous.org/api/'+path+'?'+new URLSearchParams(params),{headers:{'User-Agent':'Fasanerie-Schranken-Monitor/1.0 ('+process.env.CONTACT+')'},signal:AbortSignal.timeout(12000)}).catch(e=>{
  const code=e.cause?.code
  if(['ENOTFOUND','EAI_AGAIN'].includes(code))throw Error('DNS-Auflösung fehlgeschlagen')
  throw Error(e.name==='TimeoutError'?'Zeitüberschreitung':'Netzwerkfehler '+(code||''))
 })
 if(r.status===429){
  const retry=r.headers.get('retry-after')
  const until=Number.isFinite(Number(retry))?Date.now()+Number(retry)*1000:Date.parse(retry)
  blocked=Math.max(Date.now()+300000,until||0)
 }
 if(!r.ok)throw Error('HTTP '+r.status)
 return r.json()
}
import {stationRows,crossing} from './model.mjs'
let ids={},blocked=0
async function station(name,lat,lon,mode){
 if(ids[name]?.until>Date.now())return ids[name].id
 const a=await get('v1/geocode',{text:name,type:'STOP'})
 const x=a.find(x=>x.name===name.replace('München ','')&&Math.abs(x.lat-lat)<.005&&Math.abs(x.lon-lon)<.005&&x.modes?.includes(mode))
 if(!x?.id)throw Error('Bahnhof fehlt: '+name)
 ids[name]={id:x.id,until:Date.now()+86400000}
 return x.id
}
async function board(stopId,time,minutes,mode,both=false){
 const b=await get('v6/stoptimes',{stopId,both,withAlerts:true,time:iso(time),window:minutes*60,mode,withScheduledSkippedStops:true})
 if(!Array.isArray(b.stopTimes)||!b.stopTimes.length){ids={};throw Error('Keine Zugdaten')}
 return b.stopTimes
}
// Keep only projected passages, never the large raw geometries.
const projected=new Map()
export async function passages(x,now){
 const key=x.tripId
 const fingerprint=JSON.stringify([x.place.arrival,x.place.departure,x.place.cancelled,x.cancelled,x.realTime,x.headsign,x.place.alerts])
 const old=projected.get(key)
 if(old&&old.fingerprint===fingerprint&&now-old.at<10*m&&
    (now-old.at<2*m||old.items.every(t=>t.time>now+15*m)))return old
 const trip=await get('v6/trip',{tripId:key,withScheduledSkippedStops:true,detailedLegs:true})
 if(!trip.legs?.length)throw Error('Zuglauf fehlt')
 const result={at:now,fingerprint,items:[],messages:[]}
 for(const l of trip.legs){
  if(l.cancelled)continue
  if(!l.legGeometry?.points)throw Error('Geometrie fehlt')
  const row=crossing(l)
  if(row){
   result.items.push(row)
   result.messages.push(...(l.alerts||[]))
  }
 }
 if(result.items.length)projected.set(key,result)
 else projected.delete(key)
 return result
}
export async function collect(){
 const loaded=Date.now(),warnings=[],rows=[],alerts=[],before=calls
 let oldest=loaded
 for(const [id,p] of projected)if(loaded-p.at>=10*m)projected.delete(id)
 if(!process.env.CONTACT)throw Error('CONTACT fehlt')
 try{
  const id=await station('München Fasanerie',48.197,11.524,'SUBURBAN')
  const data=await board(id,loaded-5*m,135,'SUBURBAN,REGIONAL_RAIL,LONG_DISTANCE,HIGHSPEED_RAIL,NIGHT_RAIL')
  for(const x of data)alerts.push(...(x.place?.alerts||[]))
  rows.push(...stationRows(data))
  if(!rows.length)warnings.push('Keine verwertbaren Halte')
  const count=data.filter(x=>x.cancelled||x.tripCancelled||x.place?.cancelled).length
  if(count)warnings.push(count+' Ausfallmeldungen am Halt (auch Zugteile)')
 }catch(e){warnings.push('Fasanerie: '+e.message)}
 let checked=0,failed=0
 try{
  const id=await station('Freising',48.395,11.745,'REGIONAL_RAIL')
  const data=await board(id,loaded-45*m,220,'REGIONAL_RAIL,LONG_DISTANCE,HIGHSPEED_RAIL,NIGHT_RAIL',true)
  const trips=new Map(data.filter(x=>{
   if(x.tripCancelled||!x.tripId)return false
   const southStart=(x.tripFrom?.lat??0)<48.20
   const southEnd=(x.tripTo?.lat??0)<48.20
   const arrival=Date.parse(x.place.arrival)
   const departure=Date.parse(x.place.departure)
   return (southStart&&(!Number.isFinite(arrival)||arrival>=loaded-5*m))||
          (southEnd&&(!Number.isFinite(departure)||departure<=loaded+130*m))
  }).map(x=>[x.tripId,x]))
  for(const x of trips.values()){
   if(Date.now()-loaded>35000||blocked>Date.now()){warnings.push('Zuglaufprüfung abgebrochen');break}
   try{
    const result=await passages(x,loaded)
    oldest=Math.min(oldest,result.at)
    alerts.push(...result.messages)
    for(const t of result.items){
     if(t.time>loaded-5*m&&t.time<loaded+130*m&&!rows.some(r=>r.name===t.name&&Math.abs(r.time-t.time)<m))rows.push(t)
    }
    checked++
   }catch(e){failed++;if(failed>=3){warnings.push('Zuglaufprüfung abgebrochen');break}}
  }
 }catch(e){warnings.push('Freising: '+e.message)}
 if(failed)warnings.push(failed+' Zuglaufabfragen fehlgeschlagen')
 console.log('Transitous-Abrufe im Durchlauf:',calls-before,'seit Start:',calls)
 return {loaded,oldest,rows,checked,warnings,alerts:alerts.map(({effect,severityLevel,impactPeriod,headerText})=>({effect,severityLevel,impactPeriod,headerText:headerText?.slice(0,160)}))}
}

// Manual and automatic requests share the same in-flight request and result.
export function sharedSnapshot(load=collect,clock=Date.now){
 let cache,pending
 return function snapshot(manual=false){
  if(pending)return pending
  if(cache&&clock()-cache.loaded<(manual?30000:120000))return Promise.resolve(cache)
  pending=load().then(data=>cache=data).finally(()=>pending=null)
  return pending
 }
}
