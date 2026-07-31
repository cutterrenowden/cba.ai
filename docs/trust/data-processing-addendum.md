# Data Processing Addendum (DPA) — DRAFT (requires legal review)

_Between [[CUSTOMER]] ("Controller") and [[LEGAL ENTITY]] ("Processor").
Forms part of the Terms of Service. Draft skeleton for counsel — not a
substitute for a lawyer-drafted DPA._

## 1. Roles & scope

The Controller determines the purposes and means of processing personal data in
its workspace; the Processor processes it only on the Controller's documented
instructions to provide ARCHITECT. Anthropic, Atlassian, Resend, Google, and the
hosting providers act as subprocessors.

## 2. Processor obligations (GDPR Art. 28(3))

The Processor shall: (a) process only on documented instructions; (b) ensure
personnel confidentiality; (c) implement appropriate technical and organizational
measures (see Annex II / Security & Trust page); (d) engage subprocessors only
under (§4) with equivalent obligations; (e) assist the Controller with
data-subject requests; (f) assist with security, breach notification, and DPIAs;
(g) delete or return personal data at the end of the engagement [[subject to the
deletion capabilities being implemented — see gap note below]]; (h) make
available information necessary to demonstrate compliance and allow audits per
[[the negotiated terms]].

## 3. Nature of processing

- **Categories of data subjects:** the Controller's personnel; individuals
  referenced in imported Jira content or context.
- **Categories of personal data:** names, business emails; free-text that may
  incidentally contain personal data. **Special-category / PHI data is
  prohibited** (see AUP).
- **Processing operations:** import, storage, structuring via AI, deterministic
  computation, review, export.

## 4. Subprocessors

The Controller authorizes the subprocessors listed on the Subprocessors page.
The Processor will give notice of additions and allow objection per [[terms]].

## 5. International transfers

Where personal data is transferred out of the EEA/UK, the parties rely on
[[Standard Contractual Clauses]] and any required supplementary measures.

## 6. Breach notification

The Processor will notify the Controller without undue delay after becoming aware
of a personal-data breach, with the information available.

## 7. Deletion / return

Article 28(3)(g) requires deletion or return of personal data at end of service.
**Status (2026-07-31):** the product now supports self-service deletion of
imported Jira data, individual analyses, and the entire workspace (admin,
double-confirmed), plus a retention job that ages out old content. Deletion
removes our database records and integration credentials.

**Residual, to disclose to the controller:** data held by subprocessors is
deleted on their schedules, not instantly — hosting-provider database backups
persist for a limited period per their backup retention; the AI provider
(Anthropic) retains previously-sent API inputs/outputs ~30 days by default; the
email provider retains message logs per its terms. The retention job must be
scheduled by deployment infrastructure to run automatically. Do not commit to an
instantaneous, absolute erasure across all hops; commit to the in-product
erasure plus provider-schedule aging described here.

## Annex II — Technical & organizational measures

See `security-and-trust.md`.
