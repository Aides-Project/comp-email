import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'

const read = path => JSON.parse(readFileSync('component/'+path))
const manifest = read('component.json')

test('Generated entries are current and no obsolete generated files remain', t=>{
  const dir = mkdtempSync(join(tmpdir(),'email-'))
  t.after(()=>rmSync(dir,{force:true,recursive:true}))
  execFileSync(process.execPath,['scripts/generate.mjs',dir])
  for (const path of ['component/component.json','test/fixtures/contracts.json','test/fixtures/contracts-transport.json','test/fixtures/contracts-received.json','test/fixtures/contracts-counts.json','test/fixtures/contracts-gmail-write.json','test/fixtures/contracts-gmail-status.json',
    ...['connectors','views','widgets','locales'].flatMap(group=>readdirSync('component/'+group).map(name=>'component/'+group+'/'+name))]) {
    assert.deepEqual(readFileSync(path),readFileSync(join(dir,path)),path)
  }
  for (const group of ['connectors','views','widgets','locales']) {
    assert.deepEqual(readdirSync(join(dir,'component',group)).sort(),readdirSync('component/'+group).sort())
  }
})
test('One fixed origin per account and no credential access from Chat',()=>{
  const ids = manifest.connectors.map(c=>c.id)
  for (const id of ['fastmail','outlook','gmail','icloud','icloudsmtp','imap','smtp']) assert.ok(ids.includes(id))
  for (const connector of manifest.connectors) {
    const {connections,operations} = read(connector.entry)
    assert.equal(connections.length,1)
    assert.equal(connections[0].id,connector.id)
    assert.equal(new URL(connections[0].origin).origin,connections[0].origin)
    for (const operation of operations) {
      assert.equal(operation.connection,operation.execution.capability==='file'?undefined:connector.id)
      assert.equal(operation.execution.adapter,'host')
      assert.equal(operation.input.additionalProperties,false)
      assert.equal(operation.output.additionalProperties,false)
    }
    if (connector.id==='gmailagent') continue
    const status = operations.find(op=>op.id==='status')
    assert.deepEqual(status.availability,['view'])
    assert.deepEqual(status.effects,['read'])
    assert.deepEqual(status.input.properties,{})
    assert.deepEqual(Object.keys(status.output.properties),['status'])
    const view = manifest.views.find(v=>v.id===connector.id)
    assert.deepEqual(view.requires,['connector:'+connector.id])
    assert.equal(read(view.entry).presentationVersion,4)
  }
})
test('Both languages cover every shared label and placeholder',()=>{
  const en=read('locales/en.json'),zh=read('locales/zh-Hans.json')
  assert.deepEqual(Object.keys(en).sort(),Object.keys(zh).sort())
  for (const key of Object.keys(en)) {
    assert.ok(zh[key].trim() && en[key].trim())
    assert.deepEqual(zh[key].match(/\{\w+\}/g)?.sort(),en[key].match(/\{\w+\}/g)?.sort())
  }
})

test('Each account presents bilingual, provider-specific guidance before composing',()=>{
  const clues={
    fastmail:[/primary.*Aliases.*sending/,/主邮箱.*别名.*发送/],
    outlook:[/headers.*drafts.*sending.*administrator/,/标题.*草稿.*发送.*管理员/],
    gmail:[/Manual.*separate.*local model.*private task/,/人工.*单独.*本地模型.*私密任务/],
    gmailagent:[/private task.*local model.*draft.*Cloud models.*unavailable/,/本地模型.*私密任务.*草稿.*不支持云端模型/],
    icloud:[/IMAP.*TLS.*two-factor.*iCloud SMTP/,/IMAP.*双重认证.*iCloud SMTP/],
    icloudsmtp:[/STARTTLS.*full.*separate app-specific password/,/STARTTLS.*完整.*单独的 App 专用密码/],
    imap:[/IMAP.*TLS.*app password.*SMTP/,/IMAP.*应用专用密码.*TLS.*SMTP/],
    smtp:[/TLS.*mandatory STARTTLS.*separate app password/,/应用专用密码.*TLS.*强制 STARTTLS/]
  }
  assert.deepEqual(manifest.connectors.map(item=>item.id).sort(),Object.keys(clues).sort())
  for (const [index,locale] of ['en','zh-Hans'].entries()) {
    const strings=read('locales/'+locale+'.json')
    for(const {id,description} of manifest.connectors) {
      const help=strings['connector.'+id+'.description']
      if(locale==='en') assert.equal(help,description)
      assert.match(help,clues[id][index])
      if(id==='gmailagent') continue
      const view=manifest.views.find(item=>item.id===id)
      const [binding,note]=read(view.entry).layout
      assert.equal(binding.type,'binding')
      assert.deepEqual(note,{type:'text',text:'@l10n:view.'+id+'.description'})
      assert.equal(strings[note.text.slice(6)],help)
      assert.equal(view.description,description)
    }
    assert.match(strings['writer.fastmail.addresses'],index?/发件身份.*别名/:/identity.*From.*alias/)
    assert.match(strings['writer.outlook.addresses'],index?/发件身份.*草稿.*发送/:/identity.*draft.*send/)
    assert.match(strings['writer.gmail.addresses'],index?/主邮箱.*草稿.*发信/:/verified primary.*draft.*send/)
    assert.match(strings['credential.hint'],index?/工作区主机.*账户/:/workspace host.*Accounts/)
  }
})
