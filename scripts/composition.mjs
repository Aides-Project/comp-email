// IMAP drafts never authorize an SMTP submission, even for an iCloud mailbox.
export const imapWriters = new Set(['icloud','imap'])
export const writers = new Set(['fastmail','outlook','gmail',...imapWriters])
const text = (maxLength=8192,minLength=0)=>({type:'string',minLength,maxLength})
const values = (...options)=>({type:'string',enum:options})
const object = (properties,required=Object.keys(properties))=>({type:'object',properties,required,additionalProperties:false})
const array = (items,maxItems)=>({type:'array',items,maxItems})
const token = text(4096,1), hash = text(64,64), count={type:'integer',minimum:0}, flag={type:'boolean'}
const remote={id:token,version:token}
const local={local:token,revision:token}
const file={handle:hash,name:text(255,1),size:count,mediaType:text(512),kind:values('external','managed','staged')}
const resource=values('attachments')
const identity={identity:token,from:text(8192,1),replyTo:text(),bcc:text()}
const fields={from:text(),to:text(),cc:text(),bcc:text(),replyTo:text(),subject:text(998),body:text(16384),
  source:text(),sourceTitle:text(),attachments:text()}
export const editorFields=Object.keys(fields)
const ok = props=>object({status:values('ok'),...props})
const verified = props=>object({status:values('verified'),...props})
const receipt = {operation:token,filed:flag}
const outcomes = ['verified','accepted','rejected']

export function composition(provider) {
  const imap=imapWriters.has(provider)
  const staged=imap||provider==='outlook'||provider==='gmail'
  const submission=staged?'mail.send and mail.draft':'mail.send'
  const operations=[]
  function add(id,name,alias,description,input,output,action='read',capability='service') {
    const service=capability==='service'
    operations.push({
      id,name,aliases:[alias],description,input,output,
      ...(service?{connection:provider}:{}),
      ...(!service||id==='attach'?{resources:['attachments']}:{}),
      effects:service?[action==='read'?'read':'create','outbound']:['read'],
      availability:['view'],execution:{adapter:'host',version:1,capability,action,...(service?{profile:{id:provider}}:{})}
    })
  }
  if (!imap) add('identities','List sending identities','查看发件身份','mail.send · Check available sender addresses. Never apply suggested Bcc automatically.',
    object({}),ok({items:array(object(identity),500)}))
  add('compose','Prepare reply or forward','准备回复或转发','mail.body · Prepare a plain text copy from one selected version, excluding Bcc and attachments.',
    object({...remote,mode:values('reply','replyAll','forward'),from:text(8192,1)}),ok(fields))
  add('localdrafts','List local drafts','列出本地草稿','mail.draft · Read draft headings from this workspace binding only.',
    object({}),ok({items:array(object({...local,subject:fields.subject,modified:{type:'string',format:'date-time'}}),50)}))
  add('localopen','Edit local draft','编辑本地草稿','mail.draft · Reopen the selected local revision without contacting the provider.',
    object(local),ok({...local,...fields}))
  add('localdraft','Save local draft','保存本地草稿','mail.draft · Save on the workspace host only. Do not upload or send.',
    object({...fields,local:text(4096),revision:text(4096)}),verified(local),'create')
  add('filelist','List attachment candidates','列出可添加的文件','List files from the independently granted selection on the host.',
    object({resource}),object({items:array(object(file),200),offset:count,more:flag,directory:hash},['items','offset','more']),'list','file')
  add('fileinspect','Verify original','核验原件','Read metadata and checksum only for this selection. No file transfer.',
    object({resource,handle:hash}),object({...file,digest:hash}),'read','file')
  add('attach',staged?'Prepare one attachment':'Upload one attachment',staged?'准备一个附件':'上传一个附件',
    imap?'mail.attachment · Check a host file. Only an approved IMAP draft uploads files, up to 8 MiB total.'
    : staged?'mail.attachment · Verify a file on this host. Upload copies only with an approved remote draft, up to 2 MiB total.'
      :'mail.attachment · Check the exact file and destination before uploading a copy to the selected account.',
    object({resource,handle:hash,name:file.name,digest:hash}),verified({attachment:token,name:file.name,digest:hash}),'create')
  add('draft','Save as new remote draft','另存为远端草稿','mail.draft · Save a copy at the provider. Separate from sending. Requires original and attachment grants when used.',
    object(fields),verified({...remote,...fields}),'create')
  add('reopen','Edit remote draft','编辑远端草稿',imap?'mail.draft · Read an unchanged IMAP draft saved through this binding.'
      :'mail.draft · Read one remote draft revision. Save again before sending.',
    object(remote),ok({...remote,...fields}))
  if (!imap) add('send','Review and submit message','复核并提交发送',submission+' · Review the exact draft, identity, recipients, Reply-To, Bcc, attachments and original. Never resubmit an uncertain delivery.',
    object({...remote,identity:token,...fields}),object({status:values(...outcomes),...receipt}),'send')
  if (!imap) add('reconcile','Check submission record','核对发送记录',submission+' · Check this submission or the latest one for this account. Never send mail.',
    object({operation:text(4096)},[]),object({status:values(...outcomes,'unknown','empty'),...receipt},['status']))
  return {resources:[{id:'attachments',type:'directory'}],operations}
}

