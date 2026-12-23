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
  for (const path of ['component/component.json','test/fixtures/contracts.json','test/fixtures/contracts-transport.json','test/fixtures/contracts-received.json','test/fixtures/contracts-counts.json','test/fixtures/contracts-gmail-write.json',
    ...['connector','views','widgets','locales'].flatMap(group=>readdirSync('component/'+group).map(name=>'component/'+group+'/'+name))]) {
    assert.deepEqual(readFileSync(path),readFileSync(join(dir,path)),path)
  }
  for (const group of ['connector','views','widgets','locales']) {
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
