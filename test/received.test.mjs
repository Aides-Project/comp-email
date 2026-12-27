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
    const connector=read('connectors/'+id)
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

const flatten=nodes=>nodes.flatMap(node=>[node,...flatten(node.children??[])])
const target={id:'$row.id',version:'$row.version'}

test('Explicit incoming selection cannot use an upload token, another message or a manually supplied folder',()=>{
  for(const id of readers) {
    const page=read('views/'+id)
    const action=key=>page.actions.find(a=>a.id===key)
    const inbox=page.layout.find(n=>n.source==='inbox')
    const group=inbox.children.find(n=>n.visibleWhen==='received')
    const nodes=flatten(group.children)
    assert.equal(page.state.received,false)
    assert.equal(page.state.incoming,'')
    assert.equal(page.state.attachmentPage,1)
    assert.deepEqual(nodes.filter(n=>n.type==='button').map(n=>n.action),received)
    assert.deepEqual(nodes.find(n=>n.id==='incoming'),
      {type:'input',id:'incoming',title:'@l10n:field.incoming',required:true})
    assert.deepEqual(nodes.find(n=>n.id==='attachmentPage'),
      {type:'number',id:'attachmentPage',title:'@l10n:field.attachmentPage',required:true,integer:true})
    assert.deepEqual(action('attachments').input,target)
    const part={...target,attachment:'$state.incoming'}
    assert.deepEqual(action('attachmentpreview').input,{...part,page:'$state.attachmentPage'})
    assert.deepEqual(action('attachmentsave').input,{...part,resource:'attachments',directory:'$data.filelist.directory'})
    assert.deepEqual(page.dataSources.find(s=>s.id==='filelist').input,{resource:'attachments'})
    assert.ok(page.dataSources.every(s=>!received.includes(s.operation)))
    assert.deepEqual(nodes.find(n=>n.type==='result'&&n.action==='attachments').fields,['name','size','digest'])
    assert.deepEqual(nodes.find(n=>n.type==='result'&&n.action==='attachmentpreview').fields,['name','size','mediaType'])
    assert.deepEqual(page.layout.find(n=>n.type==='result'&&n.action==='attachmentsave').fields,['name','status','digest'])
    assert.ok(nodes.every(n=>!n.reference&&!n.documents))
    assert.deepEqual(page.actions.filter(a=>JSON.stringify(a.input).includes('$state.incoming')).map(a=>a.id),
      ['attachmentpreview','attachmentsave'])
    assert.equal(nodes.some(n=>n.text==='@l10n:gmail.attachment'),id==='gmail')
    for(const key of received) assert.equal(action(key).operation,key)
    for(const language of ['en','zh-Hans']) {
      const dictionary=read('locales/'+language)
      for(const node of nodes) assert.ok(dictionary[(node.title??node.text).slice(6)]?.trim())
      assert.match(dictionary['received.receipt'],/ok/)
    }
  }
})

test('All eight organization choices remain available within the page action budget',()=>{
  for(const id of readers) {
    const page=read('views/'+id)
    const nodes=flatten(page.layout)
    const picker=nodes.find(n=>n.id==='marking')
    assert.equal(page.state.marking,'')
    assert.equal(picker.type,'picker')
    assert.equal(picker.required,true)
    assert.deepEqual(picker.options,['read','unread','star','unstar'])
    assert.deepEqual(picker.optionLabels,picker.options.map(key=>'@l10n:operation.'+key))
    assert.deepEqual(page.actions.find(a=>a.id==='mark'),{id:'mark',name:'@l10n:operation.mark',operation:'change',
      input:{...target,change:'$state.marking'}})
    const remaining=page.actions.filter(a=>['change','trash'].includes(a.operation)&&a.id!=='mark')
    assert.deepEqual(remaining.map(a=>a.id),['archive','restore','move','trash'])
    assert.ok(page.actions.length<=24 && nodes.length<=200)
    assert.equal(new Set(page.actions.map(a=>a.id)).size,page.actions.length)
  }
})
