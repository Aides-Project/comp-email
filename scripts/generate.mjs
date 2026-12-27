// Authoring only. The archive contains no executable code.
import { operationsFor, fixtures, folderManagers, inboxCounts, countExamples } from './mail.mjs'
import { writers, imapWriters, smtpWriters, composition, compositionExamples } from './composition.mjs'
import { addWriter } from './editor.mjs'
import { gmailWrites, gmailWriteExamples } from './gmail-writer.mjs'
import { gmailControls } from './gmail.mjs'
import { receivedOperations, receivedExamples } from './received.mjs'
import { controls } from './inbox.mjs'
import { guidance } from './access.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const root = resolve(process.argv[2] ?? '.')
function write(path, value) {
  const file = resolve(root, path)
  mkdirSync(dirname(file), {recursive:true})
  writeFileSync(file, JSON.stringify(value, null, 2)+'\n')
}
const providers = [
  ['fastmail','api.fastmail.com','Fastmail','Fastmail'],
  ['outlook','graph.microsoft.com','Outlook / Microsoft 365','Outlook / Microsoft 365'],
  ['gmail','gmail.googleapis.com','Gmail · manual','Gmail · 人工客户端'],
  ['gmailagent','gmailmcp.googleapis.com','Gmail · Chat','Gmail · 对话'],
  ['icloud','imap.mail.me.com','iCloud · IMAP','iCloud · 收信'],
  ['imap','imap.invalid','Other IMAP','其他 IMAP'],
  ['icloudsmtp','smtp.mail.me.com','iCloud · SMTP','iCloud · 发信'],
  ['smtp','smtp.invalid','Other SMTP','其他 SMTP']
]
const en = {}, zh = {}, contracts = [], transport = [], received = [], counts = [], gmailStatuses = []
function label(key, source, translation) {
  en[key] = source
  zh[key] = translation
  return '@l10n:'+key
}
const manifest = {
  schemaVersion:1, id:'email', name:'Email', version:'1.1.0', minAidesVersion:'0.8.6',
  description:'Search email, read a conversation and review changes in one account at a time.', license:'MIT',
  keywords:['mail','inbox','邮箱','邮件','收件箱'], connectors:[], views:[], widgets:[]
}
label('component.name',manifest.name,'电子邮件')
label('component.description',manifest.description,'分别检索不同账户中的邮件、阅读会话并复核变更。')
const object = (properties={},required=Object.keys(properties)) =>
  ({type:'object',properties,required,additionalProperties:false})
const choice = (...values) => ({type:'string',enum:values})
const status = {
  id:'status',name:'Check host credentials',aliases:['检查主机凭据','检查本机凭据'],
  description:'Check credentials on the workspace host. The provider is not contacted.',
  input:object(),output:object({status:choice('connected','expired','unavailable')}),
  effects:['read'],availability:['view'],
  execution:{adapter:'host',version:1,capability:'account',action:'status'}
}
const actionName = label('check',status.name,status.aliases[0])
const accountControls = [
  {type:'binding',title:label('binding','Selected account','所选账户')},
  {type:'button',action:'status',title:actionName},
  {type:'result',action:'status',fields:['status'],columns:{status:{label:label('field.status','Status','状态')}}},
  {type:'text',text:label('credential.hint','Connected only confirms credentials on the workspace host. For expired or unavailable access, check Accounts and review this binding.',
    'connected 仅表示工作区主机上有凭据。若显示 expired 或 unavailable，请检查「账户」设置及当前绑定。')}
]
const defaults = {
  presentationVersion:4,
  emptyState:label('empty','Nothing to show in this account.','此账户暂无内容。'),
  errorState:label('error','Check access and connectivity. Refresh on a version conflict. Reconcile uncertain results before trying again.',
    '请检查授权和网络。版本冲突时刷新，结果未知时请先核对回执和原件，避免重复操作。')
}

