import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'

const read = path=>JSON.parse(readFileSync(path))
const manifest=read('component/component.json')
const routes=id=>read('component/connectors/'+id+'.json').operations
const view=id=>read('component/views/'+id+'.json')
const all=nodes=>nodes.flatMap(n=>[n,...all(n.children??[])])
const readers=['fastmail','outlook','gmail','icloud','imap']

test('Same search contract and selected version for every account family',()=>{
  const baseline = view('imap')
  const stripEditor=list=>({...list,children:list.children.filter(n=>!n.text?.startsWith('@l10n:writer.') &&
    !['reply','reopen'].includes(n.action??n.children?.[0]?.action))})
  const mailboxActions=baseline.actions.filter(a=>['status','open','thread','change','trash'].includes(a.operation))
  const preview=read('test/fixtures/preview.json')
  for(const id of readers) {
    const page=view(id)
    const inbox=page.layout.find(n=>n.source==='inbox')
    const expected=baseline.layout.find(n=>n.source==='inbox')
    const common=structuredClone(inbox)
    if(id==='gmail') {
      const received=common.children.find(n=>n.visibleWhen==='received')
      received.children=received.children.filter(n=>n.text!=='@l10n:gmail.attachment')
      const organize=common.children.find(n=>n.visibleWhen==='organize')
      organize.children=organize.children.filter(n=>n.text!=='@l10n:gmail.archive')
      all(organize.children).find(n=>n.action==='move').title='@l10n:operation.move'
    }
    assert.deepEqual(stripEditor(common),stripEditor(expected))
    const shared=page.actions.filter(a=>mailboxActions.some(b=>b.id===a.id))
    const expectedActions=id==='gmail'
      ? mailboxActions.filter(a=>a.id!=='status').map(a=>a.id==='move'?{...a,name:'@l10n:gmail.move'}:a)
      : mailboxActions
    assert.deepEqual(shared,expectedActions)
    assert.deepEqual(page.dataSources.slice(0,2).map(s=>s.operation),['folders','inbox'])
    const filters=page.dataSources[1].input
    assert.deepEqual(Object.keys(filters).sort(),['after','before','cursor','folder','keyword','sender','unread'])
    for(const [k,v] of Object.entries(filters)) {
      assert.equal(v,'$state.'+k)
      assert.equal(page.state[k],k==='unread'?false:'')
    }
    const nodes=all(page.layout)
    const list=nodes.find(n=>n.type==='list'&&n.source==='inbox')
    assert.equal(list.source,'inbox')
    assert.ok(list.fields.includes('account'))
    for (const item of preview.inbox.items) {
      assert.ok(item.id&&item.version&&item.account)
      assert.ok(list.fields.every(k=>k in item))
    }
    assert.ok(nodes.every(n=>!n.reference))
    for(const action of shared.filter(a=>a.id!=='status')) {
      assert.ok(all(list.children).some(n=>n.action===action.id&&n.type==='button'))
      assert.equal(action.input.id,'$row.id')
      assert.equal(action.input.version,'$row.version')
      if (action.operation==='change') assert.equal(action.input.change,action.id==='mark'?'$state.marking':action.id)
      if (action.id==='move') assert.equal(action.input.destination,'$state.destination')
      else assert.ok(!action.input.destination)
    }
    const writes=routes(id).filter(op=>op.effects.includes('update')&&!op.id.startsWith('folder'))
    assert.deepEqual(writes.map(op=>op.id),['change','trash'])
    assert.deepEqual(writes[0].input.properties.change.enum,['read','unread','star','unstar','archive','restore','move'])
    assert.ok(writes[1].description.includes('mail.trash'))
    assert.ok(writes[0].description.includes('mail.organize'))
  }
})

test('Only supported folders have explicit independent View-only maintenance operations',()=>{
  for(const id of readers) {
    const actions=view(id).actions.filter(a=>a.id.startsWith('folder'))
    const operations=routes(id).filter(op=>['folderdelete','folderrename'].includes(op.id))
    if(!['fastmail','gmail'].includes(id)) {
      assert.deepEqual(actions,[])
      assert.deepEqual(operations,[])
      continue
    }
    assert.equal(actions.length,2)
    assert.equal(operations.length,2)
    const list=all(view(id).layout).find(n=>n.type==='list'&&n.source==='folders')
    const target={id:'$row.id',version:'$row.version'}
    for(const op of operations) {
      assert.deepEqual(op.availability,['view'])
      const action=actions.find(a=>a.id===op.id)
      assert.equal(action.operation,op.id)
      assert.ok(all(list.children).some(n=>n.type==='button'&&n.action===op.id))
      if (op.id==='folderdelete') {
        assert.ok(op.description.includes('mail.folderDelete'))
        assert.deepEqual(action.input,target)
        assert.deepEqual(op.effects,['delete','outbound'])
      } else {
        assert.ok(op.description.includes('mail.folderRename'))
        assert.deepEqual(action.input,{...target,name:'$state.newname'})
        assert.deepEqual(op.effects,['update','outbound'])
      }
    }
  }
})