export function compositionExamples(connector,operations) {
  const draft={from:'writer@example.invalid',to:'reader@example.invalid',cc:'',bcc:'',replyTo:'',subject:'Plan',body:'A draft',
    source:'',sourceTitle:'',attachments:''}
  const saved={id:'remote',version:'v2'}
  const revision={local:'local',revision:'r2'}
  const identity={identity:'selected',from:draft.from,replyTo:'',bcc:''}
  const input={...saved,mode:'reply',from:draft.from}
  const selection={resource:'attachments'}
  const info={handle:'a'.repeat(64),name:'Plan.txt',size:42,kind:'external',mediaType:'text/plain'}
  const digest='b'.repeat(64)
  const attachment={...selection,handle:info.handle,name:info.name,digest}
  const send={...draft,...saved,identity:identity.identity}
  const receipt={operation:'synthetic',status:'accepted',filed:false}
  const examples={
    identities:[{},{status:'ok',items:[identity]}],
    compose:[input,{status:'ok',...draft,source:'original',sourceTitle:'Plan'}],
    localdrafts:[{},{status:'ok',items:[{...revision,subject:draft.subject,modified:'2026-12-01T00:00:00Z'}]}],
    localdraft:[{...draft,local:'',revision:''},{status:'verified',...revision}],
    localopen:[revision,{status:'ok',...revision,...draft}],
    filelist:[selection,{items:[info],offset:1,more:false}],
    fileinspect:[{...selection,handle:info.handle},{...info,digest}],
    attach:[attachment,{status:'verified',name:info.name,digest,attachment:'opaque'}],
    draft:[draft,{...draft,...saved,status:'verified'}],
    reopen:[saved,{...draft,...saved,status:'ok'}],
    send:[send,receipt],
    reconcile:[{},receipt]
  }
  const cases=[]
  for (const {id:operation} of operations) {
    const [input,output]=examples[operation]
    const check={connector,operation,caller:'view',input}
    cases.push({...check,output,expect:'accept'})
    for (const caller of ['agent','widget','automation','script']) cases.push({...check,caller,expect:'deny'})
    cases.push({...check,input:{...input,account:'other'},expect:'deny'},
      {...check,output:{...output,credential:'unexpected'},expect:'deny'})
    for (const key of Object.keys(input)) {
      const partial={...input}
      delete partial[key]
      cases.push({...check,input:partial,expect:'deny'})
    }
  }
  for(const [operation,delta] of [
    ['attach',{resource:'another'}],['attach',{digest:''}],['fileinspect',{transfer:true}],['filelist',{path:'/private'}],
    ['compose',{mode:'send'}],['draft',{identity:'other'}],['draft',{subject:'a'.repeat(999)}],
    ['send',{version:''}],['send',{identity:''}],['send',{auto:true}],['reconcile',{retry:true}]
  ]) if(operations.some(op=>op.id===operation)) {
    cases.push({connector,operation,caller:'view',input:{...examples[operation][0],...delta},expect:'deny'})
  }
  if(imapWriters.has(connector)) {
    for(const [operation,overrides] of [
      ['compose',{uid:4}],['compose',{uidValidity:2}],['compose',{folder:'INBOX'}],
      ['reopen',{connection:'smtp'}],['localopen',{binding:'other'}],['draft',{endpoint:'imap.invalid'}],
      ['draft',{raw:'MIME'}],['draft',{send:true}],['attach',{account:'smtp'}]
    ]) cases.push({connector,operation,caller:'view',input:{...examples[operation][0],...overrides},expect:'deny'})
    return cases
  }
  if(connector==='gmail') {
    for(const [operation,overrides] of [
      ['identities',{userId:'other'}],['compose',{threadId:'unverified'}],['draft',{raw:'AAAA'}],
      ['attach',{attachmentId:'remote'}],['send',{labelIds:['SENT']}],['send',{tool:'other'}],
      ['send',{access_token:'unexpected'}],['send',{identity:''}],['reconcile',{userId:'me'}]
    ]) cases.push({connector,operation,caller:'view',input:{...examples[operation][0],...overrides},expect:'deny'})
    cases.push({connector,operation:'send',caller:'view',input:send,output:{...receipt,status:'delivered'},expect:'deny'})
  }
  if(connector==='outlook') {
    for(const [operation,overrides] of [
      ['identities',{tenant:'other'}],['compose',{origin:'https://example.invalid'}],
      ['draft',{saveToSentItems:false}],['draft',{uploadUrl:'https://example.invalid'}],
      ['attach',{contentBytes:'AAAA'}],['send',{access_token:'unexpected'}],['send',{client:'override'}],
      ['send',{headers:{Prefer:'other'}}],['reconcile',{nextLink:'https://example.invalid'}]
    ]) cases.push({connector,operation,caller:'view',input:{...examples[operation][0],...overrides},expect:'deny'})
    cases.push({connector,operation:'send',caller:'view',input:send,output:{...receipt,status:'delivered'},expect:'deny'})
  }
  for(const status of [...outcomes,'unknown','empty','delivered']) {
    cases.push({connector,operation:'reconcile',caller:'view',input:{operation:'synthetic'},
      output:status==='empty'?{status}:{...receipt,status},expect:status==='delivered'?'deny':'accept'})
  }
  return cases
}
