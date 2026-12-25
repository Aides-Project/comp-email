import {editorFields, imapWriters, smtpWriters} from './composition.mjs'

// Keep v4 inbox declarations intact for accounts without a trusted writer.
export function addWriter(page,translate,provider) {
  const t=(key,en,zh)=>translate('writer.'+key,en,zh)
  const caption={
    from:['From','发件人'],to:['To','收件人'],cc:['Cc','抄送'],bcc:['Bcc','密送'],replyTo:['Reply-To','回复地址'],
    subject:['Subject','主题'],body:['Message','正文'],identity:['Sending identity','发件身份'],
    name:['File','文件名'],size:['Bytes','字节数'],digest:['SHA-256','SHA-256'],
    attachments:['Attachment references','附件引用'],modified:['Last saved','最近保存'],
    status:['Status','状态'],operation:['Submission ID','发送操作编号'],filed:['Filed in Sent','已存入已发送文件夹'],
    recipients:['Recipient codes (To, Cc, Bcc)','逐人响应码（收件人、抄送、密送）'],code:['Final SMTP code','SMTP 最终响应码'],
    writing:['Compose','写信'],sending:['Choose a sending identity','选择发件身份'],suggestions:['Identity suggestions','身份建议'],
    files:['Attachments','附件'],saved:['Local drafts','本地草稿'],receipts:['Submission history','发送记录']
  }
  const titles={
    identities:['Sending identities','发件身份列表'],reply:['Reply','回复'],replyall:['Reply all','全部回复'],
    forward:['Forward','转发'],reopen:['Edit remote draft','编辑远端草稿'],
    localdrafts:['Local drafts','本地草稿'],localopen:['Edit local draft','编辑本地草稿'],
    localdraft:['Save on this host','保存到工作区主机'],draft:['Save new remote draft','另存为远端草稿'],
    filelist:['Files granted on the host','主机上已授权的文件'],fileinspect:['Verify file','核验文件'],
    attach:['Review upload','复核上传'],send:['Review and send','复核并发送'],reconcile:['Check submission','核对发送结果']
  }
  const field=id=>t('field.'+id,...caption[id])
  const gmail=provider==='gmail'
  const imap=imapWriters.has(provider)
  const smtp=smtpWriters.has(provider)
  const staged=imap||smtp||provider==='outlook'||gmail
  const label=id=>smtp && id==='draft'
    ? t('smtp.stage','Review and stage on this host only','核对并暂存发件稿（仅工作区主机）')
    : staged && id==='attach'
    ? t((imap?'imap':smtp?'smtp':provider)+'.attach','Review file','复核文件') : t('action.'+id,...titles[id])
  const action=(id,input={},operation=id)=>({id,operation,input,name:label(id)})
  const button=action=>({type:'button',action,title:label(action)})
  const input=(id,type='input')=>({type,id,title:field(id)})
  const toggle=id=>input(id,'toggle')
  const group=(visibleWhen,...children)=>({type:'group',visibleWhen,children})
  const row=(...children)=>({type:'row',children})
  const hint=(key,en,zh,args)=>({type:'text',text:t(key,en,zh),...(args?{arguments:args}:{})})
  const columns=fields=>({fields,columns:Object.fromEntries(fields.map(k=>[k,{label:field(k),
    ...(k==='modified'?{format:'dateTime',timeZone:'local'}:{})}]))})
  const list=(source,fields,children=[])=>({type:'list',source,title:label(source),...columns(fields),children})
  const result=(action,...fields)=>({type:'result',action,title:label(action),...columns(fields)})
  const target={id:'$row.id',version:'$row.version'}
  const modes={reply:'reply',replyall:'replyAll',forward:'forward'}
  const body=Object.fromEntries(editorFields.map(k=>[k,'$state.'+k]))
  const files={resource:'attachments'}
  const replies=smtp?[]:Object.keys(modes)
  page.dataSources.push(action('localdrafts'),...imap?[]:[action('identities')],action('filelist',files))
  page.actions.push(
    ...replies.map(id=>action(id,{...target,mode:modes[id],from:'$state.from'},'compose')),
    ...smtp?[]:[action('reopen',target)],
    action('localopen',{local:'$row.local',revision:'$row.revision'}),
    action('localdraft',{...body,local:'$state.local',revision:'$state.revision'}),
    action('fileinspect',{...files,handle:'$row.handle'}),
    action('attach',{...files,handle:'$result.handle',name:'$result.name',digest:'$result.digest'}),
    action('draft',body),
    ...imap?[]:[action('send',{id:'$result.id',version:'$result.version',identity:'$state.identity',...body}),
    action('reconcile',{operation:'$state.operation'})]
  )
  const editor={
    form:'letter',fields:editorFields,fill:smtp?['localopen']:[...replies,'reopen','localopen'],
    version:{action:'localdraft',open:'localopen',fields:['local','revision']},
    ...imap?{}:{select:{id:'identity',source:'identities',key:'identity',field:'from',target:'from'}},
    append:{action:'attach',field:'attachment',target:'attachments',label:'name',labels:'attachmentNames'},
    reset:imap?['attachmentNames']:['identity','attachmentNames'],show:'writing'
  }
  page.navigation={editor}
  for (const key of [...editorFields,...editor.version.fields,...editor.reset,...imap?[]:['operation']]) page.state[key]=''
  const switches=imap?['writing','files','saved']:smtp?['writing','files','saved','receipts']
    :['writing','sending','files','suggestions','saved','receipts']
  for (const key of switches) page.state[key]=false

  const message=page.layout.find(n=>n.type==='list'&&n.source==='inbox')
  if(!smtp) message.children.splice(1,0,
    hint('response','Enter your address in Compose first. Replies and forwards omit original attachments and Bcc.',
      '请先在「写信」中填写发件人地址。回复和转发都不会带入原件附件和密送地址。'),
    row(...replies.map(button)),button('reopen'))
  const attachments=group('files',
    smtp ? hint('smtp.grant',
      'Select files under this SMTP binding and grant list and read access. Review up to five files totaling 8 MiB or less. Files leave the host only when you send.',
      '请在此 SMTP 绑定下重新选择文件，授权列出和读取。最多五件，合计不超过 8 MiB。逐件复核后，仅发送时才会传出附件。')
    : imap ? hint('imap.grant',
      'Grant list and read access on the host. Review up to five files totaling 8 MiB or less. Saving a remote draft uploads these files to this IMAP account only.',
      '请在工作区主机授权列出和读取文件，逐件复核，最多五件，合计不超过 8 MiB。保存远端草稿时才会向此 IMAP 账户上传附件。')
    : gmail ? hint('gmail.grant',
      'Grant list and read access on this host. Review each file. Saving a remote draft uploads the files to Gmail. Choose up to five files totaling 2 MiB or less.',
      '请授权列出和读取主机上选定的文件，逐个复核。保存远端草稿时才会向 Gmail 上传附件。最多五件，合计不超过 2 MiB。')
    : staged ? hint('outlook.grant',
      'Grant list and read access to the selected files on this host. Review each file here. Saving a remote draft uploads the files to Outlook. Choose up to five files totaling 2 MiB or less.',
      '请授权列出和读取主机上选定的文件，逐个复核。保存远端草稿时才会向 Outlook 上传附件。最多五件，合计不超过 2 MiB。')
    : hint('grant','Choose a file or a small folder on the host and grant list and read access. Review each upload to the account separately. Up to five files, 8 MiB each.',
      '在工作区主机上选择文件或小文件夹，授权列出和读取文件。每次向账户上传前请单独复核，最多五件，每件不超过 8 MiB。'),
    list('filelist',['name','size'],[
      button('fileinspect'),result('fileinspect','name','size','digest'),button('attach')
    ]),
    result('attach','status','name','digest'),
    hint('selected','Added here: {names}','本次已添加：{names}',{names:'$state.attachmentNames'}),
    hint('remove','To remove files, delete their references below. Clear all to start over. Check the final names and checksums before approving.',
      '删除下方对应引用即可移除附件。清空后可重新选择。批准前请核对最终文件名和摘要。'),
    input('attachments','multiline'))
  const suggestions=group('suggestions',
    hint('defaults','Suggested Reply-To and Bcc addresses are never added automatically. Enter only those you want to use.',
      '下列回复地址和密送建议不会自动添加。如需使用，请自行填写。'),
    list('identities',['from','replyTo','bcc']))
  const outcome=action=>result(action,'status','operation','filed',...smtp?['recipients','code']:[])
  const statuses=()=>smtp ? hint('smtp.statuses',
    'Read recipient codes in To, Cc, Bcc order. 250 or 251 allows submission for that address, 4xx or 5xx means refusal and 0 means no reply. Only a final 250 confirms acceptance after DATA. Delivery is unconfirmed. SMTP saves no Sent copy. Never resend an unknown submission.',
    '响应码按收件人、抄送、密送顺序排列。250 或 251 允许提交该地址，4xx 或 5xx 表示拒绝，0 表示未取得响应。仅 DATA 结束后的 250 确认受理，不能证明已送达。SMTP 不保存已发送副本。结果未知时切勿重发。')
    : gmail ? hint('gmail.statuses',
    'Accepted confirms submission. Verified also confirms the Sent copy and requires list access. Neither confirms delivery. Check unknown submissions by ID. Never resend them.',
    'accepted 表示服务已受理。verified 还核实了已发送副本，需授权读取列表。两者均不代表已送达。结果未知时请按发送操作编号核对，切勿重发。')
    : hint('statuses',
    'Accepted means the service accepted a submission. Verified also confirms the Sent copy. Neither confirms delivery. For unknown results, reopen this page and check the submission. Never resend an uncertain submission.',
    'accepted 表示服务已受理，verified 表示同时核实了已发送副本。两者均不代表收件人已收到。结果未知时重新打开本页并核对发送记录，请勿重发。')
  const identity={...input('identity','picker'),source:'identities',fields:['identity','from'],required:true}
  const letter={type:'form',id:editor.form,visibleWhen:editor.show,children:[
    hint('original','Original message (replies and forwards): {title}','原邮件（回复或转发时）：{title}',{title:'$state.sourceTitle'}),
    ...smtp?[identity]:[],
    ...imap||smtp?[]:[toggle('sending'),group('sending',identity,toggle('suggestions'),suggestions)],
    input('from'),
    smtp ? hint('smtp.addresses',
      'Choose the full SMTP sign-in address. Separate addresses with commas. For a reply or forward, check the original above. If it has expired, select it again in IMAP. Add files here separately.',
      '请选择登录此 SMTP 账户的完整邮箱地址，多个地址用英文逗号分隔。回复或转发前请核对上方原邮件。引用过期时，回到 IMAP 重新选择原邮件。请在此单独添加附件。')
    : imap ? hint('imap.addresses',
      'Enter your full address. Separate addresses with commas. To send a reply or forward, continue to a sending account in this Area with the same sign-in address. Choose files again in SMTP.',
      '请填写完整邮箱地址，多个地址用英文逗号分隔。发送回复或转发邮件时，点「继续到发件账户」，选择本领域中登录邮箱一致的 SMTP 账户。附件需重新选择。')
    : gmail ? hint('gmail.addresses',
      'Use your verified primary Gmail address. Separate addresses with commas. Submission requires both draft and send access.',
      '请使用此账户已验证的主邮箱地址。多个地址用英文逗号分隔。提交发送须同时授权草稿和发信。')
    : provider==='fastmail' ? hint('fastmail.addresses',
      'Separate addresses with commas. Select a sending identity that matches From exactly. If an alias changes, recheck the address and save a new draft.',
      '多个地址用英文逗号分隔。请选择与发件地址完全一致的发件身份。若别名有变，请重新核对地址并另存草稿。')
    : hint('outlook.addresses','Separate addresses with commas. To send, select the mailbox identity and grant both draft and send access.',
      '多个地址用英文逗号分隔。发信请选择当前邮箱的发件身份，授权草稿和发送。'),
    input('to'),input('cc'),input('bcc'),input('replyTo'),input('subject'),input('body','multiline'),
    toggle('files'),attachments,
    smtp ? hint('smtp.save',
      'Save a local draft to resume later. Staging checks this exact version on the workspace host. Neither action uploads a draft or sends mail.',
      '本地草稿可供稍后编辑。暂存会在工作区主机核对此版本。两个操作都不会上传草稿或发信。')
    : hint('save','Local drafts stay on the workspace host. Remote saves create a new copy. Nothing is sent when you save.',
      '本地草稿只保存在工作区主机。远端保存会新建副本。两种存稿操作都不会发信。'),
    row(button('localdraft'),button('draft')),
    result('localdraft','status'),result('draft','status','subject','from'),
    ...imap?[]:[smtp ? hint('smtp.review',
      'Stage again after any edit. Sending requires separate approval and both draft and send access. Check the original, From, Reply-To, all recipients including Bcc, subject, text and attachments.',
      '更改后须重新暂存。发送需同时授权草稿与发信，并单独审批。请核对原邮件、发件人、回复地址、收件人、抄送、密送、主题、正文和附件。')
    : hint('review','Choose your sending identity before saving a remote draft. After any change, save again. Check the account, original, sender, Reply-To, all recipients, subject, body and files before sending.',
      '先选择发件身份，再存为远端草稿。更改后须重新存稿。发送前核对账户、原邮件、发件人、回复地址、所有收件人（含抄送和密送）、主题、正文和附件。'),
    button('send'),outcome('send'),statuses()]
  ]}
  page.layout.splice(1,0,
    row(toggle('writing'),toggle('saved'),...imap?[]:[toggle('receipts')]),
    group('saved',
      smtp ? hint('smtp.locations',
        'Only local drafts saved with this SMTP binding appear here. Choose the identity and stage again before sending.',
        '这里只列出当前 SMTP 绑定下保存的本地草稿。重开后请选择发件身份并重新暂存，再复核发送。')
      : imap ? hint('imap.locations',
        'These drafts stay on the host. To edit an unchanged draft saved with this binding, search the IMAP Drafts folder and choose Edit remote draft. Check that folder after an interruption. Do not repeat an uncertain save.',
        '这里仅列出主机上的草稿。要重开当前绑定保存且未被改动的远端草稿，请搜索 IMAP 草稿文件夹并选择「编辑远端草稿」。中断后先核对该文件夹，结果未知时切勿重复存稿。')
      : gmail ? hint('gmail.locations',
        'These drafts stay on this host. To reopen a remote draft, select Drafts in Filters and choose Edit remote draft. Only drafts created through this binding are supported.',
        '这里是工作区主机上的草稿。要重开远端草稿，请筛选草稿标签，选择「编辑远端草稿」。仅支持通过当前绑定创建的草稿。')
      : hint('locations','These drafts stay on the host. For remote drafts, select the provider’s Drafts folder in Filters, search and choose Edit remote draft on the message.',
        '这里是工作区主机上的草稿。远端草稿请在筛选中选择服务商的草稿文件夹，搜索后展开邮件，点「编辑远端草稿」。'),
      list('localdrafts',['subject','modified'],[button('localopen')])),
    ...imap?[]:[group('receipts',
      hint('lookup','Leave the ID blank for the latest submission in this binding. Rejected means the service declined it. Empty means no record. This check never sends.',
        '编号留空时核对当前绑定最近一次提交。rejected 表示拒绝，empty 表示没有记录。核对操作不会发信。'),
      input('operation'),button('reconcile'),outcome('reconcile'),statuses())],
    letter)
  return page
}
