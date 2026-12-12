# Debt Delete

A mobile app that helps you pay off your debts with the **Avalanche** or **Snowball** method.

- **Avalanche:** pay the minimum on every debt and put all extra money on the debt with the **highest interest rate**. Saves the most interest.
- **Snowball:** pay the minimum on every debt and put all extra money on the **smallest balance**. Quick wins build momentum.

When a debt is cleared, its payment rolls into the next target.

Built with Expo (SDK 58), React Native, TypeScript and Expo Router. All data stays on the device (AsyncStorage). There are no accounts and no backend.

> Debt Delete is a planning tool, not financial advice.

## Features

| Tab | What it does |
| --- | --- |
| **Debts** | Add, edit and delete debts (name, balance, APR, minimum payment, optional category). Set your monthly budget. Warns when a minimum payment doesn't cover the monthly interest. |
| **Plan** | Debt-free date, months to freedom, total interest, the order debts get cleared, a balance-over-time chart (total plus each debt) and a month-by-month schedule. |
| **Compare** | Avalanche vs Snowball side by side: debt-free date, months, total interest, first win, how much one saves over the other, and both balance curves on one chart. |
| **Progress** | Log real payments, see progress bars per debt and overall, and get a celebration (animation plus light haptics) when a debt is cleared and at 25/50/75/100% overall. |
| **Settings** | Currency (default GBP £), sample debts, replay the intro, and **Reset all data** (asks you to confirm twice). |

The Avalanche/Snowball toggle sits in the header of every tab. Switching it changes the whole theme with a ~300ms animated cross-fade:

- **Avalanche:** deep mountain blues, slate and stone greys, crisp white, with a mountain-ridge motif.
- **Snowball:** bright wintry whites, soft sky blues and frost, with a snowflake motif.

## Run it on your phone (Expo Go)

1. Install **Expo Go** from the App Store or Google Play. This project uses **Expo SDK 58**, so update Expo Go to the latest version.
2. On your computer (Node 20 or newer):
   ```bash
   cd debt-delete
   npm install
   npx expo start
   ```
3. Scan the QR code:
   - **iPhone:** with the Camera app.
   - **Android:** from inside Expo Go ("Scan QR code").

   Your phone and computer need to be on the same Wi-Fi network. If that doesn't work (for example on office or hotel Wi-Fi), run `npx expo start --tunnel`.
4. In the intro, tap **Try it with sample debts** to explore with realistic data. You can also use **Load sample debts** in Settings or on the empty Debts screen.

Useful extras:

```bash
npx expo start --clear   # clear the Metro cache if something looks stale
npm run web              # quick look in a desktop browser (haptics are a no-op on web)
```

## Tests and type checks

```bash
npm test            # Jest (jest-expo preset)
npm run typecheck   # tsc --noEmit
```

The tests are in `src/**/__tests__`:

- `lib/__tests__/payoff.test.ts` covers the payoff engine: Avalanche and Snowball ordering, rollover after a payoff (including leftover money flowing on in the same month), final partial payments (with interest), APR and balance ties, a budget below the minimums, a budget equal to the minimums, no debts, and plans that never pay off.
- `state/__tests__/state.test.ts` covers the reducer (payments, undo, edits, reset, data migration), progress and milestone detection, and input validation.
- `theme/__tests__/contrast.test.ts` checks that every text/background pair in both themes meets **WCAG AA**.

## Project structure

```
debt-delete/
├── app.json             # name, bundle ID / package, icons, splash
├── eas.json             # development / preview / production build profiles
├── assets/              # icon + splash placeholders (replace before release)
└── src/
    ├── app/             # Expo Router routes
    │   ├── _layout.tsx      # providers, status bar, onboarding guard, modals
    │   ├── onboarding.tsx   # 3-step first-run flow
    │   ├── debt-form.tsx    # add/edit debt (modal)
    │   ├── log-payment.tsx  # log a payment (modal)
    │   └── (tabs)/          # Debts, Plan, Compare, Progress, Settings
    ├── components/      # themed UI: AppText, Card, Button, TextField, ModeToggle,
    │                    # Motif, ProgressBar, BalanceChart, Celebration, ...
    ├── lib/
    │   ├── payoff.ts        # PURE calculation engine (no React)
    │   ├── progress.ts      # progress % and milestone detection
    │   ├── validation.ts    # form + budget validation
    │   └── format.ts        # currency, dates, number parsing
    ├── state/
    │   ├── types.ts         # AppData, Debt, Payment
    │   ├── reducer.ts       # pure reducer + persisted-data migration
    │   ├── store.tsx        # React context + AsyncStorage persistence
    │   └── usePlan.ts       # memoised plan / comparison hooks
    └── theme/
        ├── tokens.ts        # typed design tokens for both palettes
        ├── ThemeProvider.tsx# context + Reanimated colour interpolation
        └── contrast.ts      # WCAG contrast helpers
```

