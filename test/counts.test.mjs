import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=path=>JSON.parse(readFileSync('component/'+path))
const manifest=read('component.json')
const providers=['fastmail','outlook','icloud','imap']
const metrics=['important','pending','today']

test('Every additional count needs its own scope and only permits a bound widget to read one aggregate',()=>{
  for(const {id,entry} of manifest.connectors) {
    const {operations}=read(entry)
    const widgets=operations.filter(op=>op.availability.includes('widget'))
    const scheduled=operations.filter(op=>op.availability.includes('automation'))
    if (!providers.includes(id)) {
      assert.deepEqual([...widgets,...scheduled],[])
      assert.ok(operations.every(op=>!metrics.includes(op.id)))
      continue
    }
    const [snapshot,...counts]=widgets
    assert.deepEqual(widgets.map(op=>op.id),['snapshot',...metrics])
    assert.deepEqual(scheduled.map(op=>op.id),['refresh'])
    assert.deepEqual(scheduled[0].availability,['automation'])
    for (const op of [snapshot,scheduled[0]]) {
      assert.deepEqual(op.input.properties,{})
      assert.deepEqual(Object.keys(op.output.properties).sort(),
        ['reason','retryAfter','status','unread','updated',...(op===snapshot?['stale']:[])].sort())
    }
    const {unread,...metadata}=snapshot.output.properties
    for (const op of counts) {
      assert.deepEqual(op.execution,{adapter:'host',version:1,capability:'service',action:'read',profile:{id}})
      assert.equal(op.connection,id)
      assert.deepEqual(op.effects,['read','outbound'])
      assert.deepEqual(op.availability,['widget'])
      assert.deepEqual(op.description.match(/mail\.[a-z]+/g).sort(),['mail.list','mail.sync','mail.'+op.id].sort())
      assert.deepEqual(op.input,{type:'object',properties:{},required:[],additionalProperties:false})
      assert.deepEqual(op.output,{type:'object',properties:{...metadata,count:{type:'integer',minimum:0}},
        required:['status'],additionalProperties:false})
    }
  }
})

test('Each widget shows one count, its account and snapshot age and reopens its own inbox',()=>{
  const preview=JSON.parse(readFileSync('test/fixtures/preview.json'))
  const ids=providers.flatMap(id=>[id,...metrics.map(key=>id+'-'+key)])
  assert.deepEqual(manifest.widgets.map(w=>w.id).sort(),ids.sort())
  for (const {id,entry,requires} of manifest.widgets) {
    const [provider,source='snapshot']=id.split('-')
    const widget=read(entry)
    assert.deepEqual(requires,['connector:'+provider])
    assert.equal(widget.target,provider)
    assert.deepEqual(manifest.views.find(v=>v.id===provider).requires,requires)
    assert.equal(widget.title,'@l10n:widget.'+id+'.name')
    assert.equal(widget.accessibility,widget.title)
    assert.deepEqual(widget.dataSources,[{id:source,name:'@l10n:operation.'+source,operation:source,input:{}}])
    assert.ok(!widget.actions && !widget.refresh)
    assert.equal(widget.layout[0].type,'binding')
    const nodes=widget.layout.flatMap(node=>node.children??[node])
    assert.ok(nodes.every(n=>['binding','stat','text'].includes(n.type)&&!n.action&&!n.reference))
    const columns=nodes.filter(n=>n.source)
    assert.ok(columns.every(n=>n.source===source))
    const field=source==='snapshot'?'unread':'count'
    assert.deepEqual(columns.flatMap(n=>n.fields),[field,'updated','stale','status','reason'])
    assert.equal(columns[0].type,'stat')
    assert.equal(columns[1].columns.updated.format,'dateTime')
    assert.equal(columns[1].columns.updated.timeZone,'local')
    const sample=preview[source]
    assert.ok(Number.isInteger(sample[field]) && sample[field]>=0 && Date.parse(sample.updated))
    assert.equal(typeof sample.stale,'boolean')
    if(source==='snapshot') continue
    assert.ok(nodes.some(n=>n.text==='@l10n:counts.scope'))
    assert.ok(nodes.some(n=>n.text==='@l10n:counts.'+source))
    assert.equal(columns[0].title,'@l10n:operation.'+source)
  }
})

test('Both languages disclose the batch limit, reply marker and refresh day boundary',()=>{
  for(const locale of ['en','zh-Hans']) {
    const dict=read('locales/'+locale+'.json')
    assert.match(dict['counts.scope'],/50.*partial/i)
    assert.match(dict['counts.important'],/starred or flagged|星标或跟进旗标/i)
    assert.match(dict['counts.pending'],/unread.*Sent mail is not checked|未读.*未核对已发送/)
    assert.match(dict['counts.today'],/time zone.*midnight|时区.*跨日/)
  }
})

test('All inbox previews keep the selected count first and show a fictional account and refresh time',()=>{
  const en=read('locales/en.json'),zh=read('locales/zh-Hans.json')
  const samples=new Set()
  for(const {id,entry} of manifest.widgets) {
    const widget=read(entry)
    const [provider,source='snapshot']=id.split('-')
    const prefix='@l10n:widget.'+provider+'.sample.'
    assert.equal(widget.size,'medium')
    const {version,variants,sample}=widget.widgetPresentation
    assert.equal(version,1)
    assert.deepEqual(variants,{small:{maxRows:1},medium:{maxRows:3},large:{maxRows:6}})
    assert.deepEqual(sample.rows,[
      {title:widget.layout.find(n=>n.type==='stat').title,value:prefix+source},
      {title:'@l10n:field.updated',value:prefix+'updated'},
      {title:'@l10n:binding',value:prefix+'account'}
    ])
    const [count,updated,account]=sample.rows.map(row=>row.value.slice(6))
    assert.match(en[count],/^\d+$/)
    assert.equal(zh[count],en[count]+' 封')
    assert.match(en[updated],/^([01]\d|2[0-3]):[0-5]\d$/)
    assert.equal(zh[updated],en[updated])
    assert.match(en[account],/^[A-Za-z ]+$/)
    assert.match(zh[account],/\p{Script=Han}/u)
    samples.add(en[account]+' '+en[count])
  }
  assert.equal(samples.size,providers.length*(metrics.length+1))
})
