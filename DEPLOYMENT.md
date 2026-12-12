# Ankush Bind Cafe — Setup, Security & Deployment Guide

## 1. Business & Architecture Overview
- **Brand**: Ankush Bind Cafe (`Jodhipur, Chhanbey, Mirzapur, Uttar Pradesh, India`)
- **Phone / WhatsApp**: `+91 6388915193`
- **Admin Email**: `ankushbind6388@gmail.com`
- **Stack**: React 19, TypeScript, Vite, Tailwind CSS, Express (`server.ts`), Firebase (Auth, Enterprise Firestore, Storage), Google Maps Platform (`@vis.gl/react-google-maps`).

## 2. Firebase Configuration
1. **Provisioned Project**: `firebase-applet-config.json` contains your project ID (`midyear-epoch-6j1d7`) and Enterprise Firestore database ID.
2. **Authentication Providers**:
   - **Google Sign-In**: Enabled automatically. Sign in with `ankushbind6388@gmail.com` to access the Admin Dashboard at `/admin`.
   - **Email/Password & Forgot Password (Optional)**: In [Firebase Console](https://console.firebase.google.com/) → **Authentication** → **Sign-in method**, enable **Email/Password** so customers can sign up and use password reset via email.
3. **Firebase Storage Rules**:
   - In Firebase Console → **Storage** → **Rules**, restrict uploads under `/products/**` and `/gallery/**` to verified admin accounts while allowing public `read`.
4. **Firestore Security Rules**:
   - Hardened rules live in `firestore.rules` (validated with `@firebase/eslint-plugin-security-rules`).
   - Deploy manually with Firebase CLI if needed: `firebase deploy --only firestore:rules`.

## 3. Environment Variables (`.env` / Hosting Secrets)
Never hardcode private keys in client code. Configure the following secrets in your hosting environment:
- `VITE_GOOGLE_MAPS_API_KEY` — Public browser key restricted by HTTP referrer and Maps JavaScript API.
- `RAZORPAY_KEY_ID` — Server-side Razorpay Key ID (live or test).
- `RAZORPAY_KEY_SECRET` — Server-side Razorpay Key Secret for HMAC-SHA256 verification.
- `APP_URL` — Deployed public URL.

## 4. Initializing the Cafe Menu
The storefront initially displays clearly marked **sample/demo** menu dishes. Once signed in as Admin (`ankushbind6388@gmail.com`), open `/admin` and click **"Import Sample Menu to Firestore"** or add your live menu items, prices, and availability directly.

## 5. Build & Hosting Deployment
### Firebase Hosting (SPA)
```bash
npm install
npm run build
npx firebase-tools login
npx firebase-tools deploy --only hosting,firestore:rules
```
### Full-Stack Node Hosting (Cloud Run / VPS)
```bash
npm install
npm run build
NODE_ENV=production npm start
```
### Netlify (Frontend SPA)
Push the repository to GitHub and connect it to Netlify (`netlify.toml` is pre-configured with `npm run build` and `dist` publish directory). Note that server-side Razorpay payment endpoints (`/api/payments/razorpay/*`) require running `server.ts` on Cloud Run / Node hosting or porting those two routes to Firebase Cloud Functions.
