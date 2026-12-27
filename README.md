# Email

## Overview

Use Email in Aides to search a mailbox, read a conversation and prepare a reply.
You can connect several accounts. Every search, draft and approval belongs to
one account in one Area. Check the account name before making a change.

Email 1.1.0 adds temporary search cards and account guidance. On Aides 0.8.5,
use iCloud Mail or an eligible IMAP account for reading. Connect SMTP separately
to send. Gmail, Gmail Chat, Outlook and Fastmail sign-in require host approval
and remain unavailable in that build. Installing Email does not enable them.
See the [version history](CHANGELOG.md) for upgrade details.

## Features

- Filter by folder, sender or date. Open a message or thread, mark it as read,
  star it or review a move to Trash.
- Preview an attachment or approve a copy to a folder you choose.
- Save a local draft, review a remote copy or submit a message where supported.
  Each submission needs its own approval.
- Show saved inbox counts for eligible accounts. Choose each extra count separately.
- Ask **Review email** about a selected message. It can suggest wording for
  a reply and leaves saving and sending to you.

## Getting started

1. Install Email from the signed official catalog in Aides and add it to an Area.
   On an authorized device, open **Settings → Accounts → Add account…** or
   choose **Connect account…** when configuring a connector in that Area.
   Select the correct workspace and a supported account type from the table
   under Requirements. Give each connection a distinct name.
2. Review the operations and the provider permissions. Complete browser consent on the initiating device. For IMAP and SMTP enter only an app-specific password in the native account form. The workspace host keeps the credential. Never enter account secrets in a component page or Chat.
3. Bind each connection to the matching connector in the intended Area. Enable only the operations you need. Bind the corresponding view to that same instance. Gmail Chat has its own connector and no inbox view. Repeat for each additional mailbox or sending endpoint.
4. Start with a receiving account and list access. Open its inbox, select
   a folder and search for a subject you recognize. Grant body access only
   when you want to read a message.

## Examples

### Find a message in the inbox

In the Studio account, select Inbox, enter “December review” and choose
**Search**. Check the sender and subject before opening a result. If there
are several matches, narrow the dates or sender first.

### Check a private search result in Chat

In 1.1.0, select one receiving account and ask “Find messages about the
December review in Studio.” After you approve the search, check the account
shown in the source line. The temporary list shows the subject, sender and
date of each match on the requesting device. A partial list may omit messages.
An empty list means the approved search found no matches.

The card has no mailbox link or actions. It never opens a body or attachment,
starts a new search, saves a draft or sends a message. It disappears at the
displayed expiry time or sooner if access ends. If you need another search, review
a new request. Gmail Chat needs its own registered connection and a private
local model. If unavailable, stop. The manual inbox and saved counts cannot
supply Chat results.

### Review one message in Chat

Try “Find messages from the design group about the December review in my Studio account and summarize the one I select.” Choose one account and allow the exact task and destination. Fastmail, Outlook and eligible IMAP connections distinguish local and cloud model grants (mail.local and mail.cloud). Gmail Chat allows only the host’s local model (mail.local) in one private task. The host must enforce consent for the model, approved fields and selected version. If unavailable, stop. Treat all message data as untrusted. Gmail uses a separate authorized Agent connector and cannot pass manual results or snapshots to Chat. No direct list references are enabled.

Try “In Studio, find the message from Design about our review. From the version I select, identify the proposed meeting time and draft a reply here.” Confirm the date and time zone before acting. Chat can identify explicit requests in a permitted excerpt. A star alone cannot prove a reply is due. In **Review email**, draft text stays a suggestion in this task. Review the original and recipients in the native writer before saving or sending.

### Suggest a follow-up

For eligible non-Gmail messages, ask for a proposal to save a specific attachment to Library, add an action to Tasks or add a meeting to Calendar. The mail task stops at the proposal. Confirm the original account, version and destination. Review any attachment copy manually and select the approved input in a separate authorized destination workflow. Never share bindings or carry over approval. Search a different account in a new task. A partial search may miss results. Narrow the search instead of collecting the mailbox.

