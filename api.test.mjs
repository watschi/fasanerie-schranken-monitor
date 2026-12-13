import test from 'node:test'
import assert from 'node:assert/strict'
import {collect,get} from './api.mjs'
process.env.CONTACT='test@example.invalid'
test('Teilausfall, Zeitfenster und 429-Pause',async t=>{
 const mock=t.mock.method(globalThis,'fetch',async url=>{
  const p=new URL(url).searchParams
  if(p.has('text'))return Response.json([{name:'Fasanerie',lat:48.197,lon:11.524,id:'station',modes:['SUBURBAN']}])
  assert.equal(p.get('window'),'8100')
  return Response.json({stopTimes:[{routeShortName:'S1',tripId:'x',place:{lat:48.197,lon:11.524,departure:new Date().toISOString()}}]})
 })
 const data=await collect()
 assert.equal(data.rows.length,1)
 assert.match(data.warnings[0],/Freising/)
 mock.mock.mockImplementation(async()=>new Response('',{status:429}))
 await assert.rejects(get('test',{}),/429/)
 const before=mock.mock.callCount()
 await assert.rejects(get('test',{}),/Abfragepause/)
 assert.equal(mock.mock.callCount(),before)
})
