# GlamGo – makeup artist marketplace (React + Supabase + Razorpay)

Customers find nearby makeup artists, book and pay online, shop makeup/skincare products, track orders and chat.
Artists manage services, prices, portfolio photos and availability. The owner (you) gets 10% of every booking and manages products, orders and coupons.

**Status:** this is a complete first version written without being run or tested on a live Supabase project.
Expect to fix small issues on first run. Test everything with Razorpay *test mode* first.

## 1. Supabase
1. Create a project at supabase.com.
2. SQL editor → paste and run `supabase/schema.sql`. (If `alter publication supabase_realtime...` errors, enable Realtime for the `messages` table in Dashboard → Database → Replication.)
3. Authentication → URL configuration: set Site URL to your app URL (`http://localhost:5173` for dev, your real domain later).
4. Log in once in the app with your own email, then in the SQL editor run:
   `update profiles set role='owner' where email='YOU@EXAMPLE.COM';`
   Refresh the app: the **Admin** tab appears.
5. Optional: enable `pg_cron` and schedule `select expire_unpaid()` every 5 minutes (see bottom of the schema) so unpaid booking slots are released after 15 minutes.

## 2. Razorpay (payments)
1. Create a Razorpay account and use **Test mode** keys first.
2. Install the Supabase CLI, then from this folder:
```
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase secrets set RAZORPAY_KEY_ID=rzp_test_xxx RAZORPAY_KEY_SECRET=xxx RAZORPAY_WEBHOOK_SECRET=choose_a_long_random_string
supabase functions deploy create-payment
supabase functions deploy refund-booking
supabase functions deploy razorpay-webhook --no-verify-jwt
```
3. Razorpay Dashboard → Webhooks → add `https://YOUR_PROJECT_REF.supabase.co/functions/v1/razorpay-webhook`, event **payment.captured**, secret = the `RAZORPAY_WEBHOOK_SECRET` you set.
4. Test cards/UPI: use Razorpay's test credentials from their docs.

## 3. Run the app
```
cp .env.example .env      # fill in Supabase URL and anon key (Settings → API)
npm install
npm run dev
```
Deploy: `npm run build`, then host the `dist` folder on Vercel/Netlify (add the two env vars there and add the URL in Supabase Auth settings).

## How money works
- All prices, coupons and the 10% commission are calculated **on the server** (`create_booking`, `place_order`). The browser cannot change them.
- The customer pays the full amount to your Razorpay account. The booking row records `commission` (yours) and `artist_payout` (the artist's 90%).
- A booking becomes `pending` only after the signed Razorpay webhook confirms payment. The artist then accepts or declines (decline = automatic full refund). After the job is marked completed, you pay the artist their `artist_payout`.

## Before you launch (not included)
- **Artist payouts:** currently manual (bank/UPI transfer using the Admin → Earnings and artists' booking data). To automate, use Razorpay Route / RazorpayX Payouts (needs artist KYC and bank details).
- Refunds for paid shop orders (cancel in Admin, then refund in the Razorpay dashboard), expiring unpaid online orders, GST invoices, terms/privacy pages, artist verification, push/email notifications.
- Mobile apps: wrap this web app with Capacitor (`npm i @capacitor/core @capacitor/cli`, `npx cap add android`) or rebuild the UI in React Native on the same Supabase backend.
- Get the SQL policies and edge functions reviewed before real money flows.

## Roles
- Customer: default. Artist: choose "Makeup artist" on the login screen. Owner: set in SQL (step 1.4).

---
## Update 2: artist verification, notifications, legal pages

**Run `supabase/migration_2.sql`** once in the Supabase SQL Editor (after schema.sql).
- Artists now stay hidden from customers until the owner approves them: Admin -> Artists -> Approve. Existing artists are auto-approved by the migration (delete that `update` line to review them too).
- In-app notifications (bell shows as "Alerts (n)") are created automatically for bookings, orders, messages and artist approval.
- Terms, Privacy and Refunds pages live at /terms, /privacy, /refunds. They are TEMPLATES: edit `src/pages/Legal.jsx` (cancellation windows, refund days) and set your real `BUSINESS` and `SUPPORT_EMAIL` in `src/lib.jsx`, then have a lawyer review them.

**Optional email notifications (Resend)**
1. Create a free account at resend.com and an API key. (Without your own verified domain, Resend only delivers to your own email, so verify a domain for real customers.)
2. Deploy: `supabase functions deploy send-notification-email --no-verify-jwt`
3. Secrets: `supabase secrets set RESEND_API_KEY=... WEBHOOK_SECRET=a_long_random_string SITE_URL=https://your-site.netlify.app MAIL_FROM="GlamGo <hello@yourdomain.com>"`
4. Supabase Dashboard -> Database -> Webhooks -> Create: table `notifications`, event `Insert`, type HTTP Request, method POST, URL `https://YOUR_PROJECT_REF.supabase.co/functions/v1/send-notification-email`, header `x-webhook-secret` = your WEBHOOK_SECRET.

**WhatsApp:** automatic WhatsApp messages need the WhatsApp Business API (Meta approval, paid templates) and are not included. Artists get a click-to-chat WhatsApp link next to each customer phone number in their booking list.

---
**Android app:** see `ANDROID.md` for building the Android app (APK / Google Play) with Capacitor.

---
## Update 3: passwords, private artist phone, booking cancellation

1. Run `supabase/migration_3.sql` in the SQL Editor (after migration_2.sql).
2. Deploy the new function: `supabase functions deploy cancel-booking` (needs the same Razorpay secrets as the other functions).
3. Supabase -> Authentication -> Providers -> Email: keep **Confirm email** on and set minimum password length to 8.
4. Supabase -> Authentication -> Email Templates: add `<p>Your code: <b>{{ .Token }}</b></p>` to **Confirm signup**, **Magic Link** and **Reset Password** (the app asks for these codes, which works on the website and in the Android app).
5. People who signed up earlier have no password yet: they use **Forgot password** once to set one.

How it works now
- Sign up / log in with email + password. Artists must enter a 10-digit phone number while signing up. It is stored in a separate table (`artist_private`) that only the owner and that artist can read. Customers and the public never see it.
- Owner: Admin -> Artists shows each artist's phone (tap to call or WhatsApp). The Approve button stays disabled until the artist has a phone number.
- Customers can cancel from My bookings. Refund: 48 hours or more before = 100%, 24-48 hours = 50%, under 24 hours = none (same as the Refunds page; change both together in `cancel-booking/index.ts` and `src/lib.jsx`). Times use India time.

---
## Deploy: GitHub + Vercel
1. Push this folder to a **private** GitHub repository (`.env` is git-ignored on purpose).
2. vercel.com -> Add New -> Project -> import the repository. Framework: **Vite** (detected automatically). Build command `npm run build`, output `dist`.
3. Before deploying, add Environment Variables (Settings -> Environment Variables):
   - `VITE_SUPABASE_URL` = your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase publishable (anon) key
4. Deploy. Then in Supabase -> Authentication -> URL Configuration set **Site URL** to your Vercel URL (and add `https://YOUR-APP.vercel.app/**` to Redirect URLs).
5. Every `git push` to `main` redeploys automatically. If you change an environment variable, redeploy.

Never put these in GitHub or in `VITE_` variables: the Supabase **service_role** key, Razorpay **secret** key, webhook secret, Resend API key. Those live only in Supabase function secrets (`supabase secrets set ...`).
