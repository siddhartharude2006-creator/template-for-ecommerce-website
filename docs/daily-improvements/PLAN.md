# Daily improvement plan (26 Dec 2026 – 4 Jan 2027)

One cloud run a day at 4:00 AM India time, for 10 days. Each day one specialist from
`.claude/agents/` leads, others help, and `qa-engineer` checks the result independently.
All work goes to the branch `auto/daily-improvements` and one pull request. Nothing is
merged or deployed until the owner says so.

| Day | Date | Lead | Focus |
|---|---|---|---|
| 1 | 26 Dec | security-engineer | Two-factor admin login, access rules, abuse limits |
| 2 | 27 Dec | backend-developer | Error tracking, real health checks, clear API errors |
| 3 | 28 Dec | ui-ux-designer | Finish and verify the colourful 3D redesign; Admin → Reviews; honest warranty text (the owner asked for these two, see `BACKLOG.md`) |
| 4 | 29 Dec | database-engineer | Indexes, connection pooling, duplicate-order race |
| 5 | 30 Dec | frontend-developer | Toast messages, clear form errors, filters and search |
| 6 | 31 Dec | performance-engineer | CDN caching, code split by page, images, speed |
| 7 | 1 Jan | accessibility-specialist | Keyboard and screen-reader use, dark mode |
| 8 | 2 Jan | fullstack-developer | Undo, order tracking, admin comfort |
| 9 | 3 Jan | seo-specialist | Local search, product data, content |
| 10 | 4 Jan | devops-engineer | CI, dependency updates, feature flags, staging, final summary |

The focus is a starting point, not a limit. Every run researches first and must also deliver
improvements it found itself (see `RUNBOOK.md` and `RESEARCH.md`).

## Production-readiness checklist

The owner asked for these 16 points (from a "make my app production ready" list). What
each one means for this project:

| # | Point | Day | For this shop |
|---|---|---|---|
| 1 | CDN | 6 | Netlify already serves the site from a CDN. Check cache headers, including API and photo responses. |
| 2 | Database indexes | 4 | Add the ones real queries need, and show which query uses each. |
| 3 | Split code by page | 6 | Pages share one `main.js`. Load only what a page uses, if measurements show a gain. |
| 4 | Connection pooling | 4 | A small pool already exists (`maxPoolSize: 5`, reused between calls). Check it suits a serverless function. |
| 5 | Dark mode | 7 | Follows the phone's setting, with a switch. Contrast checked for every hue. Storefront first. |
| 6 | Toast messages | 5 | Toasts exist, but their positioning classes may not. Fix, announce to screen readers, use consistently. |
| 7 | Clear form errors | 5 | Checkout, booking, contact, account and admin: message next to the field, in plain words. |
| 8 | Undo | 8 | Cart removal, wishlist removal, order marked done, and admin deletes. |
| 9 | Two-factor login | 1 | Authenticator-app codes for the admin, built on `node:crypto`. Off until the owner sets the secret, so nobody is locked out. |
| 10 | Row level security | 1 | A Postgres feature; this shop uses MongoDB through its own API. The equivalent is tests proving who can read and change each kind of data. |
| 11 | Webhook signatures | 1 | No webhooks exist today. Confirm, and add nothing. |
| 12 | Dependencies updated | 10 | Safe updates now, plus an automatic update configuration. |
| 13 | Error tracking | 2 | Without a paid service: record server and browser errors in the shop's own database with no personal data, limited in size and rate, and visible in the admin. |
| 14 | Feature flags | 10 | A few simple on/off switches in the existing shop settings, not a new system. |
| 15 | Health checks | 2 | `/health` answers OK even when the database is down. Report the database state without leaking details. |
| 16 | Staging site | 10 | Netlify previews every pull request, but a preview may talk to the live database. Check, make it safe in code where possible, and write the owner's steps. |

## Backlog

54 checked improvements, grouped by day: see `BACKLOG.md`.

## Ideas for the owner

Bigger ideas that need a decision, money, an account or real shop facts.

_None yet._

## Progress log

Newest first. Each run adds: what was improved, how it was checked, what was not checked,
and what the owner needs to do.

_No runs yet._
