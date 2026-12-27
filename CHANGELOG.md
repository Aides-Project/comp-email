# Changelog

## Unreleased

### Added

- Preview all 16 inbox count widgets in three sizes with fictional accounts, counts and refresh times. The gallery needs no mailbox access. The new connector paths and widget previews require Aides 0.8.6 or later.

## 1.1.0

### Added

- Show subjects, senders and dates in a temporary read-only Chat list for the selected mailbox. Cards cannot open messages, use a widget or submit mail.
- On Aides 0.8.5, use iCloud Mail or eligible IMAP and SMTP accounts. Gmail, Gmail Chat, Outlook and Fastmail sign-in remain unavailable until approved on the host.

### Improved

- Explain all eight account connections in English and Simplified Chinese, including Fastmail aliases, delegated Outlook permissions, independent Gmail consent and separate IMAP and SMTP access.

### Security

- Match Gmail Chat to private, local-model tasks through Gmail MCP. Limit search results to five and remove unsupported pagination and arbitrary folder moves from this connector. Preserve manual Gmail and other providers’ operations.

### Fixed

- Validate manual Gmail restrictions, service outages, throttling and rejected provider details. Clarify credential checks and draft staging on paired devices.

## 1.0.0

### Added

- Add independent account connectors for five mail provider families, separate sending endpoints and native bilingual credential checks.
- Share account-scoped inbox, conversation and organization controls. Separate the human Gmail contract from Agent requests. Expose read-only count widgets only for services that support independent background authorization.
- Add separate, human-only approvals for renaming and deleting an empty custom Fastmail folder. Keep folder and message grants independent.
- Add a shared bilingual native writer for Fastmail with separate host and remote drafts, replies, forwarding, identity selection, independently approved attachment uploads, submission review and read-only reconciliation.
- Enable the same editor for Outlook.com and Microsoft 365. Require explicit file review before uploading up to 2 MiB with a remote draft. Require both draft and send access for submission and receipt checks. Live consent depends on host registration.
- Add manual Gmail label management, on-demand mailbox change checks and the shared native writer. Keep attachments on the host until remote draft approval. Require independent submission approval. Live Gmail REST remains unavailable pending review.
- Add bilingual IMAP drafting for iCloud and other encrypted accounts. Keep local saves, approved remote appends and attachment review independent from sending.
- Add separate SMTP accounts with explicit identity selection, host-only staging, fresh submission approval and read-only receipt checks. Show individual recipient codes and the final SMTP response without claiming delivery.
- Keep the original visible when continuing an IMAP reply or forward in a matching SMTP account. Require separate file selection, staging and submission review. New SMTP messages still start without an original.
- Add human-only attachment lists, previews and individually approved copies for five receiving connectors. Keep original names and require a separately granted output folder. Group read status and star options under one picker.
- Add opt-in important, marked-for-reply and received-today counts to Fastmail, Outlook, iCloud and other IMAP inboxes. Keep the original unread count separate. Show the account, local snapshot time, stale status and first-batch limit in English and Simplified Chinese.
- Guide Review email through a single approved message selection, meeting time and reply review. Keep draft text and suggested destinations separate from writes, file transfers and provider approvals.
- Add an independent Gmail Chat writer with a host-reviewed draft, fresh approval for each submission and exact original selection for replies and forwards. Keep manual Gmail separate. Production Agent access remains disabled pending review.
