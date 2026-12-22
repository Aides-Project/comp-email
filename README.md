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
