// Authoring only. The host owns the Google tools, draft rechecks and both approvals.
const text=(maxLength,minLength=1)=>({type:'string',minLength,maxLength})
const object=(properties,required=Object.keys(properties))=>({type:'object',properties,required,additionalProperties:false})
const draft={id:text(1024),version:text(1024)}
const withOriginal={...draft,sourceID:text(1024),sourceVersion:text(512)}
const message={to:text(1024),cc:text(1024,0),subject:text(998),body:text(4096)}
const receipt=status=>({status:{type:'string',enum:[status,'rateLimited']},retryAfter:{type:'integer',minimum:0}})
const saving='mail.agent, mail.list, mail.local, mail.draft'
const sending=saving+', mail.send'
const original=sending+', mail.body'
const connector='gmailagent'

export function gmailWrites() {
  function operation(id,name,alias,scope,instructions,input) {
    const save=id==='draft'
    return {
      id,name,aliases:[alias],
      description:scope+' · Private task with a local model only. Requires personal approval each time. '+instructions,
      input:object(input),output:object(save?{...receipt('verified'),...draft}:receipt('accepted'),['status']),
      connection:connector,effects:['create','outbound'],availability:['agent'],
      execution:{adapter:'host',version:1,capability:'service',action:save?'create':'send',profile:{id:connector}}
    }
  }
  return [
    operation('draft','Review saving a Gmail draft','复核并保存 Gmail 草稿',saving,
      'Create one new draft only. Use plain comma-separated addresses, an empty cc if unused and plain text. Never send.',message),
    operation('send','Review sending a new Gmail message','复核并发送 Gmail 新邮件',sending,
      'Submit only the verified new message draft from this task. Never substitute for a reply or forward.',draft),
    operation('reply','Review a Gmail reply','复核并回复 Gmail 邮件',original,
      'Use this task’s verified draft and selected original. Reply to its Reply-To or sender only. No reply all.',withOriginal),
    operation('forward','Review forwarding a Gmail message','复核并转发 Gmail 邮件',original+', mail.forward, mail.attachment',
      'Use this task’s verified draft and selected original. Review all recipients and original text. No attachments or Bcc.',withOriginal)
  ]
}

export function gmailWriteExamples() {
  const compose={to:'recipient@example.invalid',cc:'',subject:'Agenda',body:'The review starts at ten.'}
  const pin={id:'draft-handle',version:'draft-version'}
  const selected={...pin,sourceID:'message-handle',sourceVersion:'message-version'}
  const cases=[]
  for(const op of gmailWrites()) {
    const input=op.id==='draft'?compose:op.id==='send'?pin:selected
    const sample={connector,operation:op.id,input,caller:'agent'}
    const output=op.id==='draft'?{status:'verified',...pin}:{status:'accepted'}
    cases.push({...sample,expect:'accept',output},
      {...sample,expect:'accept',output:{status:'rateLimited',retryAfter:30}})
    if(op.id==='draft') cases.push({...sample,expect:'accept',input:{...compose,cc:'copy@example.invalid',subject:'复核',body:'请核对时间。'},output})
    const deny={...sample,expect:'deny'}
    for(const caller of ['view','widget','script','automation']) cases.push({...deny,caller})
    for(const key of Object.keys(input)) {
      const missing={...input}
      delete missing[key]
      cases.push({...deny,input:missing},{...deny,input:{...input,[key]:false}})
      if(key!=='cc') cases.push({...deny,input:{...input,[key]:''}})
    }
    for(const key of ['tool','model','scopes','endpoint','account','requestState','inputResponses','approved','bcc',
      'from','replyTo','replyAll','attachments','includeSignature',...(op.id==='draft'?['id','version']:['to','cc','subject','body']),
      ...(input.sourceID?[]:['sourceID','sourceVersion'])])
      cases.push({...deny,input:{...input,[key]:'override'}})
    for(const extra of [{status:'delivered'},{status:op.id==='draft'?'accepted':'verified'},{retryAfter:-1},{body:'private'},{access_token:'private'},
      {requestState:'private'},{inputResponses:[]},...(op.id==='draft'?[{id:''},{version:''}]:[{...pin}])])
      cases.push({...deny,output:{...output,...extra}})
  }
  return cases
}
