# Laptop Shop Admin — Quick Start Guide

## 1. First Sign In
1. Open `/admin/` in your browser (for example, `http://localhost:3000/admin/`).
2. Enter the admin password:
   - **Live website (database mode):** the `ADMIN_PASSWORD` set in your Netlify environment variables (see `server/README.md`).
   - **File mode (no database):** the password whose SHA-256 hash is stored in `services/admin-config.js`. If you don't know it, set a new hash there (the old `changeme123` default no longer works).
3. In file mode, go to **Settings & Backup → Change Admin Password** and choose your own password right away.

> **Tip:** If you use Chrome or Edge, click **Connect Shop Folder** in the top bar once and pick your shop folder so saves go straight into your project folder automatically.

### Two-step sign-in (recommended, live website only)
With this on, a stolen password is not enough to get into your shop.
1. Open **Settings & Backup → Two-Step Sign-In** and click **Create My Setup Key**.
2. Add the key to an authenticator app on your phone, then type the 6-digit code to test it.
3. In Netlify, open your site's **Environment variables**, add `ADMIN_TOTP_SECRET` with exactly the value shown in the last step, and redeploy.

Keep a copy of that value somewhere safe. **Lost your phone?** Delete `ADMIN_TOTP_SECRET` in Netlify and redeploy; your password alone works again.

**Recent Sign-Ins** on the same page lists who signed in or tried to. "Right password, wrong code" or "Right password, no code entered", when it wasn't you, means someone knows your password: change `ADMIN_PASSWORD` in Netlify and redeploy. That also signs everyone out.

---

## 2. Add or Edit a Product
1. Click **Products → + Add Product**.
2. Choose the type: **Laptop**, **Accessory**, or **Repair / Upgrade Service**.
3. Fill in the name, price, stock, and specifications.
4. Drag and drop product photos (photos are automatically resized and optimized).
5. Click **Save Product**.

**Delete** removes a product. **Undo** at the top of the list brings it back, until you leave the page.

---

## 3. Quick Stock Update
1. Open **Quick Stock** from the menu.
2. Type the new stock number in any row (or press **Enter** on a row).
3. Click **Save All Changes** at the top right.

If something was sold while you were typing, your number is not saved and the row shows the new stock. Check it and save again.

---

## Orders: know when one arrives
While the admin is open, it looks for new orders every minute. **Orders** in the menu shows how many are to do, and **New order** appears at the top. On a computer you can also press **Turn On Computer Notifications** on the Dashboard; phones do not allow this from a web page. When the admin is closed nothing can tell you, so look in now and then.

### Tell customers when it is ready
1. Press **Mark Ready** when a laptop can be collected, or **On Its Way** when a delivery leaves.
2. Press **Tell Customer It Is Ready**. WhatsApp opens with the shop's address, hours and the amount already typed.

Customers see the same under **Track Your Order** on the website, with their order number and phone number. It never shows a name or address.

---

## Orders: check before you set a laptop aside, cancel if nobody comes
Click **Confirm on WhatsApp** on an order to open a chat with the customer, with the order details and a request to reply YES already typed. A label such as **3 open orders from this phone** points out possible duplicate or fake orders.

If a customer never comes or changes their mind, click **Cancel Order**. The items go back in stock and the order moves to the **Cancelled** tab, where **Tell Customer on WhatsApp** opens a chat with the message typed. Cancelled by mistake? Press **Undo**, or **Bring Order Back** in the Cancelled tab. That works while its items are still in stock.

### When you hand over a laptop
1. Click **Serial Number & Note** and type the serial number from the sticker under the laptop. The note is only for you, for example "paid ₹5,000 advance".
2. Click **Mark as Done**. The warranty starts that day and runs for the months shown on the product when it was ordered. Pressed it by mistake? **Undo** or **Reopen**. If you press **Reopen** and later mark it as done again, the warranty starts again from that day.
3. In the **Done** tab, click **Send Warranty on WhatsApp**. The customer gets the serial number and the last day of the warranty.

When someone comes back with a laptop, type the serial number, phone number or name in **Find an order**, and compare the serial number with the laptop. Orders placed before this was added show no warranty date.

### When a customer asks you to delete their data
Open their finished order and click **Remove customer details**. Name, phone, email, address and your note are removed for good; items and totals stay. Do it for each of their orders. Bills and WhatsApp chats outside the website are not touched, and you may have to keep bills for tax.

---

## Is my website working?
**Dashboard → Website Health** (live website only) shows whether the website and its database are answering, and what went wrong in the last 30 days, including errors in customers' browsers. If a customer quotes a six-character code from an error message, look for it under **Details for your developer**.

To be told by email when the shop is down, an uptime service can watch `https://your-site/health?deep=1`. Check that its free plan allows business use.

---

## Customer reviews
Live website only. The homepage shows the 12 newest reviews that are not hidden, and no review section at all while there are none.

1. Open **Reviews** and click **Add Review**.
2. Enter the customer's name, stars, own words and date. A link to the original, for example on Google Maps, is optional.
3. **Hide** takes a review off the homepage and keeps it. **Delete** removes it; **Undo** brings it back, until you leave the page.

Only add what real customers told you, and ask them first. Reviews are not part of the backup file yet.

---

## 4. Manage Delivery PIN Codes
1. Open **Delivery PIN Codes**.
2. Add a single 6-digit PIN code, or paste multiple comma-separated PIN codes and click **Add All Valid PIN Codes**.
3. Click **×** next to any PIN code to remove it. **Undo** brings it back, until you leave the page.

---

## 5. Website Text Drafts
Open **Website Text Drafts**, choose a page, edit the text and click **Save Draft**. This does not change your live website: send the saved file to whoever looks after your website.

---

## 6. Backup & Restore
**Download a backup:** open **Settings & Backup** and click **Download Backup (ZIP)**. It has your products, shop details, delivery areas and Website Text drafts. If anything cannot be read, no file is made and the page says why.

On a live website (database mode) the file also has every order, as `orders.csv` (opens in Excel) and `orders.json`:
- **Keep the file private.** It holds customers' names, phone numbers, emails and addresses. Delete old copies you no longer need; they still have the details of customers you removed later.
- Uploaded photos (only links to them) and reviews are **not** in the file.

**Restore a backup:** click **Restore from Backup (ZIP / JSON)** and choose the file. Older backup files work too. On a live website:
1. The page first shows how many products will be added or overwritten, and whether your shop details are replaced. Nothing changes until you click **Restore Now**.
2. Products you still have keep **today's stock number**, so sales made since the backup are not undone. Products you had deleted come back with the stock number from the backup; check it.
3. Nothing is deleted, and orders are never restored or changed.
4. Anything that could not be restored is listed by name on the page. You can restore the same file again.

There is no undo button, so download a new backup before you restore an old one. In file mode, a restore only changes this browser, and you publish it as usual.
