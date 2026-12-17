# Laptop Shop Admin — Quick Start Guide

## 1. First Sign In
1. Open `/admin/` in your browser (for example, `http://localhost:3000/admin/`).
2. Enter the admin password:
   - **Live website (database mode):** the `ADMIN_PASSWORD` set in your Netlify environment variables (see `server/README.md`).
   - **File mode (no database):** the password whose SHA-256 hash is stored in `services/admin-config.js`. If you don't know it, set a new hash there (the old `changeme123` default no longer works).
3. In file mode, go to **Settings & Backup → Change Admin Password** and choose your own password right away.

> **Tip:** If you use Chrome or Edge, click **Connect Shop Folder** in the top bar once and pick your shop folder so saves go straight into your project folder automatically.

---

## 2. Add or Edit a Product
1. Click **Products → + Add Product**.
2. Choose the type: **Laptop**, **Accessory**, or **Repair / Upgrade Service**.
3. Fill in the name, price, stock, and specifications.
4. Drag and drop product photos (photos are automatically resized and optimized).
5. Click **Save Product**.

---

## 3. Quick Stock Update
1. Open **Quick Stock** from the menu.
2. Type the new stock number in any row (or press **Enter** on a row).
3. Click **Save All Changes** at the top right.

---

## 4. Manage Delivery PIN Codes
1. Open **Delivery PIN Codes**.
2. Add a single 6-digit PIN code, or paste multiple comma-separated PIN codes and click **Add All Valid PIN Codes**.
3. Click **×** next to any PIN code to remove it.

---

## 5. Edit Website Text
1. Open **Website Text**.
2. Choose **Homepage Banner**, **About Us Page**, or **FAQ Page**.
3. Edit the text on the left, check the live preview on the right, and click **Save Changes**.

---

## 6. Backup & Restore
1. Open **Settings & Backup**.
2. Click **Download All Data (ZIP)** to save a full backup of your products, website text, and delivery settings.
3. Use **Restore from Backup (ZIP / JSON)** anytime to bring back a previous backup.
