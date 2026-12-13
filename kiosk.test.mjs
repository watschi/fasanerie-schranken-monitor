import test from 'node:test'
import assert from 'node:assert/strict'
import {settings,active} from './kiosk.mjs'
test('Kiosk nutzt Münchner Uhrzeit auch während der Sommerzeit',()=>{
 const {walk,slots}=settings('')
 assert.equal(walk,5)
 for(const [stamp,expected] of [['2026-12-13T05:29Z',false],['2026-12-13T05:30Z',true],['2026-12-13T08:00Z',false],['2026-07-14T14:30Z',true],['2026-07-14T17:00Z',false]])
  assert.equal(active(slots,Date.parse(stamp)),expected)
})
test('Kiosk begrenzt den Weg und unterstützt Zeiten über Mitternacht',()=>{
 const {walk,slots}=settings('?weg=0&zeiten=23:00-03:00')
 assert.equal(walk,0)
 assert.equal(active(slots,Date.parse('2026-12-13T23:10Z')),true)
 assert.equal(active(slots,Date.parse('2026-12-13T15:10Z')),false)
 assert.equal(settings('?weg=65').walk,5)
 assert.equal(settings('?zeiten=25:30-33:00').slots,null)
})
test('Kiosk übernimmt die Schrankenzeiten aus dem Link',()=>{
 assert.deepEqual(settings('?weg=6&vor=150&nach=55').offsets,{before:150000,after:55000})
})