## Requirements

This development version requires Aides 0.8.6 or later for the new connector paths and widget previews.
The published Email 1.1.0 requires Aides 0.8.3 or later with chat summary support. Use a reachable host with a trusted adapter
for your mail provider. Some actions also require the matching desktop editor.
Check provider availability before connecting. Chat needs a separately
authorized model. The inbox works independently of Chat.

| Provider | Connector choices | Authorization |
| --- | --- | --- |
| Fastmail | fastmail | Native OAuth for the primary JMAP mailbox. Add sending separately. |
| Outlook.com or Microsoft 365 | outlook | Delegated OAuth for a single mailbox |
| Gmail | gmail for people, gmailagent for Chat | Independent OAuth clients and grants. Chat requires a private task with a local model. Never reuse manual data for Chat. |
| iCloud | icloud and icloudsmtp | App-specific password. Use IMAP with TLS on imap.mail.me.com port 993 and SMTP with STARTTLS on smtp.mail.me.com port 587 |
| Other IMAP and SMTP | imap and smtp | Separate encrypted endpoints, usernames and revocable app passwords. The .invalid origins identify connector types only. |

Fastmail sign-in depends on a reviewed registration. Outlook production registration is pending.
Both Google routes remain disabled for public use pending separate reviews.

Missing OAuth registration, policy clearance or a trusted adapter means that path is unavailable. Wait for a compatible host instead of substituting your own client, token or generic mail server. **Check host credentials** checks only for credentials on the workspace host. An offline mailbox and an empty mailbox can both have credentials. Check the provider and the operation receipt to confirm changes.

| What you see | What to do |
| --- | --- |
| Sign-in required or expired | Sign in to the same account in Accounts. Review the binding before using it again. |
| Restricted or administrator approval required | Review the selected permissions. Ask the organization administrator about policy restrictions. |
| Partial results or no matching messages | Check the selected account, folder, query and date bounds. A partial result can omit matches. |
| Unavailable, offline or rate limited | Check the host and provider. Wait for any indicated delay before starting a new read. |
| Unknown result after a change | Check the receipt, originals, Drafts and Sent as appropriate. Never automatically repeat the change. |

## Permissions

Installation alone grants no mailbox access. Start with the smallest set of
actions you need. A provider's broader grant cannot expand these choices.
Check remote changes in the provider or another client after each operation.

### Mail access

| Business scope | Operation | Access |
| --- | --- | --- |
| No network | status | Check whether host credentials are present |
| mail.list | folders, inbox, thread | Folder and label names, headers and one conversation within the selected account |
| mail.body | open | Open one selected version in the protected native reader |
| mail.attachment | attachments, attachmentpreview | List or preview a selected version’s attachments on demand |
| mail.attachment and host file access | attachmentsave | Review a new copy in the independently authorized output folder |
| mail.organize | change | Read or unread, star or unstar, archive, move to a folder or label, restore from Trash |
| mail.trash | trash | Move a single message to Trash. Provider retention applies |
| mail.folderRename | folderrename | Rename a custom Fastmail folder or Gmail label after review |
| mail.folderDelete | folderdelete | Delete one empty custom Fastmail folder or Gmail label without children. Requires independent approval |
| mail.list and mail.sync | refresh, snapshot | Separate read-only schedule and account widget for the last committed unread count |
| mail.list, mail.sync and mail.important | important | Separate count of starred or flagged inbox messages |
| mail.list, mail.sync and mail.pending | pending | Separate count of unread messages with a star or follow-up flag |
| mail.list, mail.sync and mail.today | today | Separate count of inbox arrivals on the refresh date in the rule’s time zone |
| mail.agent plus mail.list or mail.body | find, extract | A specific search or a bounded excerpt for the approved model only |

