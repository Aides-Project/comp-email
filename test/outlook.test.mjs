import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=path=>JSON.parse(readFileSync('component/'+path+'.json'))
const {connections,operations}=read('connectors/outlook')
const page=read('views/outlook')
const op=id=>operations.find(item=>item.id===id)
const collect=nodes=>nodes.flatMap(node=>[node,...collect(node.children??[])])

test('Graph uses the selected mailbox and exposes only reviewed scopes and callers',()=>{
  assert.deepEqual(connections,[{id:'outlook',origin:'https://graph.microsoft.com'}])
  assert.deepEqual(operations.filter(o=>o.availability.includes('agent')).map(o=>o.id).sort(),
    ['change','extract','find','trash'])
  const expected={
    'mail.list':['folders','inbox','thread','find','refresh','snapshot','important','pending','today'],
    'mail.sync':['refresh','snapshot','important','pending','today'],
    'mail.important':['important'],
    'mail.pending':['pending'],
    'mail.today':['today'],
    'mail.body':['open','extract','compose'],
    'mail.organize':['change'],
    'mail.trash':['trash'],
    'mail.attachment':['attach','attachments','attachmentpreview','attachmentsave'],
    'mail.send':['identities','send','reconcile'],
    'mail.draft':['localdraft','localopen','localdrafts','draft','reopen','send','reconcile']
  }
  for(const [scope,ids] of Object.entries(expected)) {
    for(const id of ids) assert.ok(op(id).description.includes(scope),id+' needs '+scope)
  }
  assert.deepEqual(operations.map(o=>o.id).sort(),
    [...new Set(['status','filelist','fileinspect',...Object.values(expected).flat()])].sort())
  for(const operation of operations) {
    assert.ok(!operation.effects.includes('delete'))
    if(operation.execution.profile) assert.equal(operation.execution.profile.id,'outlook')
    assert.ok(!Object.keys(operation.input.properties).some(key=>
      ['tenant','client','origin','endpoint','account','access_token','nextLink','deltaLink','headers'].includes(key)))
  }
  assert.deepEqual(op('reconcile').effects,['read','outbound'])
  assert.ok(read('component').skills.find(s=>s.id==='review').optionalRequires.includes('connector:outlook'))
})

test('Staged Graph attachments and immediately uploaded Fastmail files have separate instructions',()=>{
  for(const locale of ['en','zh-Hans']) {
    const dictionary=read('locales/'+locale)
    for(const [id,limit,button] of [['outlook',2,'writer.outlook.attach'],['fastmail',8,'writer.action.attach']]) {
      const view=read('views/'+id)
      const nodes=collect(view.layout)
      const files=nodes.find(n=>n.type==='group'&&n.visibleWhen==='files')
      const description=dictionary[files.children[0].text.slice(6)]
      assert.match(description,new RegExp(limit+' MiB'))
      assert.equal(nodes.find(n=>n.action==='attach'&&n.type==='button').title,'@l10n:'+button)
      assert.equal(view.actions.find(a=>a.id==='attach').name,'@l10n:'+button)
      if(id==='outlook') assert.match(description,locale==='en'?/Saving a remote draft uploads/:/保存远端草稿时才会/)
    }
  }
  assert.equal(page.layout[0].type,'binding')
  assert.deepEqual(page.dataSources.slice(0,2),read('views/fastmail').dataSources.slice(0,2))
})
