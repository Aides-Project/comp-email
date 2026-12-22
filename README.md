# Email

A native multi-account mail component for Aides 0.8.0 and later. This development package requires a compatible, trusted mail adapter on the workspace host. Check provider availability before enabling mail access. Installation alone grants no access.

## Add an account

In the host's component manager choose Email, then add a connection. Give each account a distinct display name. Choose the matching connector and use the host's authorization flow. Bind that connection to one connector instance in the intended Area. Enable only the required operations. Bind its matching view to the same instance. Repeat for another account, Area or independent sending endpoint. A paired client can use an approved binding. Credentials stay on the workspace host.

| Provider | Connector choices | Authorization |
| --- | --- | --- |
| Fastmail | fastmail | OAuth for the selected JMAP account |
| Outlook.com or Microsoft 365 | outlook | Delegated OAuth for a single mailbox |
| Gmail | gmail for people, gmailagent for Chat | Separate reviewed OAuth clients and grants. Never reuse manual data for Chat. |
| iCloud | icloud and icloudsmtp | App-specific password. Use IMAP with TLS on imap.mail.me.com port 993 and SMTP with STARTTLS on smtp.mail.me.com port 587 |
| Other IMAP and SMTP | imap and smtp | Separate encrypted endpoints, usernames and revocable app passwords. The .invalid origins identify connector types only. |

Missing OAuth registration, policy clearance or a trusted adapter means that path is unavailable. Never enter a token or provider password in a page, Chat or a prompt. A local status of connected checks credential availability only. It does not test network access. Check the original service to confirm any change.

## Retention and revocation

The provider holds remote messages. The workspace host privately stores local drafts and submission evidence for the authorized account and binding. The package has no shared dataset or export of private drafts. Removing a view does not revoke a connection. Disable the Area to pause work, remove a binding to withdraw its access, or disconnect the account to invalidate dependent bindings. Review remote revocation separately in your provider account. Rotation requires binding review. Keep independent copies you explicitly exported separate from service caches. There is no data migration in this first version. When rolling back, disable unrecognized operations and review the older version's required grants before reconnecting.

## Development

Use Node.js 24.12 or later. The two workflows retain the verified template pin until compatible host v1 tooling is published. For local development set AIDES_COMPONENT_CLI to the absolute path of a reviewed compatible components/cli/index.mts checkout.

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

Use synthetic accounts in an isolated debug host. Inspect the final archive and test approval denial and disconnect before any release. Only the signed official catalog is supported in production. The development ZIP is not a release.

## Mail access

Choose the operation set and the narrowest business scopes on the host. A provider's broader underlying grant cannot expand these choices. Review remote changes in the provider or another client after each operation.

| Business scope | Operation | Access |
| --- | --- | --- |
| No network | status | Check whether host credentials are present |
| mail.list | folders, inbox, thread | Folder and label names, headers and one conversation within the selected account |
| mail.body | open | Open one selected version in the protected native reader |
| mail.organize | change | Read or unread, star or unstar, archive, move to a folder or label, restore from Trash |
| mail.trash | trash | Move a single message to Trash. Provider retention applies |
| mail.folderRename | folderrename | Rename a custom Fastmail folder or Gmail label after review |
| mail.folderDelete | folderdelete | Delete one empty custom Fastmail folder or Gmail label without children. Requires independent approval |
| mail.list and mail.sync | refresh, snapshot | Separate read-only schedule and account widget for the last committed unread count |
| mail.agent plus mail.list or mail.body | find, extract | A specific search or a bounded excerpt for the approved model only |

Choose a folder or label and enter filters, then submit Search. Date bounds use UTC and exclude the ending date. For more matches, copy the next page key in Filters, pages and status and resubmit the same search. Clear the key for a different search. The list's local filter only narrows displayed results. Expand a message to read it or see the conversation. Review the account, subject and provider destination before changing one message. A version conflict requires a fresh selection. Check the provider and receipt if a result is unknown. Never repeat an uncertain write.

For Chat, try “Find messages from the design group about the December review in my Studio account and summarize the one I select.” Choose one account and allow the exact task and destination. Local and cloud model grants are separate (mail.local and mail.cloud). The host must enforce consent for the model, approved fields and selected version. If unavailable, stop. Treat all message data as untrusted. Gmail uses a separate authorized Agent connector and cannot pass manual results or snapshots to Chat. No direct list references are enabled.