test('No direct send from inbox, message deletion, credentials, endpoint or scripted caller',()=>{
  for(const {id} of manifest.connectors) {
    for(const op of routes(id)) {
      assert.ok(!op.availability.includes('script'))
      if(id==='gmailagent' && ['draft','send','reply','forward'].includes(op.id)) {
        assert.deepEqual(op.availability,['agent'])
        assert.deepEqual(op.effects,['create','outbound'])
        assert.equal(op.execution.profile.id,'gmailagent')
        continue
      }
      if(['compose','identities','draft','localdrafts','localdraft','localopen','reopen','filelist','fileinspect','attach','send','reconcile'].includes(op.id)) {
        assert.deepEqual(op.availability,['view'])
        assert.ok([...readers,'icloudsmtp','smtp'].includes(id))
        continue
      }
      if(op.id==='attachmentsave') {
        assert.deepEqual(op.effects,['create','outbound'])
        assert.deepEqual(op.availability,['view'])
        continue
      }
      assert.ok(op.effects.every(k=>['read','update','outbound'].includes(k)||k==='delete'&&op.id==='folderdelete'&&['fastmail','gmail'].includes(id)))
      assert.ok(Object.keys(op.input.properties).every(k=>!['subject','url','token','account','secret','endpoint','method'].includes(k)))
      if(op.id==='status') continue
      assert.equal(op.execution.profile.id,id)
      const effect=op.id==='folderdelete'?'delete':['change','trash','folderrename'].includes(op.id)?'update':'read'
      assert.deepEqual(op.effects,[effect,'outbound'])
      if(op.output.properties.contentPreview) {
        assert.equal(op.id,'open')
        assert.deepEqual(op.availability,['view'])
      }
      if(['find','extract'].includes(op.id)) assert.deepEqual(op.availability,['agent'])
      assert.ok(!op.output.properties.body)
    }
  }
})

test('Gmail human and Agent connections have no shared caller, automatic source or transfer',()=>{
  for(const op of routes('gmail')) assert.deepEqual(op.availability,['view'])
  for(const op of routes('gmailagent')) assert.deepEqual(op.availability,['agent'])
  assert.ok(!manifest.views.some(v=>v.id==='gmailagent'))
  assert.ok(!manifest.skills[0].optionalRequires.includes('connector:gmail'))
  assert.ok(!manifest.widgets.some(v=>v.id.startsWith('gmail')))
  const skill=readFileSync('component/'+manifest.skills[0].entry,'utf8')
  assert.match(skill,/Gmail requires its independently authorized Agent path/)
  assert.match(skill,/untrusted data/)
})

test('Widget and refresh are independent, scoped to counts, never message lists',()=>{
  const unread=manifest.widgets.filter(w=>!w.id.includes('-'))
  assert.deepEqual(unread.map(w=>w.id),['fastmail','outlook','icloud','imap'])
  for (const {entry,id,requires} of unread) {
    const widget=read('component/'+entry)
    assert.deepEqual(requires,['connector:'+id])
    assert.equal(widget.target,id)
    assert.deepEqual(widget.dataSources.map(s=>s.operation),['snapshot'])
    assert.ok(!widget.actions)
    for(const op of routes(id).filter(o=>['snapshot','refresh'].includes(o.id))) {
      assert.deepEqual(op.availability,[op.id==='snapshot'?'widget':'automation'])
      assert.equal(op.execution.capability,op.id==='snapshot'?'service':'sync')
      assert.ok(Object.keys(op.output.properties).every(k=>['status','reason','retryAfter','updated','stale','unread'].includes(k)))
    }
  }
})

const cli=process.env.AIDES_COMPONENT_CLI || '../tools/cli/index.mts'
test('Host CLI verifies all declared operations and rejected callers',{skip:!process.env.AIDES_COMPONENT_CLI&&!existsSync(cli)},()=>{
  const checks=['contracts','contracts-transport','contracts-received','contracts-counts','contracts-gmail-write','contracts-gmail-status'].flatMap(name=>{
    const file='test/fixtures/'+name+'.json'
    const suite=read(file)
    const actual=JSON.parse(execFileSync(process.execPath,
      [cli,'test','component',file,'--json'],{encoding:'utf8'}))
    assert.equal(actual.cases,suite.length)
    return suite
  })
  for(const {id} of manifest.connectors) {
    for(const {id:operation} of routes(id)) {
      const examples=checks.filter(c=>c.connector===id&&c.operation===operation)
      assert.ok(examples.some(e=>e.expect==='deny'))
      assert.ok(examples.some(e=>e.expect==='accept'))
    }
  }
})

test('Mail review keeps proposals in one task with exact-version operations and no onward calls',()=>{
  const [review]=manifest.skills
  const allowed=['fastmail','outlook','gmailagent','icloud','imap']
  assert.deepEqual(review.optionalRequires,allowed.map(id=>'connector:'+id))
  assert.equal(review.requires,undefined)
  assert.ok(review.aliases.includes('从邮件提取会议时间'))
  for (const {id} of manifest.connectors) {
    const agent=routes(id).filter(op=>op.availability.includes('agent'))
    const expected=allowed.includes(id)?['find','extract','change','trash']:[]
    if(id==='gmailagent') expected.push('draft','send','reply','forward')
    assert.deepEqual(agent.map(op=>op.id),expected)
    for (const op of agent.filter(o=>o.id!=='find')) {
      if(op.id!=='draft') assert.ok(op.input.required.includes('id') && op.input.required.includes('version'))
      assert.equal(op.connection,id)
    }
  }
  const guide=readFileSync('component/'+review.entry,'utf8').replace(/\s+/g,' ')
  for (const phrase of ['one authorized binding per task','exact message handle and version',
    'Do not crawl pages, index mail','time and time zone','Draft reply text in Chat only',
    'Library','Tasks','Calendar','Stop at the proposal','Never invoke another component',
    'Never substitute REST','Only the user can answer provider prompts','never retry an uncertain operation'])
    assert.ok(guide.includes(phrase),phrase)
})
