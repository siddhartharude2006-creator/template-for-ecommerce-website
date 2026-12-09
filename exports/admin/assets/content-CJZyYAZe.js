import{a as d}from"./admin-shell-DTl6xwT-.js";const u=`# content/

All **text copy** for the website — ready to drop into pages/components.

**Put here as \`.md\` or \`.txt\` files:**
- Hero headlines, taglines, value propositions
- About Us story, mission, values
- Contact page copy (address, phone, WhatsApp, email, hours, map embed code)
- Policy summaries (shipping, returns, warranty, privacy, terms) — full text lives in \`policies/\`
- Service descriptions (repair, upgrades, trade-in)
- FAQ entries (Q&A pairs)
- SEO meta titles & descriptions per page
- Button/CTA labels (centralized for easy A/B tweaks)
- WhatsApp/Call button prefills (e.g., "Hi, I'm interested in the HP 15s...")

**Naming:** \`kebab-case-section.md\` (\`hero-headlines.md\`, \`about-us.md\`, \`footer-links.md\`).
**Do not put here:** product specs (those are in \`product-data/\` JSON), images, or code.`,h=`# About Us

## Our Story
We started Laptop Shop in 2020 with a simple mission: to make quality laptops accessible to everyone in our community. What began as a small repair service has grown into a trusted source for refurbished laptops, accessories, and professional repair services.

## Our Mission
To provide tested, graded laptops with reliable warranty and local support, making technology accessible to everyone in our community.

## Our Values
- **Quality** – Every laptop is tested, graded, and certified
- **Transparency** – Honest grading and pricing with no hidden costs
- **Support** – Local pickup and delivery with 6-month warranty
- **Integrity** – We stand behind every product we sell

## Visit Us
**Address:** [Shop Address], [City/Area]

**Hours:**
- Weekdays: 9:00 AM – 8:00 PM
- Saturdays: 10:00 AM – 7:00 PM
- Sundays: Closed

**Contact:**
- Phone: +91 98765 43210
- WhatsApp: 91 98765 43210
- Email: info@laptopshop.example
`,f=`# Frequently Asked Questions

## Laptop Questions

### Do refurbished laptops come with a warranty?
Yes, all our refurbished laptops come with a 6-month shop warranty covering motherboard, CPU, RAM, SSD, ports, keyboard, and trackpad functionality.

### How are laptops graded?
Laptops are graded as **Excellent** (like new, minimal signs of use), **Good** (light cosmetic wear, fully functional), or **Fair** (visible wear, fully functional). Each grade is clearly displayed on the product page.

### Can I upgrade RAM or SSD later?
Yes, most laptops have accessible RAM and SSD slots. However, we recommend checking the specific product specifications or consulting our technicians for compatibility.

### What payment methods do you accept?
We accept UPI, Credit/Debit/RuPay cards, Net Banking, Cash on Delivery (for approved PIN codes), and Cash at store pickup.

### How does local delivery work?
Local delivery is available for selected PIN codes with a charge of ₹99. Orders above ₹20,000 qualify for free delivery. Estimated delivery time is 24 hours within serviceable areas.

### How can I contact customer support?
You can reach us via WhatsApp at +91 98765 43210, email at support@apexlaptophub.in, or visit our shop during operating hours: Weekdays 9AM–8PM, Saturdays 10AM–7PM.

## Delivery Questions

### Can I return a product if I change my mind?
Yes, you can return products within 7 days of delivery if they are in original condition with all accessories. Please contact our customer service via WhatsApp to initiate the return process.

### Do you offer exchange services?
Yes, we offer exchange services for the same model if available, or upgrade to a higher condition grade at the price difference. Store credit is also available.

### What is your return window?
You have 7 days from the date of delivery to initiate a return. The product must be in original condition with all accessories and packaging.

## Service Questions

### How do I book a service?
You can book a service by filling out the service booking form on our website. A WhatsApp message will be generated with your details, and our team will contact you to schedule the service.

### What services do you offer?
We offer laptop repair, RAM upgrade, SSD upgrade, Windows installation, laptop cleaning, and trade-in/exchange services.
`,m=`# Hero Section Headlines

## Main Headline
Best Laptops Near You — New, Refurbished & Upgraded

## Subheadline
Tested, graded & ready to ship. 6-month shop warranty on every laptop.

## CTA Buttons
- Shop Laptops
- Shop Accessories
- Book a Service

## WhatsApp Prefill for Product Enquiry
"Hi, I'm interested in the <Product Name> (<slug>). Price: ₹<price>. Is it available? Does it come with <warrantyMonths>-month warranty?"

## WhatsApp Prefill for Service Booking
"Hi, I'd like to book a <service> for my <brand> <model>. Issue: <details>."

## WhatsApp Prefill for Order Confirmation (High-Value)
"Hi, I've placed order #<id> for <product>. Please confirm pickup/delivery."
`,l="admin_content_map",y=Object.assign({"../../content/README.md":u,"../../content/about-us.md":h,"../../content/faq.md":f,"../../content/hero-headlines.md":m}),c={};for(const[n,a]of Object.entries(y)){const s=n.split("/").pop();c[s]=a}function p(){try{return JSON.parse(localStorage.getItem(l)||"{}")}catch{return{}}}function v(){return["hero-headlines.md","about-us.md","faq.md"]}function b(n){const a=p();return typeof a[n]=="string"?a[n]:c[n]||""}async function w(n,a,{exportFile:s=!0}={}){const e=p();e[n]=String(a||""),localStorage.setItem(l,JSON.stringify(e));let t={method:"local",path:`content/${n}`};return s&&(t=await d(`content/${n}`,e[n],"text/markdown")),{filename:n,markdown:e[n],saveResult:t}}function A(n){const a=i=>i.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;"),s=String(n||"").split(/\r?\n/),e=[];let t=!1;const r=i=>a(i).replace(/\*\*(.+?)\*\*/g,"<strong>$1</strong>").replace(/\*(.+?)\*/g,"<em>$1</em>");for(const i of s){const o=i.trim();if(!o){t&&(e.push("</ul>"),t=!1);continue}o.startsWith("### ")?(t&&(e.push("</ul>"),t=!1),e.push(`<h4>${r(o.slice(4))}</h4>`)):o.startsWith("## ")?(t&&(e.push("</ul>"),t=!1),e.push(`<h3>${r(o.slice(3))}</h3>`)):o.startsWith("# ")?(t&&(e.push("</ul>"),t=!1),e.push(`<h2>${r(o.slice(2))}</h2>`)):o.startsWith("- ")?(t||(e.push("<ul>"),t=!0),e.push(`<li>${r(o.slice(2))}</li>`)):(t&&(e.push("</ul>"),t=!1),e.push(`<p>${r(o)}</p>`))}return t&&e.push("</ul>"),e.join(`
`)}export{v as a,b as l,A as r,w as s};
