# Market & regulatory research — primary sources (2026-07-31)

Prioritized official/primary sources. Full citations retained so any claim in
the customer-facing drafts can be traced to a source of record.

## Anthropic (Claude API) — the AI subprocessor
- **No training on API/commercial data by default.** Anthropic Commercial Terms
  §B: "Anthropic may not train models on Customer Content from Services."
  https://www.anthropic.com/legal/commercial-terms — restated at
  https://privacy.claude.com/en/articles/7996868 ("By default, we will not use
  your inputs or outputs from our commercial products … to train our models").
- **Default API retention: 30 days** (inputs/outputs deleted within 30 days;
  trust-&-safety carve-outs up to 2 yrs, safety scores up to 7 yrs).
  https://privacy.claude.com/en/articles/7996866
- **Zero Data Retention (ZDR)** exists but is negotiated per-organization via
  Anthropic sales; not self-serve; Messages API only.
  https://privacy.claude.com/en/articles/8956058
- The 2025 consumer training/retention change applies to Claude Free/Pro/Max
  **consumer** accounts only — NOT the API. Do not conflate.

**Supportable verbatim:** "Anthropic does not train models on our API data
(Commercial Terms §B) and deletes API inputs/outputs within 30 days, absent
legal/safety exceptions." **Not supportable (no negotiated ZDR):** "zero
retention"/"Anthropic never stores prompts."

## Atlassian / Jira
- **OAuth 2.0 (3LO)** is the sanctioned external-app method: user-consented,
  scoped, expiring/refreshing tokens. The user's own permissions always
  constrain the app.
  https://developer.atlassian.com/cloud/jira/platform/oauth-2-3lo-apps/
- Read-only scope **`read:jira-work`** = view project/issue data, search,
  attachments, worklogs; **`read:jira-user`** = usernames/emails/avatars.
  https://developer.atlassian.com/cloud/jira/platform/scopes-for-oauth-2-3LO-and-forge-apps/
- **API tokens / basic auth** inherit the user's full permissions (no scoping);
  Atlassian: "Basic authentication is not as secure as other methods."
  https://developer.atlassian.com/cloud/jira/platform/basic-auth-for-rest-apis/
- **Collecting customer API tokens is explicitly non-compliant** with
  Atlassian's Security Requirements for Cloud Applications: "An application must
  not collect or store credentials belonging to Atlassian user accounts such as
  user passwords or user API tokens."
  https://developer.atlassian.com/platform/marketplace/security-requirements/

**Implication:** ARCHITECT currently collects `baseUrl/email/apiToken`. Access
is genuinely read-only (GET-only pulls), but the *method* conflicts with
Atlassian's app-security requirements. OAuth 3LO with `read:jira-work`
(+`read:jira-user` if names/emails needed) is the defensible design →
enterprise-readiness item; disclose the method honestly meanwhile.

## GDPR & CCPA/CPRA — what an early-stage US SaaS may truthfully say
- Roles: customer = controller (GDPR Art. 4(7)); ARCHITECT = processor
  (Art. 4(8)); Anthropic/hosting = subprocessors.
- **Art. 28(3): a DPA is mandatory** (documented-instructions-only,
  confidentiality, Art. 32 security, subprocessor conditions, assist with data
  subject rights, delete/return at end). Art. 28(2): subprocessors require the
  controller's written authorization + right to object → **must disclose
  subprocessors**. https://gdpr-info.eu/art-28-gdpr/
- Data-subject rights to support operationally: access (Art. 15), erasure
  (Art. 17), portability (Art. 20). EU transfers need SCCs (Arts. 44–49).
- CCPA/CPRA thresholds ($25M rev / 100k consumers / 50% data-sale revenue) —
  an early startup likely isn't a covered "business," but B2B buyers still
  demand "service provider" contract terms. https://www.oag.ca.gov/privacy/ccpa

**Safe:** "We act as a data processor / CCPA service provider, sign DPAs,
disclose subprocessors, and support access/deletion/export." **Unsafe:** "GDPR
compliant" / "CCPA certified" as an unqualified badge.

## Certifications & security claims — FTC §5 exposure
- **SOC 2** = AICPA attestation *report* by a licensed CPA firm (Type 1 design;
  Type 2 operating effectiveness). No report → no claim.
- **ISO/IEC 27001**: ISO does not certify; only accredited external bodies do.
- **HIPAA**: HHS recognizes no "certification"; FTC treats "HIPAA compliant"
  seals as potentially deceptive.
- **FTC precedent — Verkada (Aug 2024), $2.95M**: charged under FTC Act §5 for
  misrepresenting HIPAA/Privacy Shield compliance and security practices.
  https://www.ftc.gov/news-events/news/press-releases/2024/08/ftc-takes-action-against-security-camera-firm-verkada
- "Penetration tested"/"enterprise-grade" have no formal standard but any
  objective security claim must be substantiated when made.

**Rule:** claim only what a document proves. Block SOC 2 / ISO / HIPAA / GDPR-
compliant / pen-tested / "fully secure" / "impossible to leak" until evidence
exists.

## reCAPTCHA v3 (Google official)
- Score 0.0–1.0; default threshold 0.5. Verify `action` AND `hostname`
  server-side. Tokens valid 2 minutes, single-use (replay-protected).
  https://developers.google.com/recaptcha/docs/v3 ,
  https://developers.google.com/recaptcha/docs/verify
- **Disclosure change (effective April 2, 2026):** Google removed Privacy
  Policy/Terms references from the badge; recommends sites remove those
  references too; required badge-replacement text is now **"This site is
  protected by reCAPTCHA."** Under the processor model the **site's own privacy
  policy** must disclose reCAPTCHA's data collection.
  https://docs.cloud.google.com/recaptcha/docs/faq

**Implication (today is past April 2, 2026):** keep the short "protected by
reCAPTCHA" notice (already present); do NOT add the old Google Privacy/Terms
links; DO disclose reCAPTCHA + requester-IP collection in our own privacy/cookie
notice.

## Known customer concerns (security-review framing)
- Samsung banned generative AI (May 2023) after source-code/meeting-note leaks
  into ChatGPT — core fear: data on external servers, hard to delete, possible
  disclosure.
- Cisco Data Privacy Benchmark: ~64% worry GenAI inputs leak sensitive info.
- **OWASP LLM Top 10 (2025): LLM02 Sensitive Information Disclosure = #2.**
  Reviewers expect input sanitization + clear training/opt-out terms.
- Reviewer checklist an AI vendor must answer: (1) is our data used to train
  shared models, (2) retention/deletion at every hop, (3) subprocessor list +
  DPA, (4) least-privilege Jira access, (5) which fields leave the tenant
  (staffing/cost = HR/finance-sensitive), (6) evidence for security claims.

Every one of (1)–(6) maps to a section in the trust drafts and the claim matrix.
