// Descriptions also appear before a binding exists. Only the trusted host
// knows whether sign-in is available and which grants a profile can offer.
export const guidance={
  fastmail:[
    'Sign in to the primary Fastmail mailbox. Aliases share its inbox. Grant sending separately and select a verified From address.',
    '请登录 Fastmail 主邮箱。别名共用同一收件箱。发送须单独授权，并选择已验证的发件地址。'
  ],
  outlook:[
    'Start with headers. Grant access to message bodies, drafts and sending as needed. If your organization blocks sign-in, contact its administrator.',
    '建议先授权读取邮件标题，再按需授权正文、草稿和发送。若组织限制登录，请联系管理员。'
  ],
  gmail:[
    'Manual use only. Keep results and checkpoints out of Chat. Gmail Chat needs a separate sign-in, a local model and a new search in a private task.',
    '仅供人工操作。请勿将结果或检查点用于对话。Gmail 对话需单独登录，并使用本地模型在私密任务中重新检索。'
  ],
  gmailagent:[
    'Sign in separately for one private task with a local model. Review each draft and send separately. Cloud models and manual Gmail data are unavailable.',
    '请单独登录，使用本地模型处理单次私密任务。保存草稿和发送须分别复核。不支持云端模型或人工 Gmail 数据。'
  ],
  icloud:[
    'Receive via IMAP with TLS. Enable two-factor authentication and use a dedicated app-specific password. Connect iCloud SMTP separately to send.',
    '通过 IMAP 加密收信。开启双重认证，并为此连接生成单独的 App 专用密码。发信请另行连接 iCloud SMTP。'
  ],
  icloudsmtp:[
    'Send via SMTP with STARTTLS. Use the full iCloud address and a separate app-specific password. Grant staging and sending for this account.',
    '通过 SMTP 和 STARTTLS 发信。请填写完整的 iCloud 邮箱地址，使用单独的 App 专用密码，并授权暂存和发送。'
  ],
  imap:[
    'Use your provider’s IMAP server over TLS with a dedicated app password. Connect SMTP separately to send. Choose a provider preset when available.',
    '请用服务商指定的 IMAP 服务器和单独的应用专用密码，通过 TLS 收信。发信需另连 SMTP。服务商有专用入口时请使用该入口。'
  ],
  smtp:[
    'Use SMTP over TLS or mandatory STARTTLS with the full sender address and a separate app password. Review staging and sending independently.',
    '请用完整发件地址和单独的应用专用密码，通过 TLS 或强制 STARTTLS 连接 SMTP，分别复核暂存和发信。'
  ]
}
