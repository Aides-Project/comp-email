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
  const connector=read('connectors/'+id)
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

for(const [id,origin] of [['smtp','https://smtp.invalid'],['icloudsmtp','https://smtp.mail.me.com']]) {
  test(id+' isolates a single SMTP identity, local staging and approval',()=>{
    const {page,nodes,edit,op,action,connector}=editor(id)
    assert.deepEqual(connector.connections,[{id,origin}])
    assert.deepEqual(connector.operations.map(o=>o.id).sort(),[...common,'status','identities','send','reconcile'].sort())
    for(const item of connector.operations) assert.deepEqual(item.availability,['view'])
    assert.deepEqual(page.dataSources.map(s=>s.operation),['localdrafts','identities','filelist'])
    assert.deepEqual(edit.fill,['localopen'])
    assert.deepEqual(edit.select,{id:'identity',source:'identities',key:'identity',field:'from',target:'from'})
    assert.deepEqual(edit.reset,['identity','attachmentNames'])
    assert.ok(nodes.some(n=>n.type==='picker'&&n.id==='identity'&&n.required))
    assert.equal(op('draft').execution.action,'create')
    assert.equal(op('send').execution.action,'send')
    assert.deepEqual(action('send').input,{id:'$result.id',version:'$result.version',identity:'$state.identity',...data})
    assert.equal(action('draft').name,'@l10n:writer.smtp.stage')
    assert.match(op('send').description,/mail.send and mail.draft/)
    assert.deepEqual(op('send').output.required,['status','operation','filed'])
    assert.deepEqual(op('send').output.properties.status.enum,['accepted','rejected'])
    assert.ok(!read('component').skills[0].optionalRequires.includes('connector:'+id))
    assert.ok(!read('component').widgets.some(w=>w.id===id))
  })
  test(id+' keeps the IMAP original and display title together from local drafts through staging and submission',()=>{
    const {page,nodes,op,action}=editor(id)
    const receiving=read('connectors/'+(id==='smtp'?'imap':'icloud'))
    const original=receiving.operations.find(o=>o.id==='compose').output
    for(const key of ['source','sourceTitle']) {
      assert.equal(page.state[key],'')
      assert.ok(!nodes.some(n=>n.id===key))
      assert.deepEqual(original.properties[key],{type:'string',minLength:0,maxLength:8192})
      for(const route of ['localdraft','draft','send']) {
        assert.equal(action(route).input[key],'$state.'+key)
        assert.ok(op(route).input.required.includes(key))
        assert.deepEqual(op(route).input.properties[key],original.properties[key])
      }
      for(const route of ['localopen','draft']) {
        assert.ok(op(route).output.required.includes(key))
        assert.deepEqual(op(route).output.properties[key],original.properties[key])
      }
      for(const route of ['localdraft','send','reconcile']) assert.ok(!(key in op(route).output.properties))
    }
  })
  test(id+' shows the original title only as read-only bilingual context',()=>{
    const {nodes,edit,page}=editor(id)
    const form=nodes.find(n=>n.type==='form'&&n.id===edit.form)
    const original=form.children.find(n=>n.text==='@l10n:writer.original')
    assert.deepEqual(original.arguments,{title:'$state.sourceTitle'})
    assert.equal(original.type,'text')
    assert.doesNotMatch(JSON.stringify(page.layout),/\$state\.source"/)
    for(const lang of ['en','zh-Hans']) {
      const labels=read('locales/'+lang)
      assert.match(labels[original.text.slice(6)],/\{title\}/)
      assert.match(labels['writer.smtp.addresses'],/IMAP/)
      assert.match(labels['writer.imap.addresses'],lang==='en'?/same sign-in address/:/登录邮箱一致/)
      assert.match(labels['writer.smtp.review'],lang==='en'?/original.*Bcc/:/原邮件.*密送/)
    }
  })
  test(id+' shows ordered SMTP codes on submission and read-only lookup without claiming delivery',()=>{
    const {nodes,op,action}=editor(id)
    assert.deepEqual(action('reconcile').input,{operation:'$state.operation'})
    assert.deepEqual(op('reconcile').effects,['read','outbound'])
    assert.deepEqual(op('reconcile').output.properties.status.enum,['accepted','rejected','unknown','empty'])
    for(const route of ['send','reconcile']) {
      const shape=op(route).output.properties
      assert.equal(shape.recipients.maxItems,100)
      assert.equal(shape.recipients.items.type,'integer')
      assert.equal(shape.code.type,'integer')
      assert.deepEqual(shape.filed.enum,[false])
      const receipt=nodes.find(n=>n.type==='result'&&n.action===route)
      assert.deepEqual(receipt.fields,['status','operation','filed','recipients','code'])
      for(const lang of ['en','zh-Hans']) {
        const strings=read('locales/'+lang)
        assert.match(strings['writer.smtp.stage'],lang==='en'?/host only/:/仅工作区主机/)
        assert.match(strings['writer.smtp.statuses'],/250.*251.*4xx.*5xx.*0.*DATA|250.*251.*4xx.*5xx.*DATA.*250/)
        for(const key of ['recipients','code']) assert.ok(strings[receipt.columns[key].label.slice(6)])
      }
    }
  })
}
