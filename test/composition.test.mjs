import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=path=>JSON.parse(readFileSync('component/'+path))
const connector=read('connector/fastmail.json')
const op=id=>connector.operations.find(operation=>operation.id===id)
const fields=['from','to','cc','bcc','replyTo','subject','body','source','sourceTitle','attachments']
const routes={
  compose:'read',identities:'read',localdrafts:'read',localopen:'read',localdraft:'create',
  filelist:'list',fileinspect:'read',attach:'create',draft:'create',reopen:'read',send:'send',reconcile:'read'
}
const exact=(shape,keys)=>{
  assert.deepEqual(Object.keys(shape.properties).sort(),[...keys].sort())
  assert.deepEqual([...shape.required].sort(),[...keys].sort())
  assert.equal(shape.additionalProperties,false)
}

test('Only the registered human client has composition, file access or outbound create',()=>{
  for (const {id,entry} of read('component.json').connectors) {
    const candidate=read(entry)
    for(const operation of candidate.operations) {
      if(!(operation.id in routes)) {
        assert.ok(!operation.effects.includes('create'))
        continue
      }
      assert.equal(id,'fastmail')
      const action=routes[operation.id]
      assert.deepEqual(operation.availability,['view'])
      const file=operation.id.startsWith('file')
      assert.deepEqual(operation.execution,{adapter:'host',version:1,capability:file?'file':'service',
        action,...(file?{}:{profile:{id}})})
      assert.deepEqual(operation.effects,file?['read']:[action==='read'?'read':'create','outbound'])
      assert.equal(operation.connection,file?undefined:id)
      assert.deepEqual(operation.resources,file||operation.id==='attach'?['attachments']:undefined)
      assert.ok(Object.keys(operation.input.properties).every(k=>!['path','blobId','transfer','token','account','endpoint','url','secret'].includes(k)))
    }
  }
  assert.deepEqual(connector.resources,[{id:'attachments',type:'directory'}])
  for(const id in routes) assert.ok(op(id))
})

test('Provider id and version are distinct from offline revisions and send requires a fresh identity',()=>{
  exact(op('localdraft').input,[...fields,'local','revision'])
  exact(op('localopen').input,['local','revision'])
  exact(op('localdraft').output,['status','local','revision'])
  exact(op('localdrafts').output.properties.items.items,['local','revision','subject','modified'])
  exact(op('reopen').input,['id','version'])
  exact(op('compose').input,['id','version','mode','from'])
  assert.deepEqual(op('compose').input.properties.mode.enum,['reply','replyAll','forward'])
  exact(op('draft').input,fields)
  exact(op('draft').output,[...fields,'status','id','version'])
  exact(op('send').input,[...fields,'id','version','identity'])
  exact(op('send').output,['status','operation','filed'])
  assert.deepEqual(op('send').output.properties.status.enum,['verified','accepted','rejected'])
  assert.deepEqual(op('reconcile').output.properties.status.enum,['verified','accepted','rejected','unknown','empty'])
  assert.deepEqual(op('reconcile').input.required,[])
  exact(op('fileinspect').input,['resource','handle'])
  exact(op('attach').input,['resource','handle','name','digest'])
  assert.equal(op('attach').input.properties.digest.minLength,64)
})
