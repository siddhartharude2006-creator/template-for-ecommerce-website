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

- **Turn on two-step sign-in** (free, about 5 minutes; recommended). Steps are in `docs/admin-quickstart.md`.
- **Say what is checked on every laptop.** Large sellers publish a named list of checks, and buying guides tell customers to ask about the serial number, BIOS password and company lock. If you send the real list, a later run can add it to each laptop page. (day 1)
- **Verify phone numbers with a text-message code at checkout.** It would stop more fake orders, but costs money per message. Recommendation: use the free WhatsApp confirmation first and see if fake orders are really a problem. (day 1)
- **Get an email when the shop is down.** An outside uptime service can watch `/health?deep=1` every few minutes. It needs an account; several have free plans, but at least one limits its free plan to non-commercial use, so check first. Recommended. (day 2)

## Progress log

Newest first. Each run adds: what was improved, how it was checked, what was not checked,
and what the owner needs to do.

### Day 2 — 27 December 2026 — errors, health and orders

**From the checklist**
- Point 13, error tracking: server faults and errors in customers' browsers are kept for 30 days in the shop's own database and shown in Admin → Dashboard → Website Health. Contact details and typed values are removed first; size and rate are limited.
- Point 15, health checks: `/health?deep=1` asks the database; the Dashboard shows the result.
- Clear API errors: a sentence the reader can act on, a code to quote for a fault, and 503 instead of 500 when the database is unreachable.

**From today's research** (`RESEARCH.md`)
- Checkout re-checks price and stock, says what changed, and never charges a total the customer has not seen.
- A lost connection no longer means a double order: the checkout asks the shop whether the order arrived.
- "Tell Customer on WhatsApp" on a cancelled order.

**From the backlog:** all four backend items (cancelled orders, safe stock edits, health check, delivery rules before settings are saved), plus two from later days: duplicate orders (day 4) and the honest price (day 8, at checkout).

**Also fixed:** Quick Stock downloaded a file for every row saved on the live website.

**Checked:** 57 root and 122 server tests, including on a real MongoDB 9; lint; both builds; the function bundle. In Chromium, with the built site and bundled function: checkout, Orders and Dashboard at 375, 768 and 1440 px, price and stock changes during checkout, lost answers, cancelling, and stock conflicts. An independent QA pass found eight problems; all were fixed and replayed in the browser, but QA did not review the fixes a second time.

**Not checked:** the live site, a real Netlify deployment, Safari and Firefox, and the database failing halfway through an order.

**Owner:** nothing is required. Optional: an outside uptime alert (see Ideas).

### Day 1 — 26 December 2026 — security

**From the checklist**
- Point 9, two-factor login: built, off until the owner sets `ADMIN_TOTP_SECRET`. The key is tested in the admin first, and a mistyped value leaves it off.
- Point 10, access rules: a test lists all 19 API routes as public or admin-only and fails if a new route isn't classified.
- Point 11, webhook signatures: no webhooks exist in the code; nothing to add.

**From today's research** (`RESEARCH.md`)
- "Confirm on WhatsApp" and "N open orders from this phone" in Admin → Orders.
- Recent Sign-Ins in Admin → Settings, 30 days.
- Impossible phone numbers refused; checkout accepts more real ways of writing one.
- Login and order limits count IPv6 visitors by /64 block.

**From the backlog:** all five security items: order limits (10 an hour per visitor, 5 a day per phone), no "paid" orders from the browser, a login lock that holds against simultaneous guesses, a new password signs everyone out, and a Content-Security-Policy.

**Checked:** root and server tests, including the counters on a real MongoDB 8; lint; both builds; the function bundle. In Chromium, the built site with the policy and the bundled function: every storefront and admin page at 375, 768 and 1440 px, ordering, sign-in with two-step off and on, photo upload, and backup and restore. An independent QA pass found seven problems, and three more in the first round of fixes; all were fixed.

**Not checked:** the live site, a real Netlify deployment, Safari and Firefox, and a real authenticator app. Netlify's own toolbar on preview links may be blocked by the policy; visitors never see that toolbar.

**Owner:** you will have to sign in to the admin once more after this is deployed. Turning on two-step sign-in is optional.
