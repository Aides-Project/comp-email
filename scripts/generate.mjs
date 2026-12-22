// Authoring only. The archive contains no executable code.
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
  ['icloud','imap.mail.me.com','iCloud · IMAP','iCloud · 收信'],
  ['imap','imap.invalid','Other IMAP','其他 IMAP'],
  ['icloudsmtp','smtp.mail.me.com','iCloud · SMTP','iCloud · 发信'],
  ['smtp','smtp.invalid','Other SMTP','其他 SMTP']
]
const en = {}, zh = {}, contracts = []
function label(key, source, translation) {
  en[key] = source
  zh[key] = translation
  return '@l10n:'+key
}
const manifest = {
  schemaVersion:1, id:'email', name:'Email', version:'1.0.0', minAidesVersion:'0.8.0',
  description:'Check separate mail accounts and their permissions.', license:'MIT',
  keywords:['mail','inbox','邮箱','邮件','收件箱'], connectors:[], views:[]
}
label('component.name',manifest.name,'电子邮件')
label('component.description',manifest.description,'查看不同邮件账户和各自的授权。')
const object = (properties={},required=Object.keys(properties)) =>
  ({type:'object',properties,required,additionalProperties:false})
const choice = (...values) => ({type:'string',enum:values})
const status = {
  id:'status',name:'Check local credentials',aliases:['检查本机凭据'],
  description:'Check local availability only. The provider is not contacted.',
  input:object(),output:object({status:choice('connected','expired','unavailable')}),
  effects:['read'],availability:['view'],
  execution:{adapter:'host',version:1,capability:'account',action:'status'}
}
const actionName = label('check',status.name,status.aliases[0])
const accountControls = [
  {type:'binding',title:label('binding','Selected account','所选账户')},
  {type:'button',action:'status',title:actionName},
  {type:'result',action:'status',fields:['status'],columns:{status:{label:label('field.status','Status','状态')}}},
  {type:'text',text:label('credential.hint','Connected means credentials are present on the host. If expired or unavailable, reconnect there and review the binding.',
    'connected 仅表示主机上有凭据。若显示 expired 或 unavailable，请在主机重新连接并检查绑定。')}
]
const defaults = {
  presentationVersion:4,
  emptyState:label('empty','Nothing to show in this account.','此账户暂无内容。'),
  errorState:label('error','Check access and connectivity. Refresh on a version conflict. Reconcile uncertain results before trying again.',
    '请检查授权和网络。版本冲突时刷新，结果未知时请先核对回执和原件，避免重复操作。')
}

for (const [id,domain,name,local] of providers) {
  const entry = 'connector/'+id+'.json'
  manifest.connectors.push({id,name,entry})
  label('connector.'+id+'.name',name,local)
  const operations = [{...status,connection:id}]
  const page = {id,name,entry:'views/'+id+'.json',requires:['connector:'+id]}
  manifest.views.push(page)
  const title = label('view.'+id+'.name',name,local)
  const layout = [...accountControls]
  const actions = [{id:'status',operation:'status',name:actionName,input:{}}]
  write('component/'+page.entry,{...defaults,title,accessibility:title,layout,actions})
  write('component/'+entry,{connections:[{id,origin:'https://'+domain}],operations})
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
