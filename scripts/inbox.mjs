import {changes} from './mail.mjs'

export function controls(t,{gmail=false}={}) {
  const fields={
    marking:['Read status or star','已读状态或星标'],incoming:['Choose an attachment','选择附件'],
    attachmentPage:['PDF page (use 1 for other files)','PDF 页码（其他文件填 1）'],
    size:['Bytes','字节数'],digest:['SHA-256','SHA-256'],mediaType:['File type','文件类型'],
    name:['Name','名称'],role:['Role','用途'],kind:['Kind','类别'],
    account:['Account','账户'],subject:['Subject','主题'],sender:['Sender','发件人'],date:['Received','收信时间'],
    folder:['Folder or label','文件夹或标签'],unread:['Unread','未读'],starred:['Starred','星标'],
    attachments:['Attachments','附件数'],reason:['Details','说明'],retryAfter:['Retry after (seconds)','等待秒数'],
    next:['Next page key','下一页页码'],keyword:['Search email','搜索邮件'],
    after:['From (UTC, YYYY-MM-DD)','开始日期（UTC，YYYY-MM-DD）'],
    before:['Before (UTC, YYYY-MM-DD)','截止日期（不含当天，UTC，YYYY-MM-DD）'],
    cursor:['Page key','页码'],destination:['Destination folder or label','目标文件夹或标签'],
    updated:['Updated','更新时间'],stale:['Stale snapshot','快照已过期']
  }
  const verbs={
    folderrename:['Rename folder','重命名文件夹'],folderdelete:['Delete empty folder','删除空文件夹'],
    folders:['Folders and labels','文件夹与标签'],inbox:['Messages','邮件'],
    open:['Read message','阅读邮件'],thread:['Conversation','查看会话'],
    mark:['Apply mark','应用标记'],
    attachments:['List attachments','列出附件'],attachmentpreview:['Preview attachment','预览附件'],
    attachmentsave:['Review saving a copy','复核另存副本'],
    read:['Mark read','标为已读'],unread:['Mark unread','标为未读'],
    star:['Star','加星标'],unstar:['Remove star','取消星标'],archive:['Archive','归档'],
    restore:['Restore from Trash','从废纸篓恢复'],move:['Move message','移动邮件'],trash:['Move to Trash','移入废纸篓'],
    snapshot:['Saved count','已保存的未读数']
  }
  const field = id=>id==='status'?'@l10n:field.status':t('field.'+id,...fields[id])
  const labelVerbs={
    folderrename:['Rename label','重命名标签'],folderdelete:['Delete empty label','删除空标签'],
    move:['Label and archive','添加标签并归档']
  }
  const verb = id=>gmail && labelVerbs[id] ? t('gmail.'+id,...labelVerbs[id]) : t('operation.'+id,...verbs[id])
  const row = (...children)=>({type:'row',children})
  const button = action=>({type:'button',action,title:verb(action)})
  const named = (id,input={},operation=id)=>({id,name:verb(id),operation,input})
  function columns(fields) {
    const specs=fields.map(k=>{
      const value={label:field(k)}
      if (['folder','attachments','starred'].includes(k)) value.detail=true
      if (['date','updated'].includes(k)) Object.assign(value,{format:'dateTime',timeZone:'local'})
      return [k,value]
    })
    return {fields,columns:Object.fromEntries(specs)}
  }
  const editor = (id,type='input')=>({type,id,title:field(id)})
  const picker = id=>({...editor(id,'picker'),source:'folders',fields:['id','name']})
  const state={folder:'',sender:'',after:'',before:'',keyword:'',unread:false,cursor:''}
  const query=Object.fromEntries(Object.keys(state).map(k=>[k,'$state.'+k]))
  const dataSources=[named('folders'),named('inbox',query)]
  const target={id:'$row.id',version:'$row.version'}
  const markings=['read','unread','star','unstar']
  const individual=changes.filter(change=>!markings.includes(change))
  const part={...target,attachment:'$state.incoming'}
  const actions=[
    named('open',target), named('thread',target),
    named('attachments',target),named('attachmentpreview',{...part,page:'$state.attachmentPage'}),
    named('attachmentsave',{...part,resource:'attachments',directory:'$data.filelist.directory'}),
    named('mark',{...target,change:'$state.marking'},'change'),
    ...individual.map(change=>named(change,{...target,change,...(change==='move'?{destination:'$state.destination'}:{})},'change')),
    named('trash',target)
  ]
  const messageFields=['subject','account','sender','date','unread','starred','folder','attachments']
  const feedback = action=>({type:'result',action,title:verb(action),...columns(['status','reason','retryAfter'])})
  const received=[
    {type:'toggle',id:'received',title:t('received','Received attachments','收件附件')},
    {type:'group',visibleWhen:'received',children:[
      {type:'text',text:t('received.choose',
        'List attachments for this message and select one. Check the file name, size and checksum. List again if the selection expires.',
        '请列出这封邮件的附件，选择一件并核对文件名、大小和摘要。选择过期后请重新列出附件。')},
      button('attachments'),
      {type:'result',action:'attachments',itemsKey:'items',title:field('incoming'),...columns(['name','size','digest'])},
      {...editor('incoming'),required:true},
      {...editor('attachmentPage','number'),integer:true,required:true},
      button('attachmentpreview'),
      {type:'result',action:'attachmentpreview',title:verb('attachmentpreview'),...columns(['name','size','mediaType'])},
      {type:'text',text:t('received.save',
        'Grant list and create access to an output folder on the host for this account. Review the original file name and folder. Existing files stay unchanged.',
        '请在主机上为此账户授权列出文件和在输出文件夹中新建文件。复核原文件名和目标文件夹，已有文件不会被覆盖。')},
      ...(gmail?[{type:'text',text:t('gmail.attachment',
        'For manual use only. Keep Gmail attachments out of Chat, models and other components.',
        '仅限人工操作。请勿将 Gmail 附件用于对话、模型或其他组件。')}]:[]),
      button('attachmentsave'),
      {type:'text',text:t('received.receipt',
        'Only ok confirms a saved copy. For any other result, check the folder and receipt before taking further action.',
        '仅 ok 表示已保存副本。出现其他结果时，请先核对目标文件夹和回执，切勿直接重试。')}
    ]}
  ]
  const layout=[
    editor('keyword','search'),
    {type:'toggle',id:'filters',title:t('filters','Filters, pages and status','筛选、翻页和状态')},
    {type:'group',visibleWhen:'filters',children:[
      row(picker('folder'),{...editor('unread','toggle'),title:t('only','Unread only','仅未读')}),
      editor('sender'),row(editor('after'),editor('before')),
      {type:'text',text:t('page.hint','Leave folder empty for Inbox. Copy the next page key below to continue. Clear it after changing filters, then search.',
        '文件夹留空时查收件箱。继续查看请复制下方页码，更改筛选后清空页码，再点搜索。')},
      row({type:'text',text:field('next')},{type:'text',source:'inbox',fields:['next']}),
      editor('cursor','search'),
      ...['status','reason','retryAfter'].map(key=>row(
        {type:'text',text:field(key)}, {type:'text',source:'inbox',fields:[key]}))
    ]},
    {type:'list',source:'inbox',title:verb('inbox'),...columns(messageFields),children:[
      row(button('open'),button('thread')),
      feedback('open'),
      {type:'result',action:'thread',itemsKey:'items',title:verb('thread'),...columns(messageFields)},
      ...received,
      {type:'toggle',id:'organize',title:t('organize','Organize this message','整理这封邮件')},
      {type:'group',visibleWhen:'organize',children:[
        {type:'text',text:t('scope','Only “{subject}” in {account} will change. Check the account and selected version before approving.',
          '仅变更 {account} 中的「{subject}」。批准前请核对账户和所选版本。'),arguments:{subject:'$row.subject',account:'$row.account'}},
        row({...editor('marking','picker'),options:markings,optionLabels:markings.map(verb),required:true},button('mark')),
        ...(gmail?[{type:'text',text:t('gmail.archive',
          'Archive removes Inbox only. Label and archive also adds one custom label. Other labels stay on the message.',
          '归档只移除收件箱标签。添加标签并归档会同时添加一个自定义标签。其他标签保留。')}]:[]),
        row(button('archive'),button('restore')),
        row({...picker('destination'),required:true},button('move')),
        {type:'text',text:t('retention','Messages in Trash may expire under your provider’s rules. Restore them before expiry.',
          '服务商可能定期清空废纸篓，请在到期前恢复需要的邮件。')},
        button('trash')
      ]}
    ]},
    {type:'result',action:'attachmentsave',title:t('received.saved','Save receipt','另存回执'),itemsKey:'items',...columns(['name','status','digest'])},
    ...['mark',...individual,'trash'].map(feedback)
  ]
  const maintenance = {
    actions:[named('folderrename',{...target,name:'$state.newname'}),named('folderdelete',target)],
    state:{maintenance:false,newname:''},
    layout:[
      {type:'toggle',id:'maintenance',title:gmail?t('gmail.manage','Manage labels','管理标签'):t('manage','Manage folders','管理文件夹')},
      {type:'group',visibleWhen:'maintenance',children:[
        {type:'text',text:gmail?t('gmail.scope','Only custom labels without children can change. Each change requires its own permission and confirmation.',
          '只能变更没有子标签的自定义标签。每项变更都须单独授权并确认。'):t('folder.scope','Built-in folders are protected. Each change needs its own permission and confirmation.',
          '内置文件夹受保护。请分别授权并确认每项变更。')},
        {type:'list',source:'folders',title:verb('folders'),...columns(gmail?['name','role']:['name','kind','role','unread']),children:[
          {type:'text',text:gmail?t('gmail.name','Rename “{name}” across this account. Use a unique name without a slash, up to 128 bytes.',
            '在整个账户中重命名「{name}」。新名称不能重复或含斜杠，最多 128 字节。'):t('folder.name','Rename “{name}” for all clients of this account.','更名会在此账户的所有客户端生效。所选文件夹为「{name}」。'),arguments:{name:'$row.name'}},
          {type:'input',id:'newname',title:t('newname','New name','新名称'),required:true},
          button('folderrename'),
          {type:'text',text:gmail?t('gmail.empty','Delete “{name}” from Gmail only if it has no messages, threads or child labels.',
            '只有「{name}」下没有邮件、会话或子标签时，才能从 Gmail 删除该标签。'):t('folder.empty','Deleting “{name}” removes this folder from the service. It must contain no messages or subfolders.',
            '删除会从原服务移除「{name}」。文件夹内不得有邮件或子文件夹。'),arguments:{name:'$row.name'}},
          button('folderdelete')
        ]},
        feedback('folderrename'),feedback('folderdelete')
      ]}
    ]
  }
  const hints={
    important:['Starred or flagged messages.','已加星标或跟进旗标的邮件。'],
    pending:['Starred or flagged and unread. Sent mail is not checked.','已加星标或跟进旗标且未读的邮件。未核对已发送邮件。'],
    today:['Received on the refresh date in the schedule’s time zone. Check the date after midnight.',
      '按刷新计划的时区统计刷新当天收到的邮件。跨日后请核对更新时间。']
  }
  function widget(source,title) {
    const unread=source==='snapshot'
    const name=unread?verb(source):title
    return {
      emptyState:t('counts.empty','No saved count yet. Check the account’s refresh schedule.','暂无快照，请检查此账户的刷新计划。'),
      errorState:t('counts.error','Check access to this count and the account’s refresh schedule.','请检查此项统计的授权和账户的刷新计划。'),
      dataSources:[{id:source,name,operation:source,input:{}}],
      layout:[
        {type:'binding',title:'@l10n:binding'},
        {type:'stat',title:unread?field('unread'):title,source,fields:[unread?'unread':'count']},
        ...['updated','stale','status','reason'].map(k=>row({type:'text',text:field(k)},{type:'text',source,...columns([k])})),
        ...(unread?[]:[
          {type:'text',text:t('counts.'+source,...hints[source])},
          {type:'text',text:t('counts.scope',
            'First 50 inbox messages at most. A partial count may miss matches.',
            '仅统计收件箱首批最多 50 封邮件。状态为 partial 时可能有遗漏。')}
        ])
      ]
    }
  }
  return {layout,actions,dataSources,maintenance,widget,
    state:{...state,filters:false,organize:false,marking:'',destination:'',received:false,incoming:'',attachmentPage:1}}
}
