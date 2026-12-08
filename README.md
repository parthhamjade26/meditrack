# MediTrack 🩺

A personal health, vitals, and medication management web application built with **React**, **TypeScript**, **Tailwind CSS**, and **Supabase**. MediTrack enables users to track daily medications, scan physical prescriptions via OCR, monitor vital signs and symptoms, log doctor visits and operations, and receive automated push and nightly reminders.

---

## ✨ Key Features

- **📊 Interactive Health Dashboard:** Centralized view of daily medication schedules, recent vitals, low-stock alerts, and visual health trend charts.
- **💊 Medication & Inventory Management:** Track active prescriptions, dosage timings, and remaining pill counts with automated low-stock alerts (`useStockAlerts`).
- **📷 Prescription OCR:** Extract medication names and dosage information directly from uploaded prescription images (`prescriptionOcr.ts`).
- **🔔 Automated Push & Nightly Reminders:** Browser push notifications (`sw.js`, `usePushReminders`) paired with scheduled nightly alerts powered by Supabase Edge Functions (`send-nightly-reminder`) and database cron jobs.
- **❤️ Vitals & Symptoms Tracking:** Log and chart vital signs (such as blood pressure, heart rate, temperature, etc.) and track daily symptoms over time.
- **🩺 Doctor Visits & Operations Log:** Maintain historical records of medical consultations, diagnoses, and surgical procedures/operations.
- **🧘 Wellness & Health Reports:** Track daily wellness metrics and generate exportable health summary reports (`report.ts`).
- **🔐 Authentication & Onboarding:** Secure user sign-up/login via Supabase Auth with a guided first-time onboarding flow (`Onboarding.tsx`).

---

## 🛠️ Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Backend & Database:** Supabase (PostgreSQL, Authentication, Edge Functions, `pg_cron`)
- **PWA & Notifications:** Service Workers (`public/sw.js`), Web Push API
- **Testing:** Vitest, React Testing Library

---

## 📁 Project Structure

```text
meditrack/
├── public/
│   └── sw.js                                      # Service worker for Web Push notifications
├── src/
│   ├── components/
│   │   ├── charts/
│   │   │   └── Charts.tsx                         # Data visualization & trend charts
│   │   ├── modules/
│   │   │   ├── Dashboard.tsx                      # Main health overview dashboard
│   │   │   ├── DoctorVisits.tsx                   # Medical appointments & visit logs
│   │   │   ├── Medications.tsx                    # Medication schedules & inventory tracking
│   │   │   ├── Operations.tsx                     # Surgical & medical procedures history
│   │   │   ├── Settings.tsx                       # Profile & notification settings
│   │   │   ├── Symptoms.tsx                       # Daily symptom logger
│   │   │   ├── Vitals.tsx                         # Vital signs logger
│   │   │   └── Wellness.tsx                       # General wellness tracking
│   │   ├── Auth.tsx                               # Authentication (Sign In / Sign Up)
│   │   ├── Onboarding.tsx                         # First-time user setup wizard
│   │   └── Sidebar.tsx                            # Application navigation sidebar
│   ├── hooks/
│   │   ├── useAppData.ts                          # Central Supabase data fetching & state hook
│   │   ├── useNightlyMedicationReminder.ts        # Nightly reminder state & logic
│   │   ├── usePushReminders.ts                    # Web Push subscription management
│   │   └── useStockAlerts.ts                      # Low medication stock detection
│   ├── lib/
│   │   ├── health.ts                              # Health metrics & analytics helpers
│   │   ├── prescriptionOcr.ts                     # Prescription image text extraction
│   │   ├── report.ts                              # Health report generation utilities
│   │   ├── stock.ts                               # Medication inventory calculations
│   │   ├── supabase.ts                            # Supabase client configuration
│   │   └── utils.ts                               # Shared formatting & utility functions
│   ├── test/
│   │   ├── app.test.tsx                           # End-to-end component & UI tests
│   │   ├── healthLogic.test.ts                    # Health calculation unit tests
│   │   ├── nightlyReminder.test.tsx               # Reminder hook tests
│   │   ├── prescriptionOcr.test.ts                # OCR parsing unit tests
│   │   └── setup.ts                               # Vitest environment setup
│   ├── types/
│   │   └── index.ts                               # TypeScript interfaces & data models
│   ├── App.tsx                                    # Root application component & routing
│   ├── index.css                                  # Global & Tailwind CSS styles
│   └── main.tsx                                   # Application entry point
├── supabase/
│   ├── functions/
│   │   └── send-nightly-reminder/
│   │       └── index.ts                           # Edge Function for scheduled push reminders
│   ├── migrations/
│   │   ├── 20261206000000_create_health_records.sql
│   │   └── 20261207000000_create_push_reminders.sql
│   └── schedule_medication_reminders.sql          # Cron job setup for nightly reminders
├── .gitignore
├── eslint.config.js
├── index.html
├── package.json
├── postcss.config.js
├── SUPABASE_SETUP.md                              # Backend setup & deployment instructions
├── tailwind.config.js
├── tsconfig.json
├── vite.config.ts
└── vitest.config.ts
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** (v18 or higher)
- **npm** (or yarn/pnpm)
- A **Supabase** account and project ([supabase.com](https://supabase.com/))
- **Supabase CLI** (for deploying Edge Functions and migrations)

### 1. Clone & Install

```bash
git clone (https://github.com/parthhamjade26/meditrack.git)
cd meditrack
npm install
```

### 2. Environment Variables

Create a `.env` file in the root directory and configure your Supabase project keys (plus any VAPID keys required for push notifications):

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_VAPID_PUBLIC_KEY=your_web_push_vapid_public_key
```

### 3. Database & Supabase Setup

Refer to [`SUPABASE_SETUP.md`](./SUPABASE_SETUP.md) for full details, or apply the schema and functions directly:

1. **Run Database Migrations:** Execute the SQL files in `supabase/migrations/` in your Supabase SQL Editor (or via `supabase db push`) to create the health records and push reminder tables with Row-Level Security (RLS).
2. **Deploy the Edge Function:**
   ```bash
   supabase functions deploy send-nightly-reminder
   ```
   Set the required secrets (such as `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`) in your Supabase project settings.
3. **Schedule Nightly Reminders:** Run `supabase/schedule_medication_reminders.sql` in the Supabase SQL Editor to configure `pg_cron` to trigger `send-nightly-reminder` automatically.

### 4. Start Development Server

```bash
npm run dev
```

Open the local URL shown in your terminal (typically `http://localhost:5173`).

---

## 📜 Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Vite development server |
| `npm run build` | Builds the TypeScript and Vite production bundle |
| `npm run preview` | Previews the production build locally |
| `npm run lint` | Runs ESLint across the codebase |
| `npm run test` | Runs the Vitest unit and integration test suite |

---

## 🧪 Testing

MediTrack includes automated tests under `src/test/` covering:
- Core application rendering and module flows (`app.test.tsx`)
- Health metric calculations (`healthLogic.test.ts`)
- Nightly medication reminder behavior (`nightlyReminder.test.tsx`)
- Prescription OCR parsing (`prescriptionOcr.test.ts`)

Run all tests with:
```bash
npm run test
```

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
````[cite: 1]