### How the calculation works

`calculatePayoff(debts, budget, strategy)` in `src/lib/payoff.ts` simulates month by month, using whole pence internally to avoid rounding drift:

1. Interest is added to each open balance at **APR / 12**.
2. Every open debt gets its minimum payment (never more than it owes).
3. The rest of the budget goes to the top-priority debt. If that clears it, the leftover moves on to the next debt in the same month.
4. Because the budget stays the same, a cleared debt's minimum automatically rolls into the next target.

Priority order is fixed at the start. **Avalanche** sorts by highest APR, then smaller balance, then the order you entered them. **Snowball** sorts by smallest balance, then higher APR, then entry order. The engine returns a clear failure when the budget doesn't cover the minimums, when there are no debts, or when the plan would never finish.

Logged payments lower a debt's current balance. Progress is measured against the debt's highest known balance. To match a new statement (for example after interest is charged), edit the debt's balance.

## Releasing to the App Store and Google Play

The app is ready for EAS: `app.json` sets the name, `ios.bundleIdentifier` / `android.package` (`com.maroraventures.debtdelete`), the icon, the adaptive icon and the splash screen. `eas.json` has three profiles:

| Profile | Use |
| --- | --- |
| `development` | Dev client build for when you add native modules that Expo Go doesn't include |
| `preview` | Internal test build (Android APK / iOS ad hoc) |
| `production` | Store build with an auto-incrementing build number |

### Before your first build

1. Replace the placeholder images in `assets/` with your real artwork:
   - `icon.png`: 1024×1024, no transparency for iOS.
   - `android-icon-foreground.png`, `android-icon-background.png`, `android-icon-monochrome.png`: the Android adaptive icon layers.
   - `splash-icon.png`
2. Check the bundle ID and package name in `app.json`. You can't change them after the first store upload.
3. Create an [Expo account](https://expo.dev) and install the CLI: `npm i -g eas-cli`, then `eas login`.
4. Run `eas init` to link the project. This adds `extra.eas.projectId` to the app config.
5. Run `npx expo-doctor` to catch dependency issues.

### Build

```bash
eas build --profile preview --platform all      # test builds to share
eas build --profile production --platform ios
eas build --profile production --platform android
```

EAS manages signing for you: it creates the iOS certificates and provisioning profiles and the Android keystore. You need a paid **Apple Developer Program** membership and a **Google Play Console** account.

### Submit

```bash
eas submit --profile production --platform ios       # uploads to App Store Connect / TestFlight
eas submit --profile production --platform android   # uploads to the Play "internal" track
```

- **iOS:** create the app record in App Store Connect first. Then fill in the privacy "nutrition label" (this app collects no data), screenshots, description and age rating, and submit for review from App Store Connect.
- **Android:** the first upload to a new Play app must be done by hand in the Play Console. After that, `eas submit` works (it needs a Google service account key; see the EAS Submit docs). Then complete the Data safety form (no data collected or shared), the content rating and the store listing, and promote from internal to production.
- Finance apps get extra review attention. Keep the "not financial advice" disclaimer, and link to a privacy policy that says all data stays on the device.

### Updates

For JavaScript-only changes after release, you can add `expo-updates` and use `eas update --channel production`. The build profiles already set channels.

## Next steps / ideas

- Real app icon and splash artwork.
- Optional reminders for payment dates (`expo-notifications`).
- Export/import a backup (JSON or CSV) via the share sheet.
- Custom orderings (e.g. "highest interest-to-balance ratio") and one-off lump-sum payments in the plan.
- Component tests with `@testing-library/react-native`.
