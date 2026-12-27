import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=path=>JSON.parse(readFileSync('component/'+path+'.json'))
const {connections,operations}=read('connectors/gmail')
const page=read('views/gmail')
const op=id=>operations.find(o=>o.id===id)
const collect=nodes=>nodes.flatMap(n=>[n,...collect(n.children??[])])
const controls=collect(page.layout)

test('Manual history uses a separate checkpoint and never a page load, model or background request',()=>{
  assert.deepEqual(connections,[{id:'gmail',origin:'https://gmail.googleapis.com'}])
  assert.deepEqual(op('status').execution,{adapter:'host',version:1,capability:'account',action:'status'})
  assert.equal(page.actions.some(a=>a.operation==='status'),false)
  assert.equal(page.dataSources.some(a=>a.operation==='history'),false)
  assert.equal(page.state.checkpoint,'')
  assert.equal(page.state.tracking,false)
  assert.deepEqual(page.actions.find(a=>a.id==='history'),{
    id:'history',operation:'history',name:'@l10n:gmail.history',input:{cursor:'$state.checkpoint'}
  })
  const history=op('history')
  assert.deepEqual(history.execution,{adapter:'host',version:1,capability:'service',action:'read',profile:{id:'gmail'}})
  assert.ok(history.description.includes('mail.list'))
  assert.deepEqual(history.input.required,[])
  assert.deepEqual(Object.keys(history.input.properties),['cursor'])
  assert.deepEqual(history.output.required,['status','cursor','changed','rebuilt','unread'])
  const result=controls.find(n=>n.type==='result'&&n.action==='history')
  assert.deepEqual(result.fields,['changed','unread','rebuilt','cursor'])
  assert.ok(controls.some(n=>n.type==='button'&&n.action==='history'))
  assert.ok(controls.every(n=>!n.reference&&!n.documents))
})

test('Label changes preserve destination selection, message version and independent grants',()=>{
  assert.equal(op('folderrename').input.properties.name.maxLength,128)
  assert.deepEqual(page.actions.find(a=>a.id==='move').input,
    {id:'$row.id',version:'$row.version',change:'move',destination:'$state.destination'})
  assert.equal(controls.find(n=>n.type==='button'&&n.action==='move').title,'@l10n:gmail.move')
  assert.deepEqual(operations.filter(o=>o.effects.includes('delete')).map(o=>o.id),['folderdelete'])
  for(const locale of ['en','zh-Hans']) {
    const strings=read('locales/'+locale)
    for(const key of ['archive','scope','name','empty','history','manual','reload','start']) {
      assert.ok(controls.some(node=>[node.title,node.text].includes('@l10n:gmail.'+key)))
      assert.ok(strings['gmail.'+key]?.trim())
    }
  }
})

test('The editor stays on Gmail REST with host-only file review and no model, sync or widget calls',()=>{
  assert.equal(page.actions.length,24)
  assert.deepEqual(page.dataSources.map(s=>s.operation),['folders','inbox','localdrafts','identities','filelist'])
  assert.deepEqual(operations.filter(o=>o.execution.capability==='service').map(o=>o.id).sort(),[
    'folders','inbox','history','thread','open','change','trash','folderrename','folderdelete',
    'attachments','attachmentpreview','attachmentsave','identities','compose','localdrafts','localopen','localdraft','attach','draft','reopen','send','reconcile'
  ].sort())
  for(const operation of operations) {
    assert.deepEqual(operation.availability,['view'])
    if(operation.execution.capability==='service') assert.equal(operation.execution.profile.id,'gmail')
    for(const field of ['raw','access_token','userId','tool','headers','threadId','labelIds'])
      assert.ok(!Object.hasOwn(operation.input.properties,field))
  }
  for(const action of ['send','reconcile']) {
    for(const scope of ['mail.send','mail.draft']) assert.ok(op(action).description.includes(scope))
  }
  for(const locale of ['en','zh-Hans']) {
    const strings=read('locales/'+locale)
    for(const key of ['attach','grant','statuses','addresses','locations']) {
      const path='writer.gmail.'+key
      assert.ok(controls.some(n=>[n.title,n.text].includes('@l10n:'+path)))
      assert.ok(strings[path]?.trim())
    }
    assert.match(strings['writer.gmail.grant'],/Gmail.*2 MiB/)
    assert.ok(!JSON.stringify(page).includes('outlook'))
  }
})
