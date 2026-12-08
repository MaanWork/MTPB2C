# MTP B2C portal (Motor Third Party, product 125 / insurance 100019)

Angular 17, standalone components, hash routing.

    npm install
    npm start        # http://localhost:4200
    npm run build    # dist/mtp-b2-c  (deploy as static files)

All environment settings live in `src/assets/app-config.json` and are read at runtime (no rebuild needed):

| key | meaning |
|---|---|
| `CommonApiUrl` / `MotorApiUrl` / `ApiUrl1` | API roots (same services the B2B portal and TanzB2C use) |
| `InsuranceId` / `ProductId` / `SectionId` | `100019` / `125` / `160` |
| `GuestAuthPayload` | the encrypted `e` value sent to `authentication/doauth` for the "Quick Quote" guest token. **Must be the one issued for insurance 100019 / MTP B2C.** |
| `DefaultMobileCode` | pre-selected country code |
| `ShowOtpOnScreen` | shows the OTP returned by `otp/generate` on the OTP page (set `false` for production) |

Flow: Landing → Quick Quote (doauth guest token) → Risk → Premium → Buy policy → OTP → Customer details → Documents → Payment → Policy.
Mobile sign-in (`/login`, OTP with `CreateUser:false`) → My policies & quotes (`/records`).
