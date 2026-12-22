import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=path=>JSON.parse(readFileSync('component/'+path+'.json'))
const readers=['fastmail','outlook','gmail','icloud','imap']
const received=['attachments','attachmentpreview','attachmentsave']
const message=['id','version']
const selected=[...message,'attachment']

test('Incoming parts require independent, manual access on precisely the five receiving profiles',()=>{
  for(const {id} of read('component').connectors) {
    const connector=read('connector/'+id)
    const routes=connector.operations.filter(op=>received.includes(op.id))
    assert.deepEqual(routes.map(o=>o.id),readers.includes(id)?received:[])
    for(const op of routes) {
      const save=op.id==='attachmentsave'
      const action=save?'create':'read'
      assert.deepEqual(op.availability,['view'])
      assert.match(op.description,/^mail\.attachment /)
      assert.deepEqual(op.effects,[action,'outbound'])
      assert.deepEqual(op.execution,{adapter:'host',version:1,capability:'service',action,profile:{id}})
      assert.equal(op.connection,id)
      assert.deepEqual(op.resources,save?['attachments']:undefined)
      const keys=save?[...selected,'resource','directory']:op.id==='attachments'?message:selected
      assert.deepEqual(op.input.required,keys)
      assert.deepEqual(Object.keys(op.input.properties),op.id==='attachmentpreview'?[...keys,'page']:keys)
      if(save) {
        assert.deepEqual(op.input.properties.resource.enum,['attachments'])
        const list=connector.operations.find(o=>o.id==='filelist')
        assert.deepEqual(op.input.properties.directory,list.output.properties.directory)
        assert.deepEqual(list.resources,op.resources)
        assert.deepEqual(op.output.required,['receipt','items'])
        assert.deepEqual(op.output.properties.items.items.required,['index','name','status'])
      } else if(op.id==='attachments') {
        assert.deepEqual(op.output.properties.items.items.required,['attachment','name','size','digest'])
        for (const next of routes.slice(1))
          assert.deepEqual(next.input.properties.attachment,op.output.properties.items.items.properties.attachment)
      } else {
        assert.deepEqual(op.output.properties.kind.enum,['staged'])
        assert.deepEqual(op.output.properties.preview,{type:'object',additionalProperties:true})
        assert.deepEqual(op.input.properties.page,{type:'integer',minimum:1})
      }
    }
  }
})
