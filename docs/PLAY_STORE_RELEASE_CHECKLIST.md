# Earth Angels — Google Play Release Checklist

For Michelle's assistant or an AI agent. The app is a dependency-free PWA; the fastest route to a Play Store `.aab` is a **Trusted Web Activity (TWA)** via Bubblewrap.

## 1. Host the app (PWA must be live on HTTPS)
- Push this repo to GitHub → enable GitHub Pages (Settings → Pages → Deploy from branch → main → root), or deploy to any HTTPS host.
- Verify `https://YOUR-HOST/` loads the sign-in screen and `https://YOUR-HOST/manifest.webmanifest` resolves.

## 2. Build the Android package (machine with Node + Java)
```bash
npm install -g @bubblewrap/cli
bubblewrap init --manifest https://YOUR-HOST/manifest.webmanifest
bubblewrap build        # produces app-release-signed.aab + signing key
```
- Keep `android.keystore` and passwords safe forever; Play updates must be signed with the same key.
- App ID suggestion: `com.earthangels.app`.

## 3. Turn on the AI brain (Archangel Michelle + Golden Friends)
1. Create an account at **console.mistral.ai**, generate an API key.
2. **Production (recommended):** deploy a tiny proxy (Cloudflare Worker / serverless function) that holds the key and forwards chat requests to Mistral. Point `aiReplyFor()` in `js/app.js` at the proxy URL instead of `api.mistral.ai`.
3. **Testing:** Settings → Michelle's AI brain → paste key → Turn the big brain ON.
4. Without a key the app works fully on built-in golden wisdom — safe to ship either way.

## 4. Monetization + cardless payments
- **Free plan** ships as-is (includes all safety features + Golden Friends).
- **Golden Angel $9.99/month:** Google Play Billing in the Android wrapper. Play Billing also natively supports **carrier billing (charges on the phone bill)** and **Play gift cards bought with cash** — both critical for cardless seniors. Prototype `subscribe()` flips the plan locally; validate purchase tokens via RevenueCat or a server at launch.
- Family-pays / agency-sponsorship: add a "gift a subscription" flow (Stripe payment links work well).
- $500 personal-session upsell stays as a contact link.

## 5. Play Console setup (Michelle's developer account)
- Create app → Name: **Earth Angels**, English (US), App, Free (with in-app subscription).

### App content (fill all — Play blocks release until done):
| Item | What to enter |
|---|---|
| Privacy policy | URL of `docs/PRIVACY_POLICY.md` on the same host |
| Data safety | **No data collected, no data shared** (device-local; speech via OS; video via Jitsi; declare Mistral AI chat if the brain is on at launch) |
| Content rating | Questionnaire: no violence/gambling/UGC → Everyone |
| Target audience | **18 and older** |
| Ads | **Contains no ads** |
| Subscriptions | Declare Golden Angel $9.99/month |

### Store listing:
- **Short description:** "A golden voice-first companion for seniors. AI Michelle 24/7, lie check, abuse help, friends."
- **Screenshots:** sign-in, home (10 golden buttons + Word of the Day + mood), Archangel Michelle chat, Golden Friends, Internet School, Do It For Me, Lie Check verdict, Stop the Hurt, Pay helper.
- **Feature graphic:** golden halo crest on warm ivory (icons/icon.svg).

## 6. Test before publishing
```bash
node tests/logic.test.js && node tests/wiring.test.js   # 20 + 16 assertions
```
Then on a real Android phone (Dorothy's test): sign-in, Read-this-page speaks, Talk mic, Archangel Michelle answers and remembers, Golden Friends chat, mood check-in shows 988 on heavy heart, Video Call opens, Lie Check flags a gift card run as hidden crime, Internet School speaks, Proof Paper saves/exports, subscribe unlocks Golden Angel, AI brain toggles with a key.

## 7. Notes
- New developer accounts may require a closed test track before production.
- Updates: rebuild with Bubblewrap (same key), bump version, upload.
