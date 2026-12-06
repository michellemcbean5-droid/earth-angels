# Earth Angels — Native App (Expo / React Native)

The native Android/iOS version of **Billionaire Earth Angels**, a voice-first
companion app for seniors, built from the Earth Angels Prototype v2 brief
(Dec 2, 2026). The web/PWA version lives in the root of this repository; this
native app lives here under `native/` so the two never overwrite each other.

- App name: Billionaire Earth Angels
- Android package: `com.bigstarzmedia.angels`
- Sign-in: name + 4-digit PIN, stored on the device (AsyncStorage)
- Home: Talk, Ask, Is This a Scam?, My Lessons, daily check-in, About,
  Help Me Now — very large buttons and type, island-sky and gold-star style
- Footer on every screen: "I am the hope and the dream of the slave, and
  still I rise"

## Run it

```sh
cd native
npm install
npx expo start
```

## Build for Google Play (EAS)

```sh
npx eas build --platform android --profile production
```

The production profile in `eas.json` produces an Android App Bundle (.aab)
for upload to the existing "Billionaire Earth Angels" listing in Google Play
Console.
