import {changes} from './mail.mjs'

export function controls(t,{gmail=false}={}) {
  const fields={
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
  const actions=[
    named('open',target), named('thread',target),
    ...changes.map(change=>named(change,{...target,change,...(change==='move'?{destination:'$state.destination'}:{})},'change')),
    named('trash',target)
  ]
  const messageFields=['subject','account','sender','date','unread','starred','folder','attachments']
  const feedback = action=>({type:'result',action,title:verb(action),...columns(['status','reason','retryAfter'])})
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
      {type:'toggle',id:'organize',title:t('organize','Organize this message','整理这封邮件')},
      {type:'group',visibleWhen:'organize',children:[
        {type:'text',text:t('scope','Only “{subject}” in {account} will change. Check the account and selected version before approving.',
          '仅变更 {account} 中的「{subject}」。批准前请核对账户和所选版本。'),arguments:{subject:'$row.subject',account:'$row.account'}},
        row(button('read'),button('unread'),button('star'),button('unstar')),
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
    ...[...changes,'trash'].map(feedback)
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
  return {layout,actions,dataSources,maintenance,state:{...state,filters:false,organize:false,destination:''},
    widget:{dataSources:[named('snapshot')],layout:[
      {type:'binding',title:'@l10n:binding'},
      {type:'stat',title:field('unread'),source:'snapshot',fields:['unread']},
      ...['updated','stale','status','reason'].map(k=>row({type:'text',text:field(k)},{type:'text',source:'snapshot',...columns([k])}))
    ]}}
}
