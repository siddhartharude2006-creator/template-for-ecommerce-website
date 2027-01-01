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
- **Correct the warranty policy, or two laptops.** The policy still promises 6 months on every laptop (`pages/policy-warranty.html:51`, `policies/warranty.md:5`), but Asus Vivobook 15 and Dell Inspiron 15 are set to 3 months. It is binding text, so it was left alone. Recommended wording: "Every refurbished laptop comes with a shop warranty for the period shown on its page and on your bill, covering:". (day 3)
- **Add real photos.** No product in the website's own files has a photo; photos added in the live admin were not looked at. Buyers of used laptops want to see the actual one. Recommended first step: front, keyboard and the worst scratch of each laptop, taken with a phone in daylight, added in Admin → Products. (day 3)
- **Check the original prices and "% off" texts.** Some laptops claim 55 to 82% off, and nine descriptions repeat the number by hand, so it goes wrong when a price changes. Please confirm the original prices are real, and take the number out of the descriptions. (day 3)
- **Measure battery health.** Some refurbishers tie the grade to it. If you test it, a line on each laptop page would set the shop apart. (day 3)
- **Automatic database backups.** Orders and customer details exist only in the database. MongoDB offers daily backups for free clusters as a paid preview, up to $3 a month according to its documentation. Recommended once real orders come in; a free download of orders is planned for day 8. (day 4)
- **Get an email when the shop is down.** An outside uptime service can watch `/health?deep=1` every few minutes. It needs an account; several have free plans, but at least one limits its free plan to non-commercial use, so check first. Recommended. (day 2)
- **Name a grievance officer.** India's e-commerce rules ask online sellers to name a person for complaints, with contact details, and to answer within 48 hours, according to legal summaries read on day 8 (not the official text). No page names one. Recommended: send the name, and a later run adds it to the contact and terms pages. (day 8)
- **Add two sentences to the privacy policy.** It doesn't say that a customer's details and order copies are kept in their own browser, and its list leaves out the delivery address. It is binding text, so it was left alone. (day 8)
- **New-order alerts on your phone while the admin is closed.** Possible without a monthly fee, but it needs a key in Netlify and a setup step on your phone. Recommended once orders come in regularly. (day 8)

## Progress log

Newest first. Each run adds: what was improved, how it was checked, what was not checked,
and what the owner needs to do.

### Day 8 — 2 January 2027 — undo, order tracking, easier admin

**From the checklist**
- Point 8, undo: cart and wishlist removals, an order marked ready, done, reopened or cancelled, deleted products and removed PIN codes. Undo stays on the page, or a button on the order does the same. Bringing a cancelled order back takes its stock again, or changes nothing if it was sold.

**From today's research** (`RESEARCH.md`), not on the checklist
- "Mark Ready" and "On Its Way" on an order, with a WhatsApp message giving address, hours and amount, so nobody travels for nothing.
- A cancelled order says so to its customer, and that nothing is to be paid. Open orders have "Cancel or Change (WhatsApp)".

**From the backlog**
- Track Your Order: order number and phone, on any device, showing nothing personal. Receipts and My Orders show the live state and the warranty's last day.
- New-order alert in the admin, every minute while it is open; notifications on computers.
- Backup and restore work with the live shop. Orders are included, also as a spreadsheet. Restoring keeps today's stock.
- "My details on this device" replaces accounts that never worked on a second device. Old password hashes are deleted from customers' browsers.
- Website Text is now called drafts and says that saving does not publish. Publishing is still open.

**Checked:** 174 root and 168 server tests on a real MongoDB 9 with transactions, none skipped; the database tests also on one without transactions, before the QA fixes; lint; both builds, with and without the live shop; the function bundle. In Chromium with the built site and a temporary MongoDB, at 375, 768 and 1440 px: ordering, tracking from a second device, every undo, alerts. The backup was checked in the browser with an in-memory database, at 375 px. Independent QA found ten groups of problems and no wrong stock, security hole or leak. The worst: without the live shop, a receipt claimed that the shop had the order. Everything was fixed except the three rare cases below. The main fixes were replayed in the browser; the new address for an undone product has a test only. QA did not review the fixes.

**Not checked:** the live site, a real Netlify deployment, real phones, Safari, Firefox, a screen reader, a real computer notification, the spreadsheet in Excel, and WhatsApp opening.

**Known and left:** if a product is deleted, its order cancelled, and both are undone, its stock can be one too low; two people bringing back the same order at the same moment on a database without transactions can get a wrong message (stock stays right); more than 20 people on one mobile network tracking in the same second can be told to wait.

