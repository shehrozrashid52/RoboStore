# RoboStore Enhanced

RoboStore is a full-stack robotics e-commerce web application for a Web Tech Lab Project. It uses HTML, CSS, JavaScript, Node.js/Express, order APIs, mail endpoints and database storage.

## Deliverables covered

- Web Application: responsive product catalogue, category filters, cart, checkout and order tracking.
- Frontend: HTML, CSS and vanilla JavaScript.
- Backend: Node.js + Express API.
- Post/Mail API endpoints: `/api/orders`, `/api/contact`, `/api/product-request`.
- Database: JSON file database locally, PostgreSQL when `DATABASE_URL` is set on Railway.
- Domain/Hosting: Railway backend/full-stack deployment and Vercel-compatible configuration.
- Niche Based: robotics e-store for STEM kits, Arduino robotics, robot chassis and science projects.
- 3 to 4 unique features: cart checkout, payment method selection, live catalogue filtering/search/sort, product request + WhatsApp redirection, order tracking page.

## Main features

1. Dark premium gaming-hardware inspired UI.
2. Real robotics product images stored locally in `public/assets/products`.
3. Product categories, live search and sorting.
4. Shopping cart with quantity control and localStorage persistence.
5. Checkout form that submits to the backend.
6. Payment method selection: Cash on Delivery, EasyPaisa, JazzCash, Bank Transfer.
7. Order data saved to a local JSON database or PostgreSQL.
8. Order notification emailed to owner email when SMTP credentials are configured.
9. Customer confirmation email if the customer enters an email.
10. Thank-you and order-tracking page.
11. Contact form and product request form.
12. WhatsApp redirection feature.

## Project structure

```text
RoboStore_Enhanced/
├── public/
│   ├── index.html
│   ├── thank-you.html
│   ├── css/style.css
│   ├── js/app.js
│   ├── js/products.js
│   ├── js/products.data.json
│   └── assets/products/
├── data/
├── db.js
├── server.js
├── package.json
├── railway.toml
├── vercel.json
├── .env.example
└── README.md
```

## Run locally

```bash
npm install
cp .env.example .env
npm start
```

Open:

```text
http://localhost:3000
```

## Email setup

Use a Gmail App Password, not your normal Gmail password.

```env
OWNER_EMAIL=production.orderplacement@gmail.com
EMAIL_USER=your-gmail@gmail.com
EMAIL_PASS=your-16-character-gmail-app-password
SITE_URL=http://localhost:3000
```

If email credentials are not configured, orders still save successfully, but email sending is skipped.

## Railway deployment

1. Push the project to GitHub.
2. Open Railway and create a new project from the GitHub repo.
3. Add environment variables from `.env.example`.
4. Add PostgreSQL if required and set `DATABASE_URL`.
5. Deploy. Railway will run `npm start`.

## Vercel deployment

1. Push the project to GitHub.
2. Import the repo in Vercel.
3. Add the same environment variables.
4. Deploy using the included `vercel.json`.

Railway is recommended for the backend because the database/email API stays simpler for a lab demonstration.

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Check server and database mode |
| GET | `/api/products` | Return product catalogue |
| POST | `/api/orders` | Save order and send email notification |
| GET | `/api/orders/:orderId` | Track order by order ID |
| POST | `/api/contact` | Save/send contact message |
| POST | `/api/product-request` | Save/send custom product request |

## Data source note

Product names, prices and robotics store inspiration were taken from the ScienceStore.pk robotics category/product pages for academic lab use. Images are stored locally for stable project demonstration.