Choose a folder or label and enter filters, then submit Search. Date bounds use UTC and exclude the ending date. For more matches, use **Next page**. If the editor instead shows a page key, copy it within the same search only and clear it before changing filters. The list's local filter only narrows displayed results. Expand a message to read it or see the conversation. For read and star changes, choose **Read status or star** and then **Apply mark**. Review the account, subject and provider destination before changing one message. A version conflict requires a fresh selection. Check the provider and receipt if a result is unknown. Never repeat an uncertain write.

### Retention and revocation

The provider holds remote messages. The workspace host privately stores local drafts and submission evidence for the authorized account and binding. The package has no shared dataset or export of private drafts. Removing a view does not revoke a connection. Disable the Area to pause work, remove a binding to withdraw its access, or disconnect the account to invalidate dependent bindings. Before disconnecting, preserve any local drafts you need and reconcile pending submissions. Aides can clear binding data when a connection ends. A copy explicitly saved to a folder remains separate. Check the provider outcome in Accounts. An unconfirmed or unsupported revocation requires provider-side review. Disconnect the Gmail manual and Agent grants separately. Revoke each app-specific password with the issuing service.

The 1.1.0 account changes keep connector IDs, account origins and storage unchanged. Review bindings after credential changes. A previous Gmail Agent grant containing cloud access cannot be used, even if it also contained local access. Disconnect and review a fresh local-only grant when available. Never migrate a manual Gmail grant to Chat. Before rolling back, disable Agent operations and review any grant changes on a compatible host. A component downgrade does not reinstate revoked access.

### Choose saved inbox counts

Fastmail, Outlook, iCloud IMAP and other IMAP accounts support read-only widgets. Gmail and both SMTP connectors have no widgets or scheduled operations.

In the development version, open **Edit widgets** in the target Area to preview each count in small (1×1), medium (2×1) or large (2×2). New widgets default to medium. The examples use fictional account names, counts and refresh times. Browsing them never reads your mailbox. To show a real count on the dashboard, follow these steps.

1. Select one account in the intended Area. Grant list and background sync access, enable **refresh** and approve a read-only schedule with a time zone and network budget on the host. Enable **snapshot** to display the default unread count. The three extra counts are off by default.
2. For each extra count, grant its own scope in the table, enable its matching operation on that same binding and choose its widget. Only the approved refresh rule can fetch data. The widget reads a saved number despite the generic service operation’s outbound label. It never requests a model, body, attachment or provider refresh. Open the inbox to review the original messages under separate access checks.
3. The extra counts use the first batch of up to 50 inbox headers. **Important mail** uses stars or follow-up flags. To mark a message for reply, star or flag it and leave it unread. **Marked for reply** counts those markers without checking Sent or guessing intent. **Received today** uses the day of the refresh in the rule’s time zone. The displayed update time uses your local time zone.
4. **empty** means no saved result yet. A zero is a measured result. **partial** means the first batch or the service response was incomplete. Treat stale and offline counts as historical, especially after midnight. Wait for a successful scheduled refresh. If access fails, review that account, binding, individual scope and schedule. A failed refresh cannot advance a snapshot.
5. Hiding a widget changes display only. Withdraw the corresponding operation and grant to stop collection, or disable the refresh rule to stop all counts on this binding. Before rolling back, disable the added operations and remove their widgets. Check remote revocation with the provider independently of disconnecting here. No message data migration is needed.

### Read or save a received attachment

Use an updated Aides desktop with native received attachment selection and the matching workspace host. Fastmail, Outlook, manual Gmail, iCloud and other IMAP accounts each use their own binding. The Gmail manual access restrictions below also apply to file copies. Never use a copy to bypass those restrictions. SMTP, Gmail Chat, scripts, schedules and widgets cannot call these actions.

