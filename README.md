# PixelMart Server (Backend API)

Production-ready modular REST API for **PixelMart**, a multi-vendor digital asset marketplace built with **Node.js**, **Express**, **TypeScript**, and **MongoDB** (Native Driver, `pixelmart` database). Designed for server-enforced role-based access control (RBAC), Stripe Checkout verification, verified buyer reviews, admin moderation, affiliate/coupon workflows, and Gemini-powered product recommendations.

## Links & Deployment

- **Backend Repository:** https://github.com/joysoren-dev/pixelmart-server
- **Backend Live API (Vercel):** https://pixelmart-server-wine.vercel.app
- **Frontend Repository:** https://github.com/joysoren-dev/pixelmart-client
- **Frontend Live App (Vercel):** https://pixelmart-client-gamma.vercel.app

## Tech Stack

- **Runtime & Language:** Node.js, TypeScript (`tsx` in development, serverless/Node build for production)
- **Framework:** Express (modular domain routing)
- **Database:** MongoDB Native Driver (`pixelmart` database, aggregation pipelines & indexes)
- **Authentication & RBAC:** Better Auth with MongoDB Adapter + custom `requireAuth`, `verifyActiveUser`, and `verifyRole` (`admin`, `seller`, `buyer`) middlewares
- **Payments:** Stripe SDK (server-initiated Checkout sessions, webhook/payment verification, coupon validation)
- **AI:** Google Gemini API integration for prompt/budget-aware product recommendations
- **Tooling:** Git, GitHub, Vercel

## What Is Implemented

- **Users & RBAC:** Profile read/update, featured creators aggregation, wishlist toggle/list, buyer-to-seller upgrade applications, and seller verification requests; suspended/blocked users are denied protected actions.
- **Categories & Products:** Active category management, product CRUD, server-side search, filtering, sorting, pagination, seller ownership checks, and affiliate product/URL support.
- **Orders & Payments:** Stripe Checkout session creation and verification, buyer purchase history, seller sales/earnings tracking (10% platform commission / 90% net seller split), and authorized download checks.
- **Reviews & Coupons:** Public product review reads, verified buyer review CRUD with rating recalculation, admin review moderation (with required reason), and coupon validation/management.
- **Admin Console:** Aggregation-backed platform metrics, user role/status controls (with single-admin safeguard), seller application approvals, and product moderation (with mandatory rejection reason).
- **AI Recommendations:** `/api/ai/recommend` endpoint generating asset suggestions from marketplace data using server-side API keys.

## Authentication & Security Model

Protected Express routes validate Better Auth sessions/tokens server-side before handlers run, derive `userId` and `role` strictly from verified session data (never trusting client payloads), enforce resource ownership and active-account guards, and return `401`/`403` for unauthenticated, blocked, or unauthorized requests.

## Project Structure

```text
src/
├── config/          # db.ts, env.ts, stripe.ts
├── lib/             # Better Auth setup
├── middlewares/     # requireAuth, verifyActiveUser, verifyRole, errorHandler
├── modules/         # admin, ai, categories, coupons, orders, payments, products, reviews, users
├── app.ts           # CORS, auth handler, JSON parser, route mounting
└── server.ts        # Entrypoint & DB connection

## Environment Variables

Configure these in `.env` locally and in Vercel Project Environment Variables:

    PORT=5000
    MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/pixelmart
    BETTER_AUTH_SECRET=<secret>
    BETTER_AUTH_URL=https://pixelmart-server-wine.vercel.app
    CLIENT_URL=https://pixelmart-client-gamma.vercel.app
    STRIPE_SECRET_KEY=sk_test_...
    STRIPE_WEBHOOK_SECRET=whsec_...
    GEMINI_API_KEY=<gemini-api-key>

## Local Setup

* `git clone https://github.com/joysoren-dev/pixelmart-server.git`
* `cd pixelmart-server`
* `npm install`
* `npm run dev`

## Author & Contact

* **Developer:** Joy Soren
* **Portfolio:** https://joy-soren-portfolio.vercel.app
* **Email:** joysoren4@gmail.com
* **Phone:** +880 1850794723