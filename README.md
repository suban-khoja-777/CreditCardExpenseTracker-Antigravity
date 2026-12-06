# CardPulse — Credit Card Expense Tracker

A clean, responsive Next.js PWA for tracking Indian Rupee (`₹`) credit card spends, swipeable card navigation, current and collapsible past billing cycles, tag analytics, and bill payments—inspired by the clean fintech aesthetic of the Wee Bank reference.

> **Privacy First:** CVV and Expiry Date are intentionally excluded from all forms, state, and database rules.

## Features

- **Swipeable Card Deck & Live Card Builder:** Add cards with Name, Bank, Last 4 digits, Network (`Visa`, `Mastercard`, `RuPay`, `Amex`), customizable Color Themes (including custom hex colors), Credit Limit (`₹`), and Billing Cycle dates. Navigate via touch swipe, keyboard arrows, chevrons, or quick pills.
- **Current & Collapsible Past Billing Cycles:** Automatically groups expenses and refunds into statement windows. View current unbilled transactions below the active card, and expand any past cycle accordion to inspect its transactions, statement amount, and status (`Paid`, `Partially Paid`, `Due Soon`, `Overdue`, `Statement Generated`).
- **Bill Payment Logging:** Record credit card payments in `₹` with quick-fill buttons (`Unpaid Statements` / `Total Outstanding`) and automatic FIFO (oldest unpaid statement first) or targeted cycle settlement.
- **Quick-Add INR Transactions, Tags & Presets:** Log spends/refunds with notes, custom color-coded tags, saved quick-add presets, and recurring monthly bill reminders.
- **Analytics & Exports:** Top Expenses horizontal segmented bar, 6-month spend vs. payment chart, tag & card utilization breakdowns, CSV export, and Print/PDF view.

## Getting Started

1. **Install & run locally:**

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Without Firebase credentials, the app starts in **Local Demo Mode** (persisted in your browser's `localStorage`) with sample Indian credit cards so you can test every feature immediately.

2. **Enable Firebase Cloud Sync & Login (Optional):**

- Create a Firebase project in the [Firebase Console](https://console.firebase.google.com/).
- Enable **Authentication** (Google and/or Email/Password) and **Cloud Firestore**.
- Copy `.env.local.example` to `.env.local` and paste your Firebase Web App credentials.
- Deploy [firestore.rules](file:///s:/Antigravity/Expense%20App/firestore.rules) to your Firebase project so all user data is strictly owner-scoped and sensitive card fields (`cvv`, `expiry`, `expiryDate`, `cardNumber`) are blocked.

## Scripts

- `npm run dev` — Start development server
- `npm test` — Run billing cycle & INR formatting unit tests (Vitest)
- `npm run lint` — Run ESLint
- `npm run build` — Build production bundle
