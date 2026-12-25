// Gmail REST is a manual client only. Never load history as a page source.
export function gmailControls(label) {
  const t=(key,en,zh)=>label('gmail.'+key,en,zh)
  const name=t('history','Check for changes','检查邮件变更')
  const fields={
    changed:t('changed','Messages changed','发生变更的邮件数'),
    unread:t('unread','Unread in Inbox','收件箱未读数'),
    rebuilt:t('rebuilt','New baseline','已建立新基准'),
    cursor:t('cursor','Next checkpoint','下次检查点')
  }
  return {
    state:{tracking:false,checkpoint:''},
    actions:[{id:'history',operation:'history',name,input:{cursor:'$state.checkpoint'}}],
    layout:[
      {type:'text',text:t('manual',
        'Check this mailbox manually. No background sync. If access is restricted, check Accounts. For rateLimited, wait the indicated number of seconds before a new search.',
        '仅手动检查此邮箱，不进行后台同步。访问受限时请检查「账户」设置。若显示 rateLimited，请按提示等待后再检索。')},
      {type:'toggle',id:'tracking',title:t('tracking','Mailbox changes','邮箱变更')},
      {type:'group',visibleWhen:'tracking',children:[
        {type:'text',text:t('start',
          'Start with a blank checkpoint. After each check, copy the next checkpoint into this field for the same account. Keep it separate from search page keys.',
          '首次检查请留空。检查后，将下次检查点复制到此处，仅用于本账户。请勿填入搜索页码。')},
        {type:'input',id:'checkpoint',title:t('checkpoint','Previous checkpoint','上次检查点')},
        {type:'button',action:'history',title:name},
        {type:'result',action:'history',title:name,fields:Object.keys(fields),
          columns:Object.fromEntries(Object.entries(fields).map(([key,label])=>[key,{label}]))},
        {type:'text',text:t('reload',
          'Refresh the message list after changes or a new baseline. The first check and expired history start a new baseline without counting earlier changes.',
          '有变更或建立新基准后，请刷新邮件列表。首次检查或历史过期时会新建基准，不统计之前的变更。')}
      ]}
    ]
  }
}
