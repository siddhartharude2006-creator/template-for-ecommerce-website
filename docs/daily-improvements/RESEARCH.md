# Research log

What each daily run learned, newest first: finding, source, what the shop does today, and the decision.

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
