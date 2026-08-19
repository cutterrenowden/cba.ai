# Subprocessors — DRAFT (requires legal review)

_Last updated: [[DATE]]. ARCHITECT ("we") uses the third-party subprocessors
below to provide the service. We will give notice of material changes to this
list; customers on a signed DPA may object per its terms._

These are the third parties that actually appear in the data path, verified from
the codebase (2026-07-31).

| Subprocessor | Purpose | Data processed | Location |
|---|---|---|---|
| **Anthropic, PBC** (Claude API) | AI drafting of work-item structure and profiles | Work-item text (titles, descriptions) only. Not rates, salaries, budgets, staffing costs, or personal contact data. | [[US]] |
| **Atlassian** (Jira Cloud) | Source of imported backlog data (customer-initiated, read-only) | Read-only issue queries against the customer's own Jira site using credentials the customer provides | Customer's Atlassian region |
| **Resend** | Transactional email (demo requests, password reset, teammate invitations) | Recipient email address and message contents | [[US]] |
| **Google** (reCAPTCHA) | Bot/abuse protection on the public demo-request form only | reCAPTCHA token and requester IP address | Google infrastructure |
| **[[Hosting: Railway]]** | Application runtime and PostgreSQL database | All customer data at rest and in transit through the app | [[region]] |
| **[[Hosting: Vercel]]** | Marketing website hosting | Public marketing site traffic; demo-form submissions transit here | [[region]] |

Notes for accuracy (confirm before publishing):
- Anthropic does not train on API data by default and deletes API inputs/outputs
  within ~30 days (Anthropic Commercial Terms & retention policy). We do **not**
  currently hold a Zero-Data-Retention agreement with Anthropic.
- The AI subprocessor receives **only work-item text**. Company context, rates,
  budgets, and staffing costs are priced deterministically inside our engine and
  are never sent to any AI provider.
- Google reCAPTCHA runs on the **marketing site only**, not in the authenticated
  product.
- Hosting providers and their regions must be confirmed against the live
  deployment before this list is published.
