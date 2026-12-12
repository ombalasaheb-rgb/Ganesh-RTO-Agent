# Viraj Online Services — Step-by-Step Deployment & Setup Guide

This application is built as one unified codebase delivering:
- Responsive customer website (Marathi default, Hindi, English)
- Installable mobile app (PWA with Service Worker & Home Screen icon)
- Mobile-friendly Admin Panel for Ganesh Kamble (Google Sign-In protected)
- PostgreSQL database (Drizzle ORM on Cloud SQL; also compatible with Supabase PostgreSQL)
- Daily 9:00 AM IST reminder scheduler + WhatsApp Business API & MSG91/Fast2SMS support

---

## 1. Environment Variables (Configure in AI Studio Secrets or Hosting Panel)

Copy `.env.example` and configure the following secrets:

1. **Admin Access**
   - `ADMIN_EMAILS`: Comma-separated Google emails allowed into the Admin Panel (e.g., `ganeshkamble@gmail.com,ombalasaheb@gmail.com`).
2. **Public Website URL**
   - `APP_URL`: Your live domain (e.g., `https://virajonlineservices.in`). This URL is automatically appended to every WhatsApp & SMS footer.
3. **Database (PostgreSQL)**
   - In AI Studio / Cloud Run: `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD` are provisioned automatically by Cloud SQL.
   - If deploying on Supabase / external Postgres: point the `SQL_*` parameters to your Postgres host and push the schema with `npx drizzle-kit push --config=src/db/drizzle.config.ts`.
4. **WhatsApp Business Cloud API (Optional — Automatic Dispatch)**
   - Create a Meta App at [developers.facebook.com](https://developers.facebook.com) and add the WhatsApp product.
   - Set `WHATSAPP_PHONE_NUMBER_ID` and `WHATSAPP_API_TOKEN`.
   - If not configured yet, the Admin Panel automatically provides **one-tap WhatsApp buttons** (`wa.me/91...`) pre-filled in the customer's language!
5. **SMS Gateway — Fast2SMS or MSG91 (Optional)**
   - **Fast2SMS**: Set `SMS_PROVIDER="fast2sms"` and `FAST2SMS_API_KEY`.
   - **MSG91**: Set `SMS_PROVIDER="msg91"`, `MSG91_AUTH_KEY`, `MSG91_TEMPLATE_ID`, and `MSG91_SENDER_ID="VIRAJR"`.

---

## 2. Database Schema Overview (`src/db/schema.ts`)

| Table | Purpose |
| :--- | :--- |
| `users` | Authorized admin accounts synced from Firebase Google Sign-In |
| `services` | Editable RTO services, fees, vehicle choices, and multilingual document checklists |
| `applications` | Online + walk-in customer applications, tracking IDs, status, milestone dates, and last-4 Aadhaar |
| `documents` | Metadata for private uploaded files stored outside the public web root (`private_uploads/`) |
| `payments` | Fee payments with auto-numbered receipt IDs (`RCP-2026-0001`) |
| `reminder_logs` | Audit trail of sent/pending WhatsApp & SMS reminders |
| `app_settings` | Editable reminder rules (30-day LL wait, 2-year Heavy Licence, 30-day renewals, shop details) |

---

## 3. Go Live on Google (Cloud Run + Google Search + Google Maps)

1. **One-Click Live Deploy on Google Cloud Run**:
   - In the top-right bar of Google AI Studio, click **Deploy** (or **Share App**) to publish your live website to Google Cloud Run with your Cloud SQL PostgreSQL database and Firebase Authentication already connected.
   - Your public Google Cloud Run link is: `https://ais-pre-6po3fnwy5zoqsf6yxdvv7n-771605236675.asia-southeast1.run.app`
2. **Custom Domain (Optional)**:
   - Connect `virajonlineservices.in` in Google Cloud Run → **Manage Custom Domains** and set `APP_URL=https://virajonlineservices.in`.
3. **List on Google Search (Google Search Console)**:
   - Open [search.google.com/search-console](https://search.google.com/search-console) and add your live URL.
   - Copy the HTML tag verification code into the `GOOGLE_SITE_VERIFICATION` secret (if using HTML tag verification) and redeploy.
   - Under **Sitemaps**, submit `sitemap.xml` (already live at `/sitemap.xml` along with `/robots.txt` and Schema.org `LocalBusiness` structured data).
4. **Add to Google Maps (Google Business Profile)**:
   - Open [business.google.com](https://business.google.com) for **Viraj Online Services, New RTO Office, Gate No. 1, Vijapur Road, Solapur** and paste your live website URL so Solapur customers searching *"RTO agent Solapur"* can tap straight into your website & app.
5. **Install Mobile App on Ganesh's & Customers' Phones**:
   - **Android Chrome**: Open the live website and tap **Install App** (or Chrome menu → *Add to Home screen*).
   - **iPhone Safari**: Open the live website → tap **Share** → **Add to Home Screen**.
6. **Daily 9:00 AM IST Automatic Reminders**:
   - The built-in `node-cron` scheduler runs at `09:00` (`Asia/Kolkata`).
   - On serverless scale-to-zero deployments, optionally add a Google Cloud Scheduler HTTP trigger calling `POST /api/admin/reminders/run-daily` at `0 9 * * *` IST, or tap **Run Daily Check** inside the Admin Dashboard each morning.