// These are fictional snapshots for the gallery. Each widget shows only
// the one aggregate that its own operation can return.
const sampleInboxes = {
  fastmail: {account:['Studio','工作室'],updated:'09:15',snapshot:12,important:5,pending:2,today:9},
  outlook:  {account:['Office','办公室'],updated:'10:30',snapshot:18,important:8,pending:4,today:15},
  icloud:   {account:['Personal','个人'],updated:'11:05',snapshot:7,important:3,pending:1,today:6},
  imap:     {account:['Book club','读书会'],updated:'14:20',snapshot:10,important:6,pending:3,today:8}
}
function countPreview(provider,source,title) {
  const sample=sampleInboxes[provider]
  const prefix='widget.'+provider+'.sample.'
  const count=sample[source]
  return {
    size:'medium',
    widgetPresentation:{
      version:1,
      variants:{small:{maxRows:1},medium:{maxRows:3},large:{maxRows:6}},
      sample:{rows:[
        {title,value:label(prefix+source,String(count),count+' 封')},
        {title:'@l10n:field.updated',value:label(prefix+'updated',sample.updated,sample.updated)},
        {title:'@l10n:binding',value:label(prefix+'account',...sample.account)}
      ]}
    }
  }
}

const sharedInbox = controls(label)
manifest.skills=[{id:'review',name:'Review email',entry:'skills/review/SKILL.md',
  aliases:['找邮件','摘要选中邮件','整理邮件','从邮件提取会议时间','整理待回复邮件','起草邮件回复'],optionalRequires:providers
    .filter(([id])=>id!=='gmail' && !id.endsWith('smtp')).map(([id])=>'connector:'+id)}]
manifest.skills.push({id:'gmailwrite',name:'Review a Gmail draft or submission',entry:'skills/gmailwrite/SKILL.md',
  aliases:['保存 Gmail 草稿','发送 Gmail 邮件','回复 Gmail 邮件','转发 Gmail 邮件',
    'Save a Gmail draft','Send a Gmail message','Reply with Gmail','Forward with Gmail'],
  requires:['connector:gmailagent']})
