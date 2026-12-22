# Changelog

## 1.0.0 (unreleased)

- Add independent account connectors for five mail provider families, separate sending endpoints and native bilingual credential checks.
- Share account-scoped inbox, conversation and organization controls. Separate the human Gmail contract from Agent requests. Expose read-only count widgets only for services that support independent background authorization.
- Add separate, human-only approvals for renaming and deleting an empty custom Fastmail folder. Keep folder and message grants independent.
- Add a shared bilingual native writer for Fastmail with separate host and remote drafts, replies, forwarding, identity selection, independently approved attachment uploads, submission review and read-only reconciliation.
- Enable the same editor for Outlook.com and Microsoft 365. Require explicit file review before uploading up to 2 MiB with a remote draft. Require both draft and send access for submission and receipt checks. Live consent depends on host registration.
- Add manual Gmail label management, on-demand mailbox change checks and the shared native writer. Keep attachments on the host until remote draft approval. Require independent submission approval. Live Gmail REST remains unavailable pending review.
