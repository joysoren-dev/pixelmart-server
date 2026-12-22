# PixelMart Server (Backend API)

Production-ready modular REST API for **PixelMart**, a digital marketplace built with **Node.js**, **Express**, **TypeScript**, and **MongoDB (Native Driver)**. Designed for role-based workflows, Stripe Checkout verification, verified buyer reviews, admin moderation, and Gemini-powered product recommendations.

## Links & Deployment

- **Backend Repository:** `https://github.com/joysoren-dev/pixelmart-server` 
- **Backend Live API (Vercel):** Pending deployment — add Vercel URL once deployed
- **Client Repository:** Pending link — add frontend repo URL when ready
- **Client Live App:** Pending link — add deployed frontend URL when ready

## Tech Stack

- **Runtime & Language:** Node.js, TypeScript (`tsx` in development)
- **Framework:** Express
- **Database:** MongoDB (Native Driver, `pixelmart` database)
- **Authentication & RBAC:** Better-Auth with custom `requireAuth`, `verifyActiveUser`, and `verifyRole` (`admin`, `seller`, `buyer`) middlewares
- **Payments:** Stripe SDK (Checkout session creation & verification; supports `sk_test_` / `rk_test_` sandbox keys)
- **AI:** Google Gemini API integration for prompt/budget-based recommendations
- **Tooling:** Git, GitHub, Vercel

## What Is Implemented

- **Users & RBAC:** Profile read/update, featured creators, wishlist toggle/list, buyer-to-seller upgrade flow, and seller verification requests.
- **Categories & Products:** Category management, product CRUD, search, filtering, pagination, and seller ownership checks.
- **Orders & Payments:** Stripe Checkout session flow, payment verification, buyer purchase history, seller sales/earnings tracking (10% platform fee / 90% net split), and authorized download checks.
- **Reviews & Coupons:** Public/product reviews, verified buyer review CRUD with rating recalculation, admin review moderation, and coupon validation/management.
- **Admin Console:** Platform stats aggregation, user role/status controls, seller application approval/rejection, and product/review moderation.
- **AI Recommendations:** `/api/ai/recommend` endpoint for asset suggestions.

## Project Structure

```text
src/
├── config/          # db.ts, env.ts, stripe.ts
├── lib/             # Better-Auth setup
├── middlewares/     # Auth, active user, role guards, errorHandler
├── modules/         # admin, ai, categories, coupons, orders, payments, products, reviews, users
├── app.ts           # CORS, auth handler, JSON parser, route mounting
└── server.ts        # Entrypoint & DB connection