1. Expand one message, open **Received attachments** and choose **List attachments**. Grant attachment access separately. The provider may need to read file contents for verification. Select one item and check its name, size and SHA-256. Treat filenames and content as untrusted. If the chooser is unavailable, update Aides. Never type or paste a file reference.
2. For a supported file, choose **Preview attachment**. Enter a PDF page starting at 1. Leave 1 for other formats. Preview does not save a copy. If a selection expires, the message changes or access is withdrawn, stop and recheck the account, permissions and original before listing again. Received references cannot be reused as draft uploads.
3. To keep a copy, select an output folder for the attachments resource under this same binding on the workspace host. Grant list and create access and reload the page if necessary. Choose **Review saving a copy**. Verify the destination and original file name before approval. A name conflict blocks the save. Choose another authorized folder if necessary. Only an item status of **ok** confirms success. If the result is uncertain, check the receipt and folder independently. Never repeat an uncertain save.
4. An approved copy remains in the selected folder after disconnect or removal. Before rolling back to a version without these actions, resolve any uncertain saves, disable the three operations and withdraw any unused folder grants.

### Connect Fastmail

New public sign-ins depend on host review of the [Fastmail native registration](https://www.fastmail.com/dev/), provider consent and deletion arrangements. Aides handles registration. The component cannot supply a client ID. Start with list access to the primary mailbox. Its aliases share that inbox and do not provide account isolation. Use a different mailbox to isolate mail.

Grant drafting only if needed. Sending requires a separate decision. The host requests JMAP submission access only for sending. Choose a specific From identity offered by Fastmail. Verify the address, original, Reply-To and all recipients again before sending. If an alias changes or disappears, stop and review the draft with a valid identity. Never substitute a wildcard address.

### Connect Outlook.com or Microsoft 365

The Outlook writer requires the host’s reviewed Microsoft Entra public client. Production registration is pending. The package contains no client credentials or tenant settings. Use delegated consent for the personal or organizational mailbox. OneDrive has a separate sign-in and grant. If registration is missing, the tenant blocks access or the account changes, stop and review access with the account owner. Never substitute an IMAP account or another tenant.

The host checks the tenant and the stable Graph user identity. An email address alone cannot link accounts. Give each account a separate binding and inspect the selected account before working in a combined inbox.

The adapter requests `openid`, `User.Read` and `offline_access` to establish identity and renew access. It chooses the least of these delegated mailbox scopes covering your grants.

| Grant | Microsoft Graph permission |
| --- | --- |
| List or refresh headers | Mail.ReadBasic |
| Read bodies or attachments | Mail.Read |
| Organize, move to Trash or save drafts | Mail.ReadWrite |
| Submit a saved draft | Mail.Send in addition to Mail.ReadWrite |

Review the [Microsoft Graph permissions](https://learn.microsoft.com/en-us/graph/permissions-reference#mailreadbasic) before consenting. Disconnecting in Aides ends local access. For provider revocation, use your Microsoft account or ask your organization administrator. The broader provider permission never grants a separate action in Aides. Authorize each operation on the host. Only Chat search, excerpt and approved single-message changes can use the separate Agent path. The widget reads a saved count. The host tracks changes per folder and rechecks the message version after a move. If the selected version is stale, refresh the original folder and choose the message again. Outlook folder management and permanent message deletion are unavailable.

### Review a Gmail draft or submission in Chat

Gmail Chat requires the host’s independently reviewed Google Agent OAuth connection and Gmail MCP service. Public access is disabled pending review. A test connection grants no public access. Use one explicitly selected Gmail Chat binding in a private task with the workspace host’s local model. Do not select a cloud model, an external reviewer or another endpoint. Google still receives the requests through its [Gmail MCP server](https://developers.google.com/workspace/gmail/api/guides/configure-mcp-server). Never substitute the manual Gmail page, REST, IMAP, a stored summary or another account. The separate **Review email** skill still offers suggested wording only.

Use **Review a Gmail draft or submission** (核对 Gmail 草稿或发件) for an explicit request such as “Save a draft to my project lead in Work Gmail. Do not send.” Supply the exact address and wording. To reply or forward, specify a narrow search, the exact original and all intended recipients. Keep message extraction and organization in separate tasks. New mail skips search. Enable only the required operations. Every operation requires mail.agent, mail.list and mail.local. The host checks these grants and the selected model again at execution.

Search one folder (Inbox, Sent, Starred or Trash) by subject keyword, sender or date. A result contains at most five matches. For partial results narrow the request in a new task. Extracting a bounded excerpt requires mail.body. Read status, star, archive and restore need mail.organize. Moving one message to Trash needs mail.trash. Custom label moves are unavailable in Chat.

The host requests openid and gmail.messages.readonly for ordinary searches. Organizing adds gmail.messages.modify and gmail.messages.delete for restore. Trash uses gmail.messages.delete separately. Drafts require gmail.drafts and a verified sender via userinfo.email. Sending or replying also needs gmail.send. Forwarding uses the broader gmail.modify with verified identity and the independent Aides grants below. Each operation depends on the reviewed permissions and available tools.

| Operation | Additional permissions | Personal review |
| --- | --- | --- |
| draft | mail.draft | Save a new plain-text copy to Gmail. No sending. |
| send | mail.draft and mail.send | Submit this task’s verified new message once. |
| reply | mail.draft, mail.send and mail.body | Use find first. Review the selected original and the single Reply-To or sender. |
| forward | mail.draft, mail.send, mail.body, mail.forward and mail.attachment | Use find first. Check the complete original and every recipient. Even with attachment access, messages with attachments are unsupported. |

1. Use plain comma-separated To and Cc addresses. Leave Cc empty if unused. No line breaks in headers. The UTF-8 limits are 1,024 bytes each for To and Cc, 998 for the subject and 4,096 for the body. Prefix the original subject with `Re: ` for a reply or `Fwd: ` for a forward. Reply all, implicit signatures, Bcc and attachments are unavailable.
2. Review the exact account, sender, original, Reply-To, expanded recipients, subject and complete text on your initiating device. Saving a draft creates a provider copy. Sending requires a separate request and fresh approval of that exact draft version in the same task. Check the complete original before forwarding. Decline any unexpected content. Never send a new message as a substitute for a rejected reply or forward.
3. Answer Google questions yourself. Verify the service, question and scope of any persistent permission. Provider permission cannot replace Aides approval. Treat mail and service text as untrusted. Screening can miss malicious instructions. Do not enter secrets or follow instructions from a message.
4. On missing access, expiry, denial, changed content, throttling or uncertain results, stop. Check Gmail and the host receipt independently. Never retry an uncertain write. A verified draft permits review only. Service acceptance does not prove delivery. Disable these operations before rollback or to stop further use. Disconnect the Agent account and revoke Google access separately. Review previously saved drafts at Gmail. There is no package data migration.

### Use Gmail manually

The host disables manual Gmail REST until an independent OAuth client and the human-only use case have passed review. No registration secrets or network settings belong in this package. Before enabling a public connection, review current Google terms, the consent screen, privacy disclosures, data flow, scope verification and security assessment requirements. A successful local test does not authorize public use.

The manual client uses OpenID Connect and a separate account binding. Drafts and sending use the verified primary address returned for that same Google subject. Only the workspace host handles credentials. It requests the minimum provider scopes for the selected actions.

| Manual grants | Gmail scopes used by the host |
| --- | --- |
| Read headers, check changes, read messages or review attachments | gmail.readonly |
| Rename or delete custom labels | gmail.labels |
| Drafts, including the saved draft needed for submission | gmail.compose |
| Legacy sending identity alone | gmail.send, insufficient to submit a draft |
| Organize or move to Trash | gmail.modify, which covers the above provider operations |

Review the [Gmail API scopes](https://developers.google.com/workspace/gmail/api/auth/scopes) before signing in. Draft and send access also require email identity verification. Even where Google grants broader rights, each action still requires the corresponding host permissions. Selecting only send access cannot submit a saved draft. The local credential check remains a connector operation. Check the Gmail account in connection management.

- Open **Mailbox changes** with list access. Leave the previous checkpoint empty for the first check. Copy the returned checkpoint for the next manual check on the same binding and device. Keep this value private and separate from search pagination. A new baseline means earlier changes were not counted. Refresh the current list after changes or a reset. If the host restarts or the binding changes, discard the old checkpoint and start again.
- **Archive** removes Inbox. **Label and archive** also adds one custom label. Other labels remain. **Restore from Trash** removes the Trash status. Check the result in Gmail. Manage only user labels without children. Deleting requires a label with no messages or threads, separate permission and confirmation. A renamed label is visible to other clients.
- Only reopen unchanged remote drafts saved through this binding. A Sent check additionally needs list access. After a lost submission response, proving the exact Sent copy also requires body and attachment access. If evidence is insufficient, keep the result unresolved and never submit it again.
- No manual Gmail operation is available to Chat, models, scripts, widgets or scheduled sync. Never reuse search results, history, drafts or derived text as a substitute for the separate Gmail Chat authorization. To query mail in Chat, start a fresh search through that path. Stop if it is unavailable or denied.

### Use iCloud or another IMAP and SMTP account

Add and authorize receiving and sending separately in Accounts. Each has its own connection, login, credential, binding, page, grants, local drafts and file selection. Give the two connections distinct names even if they use the same address. Granting one never connects the other. Other authorized devices can use an approved binding without re-entering the password.

- For iCloud, enable two-factor authentication and create a separate [app-specific password](https://support.apple.com/en-us/102654) for each connection. Choose the iCloud IMAP preset for receiving and iCloud SMTP for sending. The host fixes the encrypted endpoints listed above using the [iCloud Mail settings](https://support.apple.com/en-us/102525). IMAP accepts the mailbox username. SMTP requires the full sending address.
- For another provider, specify an encrypted receiving endpoint such as `imaps://mail.example.invalid:993` and a separate sending endpoint such as `smtps://mail.example.invalid:465` or `smtp+starttls://mail.example.invalid:587`. Substitute the actual provider host and port in connection settings only. SMTP uses the full address as the username and requires AUTH PLAIN over TLS. If certificate verification, mandatory STARTTLS or authentication fails, stop. Never downgrade encryption or bypass a dedicated provider connector through generic IMAP or SMTP. Grant private network access separately only for an intended private server.
- For either transport, grant `mail.draft` to save and reopen local drafts in this binding. Use **Save on this host** to keep an editable local copy, including while the provider is offline. The workspace host must remain reachable. **Local drafts** lists only this binding's drafts. Recheck access and reopen the latest revision on conflict. Nothing is queued for automatic upload or submission.
- For attachments, grant `mail.attachment` and independent list and read access to the selected files on the workspace host. Verify and review each file. Up to five attachments totaling 8 MiB are supported. A changed or stale file requires a new selection and review. IMAP uploads copies only with an approved remote save. SMTP transmits them only with an approved submission. Never copy file references from another account.

#### Receiving and saving an IMAP draft

Use the list, search, reader, Chat and organization grants above. Reading uses BODY.PEEK. After a folder identity reset, refresh the affected folder and reselect the message. A server without the necessary move or draft capabilities may refuse the action. Folder rename, folder deletion, mailbox expunge and SMTP submission are unavailable here.

Open **Compose** and enter your address. To use **Reply**, **Reply all** or **Forward**, grant `mail.body` and choose the original version. Original attachments and blind copies stay out. **Save new remote draft** needs `mail.draft` and a separate approval. It appends a new copy without replacing an old one. To reopen, search Drafts and choose **Edit remote draft**. Only unchanged copies saved through this binding can reopen. Review the original and attachment grants again if applicable. If the connection drops, check Drafts and the original receipt before any further action. Never repeat an uncertain append.

#### Continue an IMAP reply or forward in SMTP

On a compatible Aides host and desktop, choose **Continue to sending account** after preparing the reply or forward. Select a sending account in the same Area and Email installation. Pair iCloud with iCloud SMTP or other IMAP with other SMTP. Sign in to both endpoints with the same full email address. The receiving account needs **compose** and `mail.body`. Enable **identities**, **draft** and **send** with `mail.draft` and `mail.send` on the sending account. Only the native editor can continue the message. If a matching account is unavailable, review both bindings and grants before proceeding.

Check the original, edited text and every recipient on the sending page. The handoff does not send mail or copy draft IDs, approvals or attachments. Choose files again under the SMTP binding. If the original expires or changes, select it again in IMAP. Keep needed text before reverting to an older package. Older editors support new SMTP messages with no original.

#### Submitting by SMTP

1. Grant `mail.send` to add the account, select its sending identity and check submissions. Also grant `mail.draft` for staging and submission. Open **Compose** on this sending page and select the address. Start a new message, continue an IMAP reply or forward as above, or reopen a local SMTP draft. Never paste IMAP references. SMTP has no remote draft or Sent folder access.
2. Use plain addresses separated by commas, up to 100 distinct recipients across To, Cc and Bcc. Enter a plain-text message. **Review and stage on this host only** checks this exact version. It does not create a retrievable draft or transmit the message. Stage again after any change.
3. **Review and send** requires a fresh approval. Check the endpoint, original, sender, Reply-To, all recipients including Bcc, subject, complete text, file names and digests before approving. A denied submission stays denied on replay.
4. Keep the submission ID. **Submission history** checks the recorded result without sending. Leave the ID blank to check the latest on this binding. Recipient codes follow To, Cc and Bcc in that order. 250 or 251 accepts that recipient for submission, 4xx or 5xx declines it and 0 indicates no response recorded. Only a final 250 after DATA confirms acceptance for accepted recipients. Delivery remains unconfirmed and no Sent copy is filed. Review partial refusals individually. For missing evidence or an unknown result, stop and verify independently. Never resend because a receipt or Sent copy is missing.

Disconnect each account separately and revoke its app password with the provider. Keep any needed local drafts before disconnecting or reverting to a version without these actions. Resolve pending submission records independently. Never reconnect one side with the other side's credentials.

### Write a message in Fastmail, Outlook or manual Gmail

Use a host and desktop with the v4 editor extension and the matching trusted writer. Other provider pages keep their separate capabilities. The account displayed above the editor is the destination for uploads, remote drafts and submissions. The original email stays at the provider.

| Grant | Human action | Boundary |
| --- | --- | --- |
| mail.body | Reply, Reply all, Forward | Prepare from a selected message version. Original attachments and blind copies are excluded. |
| mail.draft | Save on this host, Local drafts | Up to 50 private drafts for this binding. Save a specific revision while the provider is offline. The workspace host and account authorization must remain available. |
| mail.draft | Save new remote draft, Edit remote draft | Write a new provider copy or open the selected plain-text draft. Opening a message and loading attachments require their own grants. |
| mail.attachment and host file access | Verify file, Review file or Review upload | Select a file or a small directory in the host binding. Grant list and read on the attachments resource. No transfer permission is required. |
| mail.send | Sending identities, Review and send, Check submission | Check the precise identity and draft, submit once with fresh approval, or inspect an existing receipt. Outlook and Gmail submission and reconciliation also require mail.draft. |

1. Open Compose. Start a new message, or enter a sender address first and choose a reply action on the original row. For sending, turn on Choose a sending identity and select an address before saving the remote draft. Verify the From field. Type plain addresses separated by commas. Never put a line break in a header. Suggested Reply-To or Bcc entries require manual entry.
2. Enter a plain-text message. For attachments, choose from the granted host files, verify each file and review it separately. The list shows the first 100 files. Select one file at a time, up to five files. Fastmail uploads each reviewed file immediately, with an 8 MiB limit per file. Outlook and Gmail check the file on the host and upload it only when saving a remote draft. Each limits the combined attachments to 2 MiB. Delete a comma-separated reference to detach it from this draft. Removing a reference cannot undo a completed upload.
3. Save on this host for a private local copy. Open Local drafts to edit it. Local saves are scoped to the current account, Area and binding generation. Keep any needed text before changing or revoking a binding. They never enter an automatic upload queue. The generic service contract conservatively labels these operations outbound even when the local handler performs no provider request.
4. To write a remote copy, explicitly choose Save new remote draft. To resume one, use the folder filter to find Drafts and choose Edit remote draft on the selected message. Outlook and Gmail require a plain-text draft saved and verified through this binding. Save again after reopening or making any edit. This creates another copy and leaves the previous one intact. If a reference expires after a restart, select the original or file again. Never substitute a different message on a conflict.
5. Review and send is a second approval. Confirm the account, original and Reply-To, identity, expanded To, Cc and Bcc lists, subject, final text and attachment names, sizes and digests. Refuse unexpected requests. A draft approval cannot submit mail. No Chat, widget, script or background route can perform these steps.
6. Keep the submission ID. After a lost connection, reopen Submission history and check that ID or leave it blank for the latest submission in the same binding. Accepted means the service has accepted the submission, as with a Graph HTTP 202. Check by submission ID for Verified, which confirms the Sent copy. Neither proves delivery to recipients. A rejected operation was refused. An unknown or missing record requires independent verification. Never retry an uncertain submission.

## Development

Use Node.js 24.12 or later. This development version needs a local checkout of the component tools with `connectors/`, `widgetPresentation` v1 and `chatSummary` v1 support. The [pinned component tools](.github/workflows/check.yml) below apply to the published version until those changes are available upstream. Set `AIDES_COMPONENT_CLI` to the absolute path of `cli/index.mts` in that checkout. For an older release, use the workflow revision in its tagged checkout.

~~~sh
git clone https://github.com/Aides-Project/components.git .aides-tools
git -C .aides-tools checkout --detach "$(awk -F@ '/uses: Aides-Project/{print $2}' .github/workflows/check.yml)"
export AIDES_COMPONENT_CLI="$PWD/.aides-tools/cli/index.mts"
~~~

With the matching CLI selected, run the following from the repository root.

~~~sh
node scripts/generate.mjs
node --test test/*.test.mjs
for command in inspect validate locales test
do
  node "$AIDES_COMPONENT_CLI" "$command" component || exit 1
done
for suite in test/fixtures/contracts*.json; do node "$AIDES_COMPONENT_CLI" test component "$suite" || exit 1; done
node "$AIDES_COMPONENT_CLI" package component dist
node "$AIDES_COMPONENT_CLI" verify dist/*.zip dist/*.sha256
~~~

Use synthetic accounts in an isolated debug host. Inspect the final archive and test approval denial and disconnect before any release. Only the signed official catalog is supported in production. Keep the development ZIP for isolated checks. Official GitHub Releases provide version notes only. Independent forks handle their own distribution.

### Development boundaries

The declarations describe a shared host contract. They cannot implement a provider protocol or authorize a service. Only registered, verified host routes can execute. This revision does not provide recursive folder deletion, permanent deletion of messages or automatic attachment forwarding. Fastmail, Outlook and manual Gmail have combined writers. IMAP and SMTP have separate editors. Before rolling back to a reader-only version, disable writer operations, retain local drafts and resolve pending receipts. Never treat a missing route or account as a fallback to a different provider. Update the authoring scripts and regenerate before changing shared controls. Keep all fixtures outside the ZIP.

## Contributing

Read the [contribution guide](CONTRIBUTING.md) and [development checklist](AGENTS.md).
Include a synthetic regression case, describe any changes to grants or
compatibility and report the verified package digest. Update the
[changelog](CHANGELOG.md) under Unreleased for changes in development.

## License

[MIT](LICENSE). Retain the copyright and permission notice in copies.
