import test,{describe} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=path=>JSON.parse(readFileSync('component/'+path))
const composing=['fastmail','outlook','gmail']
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

test('Only human clients get the full writer and files. Gmail Chat can only propose bounded writes',()=>{
  for (const {id,entry} of read('component.json').connectors) {
    const candidate=read(entry)
    for(const operation of candidate.operations) {
      if(id==='gmailagent') {
        assert.deepEqual(operation.availability,['agent'])
        assert.equal(operation.resources,undefined)
        assert.equal(operation.execution.capability,'service')
        assert.equal(operation.effects.includes('create'),['draft','send','reply','forward'].includes(operation.id))
        if(operation.id in routes) assert.ok(['draft','send'].includes(operation.id))
        continue
      }
      if(!(operation.id in routes)) {
        assert.equal(operation.effects.includes('create'),operation.id==='attachmentsave')
        continue
      }
      assert.ok([...composing,'icloud','imap','icloudsmtp','smtp'].includes(id))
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
})

for(const provider of composing) describe(provider,()=>{
  const connector=read('connectors/'+provider+'.json')
  const op=id=>connector.operations.find(operation=>operation.id===id)
  test('Writer has all routes and only one independently scoped directory',()=>{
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

  const page=read('views/'+provider+'.json')
  const editor=page.navigation.editor
  const traverse=nodes=>nodes.flatMap(n=>[n,...traverse(n.children??[])])
  const nodes=traverse(page.layout)
  const action=id=>page.actions.find(a=>a.id===id)
  const allButtons=nodes.filter(n=>n.type==='button').map(n=>n.action)
  test('The complete editor is explicitly invoked and never a data source or a Chat reference',()=>{
    assert.deepEqual(page.dataSources.map(d=>d.id),['folders','inbox','localdrafts','identities','filelist'])
    assert.deepEqual(page.dataSources.slice(0,2),read('views/imap.json').dataSources.slice(0,2))
    assert.ok(page.actions.length<=24 && nodes.length<=200)
    const preview=JSON.parse(readFileSync('test/fixtures/writer.json'))
    for(const source of page.dataSources.slice(2)) {
      assert.deepEqual(source.input,source.id==='filelist'?{resource:'attachments'}:{})
      assert.deepEqual(op(source.operation).effects[0],'read')
      assert.ok(preview[source.id].items.length)
      const item=op(source.operation).output.properties.items.items
      for(const row of preview[source.id].items) assert.ok(item.required.every(key=>key in row))
    }
    for(const entry of page.actions) assert.equal(allButtons.filter(k=>k===entry.id).length,1,entry.id)
    assert.ok(nodes.every(n=>!n.reference))
    assert.deepEqual(editor.fields,fields)
    assert.deepEqual(editor.reset,['identity','attachmentNames'])
    assert.equal(nodes.find(n=>n.id===editor.form&&n.type==='form').visibleWhen,editor.show)
    assert.equal(page.state[editor.show],false)
    for(const key of [...fields,...editor.reset,...editor.version.fields,'operation']) assert.equal(page.state[key],'')
    for(const key of fields) {
      const entries=nodes.filter(n=>n.id===key)
      assert.equal(entries.length,['source','sourceTitle'].includes(key)?0:1)
      if(entries.length) assert.equal(entries[0].type,['body','attachments'].includes(key)?'multiline':'input')
    }
    assert.deepEqual(editor.select,{id:'identity',source:'identities',key:'identity',field:'from',target:'from'})
    assert.ok(nodes.some(n=>n.id==='identity'&&n.source==='identities'&&n.required&&n.type==='picker'))
    assert.ok(nodes.some(n=>n.source==='identities'&&n.fields.includes('replyTo')&&n.fields.includes('bcc')))
  })

  test('Selected row and version stay together when opening originals or either kind of draft',()=>{
    assert.deepEqual(editor.fill,['reply','replyall','forward','reopen','localopen'])
    const selected={id:'$row.id',version:'$row.version'}
    const inList=id=>traverse(nodes.find(n=>n.source===id&&n.type==='list').children).map(n=>n.action)
    for(const id of ['reply','replyall','forward']) {
      assert.equal(action(id).operation,'compose')
      assert.deepEqual(action(id).input,{...selected,mode:id==='replyall'?'replyAll':id,from:'$state.from'})
      assert.ok(inList('inbox').includes(id))
    }
    assert.deepEqual(action('reopen').input,selected)
    assert.ok(inList('inbox').includes('reopen'))
    assert.deepEqual(editor.version,{action:'localdraft',open:'localopen',fields:['local','revision']})
    assert.deepEqual(action('localopen').input,{local:'$row.local',revision:'$row.revision'})
    assert.ok(inList('localdrafts').includes('localopen'))
    for(const id of editor.fill) {
      const output=op(action(id).operation).output
      for(const key of fields) assert.ok(output.required.includes(key)&&output.properties[key].type==='string')
    }
  })

  test('Uploading, saving, submitting and reconciling are four distinct requests',()=>{
    const data=Object.fromEntries(fields.map(key=>[key,'$state.'+key]))
    assert.deepEqual(action('localdraft').input,{...data,local:'$state.local',revision:'$state.revision'})
    assert.deepEqual(action('fileinspect').input,{resource:'attachments',handle:'$row.handle'})
    assert.deepEqual(action('attach').input,{resource:'attachments',handle:'$result.handle',name:'$result.name',digest:'$result.digest'})
    assert.deepEqual(editor.append,{action:'attach',field:'attachment',target:'attachments',label:'name',labels:'attachmentNames'})
    const fileActions=traverse(nodes.find(n=>n.source==='filelist').children).filter(n=>n.type==='button').map(n=>n.action)
    assert.deepEqual(fileActions,['fileinspect','attach'])
    assert.deepEqual(action('draft').input,data)
    assert.deepEqual(action('send').input,{...data,id:'$result.id',version:'$result.version',identity:'$state.identity'})
    assert.deepEqual(action('reconcile').input,{operation:'$state.operation'})
    for (const key of ['send','reconcile']) {
      assert.deepEqual(nodes.find(n=>n.type==='result'&&n.action===key).fields,['status','operation','filed'])
    }
    for (const key of ['localdraft','draft','attach','send','reconcile']) {
      assert.equal(page.actions.filter(a=>a.operation===key).length,1)
      assert.equal(action(key).operation,key)
      assert.equal(editor.fill.includes(key),false)
    }
  })
})
