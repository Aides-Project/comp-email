import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=path=>JSON.parse(readFileSync('component/'+path))
const manifest=read('component.json')
const providers=['fastmail','outlook','icloud','imap']
const metrics=['important','pending','today']

test('Every additional count needs its own scope and only permits a bound widget to read one aggregate',()=>{
  for(const {id,entry} of manifest.connectors) {
    const {operations}=read(entry)
    const widgets=operations.filter(op=>op.availability.includes('widget'))
    const scheduled=operations.filter(op=>op.availability.includes('automation'))
    if (!providers.includes(id)) {
      assert.deepEqual([...widgets,...scheduled],[])
      assert.ok(operations.every(op=>!metrics.includes(op.id)))
      continue
    }
    const [snapshot,...counts]=widgets
    assert.deepEqual(widgets.map(op=>op.id),['snapshot',...metrics])
    assert.deepEqual(scheduled.map(op=>op.id),['refresh'])
    assert.deepEqual(scheduled[0].availability,['automation'])
    for (const op of [snapshot,scheduled[0]]) {
      assert.deepEqual(op.input.properties,{})
      assert.deepEqual(Object.keys(op.output.properties).sort(),
        ['reason','retryAfter','status','unread','updated',...(op===snapshot?['stale']:[])].sort())
    }
    const {unread,...metadata}=snapshot.output.properties
    for (const op of counts) {
      assert.deepEqual(op.execution,{adapter:'host',version:1,capability:'service',action:'read',profile:{id}})
      assert.equal(op.connection,id)
      assert.deepEqual(op.effects,['read','outbound'])
      assert.deepEqual(op.availability,['widget'])
      assert.deepEqual(op.description.match(/mail\.[a-z]+/g).sort(),['mail.list','mail.sync','mail.'+op.id].sort())
      assert.deepEqual(op.input,{type:'object',properties:{},required:[],additionalProperties:false})
      assert.deepEqual(op.output,{type:'object',properties:{...metadata,count:{type:'integer',minimum:0}},
        required:['status'],additionalProperties:false})
    }
  }
})
