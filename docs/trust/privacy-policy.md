# Privacy Policy — DRAFT (requires legal review)

_Effective: [[DATE]]. Controller/entity: [[LEGAL ENTITY NAME]], [[ADDRESS]].
Contact: [[privacy@…]]._

**This is a draft for legal review, not legal advice.** It describes verified
product behavior as of 2026-07-31.

## 1. Who we are and our role

For personal data in your workspace (e.g. your teammates' names/emails, and any
personal data inside imported Jira content), **you are the data controller and
[[ENTITY]] is your processor**. For the marketing site and demo requests, we act
as controller.

## 2. What we collect

**Product (authenticated app):**
- Account data: name, email, hashed password, role, workspace.
- Content you enter: planning goals, backlog text, company context (which may
  include budgets and rates), work items, review decisions, logged outcomes.
- Jira integration: site URL and an API token (encrypted at rest); imported
  issue data (titles, descriptions, status, labels, story points).
- Operational metadata: request logs (method, path, status, timing, workspace
  and user identifiers) — **never request bodies, tokens, credentials, prompts,
  or issue content**.

**Marketing site:**
- Demo requests: name, work email, company, role, and free-text notes. Sent to
  our team by email; **not stored in a database**.
- reCAPTCHA: token and IP address are processed by Google to score the request.
  See the cookie & reCAPTCHA disclosure.

## 3. How we use it

To provide planning analyses, operate and secure the service, prevent abuse, and
respond to you. We do not sell personal data.

## 4. AI processing

Only your **work-item text** is sent to our AI provider (Anthropic) to draft
structure. Rates, salaries, budgets, and staffing costs are never sent. Anthropic
does not train on API data and deletes API inputs/outputs within ~30 days. See
the AI Data-Use & Transparency page.

## 5. Subprocessors

We use the third parties listed on our Subprocessors page (Anthropic, Atlassian
Jira, Resend, Google reCAPTCHA, and our hosting providers).

## 6. Retention & deletion

Account and workspace data is retained while your account is active. You can, in
the product: disconnect Jira, delete imported Jira data, delete individual
analyses, export analyses, correct context, and (as an admin) delete the entire
workspace. A retention job additionally deletes content older than your
workspace's retention window. Data held by subprocessors — hosting-provider
backups, the AI provider's ~30-day API retention of previously-sent text, and
email-provider logs — ages out on those providers' schedules, not instantly.
See the account export & deletion page for details.

## 7. Your rights

Depending on your location (e.g. GDPR/UK GDPR, CCPA/CPRA), you may have rights to
access, correct, delete, or export your data, and to object to or restrict
processing. To exercise them, contact [[privacy@…]]. Where we act as processor,
we will assist your controller in fulfilling data-subject requests.

## 8. International transfers

Data may be processed in [[the United States]]. Where required, transfers rely on
[[Standard Contractual Clauses / other lawful mechanism]].

## 9. Security

See the Security & Trust page. No method of transmission or storage is 100%
secure; we do not claim otherwise.

## 10. Changes

We will post updates here with a new effective date.
