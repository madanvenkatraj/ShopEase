# ShopEase — QA practice storefront

ShopEase is an e-commerce storefront built with React. It looks and behaves like a modern Indian online store: browse eight categories, search, filter and sort products, manage a cart and wishlist, check out, pay, track orders and download invoices, and run the store from an admin dashboard.

It is built for manual QA practice and demos. A small number of customer-facing defects are planted on purpose; they are documented separately, not in the app or this repository.

It works in two modes:

- **Demo mode (default).** A pure frontend. Everything is stored in the shopper's browser and you start signed in as the sample customer, Aarav Sharma, with a cart, wishlist, past orders and saved addresses. No backend or setup needed.
- **Supabase mode (optional).** Add two environment variables and ShopEase uses Supabase for real sign-up, sign-in, password reset, accounts, carts, wishlists, saved addresses, orders, contact messages and newsletter sign-ups.

## Tech stack

- React 19 with React Router 7
- Vite 8
- Plain CSS (custom properties, no UI framework)
- Self-hosted fonts via Fontsource (Bricolage Grotesque, Instrument Sans)
- Optional: Supabase (`@supabase/supabase-js`, loaded only in Supabase mode)

## Getting started

Requires Node.js 20.19 or newer (22 recommended).

```bash
npm install
npm run dev        # http://localhost:5173
```

Production build:

```bash
npm run build      # outputs to dist/
npm run preview    # serves dist/ at http://localhost:4173
```

A production build of demo mode is included in `dist/`.

## Deploying to Vercel

1. Push this folder to a GitHub, GitLab or Bitbucket repository.
2. In Vercel choose **Add New > Project** and import the repository. Vercel detects Vite automatically; `vercel.json` already sets the build command (`npm run build`), the output folder (`dist`), the single-page-app rewrite (so links like `/product/201` work on refresh) and long-term caching for hashed assets.
3. For demo mode, click **Deploy**. Nothing else is needed.
4. For Supabase mode, add the two environment variables below under **Settings > Environment Variables** before deploying (or redeploy after adding them).

You can also deploy from the command line with `npx vercel` (preview) or `npx vercel --prod`.

Other static hosts work too, as long as unknown routes fall back to `index.html`. `public/_redirects` covers Netlify.

## Supabase mode

### 1. Create the database

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor > New query**, paste the contents of `supabase/schema.sql` and click **Run**. It creates the tables, row level security policies (each shopper can only see and change their own data), a trigger that creates a profile for every new account, and the `delete_my_account` function used by Settings.

### 2. Configure authentication

In **Authentication > URL Configuration**:

- **Site URL:** your Vercel URL, for example `https://shopease.vercel.app`
- **Redirect URLs:** add `https://shopease.vercel.app/**` and `http://localhost:5173/**`

In **Authentication > Email Templates > Reset Password**, include the 6-digit code so the on-site reset form works, for example:

```html
<h2>Reset your ShopEase password</h2>
<p>Your code is <strong>{{ .Token }}</strong>. It expires in 1 hour.</p>
<p>Or <a href="{{ .ConfirmationURL }}">reset your password with this link</a>.</p>
```

Keep the email OTP length at 6 digits. If **Confirm email** is turned on (the default), new shoppers are asked to open the confirmation link before they can sign in.

### 3. Add the environment variables

Copy `.env.example` to `.env.local` for local development, and add the same values in Vercel:

```bash
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon or publishable key>
```

Both values are in Supabase under **Project Settings > API**. They are public client keys; the database is protected by the row level security in `schema.sql`. Never put the `service_role` key in this project.

When both variables are set, the store starts signed out, requires an account at checkout, and saves everything to Supabase. If they are missing or incomplete, it falls back to demo mode.

### What is stored where

| Data | Demo mode | Supabase mode |
| --- | --- | --- |
| Account, profile | Browser | `auth.users` and `profiles` |
| Cart, wishlist, addresses, preferences | Browser | `profiles` (a guest cart is merged in at sign-in) |
| Orders | Browser | `orders` |
| Contact messages | Not sent | `contact_messages` |
| Newsletter sign-ups | Not sent | `newsletter_subscribers` |
| Product catalogue, admin dashboard figures | Built in (`src/data`) | Built in (`src/data`) |

Payments are simulated in both modes. No real payment is taken.

## Pages

| Page | Route |
| --- | --- |
| Home | `/` |
| Login | `/login` |
| Registration | `/register` |
| Forgot password | `/forgot-password` |
| User profile | `/profile` |
| Product listing | `/products` (supports `?category=`, `?q=`, `?deals=1`) |
| Product details | `/product/:id` (ids 101–802) |
| Shopping cart | `/cart` |
| Checkout | `/checkout` |
| Payment | `/payment` |
| Order history | `/orders` |
| Wishlist | `/wishlist` |
| Contact us | `/contact` |
| Admin dashboard | `/admin` |
| Settings | `/settings` |

## Handy facts for demo mode

- **Sign in** with any valid email and a password of 6+ characters. Untick **Keep me signed in** to be signed out when the browser closes.
- **Forgot password** accepts any 6-digit code.
- **Coupons:** `SHOP10` (10% off) and `FLAT500` (₹500 off orders of ₹3,000 or more).
- **Delivery:** free on orders of ₹499 or more, otherwise ₹49. Express adds ₹99, same-day adds ₹149 (orders after 1 PM arrive the next day).
- **Payments** are simulated. Card numbers must be 16 digits (15 for Amex), with a future expiry date and a 3-digit CVV (4 for Amex).
- **Invoices** download as PDF from Order history.
- To start fresh, go to **Settings > Reset and delete > Reset demo data**, or clear the site data in your browser.
- Product photos load from the Unsplash CDN. If a photo can't load, a branded tile with the product's initials is shown instead.

## Project structure

```
src/
  components/   Header, Footer, ProductCard, Modal, Toasts, Breadcrumb, icons
  context/      StoreContext (cart, wishlist, orders, account, preferences, Supabase sync)
  data/         products.js and seed.js (catalogue, sample orders, admin figures)
  lib/          supabase.js (optional backend client, loaded on demand)
  pages/        one component per page
  styles/       global.css plus one stylesheet per page
  utils/        formatting, validation and PDF invoice helpers
public/         favicon, Netlify _redirects
supabase/       schema.sql for Supabase mode
vercel.json     Vercel build, rewrite and header settings
```
