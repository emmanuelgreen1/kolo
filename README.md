# Kolo

**A digital ajo / esusu app: rotating savings circles on your phone.**

Across Nigeria and West Africa, millions of people save through *ajo*, *esusu* or *adashe*: a group contributes a fixed amount every period and one member collects the whole pot each round. It works because of trust, but tracking it on paper or WhatsApp is messy. Kolo puts the circle in an app.

## Features
- **Create a savings circle**: set the contribution amount, frequency (daily, weekly, bi-weekly, monthly) and number of members
- **Invite members** with a 6-character invite code
- **Payout order**: each member has a position and the app tracks who has collected
- **Contribution tracking**: see who has paid for each period
- **Home dashboard**: your total monthly commitment and active circles at a glance
- Email sign-up and login with onboarding

## Tech stack
- [Expo](https://expo.dev) + React Native (TypeScript), Expo Router
- [Supabase](https://supabase.com) for auth and Postgres
- NativeWind (Tailwind CSS for React Native)

## Run it locally
```bash
npm install
npx expo start
```
Scan the QR code with Expo Go on your phone, or press `a` for an Android emulator.

## Roadmap
- Payment integration (Paystack / Flutterwave) for automatic contributions
- Reminders for upcoming contributions
- Trust score for members based on payment history

---
Built by [Emmanuel Green](https://www.linkedin.com/in/emmanuel-green-3a98abaa)
