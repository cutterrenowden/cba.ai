# ARCHITECT trust & legal materials — DRAFTS

**Status: DRAFTS. Every document here requires review by qualified legal
counsel before publication or contractual use.** They describe the product's
verified behavior as of 2026-07-31 (branch `trust/security-legal-readiness`).

These drafts deliberately contain **no** invented company legal entity, mailing
address, jurisdiction of incorporation, contractual guarantee, certification,
or compliance conclusion. Placeholders in `[[ double brackets ]]` mark facts a
human must supply (legal entity name, address, governing law, DPO/contact
addresses, effective dates).

They also deliberately do **not** claim SOC 2, ISO 27001, HIPAA, GDPR/CCPA
"compliance" as a badge, penetration testing, or independent audit — none of
which are currently substantiated (see `../review/2026-07-31-trust-readiness/04-claim-to-control-matrix.md`).

Documents:

- `privacy-policy.md`
- `terms-of-service.md`
- `data-processing-addendum.md`
- `security-and-trust.md`
- `ai-data-use-and-transparency.md`
- `subprocessors.md`
- `acceptable-use-policy.md`
- `jira-permissions-and-data-use.md`
- `cookie-and-recaptcha-disclosure.md`
- `account-export-and-deletion.md`
- `security-contact-and-vulnerability-reporting.md`

Accuracy note: some described customer controls (Jira data deletion) are backed
by an API endpoint added in this pass but **not yet wired to a UI button**;
others (analysis deletion, account closure, retention enforcement) are **not yet
built**. Where a document promises a control, confirm it is actually shippable
before the document goes live. The claim-to-control matrix flags each one.
