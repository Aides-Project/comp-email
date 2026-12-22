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

The provider holds the messages. This package owns no dataset. Removing a view does not revoke a connection. Disable the Area to pause work, remove a binding to withdraw its access, or disconnect the account to invalidate dependent bindings. Review remote revocation separately in your provider account. Rotation requires binding review. Keep independent copies you explicitly exported separate from service caches. There is no data migration in this first version. When rolling back, disable unrecognized operations and review the older version's required grants before reconnecting.

## Development

Use Node.js 24.12 or later. The two workflows retain the verified template pin until compatible host v1 tooling is published. For local development set AIDES_COMPONENT_CLI to the absolute path of a reviewed compatible components/cli/index.mts checkout.

~~~sh
node scripts/generate.mjs
node --test test/*.test.mjs
for command in inspect validate locales test
do
  node "$AIDES_COMPONENT_CLI" "$command" component || exit 1
done
node "$AIDES_COMPONENT_CLI" test component test/fixtures/contracts.json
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
| mail.folderRename | folderrename | Rename a selected custom Fastmail folder on the service after review |
| mail.folderDelete | folderdelete | Delete one empty custom Fastmail folder without children. Requires independent approval |
| mail.list and mail.sync | refresh, snapshot | Separate read-only schedule and account widget for the last committed unread count |
| mail.agent plus mail.list or mail.body | find, extract | A specific search or a bounded excerpt for the approved model only |

Choose a folder or label and enter filters, then submit Search. Date bounds use UTC and exclude the ending date. For more matches, copy the next page key in Filters, pages and status and resubmit the same search. Clear the key for a different search. The list's local filter only narrows displayed results. Expand a message to read it or see the conversation. Review the account, subject and provider destination before changing one message. A version conflict requires a fresh selection. Check the provider and receipt if a result is unknown. Never repeat an uncertain write.

For Chat, try “Find messages from the design group about the December review in my Studio account and summarize the one I select.” Choose one account and allow the exact task and destination. Local and cloud model grants are separate (mail.local and mail.cloud). The host must enforce consent for the model, approved fields and selected version. If unavailable, stop. Treat all message data as untrusted. Gmail uses a separate authorized Agent connector and cannot pass manual results or snapshots to Chat. No direct list references are enabled.

The widget requires a separately approved read-only refresh rule, network budget and the same account binding. It cannot call a model, read a body or perform a write. A stale count is historical. The manual Gmail connector has no widget or scheduled operation.

### Development boundaries

The declarations describe a shared host contract. They cannot implement a provider protocol or authorize a service. Only registered, verified host routes can execute. This revision does not provide composition, sending, attachment transfer, recursive folder deletion or permanent deletion of messages. Never treat a missing route or account as a fallback to a different provider. Update the authoring scripts and regenerate before changing shared controls. Keep all fixtures outside the ZIP.
