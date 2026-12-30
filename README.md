# Laptop Shop: E-commerce Website Template

A website template for a local laptop shop: a storefront for customers and an admin panel for the owner. You can adapt it for other small shops.

## Screenshots

**Home page**

![Home page with the refurbished laptops banner](docs/screenshots/home.png)

**Laptop list with filters**

![Laptop list with filters for brand, budget, RAM and more](docs/screenshots/laptops.png)

**Product page**

![Product page with price, condition, warranty and order buttons](docs/screenshots/product.png)

## Features

**For customers**
- Browse laptops, accessories and repair services, with search and filters
- Cart and wishlist
- Checkout with store pickup or local delivery by PIN code
- Pay the owner directly by cash or UPI (there is no online payment gateway)
- Ask about a product on WhatsApp

**For the shop owner** (`/admin/`)
- Add and edit products, with photo upload
- Quick stock updates
- Manage orders, serial numbers and warranty messages
- Manage delivery PIN codes, website text, reviews and shop settings
- Optional two-step sign-in

Some admin features, such as reviews and the website health check, need the database.

## Built with

- HTML, CSS and JavaScript, built with [Vite](https://vite.dev)
- Node.js, Express and MongoDB (Mongoose) for the API
- Netlify for hosting, with the API running as a Netlify Function

## Run it locally

You need [Node.js](https://nodejs.org) 20.19 or newer.

```bash
git clone https://github.com/siddhartharude2006-creator/template-for-ecommerce-website.git
cd template-for-ecommerce-website
npm install
npm run dev
```

The site opens at `http://localhost:3000`. It reads products from `product-data/`, so no database is needed to try the storefront.

To run it with MongoDB, follow [server/README.md](server/README.md).

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run build:all` | Builds the storefront and admin panel into `exports/` |
| `npm test` | Runs the tests for the storefront and admin panel |

## Use it for your own shop

1. Change the shop name, address, contact details and delivery PIN codes in `content/shop-settings.json`.
2. Replace the products in `product-data/`.
3. Deploy to Netlify. The build settings are in `netlify.toml`.
4. For the database version, set `MONGODB_URI`, `ADMIN_PASSWORD` and `SESSION_SECRET` in Netlify's environment variables.

The [admin quick start guide](docs/admin-quickstart.md) explains day-to-day use.

## Project layout

| Folder | Contents |
|---|---|
| `pages/` | Storefront and admin pages |
| `components/` | Reusable interface parts |
| `services/` | Cart, orders, search and other logic |
| `server/` | Express and MongoDB API |
| `product-data/` | Product catalogue as JSON files |
| `tests/` | Automated tests |
