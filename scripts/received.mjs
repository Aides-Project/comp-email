// Host-issued references to incoming parts are separate from draft upload references.
const text=(maxLength,minLength=1)=>({type:'string',minLength,maxLength})
const object=(properties,required=Object.keys(properties))=>({type:'object',properties,required,additionalProperties:false})
const choice=(...values)=>({type:'string',enum:values})
const hash=text(64,64)
const message={id:text(4096),version:text(4096)}
const selected={...message,attachment:text(8192)}
const metadata={name:text(255),size:{type:'integer',minimum:0}}

export function receivedOperations(provider) {
  function operation(id,name,alias,description,input,output,action='read') {
    return {
      id,name,aliases:[alias],description:'mail.attachment · '+description,input,output,
      connection:provider,...(action==='create'?{resources:['attachments']}:{}),
      effects:[action,'outbound'],availability:['view'],
      execution:{adapter:'host',version:1,capability:'service',action,profile:{id:provider}}
    }
  }
  return [
    operation('attachments','List received attachments','列出收件附件',
      'Check one selected message version. Keep these temporary references in this view.',
      object(message),object({status:choice('ok','empty'),items:{type:'array',maxItems:100,
        items:object({attachment:selected.attachment,...metadata,digest:hash})}})),
    operation('attachmentpreview','Preview received attachment','预览收件附件',
      'Preview a verified part without transferring the original or saving a file.',
      object({...selected,page:{type:'integer',minimum:1}},Object.keys(selected)),
      object({...metadata,kind:choice('staged'),mediaType:text(512),preview:{type:'object',additionalProperties:true}})),
    operation('attachmentsave','Review saving a copy','复核另存副本',
      'Review the original file name and independently authorized output folder. Never replace a file or retry automatically.',
      object({...selected,resource:choice('attachments'),directory:hash}),
      object({receipt:text(128),items:{type:'array',minItems:1,maxItems:1,items:object({
        index:{type:'integer',minimum:0,maximum:0},name:metadata.name,status:text(64),digest:hash
      },['index','name','status'])}}),'create')
  ]
}

export function receivedExamples(connector) {
  const source={id:'selected',version:'v1'}
  const part={...source,attachment:'temporary'}
  const metadata={name:'Plan.pdf',size:42}
  const item={attachment:part.attachment,...metadata,digest:'a'.repeat(64)}
  const directory='b'.repeat(64)
  const save={...part,resource:'attachments',directory}
  const saved={index:0,name:item.name,status:'ok',digest:item.digest}
  const receipt={receipt:'synthetic',items:[saved]}
  const examples={
    attachments:[source,{status:'ok',items:[item]}],
    attachmentpreview:[part,{...metadata,kind:'staged',mediaType:'application/pdf',preview:{}}],
    attachmentsave:[save,receipt]
  }
  const cases=[]
  for(const [operation,[input,output]] of Object.entries(examples)) {
    const sample={connector,operation,caller:'view',input}
    const reject=(delta)=>cases.push({...sample,...delta,expect:'deny'})
    const accept=(delta)=>cases.push({...sample,output,...delta,expect:'accept'})
    accept()
    for(const caller of ['agent','script','widget','automation']) reject({caller})
    for(const key of Object.keys(input)) {
      const partial={...input}
      delete partial[key]
      reject({input:partial})
      reject({input:{...input,[key]:''}})
    }
    for(const extra of [{account:'another'},{endpoint:'https://example.invalid'},{path:'/tmp'},{transfer:true},{name:'other'}])
      reject({input:{...input,...extra}})
    reject({output:{...output,handle:directory}})
    if(operation==='attachments') {
      accept({output:{status:'empty',items:[]}})
      for(const extra of [{size:-1},{attachment:''},{digest:'short'},{url:'https://example.invalid'}])
        reject({output:{...output,items:[{...item,...extra}]}})
    } else if(operation==='attachmentpreview') {
      accept({input:{...part,page:2}})
      for(const page of [0,-1,'1',1.5]) reject({input:{...part,page}})
      for(const extra of [{preview:'bytes'},{kind:'external'}]) reject({output:{...output,...extra}})
    } else {
      for(const extra of [{resource:'another'},{directory:'short'},{overwrite:true},{retry:true},{page:1}])
        reject({input:{...save,...extra}})
      for(const status of ['pending','unknown'])
        accept({output:{...receipt,items:[{index:0,name:item.name,status}]}})
      for(const items of [[],[saved,saved],[{...saved,index:1}],[{...saved,digest:'short'}]])
        reject({output:{...receipt,items}})
    }
  }
  return cases
}
