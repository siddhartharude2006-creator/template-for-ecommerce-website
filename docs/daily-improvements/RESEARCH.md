# Research log

What each daily run learned, newest first: finding, source, what the shop does today, and the decision.

## Day 8 — 2 January 2027 — undo, order tracking, admin

Searched customers, shop owners, and primary guidance. Findings rest on search-result summaries, not on reading the full pages.

| Finding | Source | Shop today | Worth doing? |
|---|---|---|---|
| Following an open order is the self-service feature customers want most. | [Baymard, accounts and self-service](https://baymard.com/research-articles/new-research-accounts-self-service) | The browser kept a copy from the day of the order, and nothing else (`pages/order-confirmation.html`, `services/orders.js`). | Yes, today (also in the backlog). |
| Look an order up by order number plus one contact detail, show no personal data, and limit wrong tries. | [Salesforce guest order lookup](https://developer.salesforce.com/docs/commerce/sfnext/guide/sfnext-guest-order.html); [Microsoft order lookup](https://learn.microsoft.com/en-us/dynamics365/commerce/order-lookup-module); [MDN on IDOR](https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/IDOR) | Nothing. | Yes, today: `POST /api/orders/track`. |
| Shops mark a pickup order "ready" before "picked up", and the customer is told at that moment. | [Shopify, pickup in store](https://help.shopify.com/en/manual/fulfillment/setup/delivery-methods/pickup-in-store) | Only "to do" and "done": customers could travel for nothing. | **Yes, today, from research:** "Mark Ready" / "On Its Way" with a WhatsApp message. |
| After cancelling, 42% of test users were confused by the message. Say what the state is and whether anything was paid. Refurbished buyers in India complain that they can't cancel. | [Baymard, cancellation](https://baymard.com/research-articles/cancellation-requested-order-state); [Cashify reviews](https://ca.trustpilot.com/review/cashify.in) | A cancelled order kept saying "Confirmed" to its customer. | **Yes, today, from research:** a clear cancelled state, and "Cancel or Change (WhatsApp)" on open orders. Cancelling by the customer alone is left out: guests should only read. |
| Prefer Undo to "are you sure?", and don't put the only Undo in a message that disappears. | [Smashing Magazine](https://smashingmagazine.com/2024/09/how-manage-dangerous-actions-user-interfaces); [Scott O'Hara on toasts](https://www.scottohara.me/blog/2019/07/08/a-toast-to-a11y-toasts.html) | Undo only for reviews. Cancelling an order was final. | Yes, today (checklist point 8): Undo stays on the page, or a button does the same. |
| A web page can't show notifications on phones without a service worker; the call fails. | [MDN Notification()](https://developer.mozilla.org/en-US/docs/Web/API/Notification/Notification) | Nothing tells the owner about a new order. | Yes, today: a number in the menu everywhere, notifications on computers only, and the admin says so. |
| A spreadsheet can run a cell that starts with = + - @. | [OWASP CSV injection](https://owasp.org/www-community/attacks/CSV_Injection) | No export of orders. | Yes, today, in the new orders file of the backup. |
| Online sellers in India must name a grievance officer, and answer complaints within 48 hours. | [Mondaq on the 2020 rules](https://www.mondaq.com/india/dodd-frank-consumer-protection-act/985606/the-consumer-protection-e-commerce-rules-2020) | No page names one. | Owner decision, see Ideas in `PLAN.md`. |

## Day 7 — 1 January 2027 — keyboard, screen readers, dark mode

Searched three directions. w3.org and developer.chrome.com are outside the cloud session's allowed network domains, so findings rest on search-result summaries, not on reading those pages.

| Finding | Source | Shop today | Worth doing? |
|---|---|---|---|
| WCAG 2.2 adds "focus not obscured": a focused control must not be hidden behind sticky bars. | [allaccessible guide](https://allaccessible.org/blog/ecommerce-accessibility-complete-guide-wcag); [WCAG 2.2 overview](https://news.designrush.com/wcag-2-2-enterprise-web-accessibility-2026) | The header is sticky (`components/header/header.css:4`); room is reserved only at the bottom, for the buy bar (`components/surface/surface.css:248`). | Yes, today. |
| Windows contrast themes remove box-shadows and backgrounds, so focus rings and button edges made of them vanish. | [MDN forced-colors](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/forced-colors); [Harvard, contrast themes](https://accessibility.huit.harvard.edu/news/2026/05/deep-dive-contrast-themes) | No `forced-colors` rule anywhere. | Yes, today. |
| A theme switch should offer phone setting, light and dark, apply the saved choice before the page paints, and set `color-scheme` and `theme-color`. | [Chrome guidance](https://developer.chrome.com/docs/modern-web-guidance/guides/ui-components/dark-mode-toggle); [web.dev color-scheme](https://web.dev/color-scheme/) | No dark theme. Scripts must be files, not inline (`netlify.toml:40`). | Yes (checklist point 5). |
| Keyboard users struggle most with menus, filters and product lists. | [Baymard](https://baymard.com/guidelines/1703-accessible-product-list-items) | Already in the backlog for today. | Yes, backlog. |
| Refurbished buyers complain about weak batteries, loose hinges and undisclosed damage, and are told to ask for the battery cycle count. | [edify.club](https://edify.club/blog/refurbished-laptop-scams-india) (a seller's blog) | No battery information. | Already listed under Ideas for the owner (day 3). |

## Day 6 — 31 December 2026 — speed

Only web search worked in this run: web.dev, Baymard and the Netlify documentation could not be opened from the cloud session, so those findings rest on search summaries. Allowing `web.dev`, `docs.netlify.com` and `baymard.com` in the environment's network settings would let a later run read them.

| Finding | Source | The shop before today | Verdict |
|---|---|---|---|
| Netlify keeps no function response unless it sends `Netlify-CDN-Cache-Control`; a redeploy clears kept copies | [Netlify: control CDN caching](https://www.netlify.com/knowledge-base/how-to-control-cdn-caching-on-netlify/) | Every photo and product list ran the function and read MongoDB (`server/src/routes/uploads.js:77`, `products.js:100`) | Done: photos for a year, lists for a minute. Not tried on a real deploy |
| The main image should not be lazy-loaded and may be marked high priority | [Chrome: image priority](https://developer.chrome.com/docs/modern-web-guidance/guides/performance/optimize-image-priority) | Every card photo was lazy (`services/catalog.js:174`) | Done |
| Phone shoppers are often sent back to the top of a list after viewing a product | [Baymard: return to the same place](https://baymard.com/research-articles/return-same-place) | Confirmed in Chromium: Back from a laptop went to the top (from 5951 px to 0) | Done |
| Buyers who pay on delivery like to ask family first; a share button makes that easy (a tool vendor's claim, not measured) | [Zoko](https://www.zoko.io/post/add-whatsapp-share-button-shopify) | No way to send a laptop to someone from its page | Done: Share |
| Chrome can fetch the next page before the tap (speculation rules) | [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Speculation_Rules_API) | Not used | Later: needs a Content-Security-Policy change for a gain of about one round trip |

Measured on the production build, simulated slow 4G and a 4× slower processor, 390 px wide, median of 5 first visits. The API stand-in waits 250 ms per request; that number is an assumption, not the live site's.

| Page | Layout shift | Content shown (ms) | Largest paint (ms) | Transferred (KB) |
|---|---|---|---|---|
| Home | 0.187 → 0.022 | 2431 → 1670 | 920 → 888 | 226 → 217 |
| Laptop list | 0.786 → 0.000 | 1596 → 1389 | 1544 → 1232 | 155 → 146 |
| Laptop page | 0.480 → 0.000 | 1443 → 1275 | 572 → 564 | 139 → 131 |

- Preloading the two fonts on list and product pages (the plan from the backlog) made first paint about 0.24 s later, so it was left out.
- Splitting the code further by page (checklist point 3) was not done: the main script is now 40.7 KB compressed (was 49.2 KB) and is downloaded once. Page code is mostly one file, `services/catalog.js`, so splitting it would save a few KB on a first visit.

## Day 5 — 30 December 2026 — messages, forms, filters and search

Line numbers are those before today's change.

| Finding | Source | The shop before | Worth doing? |
|---|---|---|---|
| Shoppers put price and features into the search words; many sites ignore them. | [Baymard: search query types](https://baymard.com/blog/ecommerce-search-query-types) | `services/api.js:109-127` looked for the whole text as one phrase, so "laptop under 30k" found nothing. | Yes, done: "under / above" with an amount is a price limit. |
| A search with no result should offer a way on, not a dead end. | [Baymard: no-results page](https://baymard.com/blog/no-results-page) | `services/catalog.js:636-642` offered only "Browse All Laptops". | Yes, done: closest matches and "Ask us on WhatsApp". |
| Error messages should say which rule failed, and go away once the field is right. | [Baymard: adaptive error messages](https://baymard.com/blog/adaptive-validation-error-messages), [inline validation](https://baymard.com/blog/inline-form-validation) | One message such as "Invalid Indian phone number" (`services/forms.js:19`), in a box or toast away from the field. | Yes, done. |
| Status messages must reach screen readers without moving focus, through a region that already exists. | [W3C ARIA22](https://www.w3.org/WAI/WCAG22/Techniques/aria/ARIA22) | Toasts had no role (`services/forms.js:92-123`). | Yes, done. |
| Buyers of refurbished laptops complain most about condition, battery and warranty not being as described. | [Digit's buying guide](https://www.digit.in/features/laptops/the-complete-guide-for-buying-refurbished-laptops-in-india.html), [a consumer complaint](https://www.consumercomplaints.in/it-zone-nehru-place-new-delhi-sold-refurbished-laptop-as-new-false-warranty-claims-c3544925) (one person's account) | Condition grades are explained; battery health and real photos are missing. | Needs real shop facts: already under "Ideas for the owner". |
| Some Indian refurbished sellers show a side-by-side comparison. | [Budli](https://buy.budli.in/pages/laptop-buying-guide) (seen in search results only) | No comparison. | Later: added to the backlog. |

## Day 4 — 29 December 2026 — database

Read through search results only: quotes were not checked against the full pages. Line
numbers are from before today's changes.

| Finding | Source | The shop before today | Decision |
|---|---|---|---|
| Buyers in India get stuck on a warranty claim because the bill has no serial number; sellers such as Cashify ask for it to prove the laptop and the dates | [HP community](https://h30434.www3.hp.com/t5/Notebook-Hardware-and-Upgrade-Questions/Laptop-warranty-issue-purchase-from-flipkart/td-p/7590524), [Cashify](https://www.cashify.in/refurbished-warranty-policy) | Our policy asks for the order and serial number too (`pages/policy-warranty.html:76`), but the shop stored no serial number | **Done** (own finding): serial number on the order, search by it |
| A written record with model, serial number, warranty period and date protects both sides | [Used Computer India](https://usedcomputerindia.com/blog/our-blog-1/how-to-verify-the-warranty-on-refurbished-laptops-purchased-in-india-12) | An order did not remember the warranty; changing the product changed the answer | **Done** (own finding): the promised months are kept, and "Send Warranty on WhatsApp" |
| A transaction makes several changes happen together or not at all, but costs more than a single write | [MongoDB](https://www.mongodb.com/docs/manual/core/transactions-in-applications/) | Stock was taken first and put back by code, so a function stopped halfway lost a laptop from the stock (`server/src/routes/orders.js`, day 2 "not checked") | **Done** (own finding) for ordering and cancelling only |
| The Node driver ignores `timeoutMS` for `withTransaction` and keeps trying for two minutes | own test, driver 7.9.1 | — | **Done**: our own limit of 8 seconds |
| Serverless: one client outside the handler, a small pool, idle connections closed after about a minute | [MongoDB](https://www.mongodb.com/docs/atlas/manage-connections-aws-lambda.md) | Reused, at most 5, idle ones never closed (`netlify/functions/api.mjs`) | **Done** |
| The free Atlas plan allows 500 connections | [MongoDB](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/) | 5 per copy of the function | Kept |
| Free Atlas clusters are paused after 30 days without use; backups are a paid preview (daily, up to $3 a month) | [limits](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/), [backups](https://www.mongodb.com/docs/atlas/backup/cloud-backup/free-cluster-backup/) | Orders exist only in the database; the admin backup leaves them out | Backlog day 8 already has it; idea for the owner |
| Index fields: exact matches first, then the sort order | [MongoDB](https://www.mongodb.com/docs/manual/tutorial/equality-sort-range-guideline/) | Orders were sorted without an index | **Done**, checked with `explain` |
| A unique index can't be built over existing duplicates; add it on a new field first | [Mongoose issue](https://github.com/Automattic/mongoose/issues/10738) | `idempotencyKey` was not unique | **Done** with a new field |
| Shopify removes the customer from an order but keeps items, date and value | [Shopify](https://help.shopify.com/en/manual/privacy-and-security/privacy/processing-customer-data-requests) | Deletion is promised (`policies/privacy.md:26`) but was impossible | **Done** the same way |
| India's data-protection rules on erasure apply from May 2027; other laws, such as tax, can require keeping records | [Taxmann](https://www.taxmann.com/post/blog/data-retention-erasure-dpdp-act), [Mondaq](https://www.mondaq.com/data-retention-and-deletion-under-the-dpdp-act-how-long-can-businesses-retain-personal-data-in-india/1844062) | — | Never automatic; the dialog reminds the owner about bills. Not legal advice |

## Day 3 — 28 December 2026 — design

Read through search results only: quotes were not checked against the full pages. Line
numbers are from before today's changes.

| Finding | Source | The shop before today | Decision |
|---|---|---|---|
| The area around "Add to Cart" is one of the weakest parts of most product pages, and is studied closely before buying | [Baymard](https://baymard.com/blog/current-state-ecommerce-product-page-ux) | On a phone the buttons came after the photo, the whole table and two more blocks (`pages/laptop-detail.html:106-138`) | **Done**: under the price, with promises right below |
| A buy button that stays on screen helped one shop's sales by about 4% (one agency's own case, not neutral research) | [The Good](https://thegood.com/insights/sticky-add-to-cart/) | None | **Done** on phones and tablets, only while the main buttons are out of view |
| For products bought on specifications, show each one on its own line, in the same order, so items can be compared in the list | [Baymard](https://baymard.com/guidelines/2269-list-layout-for-spec-heavy-products) | They flowed into uneven columns that differed from card to card (`components/product-card/product-card.css:217`) | **Done** (own finding, not on the checklist) |
| Condition grades are not standard: each seller means something else by "Good" or "Grade B" | [Laptop Outlet](https://www.laptopoutlet.co.uk/blog/refurbished-laptop-grades.html), [Box](https://box.co.uk/blog/refurbished-laptop-grades) | Meaning shown only in the FAQ and on product pages; nothing where laptops are chosen | **Done**: "What do Excellent, Good and Fair mean?" on the laptop list (own finding) |
| Some sellers tie the grade to battery health | same search | Not measured or shown | Idea for the owner |
| Looking through the shop as a customer: every product says "Laptop Image Placeholder" | own check | `assets/images/placeholder-laptop.svg` | **Done**: a colourful drawing that says "No photo yet", and "Ask for real photos on WhatsApp" (own finding). Real photos: idea for the owner |
| India's rules on fake reviews cover any site that publishes reviews; breaking them can count as an unfair trade practice. (News from 2022–23; the current legal state was not confirmed.) | [The Quint](https://www.thequint.com/what-we-know/online-fake-reviews-government-guidelines-for-e-commerce-companies), [Outlook Business](https://business.outlookindia.com/news/centre-to-make-framework-against-fake-reviews-mandatory-for-ecommerce-platforms) | Four invented reviews (`services/catalog.js:321-326`) | **Done**: removed; the owner adds real ones, with a reminder on the screen |
| Google shows no stars for reviews a business publishes about itself | [Google Search Central](https://developers.google.com/search/blog/2019/09/making-review-rich-results-more-helpful) | No review data for search engines | Kept that way |
| Tell customers which filters are on; more than a quarter of shops don't | [Baymard](https://baymard.com/blog/current-state-product-list-and-filtering) | No sign on phones | **Done**: "Filters & Sort (2)". Removable labels for each filter: backlog, day 5 |
| `content-visibility: auto` needs a size close to the real one, or the page jumps while scrolling | [Chrome](https://developer.chrome.com/docs/modern-web-guidance/guides/performance/defer-rendering-heavy-content) | Used on touch screens with a size of 660 px | Kept, size brought in line with the shorter cards |

## Day 2 — 27 December 2026 — errors, health and orders

Read through search results: the pages themselves could not be opened from here, so
nothing was checked against the full text. Line numbers are from before today's changes.

| Finding | Source | The shop before today | Decision |
|---|---|---|---|
| Buyers of refurbished laptops complain about orders cancelled without being told. One consumer commission made Amazon pay for cancelling a confirmed laptop order. (Complaint sites: individual, unverified stories.) | [Consumer helpline](https://consumerhelpline.gov.in/public/successstorydetails/82), [Consumer Complaints](https://www.consumercomplaints.in/bycompany/hilaptop-com-a574245.html), [The Better India](https://www.thebetterindia.com/247534/odisha-consumer-complaint-amazon-supriyo-lawyer-law-student-laptop-cancelled-asus-customer-care-how-to-information-vid01/amp/) | No way to cancel an order at all (`server/src/repositories/orderRepository.js:16`) | **Done**: "Tell Customer on WhatsApp" on each cancelled order, with the message written |
| Re-check price and stock just before the order completes, say what changed and why, and let the customer go on with the rest | [Stripe](https://docs.stripe.com/agentic-commerce/for-sellers/handle-checkout-failures), [PowerReviews](https://powerreviews.com/?p=12697), [Baymard](https://baymard.com/blog/apply-changes-instantly-and-close-by) | A sold-out item stayed in the cart and blocked every try; a new price was charged without a word (`services/orders.js:75-82`) | **Done** at checkout |
| A request that may have been received must be safe to repeat; answer 409 while the first is still running | [IETF draft](https://datatracker.ietf.org/doc/html/draft-ietf-httpapi-idempotency-key-header) | A lost answer showed "Failed to fetch", and a reload made a second order (`pages/checkout.html:152`) | **Done**: clear message, same key after a reload |
| Keep what the customer typed, and say exactly what is wrong | [Baymard: data](https://baymard.com/learn/checkout-flow-ux-optimization), [Baymard: messages](https://baymard.com/blog/adaptive-validation-error-messages) | Details were kept, but the owner read "Validation failed" (`server/src/routes/products.js`) | **Done** for API messages. Messages next to each field: days 5 and 7 |
| A cheap check hides a real outage, a deep one should have a time limit; monitors should watch more than the homepage | [AWS](https://www.amazonaws.cn/en/blog-selection/choosing-the-right-health-check-with-elastic-load-balancing-and-ec2-auto-scaling/), [Notifier](https://notifier.so/guides/best-uptime-monitoring-for-e-commerce/) | `/health` always said OK (`netlify/functions/api.mjs:66`) | **Done**, also shown on the Dashboard. Outside alerts: owner idea |
| Personal data often enters logs through error messages; strip it, and line breaks that fake log lines | [OWASP Logging](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html), [Safeguard](https://safeguard.sh/resources/blog/what-must-never-appear-in-application-logs-checklist) | The whole error went to the host's log (`server/src/app.js:107`) | **Done**: the same scrubbing for the log and the database |
| Errors from other sites' scripts arrive as "Script error." with no detail | [MDN](https://developer.mozilla.org/docs/Web/API/GlobalEventHandlers/onerror), [Sentry](https://blog.sentry.io/what-is-script-error/) | Nothing was recorded | **Done**: left out, with browser extensions and lost connections |
| `AbortSignal.timeout` is recent, and browsers disagree on the error's name | [MDN](https://developer.mozilla.org/docs/Web/API/AbortSignal/timeout_static) | Requests had no time limit (`services/apiClient.js:57`) | **Done** with `AbortController`, which older phones have |
| Netlify's documentation gives functions 60 seconds; older posts say 10 or 26 | [Netlify](https://docs.netlify.com/build/functions/configuration/) | The database gets 8 seconds to connect | Kept, as it is safe under either limit |
| India's e-commerce rules forbid a cancellation fee unless the seller pays one too | [SCC Online](https://www.scconline.com/blog/post/2020/07/24/consumer-protection-e-commerce-rules-2020-comes-into-force-no-cancellation-charges-on-consumers-cancelling-after-confirming-purchase-read-notification/) | The shop charges none | Nothing to do |

## Day 1 — 26 December 2026 — security

Read through search results: this environment blocks opening the pages themselves, so
quotes were not checked against the full pages. Line numbers are from before today's changes.

| Finding | Source | The shop before today | Decision |
|---|---|---|---|
| Fake cash-on-delivery orders are a known problem for small Indian shops. Confirming on WhatsApp or by phone, and watching for repeat orders from one number, are the usual remedies. (Most figures come from companies selling such tools.) | [Shipmozo](https://www.shipmozo.com/blog/cod-fraud-in-indian-e-commerce), [Razorpay](https://razorpay.com/blog/cash-on-delivery/), [ClickPost](https://www.clickpost.ai/blog/ecommerce-fraud-statistics-india) | The owner got a phone link and had to spot duplicates and type every message (`services/admin/pages/orders.js:51`) | **Done**: "Confirm on WhatsApp" with the message written, and an "N open orders from this phone" label |
| Junk phone numbers are part of the same problem | as above | The API took any 10 or more digits, such as 0000000000 (`server/src/routes/orders.js:37`) | **Done**: must be a possible Indian mobile number |
| Log sign-ins and failures. A right password with a wrong second step can mean the password has leaked. | [OWASP MFA](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html), [OWASP Authentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) | Nothing was recorded; the owner could not know about attempts | **Done**: Recent Sign-Ins, with that case in red |
| One IPv6 connection can use a new address for every request, so limits must count the /64 block | [nginx mailing list](https://mailman.nginx.org/pipermail/nginx/2021-April/060555.html) | The lockout used the full address (`server/src/auth.js:123`), so IPv6 visitors could avoid it | **Done** for login and orders |
| A code must be accepted only once, and older ones refused after it; update that record atomically | [RFC 6238 §5.2](https://datatracker.ietf.org/doc/html/rfc6238), [OWASP MFA](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html), [NIST 800-63B](https://pages.nist.gov/800-63-4/sp800-63b/authenticators/) | No two-step sign-in | **Done** as part of checklist point 9 |
| `script-src` without `unsafe-inline` also blocks `onclick=""`; `base-uri`, `form-action` and `frame-ancestors` have no fallback and must be set | [MDN CSP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy) | No policy (`netlify.toml:32-36`) | **Done**, enforced after checking every page |
| Netlify can limit requests per function from code | [Netlify docs](https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/) | Not used | Backlog: plan eligibility not confirmed |
| Buyers of used laptops are told to check the serial number, BIOS password, company lock and written warranty | [Digit](https://www.digit.in/features/laptops/the-complete-guide-for-buying-refurbished-laptops-in-india.html), [ASUS India](https://www.asus.com/in/content/things-to-remember-when-buying-refurbished-laptop/) | Not addressed | Backlog and owner idea: needs shop facts |
| Cashify shows a named 32-point check, a grade explanation, a 15-day refund and a 6-month warranty | [Cashify](https://www.cashify.in/buy-refurbished-laptops/renewed-inspiron-3000-series-inspiron-3593-intel-core-i3-10th-gen-156-inch/234235) | Grade and warranty shown, no list of checks | Owner idea: only the owner can say what is tested |
| India's data-protection rules: clear notice, erasure, breach reporting, phased in to about May 2027 | [PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=2190655), [India Briefing](https://www.india-briefing.com/news/dpdp-rules-2025-india-data-protection-law-compliance-40769.html) | Generic `policies/privacy.md` | Backlog; the sign-in history keeps only a shortened address for 30 days |
