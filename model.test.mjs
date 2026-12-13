import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {m,stationRows,next,windows,crossing} from './model.mjs'
const n=Date.parse('2026-03-29T00:58Z')
const iso=i=>new Date(n+i*m).toISOString()
const stop=(i,headsign='Freising')=>({
 routeShortName:'S 1',headsign,tripId:headsign+i,tripTo:{lat:48.4},realTime:true,
 place:{lat:48.197,lon:11.524,arrival:iso(i),departure:iso(i+2),scheduledDeparture:iso(i+1)}
})
test('Zugteile, Reihenfolge, Verspätung und Halt',()=>{
 const rows=stationRows([stop(20),stop(0),stop(0,'Flughafen'),stop(40),stop(-5)])
 const trains=next(rows,n,'north')
 assert.equal(trains.length,2)
 assert.equal(trains[1].time,n+22*m)
 assert.deepEqual(trains[0].targets,['Freising','Flughafen'])
 assert.equal(trains[0].time-trains[0].plan,m)
 assert.deepEqual(windows([trains[0]]),[[n-3*m,n+2*m+45000]])
})
test('Ausfälle und fehlende Zeit',()=>{
 const a=stop(1),b=stop(2)
 a.place.cancelled=true
 delete b.place.departure
 delete b.place.scheduledDeparture
 assert.deepEqual(stationRows([a,b,{...stop(4),cancelled:true},{...stop(5),tripCancelled:true}]),[])
})
test('Unzuverlässige Echtzeit und Fahrplan',()=>{
 const a=stop(1)
 a.place.departureTimestampReason='NO_RT_DATA'
 assert.equal(stationRows([a])[0].rt,false)
 delete a.place.departure
 assert.equal(stationRows([a])[0].time,n+2*m)
})
test('Überlappung und rechte Kante der zwei Stunden',()=>{
 const w=windows([3,0,122].map(i=>({time:n+i*m})))
 assert.deepEqual(w,[[n-3*m,n+3*m+45000],[n+119*m,n+122*m+45000]])
})
test('Berliner Zeitumstellung, Mitternacht und 120 reale Minuten',()=>{
 const fmt=t=>new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit'}).format(t)
 assert.equal(fmt(n+2*m),'03:00')
 assert.equal(fmt(n+120*m),'04:58')
 assert.equal(fmt(Date.parse('2026-10-25T00:58Z')+2*m),'02:00')
 assert.equal(fmt(Date.parse('2026-12-13T22:58Z')+2*m),'00:00')
})
function encode(points){
 let a=0,b=0,s=''
 function add(v){
  v=v<0?~(v<<1):v<<1
  while(v>=32){s+=String.fromCharCode((v&31)+95);v>>>=5}
  s+=String.fromCharCode(v+63)
 }
 for(const [x,y] of points){add(x-a);add(y-b);a=x;b=y}
 return s
}
test('Streckenprüfung, Gegenrichtung, Haltezeit und Umleitung',()=>{
 const p=[[48180500,11505500],[48196900,11524500],[48213600,11540600]]
 const leg=q=>({from:{lat:q[0][0]/1e6,lon:q[0][1]/1e6,arrival:iso(0),departure:iso(5)},
 to:{lat:q.at(-1)[0]/1e6,lon:q.at(-1)[1]/1e6,arrival:iso(15),departure:iso(25)},
 intermediateStops:[],legGeometry:{points:encode(q)}})
 const f=crossing(leg(p)),r=crossing(leg([...p].reverse()))
 assert.equal(f.dir,'north')
 assert.equal(r.dir,'city')
 assert.ok(Math.abs(f.fraction+r.fraction-1)<1e-6)
 assert.equal(f.time,n+(5+10*f.fraction)*m)
 assert.equal(crossing(leg([p[0],[48196900,11500000],p[2]])),undefined)
 assert.equal(crossing({...leg(p),cancelled:true}),undefined)
})
const fixture=id=>JSON.parse(readFileSync('validation/'+id+'.local.json'))
test('Transitous-Mitschnitt vom 13.12.2026',{skip:!existsSync('validation/board.local.json')},()=>{
 assert.equal(stationRows(fixture('board').stopTimes).length,14)
 for(const id of ['000357','000362','004064','004857']){
  const t=crossing(fixture(id).legs[0])
  assert.ok(Math.abs(t.fraction-(['000357','004064'].includes(id)?.30:.70))<.01)
 }
 assert.equal(crossing(fixture('057915').legs[0]),undefined)
})
import {outlook,covered,disruptions} from './model.mjs'
test('Grüne Prognose braucht beide Richtungen und erfolgreiche Zusatzprüfung',()=>{
 const data={checked:2,rows:['city','north'].map(dir=>({dir,line:'S1',time:n+10*m})),warnings:[],alerts:[]}
 assert.ok(covered(data,n))
 assert.equal(outlook(data.rows,n,covered(data,n)),'open')
 for(const change of [{checked:0},{warnings:['Fehler']},{rows:data.rows.slice(1)},{alerts:[{effect:'DETOUR'}]}]){
  assert.equal(covered({...data,...change},n),false)
 }
})
test('Puffer bei Durchfahrten und zeitabhängige Meldungen',()=>{
 const time=n+4.5*m
 assert.equal(outlook([{time,fraction:.3}],n,true),'near')
 assert.equal(outlook([{time}],n,true),'open')
 assert.equal(outlook([],n,false),'unknown')
 const messages=[{effect:'NO_EFFECT'},{severityLevel:'WARNING',impactPeriod:[{start:iso(0),end:iso(5)}]}]
 assert.equal(disruptions(messages,n).length,1)
 assert.equal(disruptions(messages,n+5*m).length,0)
})
import {timeline} from './model.mjs'
test('Zeitfenster mit grauen Lücken und laufender Schließung',()=>{
 const parts=timeline([[n-m,n+m],[n+5*m,n+8*m]],n)
 assert.deepEqual(parts.map(p=>p.closed),[true,false,true,false])
 assert.equal(parts[0].a,n-m)
 assert.equal(parts[1].a,n+m)
 assert.equal(parts[1].b,n+5*m)
 assert.equal(parts[3].b,n+120*m)
 assert.deepEqual(timeline([],n),[{a:n,b:n+120*m,closed:false}])
})
import {axis} from './model.mjs'
test('Feste Fünf-Minuten-Marken und Viertelstunden über Zeitwechsel',()=>{
 const ticks=axis(n+30000)
 assert.equal(ticks.length,24)
 assert.equal(ticks[0].time,n+2*m)
 assert.equal(ticks[0].percent,1.25)
 assert.equal(ticks.filter(t=>t.major).length,8)
 assert.equal(ticks.filter(t=>t.half).length,4)
 assert.ok(ticks.every(t=>t.time%(5*m)===0&&t.percent<=100))
 assert.equal(axis(n+2*m).at(-1).percent,100)
})
import {timing} from './model.mjs'
test('Konfigurierbare Vor- und Nachlaufzeit mit Halt, Durchfahrt und Puffer',()=>{
 const offsets=timing({CLOSURE_LEAD_SECONDS:'120',OPENING_DELAY_SECONDS:'60'})
 assert.deepEqual(windows([{arrival:n,time:n+m},{time:n+4*m}],offsets),[[n-2*m,n+5*m]])
 assert.equal(outlook([{time:n+3.5*m}],n,true,offsets),'open')
 assert.equal(outlook([{time:n+3.5*m}],n,true),'near')
 assert.throws(()=>timing({CLOSURE_LEAD_SECONDS:'0',OPENING_DELAY_SECONDS:'0'}))
 assert.throws(()=>timing({CLOSURE_LEAD_SECONDS:'301'}))
 assert.throws(()=>timing({OPENING_DELAY_SECONDS:'-5'}))
 assert.deepEqual(windows([{time:n}],timing({CLOSURE_LEAD_SECONDS:'0',OPENING_DELAY_SECONDS:'300'})),[[n,n+5*m]])
})