**Owner:** nothing is required. Press "Mark Ready" on orders from now on, because customers can see it.

### Day 7 — 1 January 2027 — keyboard, screen readers, dark mode

**From the checklist**
- Point 5, dark mode: the storefront follows the phone's setting, with a "Colour theme" switch (Phone setting, Light, Dark) in the footer and the phone menu. Admin screens keep their light design.

**From today's research** (`RESEARCH.md`), not on the checklist
- Windows contrast themes: focus outlines, button edges and the selected item stay visible.
- The WhatsApp button and other fixed bars no longer sit over the control the keyboard is on.

**From the backlog:** all six accessibility items: the phone menu keeps the keyboard inside and no longer freezes the page after rotating; the cart keeps your place and says the new total; a Pause button for moving slides and ticker; product cards are clickable as a whole and their buttons say which laptop; filter results are announced.

**Also:** form field borders are darker (admin forms too), so fields are easier to see; the search hint text is readable.

**Checked:** 133 root and 137 server tests (20 more need a database and were skipped); lint; both builds; the function bundle. Chromium with the built site and a stand-in API: contrast of text on 20 pages in both themes, keyboard flows, ordering. Independent QA found four problems, one of them new text printing over the phone number on receipts; all four were fixed and replayed in the browser. QA did not review the fixes.

**Not checked:** the live site, real phones, Safari, Firefox, a real screen reader, real Windows contrast themes, and a paper printout.

**Owner:** nothing is required.

### Day 6 — 31 December 2026 — speed

**From the checklist**
- Point 1, CDN: the server now lets Netlify's CDN keep uploaded photos for a year and product lists for a minute, so fewer visits wait for the database. A price or stock change can take a minute to show in lists; product pages, cart checks, orders and the admin stay live.
- Point 3, code split by page: the built-in catalogue is no longer downloaded by the live site (main script 49.2 → 40.7 KB compressed). Splitting page by page was not worth it (see `RESEARCH.md`).

**From today's research** (`RESEARCH.md`), not on the checklist
- Back from a laptop, or a reload, returns to the same place in the list; accessory sorting and brand are kept too.
- "Share" on each product page, to send a laptop to family or a friend.

**From the backlog:** the homepage asks for the laptops once instead of four times; space is kept while products load, so pages no longer jump; the first photos in a list load first.

**Measured** (simulated slow phone, stand-in server): layout shift on the laptop list 0.79 → 0, on a laptop page 0.48 → 0, homepage 0.19 → 0.02; homepage products appear about 0.75 s sooner.

**Checked:** 113 root and 137 server tests (20 more need a database and were skipped); lint; both builds; the function bundle; Chromium at 375, 768 and 1440 px, with and without the API. Independent QA found that "Book Service" scrolled past the booking form, plus smaller problems. These were fixed and replayed in the browser; QA did not review the fixes.

**Not checked:** the live site; the CDN headers on a real Netlify deploy (please open a deploy preview and check that laptops and accessories show their own lists); the phone's own share sheet; Safari and Firefox. Netlify's documentation could not be opened from the cloud session. In the site without the API only, an empty filter result or a missing product now shifts the footer once.

**Owner:** nothing is required.

### Day 5 — 30 December 2026 — messages, forms, filters and search

**From the checklist**
- Point 6, toast messages: they were never placed on the screen (they appeared under the footer). Now they show above the WhatsApp button and inside the open cart, can be closed, and are announced to screen readers.
- Point 7, form errors: checkout, booking, contact, account, admin product and admin password forms show each problem under its field, in words that say what to change.

**From today's research** (`RESEARCH.md`), not on the checklist
- A price in the search words works: "laptop under 30k", "20k-30k", "under 1 lakh".
- A search with no result shows the closest products and "Ask us on WhatsApp".

**From the backlog:** search matches every word; filter choices come from the stock; removable filter labels; "Try Again" when products fail to load, with the cart still working; "Book Service" keeps the chosen service.

**Also fixed:** the booking form lost the booking if sent before the service list loaded; saving an accessory or service in the admin could give it a type it never had, or drop a service's list of what is included.

**Checked:** 102 root and 133 server tests (20 more need a database and were skipped); lint; both builds; the function bundle. In Chromium at 375, 768 and 1440 px with the built site and a stand-in API: search, filters, toasts, form errors, booking and loading failures. The admin product form was checked at 375 px by the lead and at all three widths by QA. Independent QA tested twice: eight problems, then six; all were fixed. QA did not see the last six fixes; they have tests and a browser replay (not the admin and checkout message fix, which has a test only).