label('skill.gmailwrite.name','Review a Gmail draft or submission','核对 Gmail 草稿或发件')
label('ui.filter','Filter this page','在本页筛选')
label('ui.no_results','No results','暂无结果')
label('ui.no_visible_entries','No messages in this folder','此文件夹中没有邮件')
label('skill.review.name','Review email','查阅邮件')
for (const [id,domain,name,local] of providers) {
  const entry = 'connectors/'+id+'.json'
  const [description,translation]=guidance[id]
  manifest.connectors.push({id,name,entry,description})
  label('connector.'+id+'.description',description,translation)
  label('connector.'+id+'.name',name,local)
  const receive = !id.endsWith('smtp')
  const operations = receive ? operationsFor(id) : []
  const countOps = operations.filter(op=>inboxCounts.some(([key])=>op.id===key))
  counts.push(...countExamples(id,countOps))
  contracts.push(...fixtures(id,operations.filter(op=>!countOps.includes(op)),gmailStatuses))
  if (id==='gmailagent') {
    operations.push(...gmailWrites())
    write('test/fixtures/contracts-gmail-write.json',gmailWriteExamples())
    write('component/'+entry,{connections:[{id,origin:'https://'+domain}],operations})
    continue
  }
  const writing = writers.has(id) ? composition(id) : undefined
  if (writing) {
    operations.push(...writing.operations)
    // The CLI accepts 1,000 cases per suite. Keep split mail transports separately testable.
    const suite = imapWriters.has(id) || smtpWriters.has(id) ? transport : contracts
    suite.push(...compositionExamples(id,writing.operations))
  }
  if (receive) {
    operations.push(...receivedOperations(id))
    received.push(...receivedExamples(id))
  }
  operations.unshift({...status,connection:id})
  const page = {id,name,entry:'views/'+id+'.json',requires:['connector:'+id],description}
  const note={type:'text',text:label('view.'+id+'.description',description,translation)}
  manifest.views.push(page)
  const title = label('view.'+id+'.name',name,local)
  const manual = id==='gmail'
  const inbox = manual ? controls(label,{gmail:true}) : sharedInbox
  // Manual Gmail history uses the same slot as the other accounts' credential check.
  const access = manual ? gmailControls(label) : {
    layout:[{type:'group',title:label('account','Account access','账户授权'),children:accountControls.slice(1)}],
    actions:[{id:'status',operation:'status',name:actionName,input:{}}],state:{}
  }
  const maintenance = folderManagers.has(id) ? inbox.maintenance : {layout:[],state:{},actions:[]}
  const layout = receive ? [
    accountControls[0],
    ...inbox.layout,...maintenance.layout,
    ...access.layout
  ] : [...accountControls]
  const actions = access.actions
  if (receive) actions.push(...inbox.actions,...maintenance.actions)
  const sources = receive ? {state:{...inbox.state,...maintenance.state,...access.state},dataSources:inbox.dataSources} : {state:{},dataSources:[]}
  const definition={...defaults,title,accessibility:title,layout,actions,...sources}
  const view=writing ? addWriter(structuredClone(definition),label,id) : definition
  // Gmail Chat has no View. Its declaration lives on the manual page, but
  // borrows neither the inbox binding nor navigation. Mail is always private.
  // The host labels the source with the selected account outside row data.
  if (receive) {
    view.emptyState = label('inbox.empty','No matching messages in this account.','此账户没有匹配的邮件。')
    view.chat = [{
      mode:'temporary',connector:manual?'gmailagent':id,operation:'find',layout:'list',
      fields:['items.subject','items.sender','items.date']
    }]
  }
  view.layout.splice(1,0,note)
  write('component/'+page.entry,view)
  if (operations.some(op=>op.id==='snapshot')) {
    const widget={id,name:name+' · unread',entry:'widgets/'+id+'.json',requires:page.requires}
    manifest.widgets.push(widget)
    const caption=label('widget.'+id+'.name',widget.name,local+' · 未读')
    write('component/'+widget.entry,{...defaults,title:caption,accessibility:caption,target:id,...inbox.widget('snapshot'),
      ...countPreview(id,'snapshot','@l10n:field.unread')})
    for (const op of countOps) {
      const key=id+'-'+op.id
      const nameEN=name+' · '+op.name
      const nameZH=local+' · '+op.aliases[0]
      const metric={id:key,name:nameEN,entry:'widgets/'+key+'.json',requires:page.requires}
      manifest.widgets.push(metric)
      const title=label('widget.'+key+'.name',nameEN,nameZH)
      const stat=label('operation.'+op.id,op.name,op.aliases[0])
      write('component/'+metric.entry,{...defaults,title,accessibility:title,target:id,...inbox.widget(op.id,stat),
        ...countPreview(id,op.id,stat)})
    }
  }
  write('component/'+entry,{connections:[{id,origin:'https://'+domain}],...(writing?{resources:writing.resources}:{}),operations})
  const check = {connector:id,operation:'status',caller:'view',input:{}}
  contracts.push({...check,expect:'accept',output:{status:'connected'}},
    {...check,expect:'deny',input:{account:'another'}},
    {...check,expect:'deny',output:{status:'connected',subject:'extra'}},
    {...check,expect:'deny',caller:'agent'})
}
write('component/component.json',manifest)
write('component/locales/en.json',en)
write('component/locales/zh-Hans.json',zh)
write('test/fixtures/contracts.json',contracts)
write('test/fixtures/contracts-transport.json',transport)
write('test/fixtures/contracts-received.json',received)
write('test/fixtures/contracts-counts.json',counts)
write('test/fixtures/contracts-gmail-status.json',gmailStatuses)
