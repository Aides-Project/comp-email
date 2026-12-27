import test from 'node:test'
import assert from 'node:assert/strict'
import {cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {execFileSync, spawnSync} from 'node:child_process'
import {join} from 'node:path'
import {tmpdir} from 'node:os'

const read = path => JSON.parse(readFileSync('component/'+path))
const manifest = read('component.json')
const sources = {fastmail:'fastmail',outlook:'outlook',gmail:'gmailagent',icloud:'icloud',imap:'imap'}
const fields = ['items.subject','items.sender','items.date']
const cli = process.env.AIDES_COMPONENT_CLI

test('Only private Agent searches supply mail cards, with no View or Widget grants',()=>{
  assert.equal(manifest.minAidesVersion,'0.8.6')
  assert.deepEqual(manifest.views.filter(v=>read(v.entry).chat).map(v=>v.id).sort(),Object.keys(sources).sort())
  for(const view of manifest.views) {
    const connector = sources[view.id]
    if(!connector) continue
    const page = read(view.entry)
    assert.deepEqual(view.requires,['connector:'+view.id])
    assert.deepEqual(page.chat,[{mode:'temporary',connector,operation:'find',layout:'list',fields}])
    const find = read('connectors/'+connector+'.json').operations.find(op=>op.id==='find')
    assert.equal(find.execution.profile.id,connector)
    assert.deepEqual(find.availability,['agent'])
    assert.deepEqual(find.effects,['read','outbound'])
    assert.ok(page.dataSources.every(s=>s.operation!=='find'))
    for(const language of ['en','zh-Hans']) {
      const table = read('locales/'+language+'.json')
      assert.ok(table[page.emptyState.slice(6)].trim())
      assert.ok(table['connector.'+connector+'.name'].trim())
      const columns = page.layout.find(n=>n.source==='inbox').columns
      for(const path of fields) {
        const name = path.split('.')[1]
        assert.ok(find.output.properties.items.items.required.includes(name))
        assert.ok(table[columns[name].label.slice(6)].trim())
      }
    }
  }
  for(const widget of manifest.widgets) assert.equal(read(widget.entry).chat,undefined)
})

function workspace(t) {
  const dir = mkdtempSync(join(tmpdir(),'email-chat-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  return dir
}

test('Search receipts accept matches, partial and empty lists, rejecting malformed or injected fields and callers',
  {skip:!cli},t=>{
    const suite = []
    for(const connector of Object.values(sources)) {
      const query = {connector,operation:'find',input:{keyword:'Review'},caller:'agent'}
      const row = {id:'message',version:'v1',subject:'Review · 定稿',sender:'Design',date:'2026-12-01T09:00:00Z',
        account:'Studio',unread:true,starred:false,folder:'Inbox'}
      for(const status of ['ok','partial','empty']) suite.push({...query,expect:'accept',
        output:{status,items:status==='empty'?[]:[row]}})
      for(const extra of [{version:''},{body:'unexpected'},{credential:'unexpected'},{account:''}])
        suite.push({...query,expect:'deny',output:{status:'ok',items:[{...row,...extra}]}})
      for(const caller of ['view','widget','automation','script']) suite.push({...query,caller,expect:'deny'})
      for(const key of ['account','expires','approved','binding'])
        suite.push({...query,input:{...query.input,[key]:'override'},expect:'deny'})
    }
    for(const operation of ['inbox','open','history']) suite.push({connector:'gmail',operation,caller:'agent',
      input:operation==='open'?{id:'message',version:'v1'}:{},expect:'deny'})
    const file = join(workspace(t),'search.json')
    writeFileSync(file,JSON.stringify(suite))
    const report = JSON.parse(execFileSync(process.execPath,[cli,'test','component',file,'--json']))
    assert.equal(report.cases,suite.length)
  })

test('CLI rejects Gmail manual, cross-account navigation, unexpected data and automatic actions',
  {skip:!cli},t=>{
    const dir = join(workspace(t),'component')
    cpSync('component',dir,{recursive:true})
    const file = 'views/gmail.json'
    const page = read(file)
    for(const change of [{connector:'gmail',operation:'inbox'},{mode:'summary'},{action:'open'},
      {fields:['items.body']},{fields:['items.attachment']},{auto:true}]) {
      writeFileSync(join(dir,file),JSON.stringify({...page,chat:[{...page.chat[0],...change}]}))
      const check = spawnSync(process.execPath,[cli,'validate',dir,'--json'],{encoding:'utf8'})
      assert.equal(check.status,1,JSON.stringify(change))
      assert.match(JSON.parse(check.stderr).field,/views\/gmail\.json#\/chat/)
    }
  })
