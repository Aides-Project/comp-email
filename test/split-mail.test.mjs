import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=path=>JSON.parse(readFileSync('component/'+path+'.json'))
const flatten=nodes=>nodes.flatMap(n=>[n,...flatten(n.children??[])])
const selected={id:'$row.id',version:'$row.version'}
const letter=['from','to','cc','bcc','replyTo','subject','body','source','sourceTitle','attachments']
const data=Object.fromEntries(letter.map(key=>[key,'$state.'+key]))
const common=['localdrafts','localopen','localdraft','filelist','fileinspect','attach','draft']

function editor(id) {
  const connector=read('connector/'+id)
  const page=read('views/'+id)
  const nodes=flatten(page.layout)
  const op=id=>connector.operations.find(o=>o.id===id)
  const action=id=>page.actions.find(a=>a.id===id)
  const edit=page.navigation.editor
  assert.deepEqual(connector.resources,[{id:'attachments',type:'directory'}])
  assert.deepEqual(edit.fields,letter)
  assert.deepEqual(edit.version,{action:'localdraft',open:'localopen',fields:['local','revision']})
  assert.deepEqual(edit.append,{action:'attach',field:'attachment',target:'attachments',label:'name',labels:'attachmentNames'})
  assert.ok(page.actions.length<=24 && nodes.length<=200)
  for(const a of page.actions) assert.equal(nodes.filter(n=>n.type==='button'&&n.action===a.id).length,1,a.id)
  for(const item of [...page.actions,...page.dataSources]) assert.ok(op(item.operation)?.availability.includes('view'))
  for(const key of common) assert.deepEqual(op(key).availability,['view'])
  assert.deepEqual(action('localdraft').input,{...data,local:'$state.local',revision:'$state.revision'})
  assert.deepEqual(action('localopen').input,{local:'$row.local',revision:'$row.revision'})
  assert.deepEqual(action('draft').input,data)
  assert.deepEqual(action('fileinspect').input,{resource:'attachments',handle:'$row.handle'})
  assert.deepEqual(action('attach').input,{resource:'attachments',handle:'$result.handle',name:'$result.name',digest:'$result.digest'})
  for(const lang of ['en','zh-Hans']) {
    const labels=read('locales/'+lang)
    const group=nodes.find(n=>n.visibleWhen==='files')
    assert.match(labels[group.children[0].text.slice(6)],/8 MiB/)
    assert.ok(!nodes.some(n=>n.reference))
  }
  return {page,nodes,edit,op,action,connector}
}

for(const [id,origin] of [['imap','https://imap.invalid'],['icloud','https://imap.mail.me.com']]) {
  test(id+' can save and reopen IMAP drafts, never submit them',()=>{
    const {page,edit,op,action,connector}=editor(id)
    assert.deepEqual(connector.connections,[{id,origin}])
    assert.deepEqual(page.dataSources.map(s=>s.operation),['folders','inbox','localdrafts','filelist'])
    for(const forbidden of ['send','identities','reconcile','folderdelete','folderrename']) assert.equal(op(forbidden),undefined)
    assert.equal(edit.select,undefined)
    assert.deepEqual(edit.reset,['attachmentNames'])
    assert.deepEqual(edit.fill,['reply','replyall','forward','reopen','localopen'])
    for(const mode of ['reply','replyAll','forward']) {
      const reply=action(mode.toLowerCase())
      assert.equal(reply.operation,'compose')
      assert.deepEqual(reply.input,{...selected,mode,from:'$state.from'})
    }
    assert.deepEqual(action('reopen').input,selected)
    assert.ok(!JSON.stringify(page).match(/identity|reconcile|receipts|sending/))
    for(const key of ['compose','draft','reopen']) assert.equal(op(key).connection,id)
    assert.deepEqual(op('draft').effects,['create','outbound'])
    assert.deepEqual(op('reopen').effects,['read','outbound'])
    for(const lang of ['en','zh-Hans']) assert.match(read('locales/'+lang)['writer.imap.addresses'],/SMTP/)
  })
}
