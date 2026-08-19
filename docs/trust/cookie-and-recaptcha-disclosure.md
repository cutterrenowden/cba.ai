# Cookie & reCAPTCHA disclosure — DRAFT (requires legal review)

_Last updated: [[DATE]]._

## Cookies

**Product app.** ARCHITECT uses a single essential session cookie
(`cba_session`) to keep you signed in. It is HttpOnly, SameSite=Lax, and Secure
on HTTPS. It is strictly necessary for the service to function and is not used
for advertising or cross-site tracking. A short-lived theme preference may also
be stored.

**Marketing site.** The marketing site uses only what is necessary to serve the
site and (on the demo-request page) to run reCAPTCHA. We do not use advertising
or analytics cookies. [[Confirm no analytics is added before publishing — none
is present in the code as of 2026-07-31.]]

## reCAPTCHA

The demo-request form is protected by **Google reCAPTCHA (v3)** to prevent
automated abuse. When you use the form, reCAPTCHA processes your interaction and
your IP address to produce a risk score, and may set cookies as part of that
assessment. This processing is carried out by Google. As of Google's April 2026
change, the required on-page notice is "This site is protected by reCAPTCHA."

reCAPTCHA runs **only on the public marketing site's demo form** — it is not used
inside the authenticated product.

We verify reCAPTCHA server-side (score, action, and hostname) and never log the
reCAPTCHA token. reCAPTCHA is one layer of abuse protection alongside rate
limiting; it is not the only control.

For details of Google's processing, see Google's privacy documentation.