**Not checked:** the live site and database; the new search on a real MongoDB (its download is blocked here, so the query was compared with the website's rule in memory); a screen reader, Safari, Firefox; WhatsApp opening. Tests of how pages are connected only read the source.

**Owner:** nothing is required.

### Day 4 — 29 December 2026 — database

**From the checklist**
- Point 2, indexes: orders by tab and date, products by type and name, and a unique order key. A test asks the database which index answers each frequent query. No index was added for small collections that don't need one (see `server/README.md`).
- Point 4, connection pooling: the size of 5 suits a serverless function and was kept. Idle connections now close after a minute, and waiting has a limit.
- Duplicate orders: day 2 already stopped them; the database now refuses a second one too, also when the first request is very slow.

**From today's research** (`RESEARCH.md`), not on the checklist
- Serial numbers and a private note on an order. The warranty policy asks customers for a serial number, but the shop kept none.
- The warranty promised on the day of the order is kept with it, with its last day, and "Send Warranty on WhatsApp".
- Stock and order are saved together or not at all, also when Netlify stops the function halfway. The same for cancelling.

**From the backlog:** both open database items: "Remove customer details" on finished orders; and orders loaded page by page, with a search by phone, name, order or serial number.

**Also fixed:** a warranty can only be 0 to 120 whole months; marking an order as done twice no longer moves its date; very long names no longer make the Orders page scroll sideways.

**Checked:** 77 root and 151 server tests on a real MongoDB 8 with transactions, and 149 on one without (the other two need transactions); lint; both builds; the function bundle. In Chromium, with the built site and a temporary MongoDB: ordering at 375 px; the Orders page at 375, 768 and 1440 px, with search, paging, serial numbers, removing details and slow answers. An order stopped by killing the process halfway left the stock right. Independent QA tested twice and found ten problems the first time and three the second. All but two rare ones were fixed and replayed; QA did not see the last two fixes, and the keyboard-focus one has only a browser check, no automatic test.

**Not checked:** the live site and database, a real Atlas cluster or Netlify deployment, search speed with many thousands of orders, Safari and Firefox, screen readers, and WhatsApp opening. Known and left: an old order with the same product on two lines accepts only one serial number for it; a repair service stored with an impossible warranty can't be corrected in the admin form.

**Owner:** nothing is required. The warranty message uses the months set on each product, so the open question about the warranty policy (see Ideas, day 3) matters more now.

### Day 3 — 28 December 2026 — design

**The owner's two requests**
- Admin → Reviews: add, edit, hide and delete with undo. The four invented reviews are gone, and the homepage section stays hidden until there is a real one.
- Warranty and discount wording is worked out from the laptops in stock and never promises more. Every "6 months on all laptops" is gone except in the binding policy (see Ideas).

**The redesign, checked on 20 pages at 320, 375, 768, 1024 and 1440 px**
- No page scrolled sideways, before or after. The weak spots found and fixed:
- Product pages: buttons right under the price, condition and warranty promises below them, a buy bar that stays on screen on phones and tablets.
- Tablet header: 226 to 166 px high. It no longer has a public Admin button; the login is in the footer and the phone menu.
- Phone pages are shorter: benefits and footer in compact rows, one product card per screen.
- "17+ laptops" now says 17; count badges are no longer cut off; the pointer glare no longer washes out card text; Contact page icons are the right ones.
- All six design items of the backlog, plus the repeated ids and false "fits 15-inch" text from day 5.

**From today's research** (`RESEARCH.md`), not on the checklist
- "What do Excellent, Good and Fair mean?" on the laptop list.
- Specifications one per line in the same order on every card.
- "Laptop Image Placeholder" replaced by a colourful drawing marked "No photo yet", with "Ask for real photos on WhatsApp".

**Also fixed:** the cart said "99" for delivery whatever the settings were; delivery was still offered when switched off; a product that failed to load showed a different laptop.

**Checked:** 75 root and 131 server tests, including on a real MongoDB 9; lint; both builds; the function bundle. In Chromium, with the built site and an in-memory database: all pages at the five widths, six main pages with both touch and mouse at 320 to 768 px, ordering, reviews, the buy bar, filters, delivery off, and the site without the live database. An independent QA pass found ten problems: eight were fixed and rechecked in the browser, but QA did not review the fixes a second time. The other two are the warranty policy (above) and empty lists when products fail to load (backlog, day 5).

**Not checked:** the live site, a real Netlify deployment, real phones, Safari and Firefox, screen readers, and the WhatsApp links opening (blocked here; their text is tested).

**Owner:** add real reviews when you have them, and decide on the warranty policy.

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