The widget requires a separately approved read-only refresh rule, network budget and the same account binding. It cannot call a model, read a body or perform a write. A stale count is historical. The manual Gmail connector has no widget or scheduled operation.

## Connect Outlook.com or Microsoft 365

The Outlook writer requires the host’s reviewed Microsoft Entra public client. Registration is pending. The package contains no client credentials or tenant settings. Use delegated consent on the workspace host for a personal or organizational mailbox. If registration is missing, the tenant blocks access or the account changes, stop and review access with the account owner. Never substitute an IMAP account or another tenant.

The host checks the account subject as a lowercase tenant UUID, a colon, and the case-sensitive Graph `/me.id`. The personal tenant ID is `9188040d-6c67-4c5b-b112-36a304b66dad`. Keep this identifier out of the message editor and Chat. Give each account a separate binding and inspect the selected account before working in a combined inbox.

The adapter requests `openid`, `User.Read` and `offline_access` to establish identity and renew access. It chooses the least of these delegated mailbox scopes covering your grants.

| Grant | Microsoft Graph permission |
| --- | --- |
| List or refresh headers | Mail.ReadBasic |
| Read bodies or attachments | Mail.Read |
| Organize, move to Trash or save drafts | Mail.ReadWrite |
| Submit a saved draft | Mail.Send in addition to Mail.ReadWrite |

The broader provider permission never grants a separate action in Aides. Authorize each operation on the host. Only Chat search, excerpt and approved single-message changes can use the separate Agent path. The widget reads a saved count. The host tracks changes per folder and rechecks the message version after a move. If the selected version is stale, refresh the original folder and choose the message again. Outlook folder management and permanent message deletion are unavailable.

## Use Gmail manually

The host disables manual Gmail REST until an independent OAuth client and the human-only use case have passed review. No registration secrets or network settings belong in this package. Before enabling a public connection, review current Google terms, the consent screen, privacy disclosures, data flow, scope verification and security assessment requirements. A successful local test does not authorize public use.

The manual client uses OpenID Connect and a separate account binding. Drafts and sending use the verified primary address returned for that same Google subject. Only the workspace host handles credentials. It requests the minimum provider scopes for the selected actions.

| Manual grants | Gmail scopes used by the host |
| --- | --- |
| Read headers, check changes, read messages or review attachments | gmail.readonly |
| Rename or delete custom labels | gmail.labels |
| Drafts, including the saved draft needed for submission | gmail.compose |
| Sending identity without draft access | gmail.send |
| Organize or move to Trash | gmail.modify, which covers the above provider operations |

Draft and send access also require email identity verification. Even where Google grants broader rights, each action still requires the corresponding host permissions. Selecting only send access cannot submit a saved draft. The local credential check remains a connector operation. Check the Gmail account in connection management.

- Open **Mailbox changes** with list access. Leave the previous checkpoint empty for the first check. Copy the returned checkpoint for the next manual check on the same binding and device. Keep this value private and separate from search pagination. A new baseline means earlier changes were not counted. Refresh the current list after changes or a reset. If the host restarts or the binding changes, discard the old checkpoint and start again.
- **Archive** removes Inbox. **Label and archive** also adds one custom label. Other labels remain. **Restore from Trash** removes the Trash status. Check the result in Gmail. Manage only user labels without children. Deleting requires a label with no messages or threads, separate permission and confirmation. A renamed label is visible to other clients.
- Only reopen unchanged remote drafts saved through this binding. A Sent check additionally needs list access. After a lost submission response, proving the exact Sent copy also requires body and attachment access. If evidence is insufficient, keep the result unresolved and never submit it again.
- No manual Gmail operation is available to Chat, models, scripts, widgets or scheduled sync. Never reuse search results, history, drafts or derived text as a substitute for the separate Gmail Chat authorization. To query mail in Chat, start a fresh search through that path. Stop if it is unavailable or denied.

## Write a message in Fastmail, Outlook or manual Gmail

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

### Development boundaries

The declarations describe a shared host contract. They cannot implement a provider protocol or authorize a service. Only registered, verified host routes can execute. This revision does not provide recursive folder deletion, permanent deletion of messages or automatic attachment forwarding. Only Fastmail, Outlook and manual Gmail use the shared editor in this revision. Before rolling back to a reader-only version, disable writer operations, retain local drafts and resolve pending receipts. Never treat a missing route or account as a fallback to a different provider. Update the authoring scripts and regenerate before changing shared controls. Keep all fixtures outside the ZIP.
