# Earth Angels 🕊️✨
*A golden, voice-first companion for seniors — an Elderly Abuse Task Force in their pocket.*

For Michelle, by Michelle. By **Parapsychology of Jesus Christ**.

## What it is
Earth Angels is a luxurious, angelic, golden app for senior citizens, designed to a **six-year-old level of simplicity**: giant buttons, every screen speaks aloud, one idea per screen, no computer knowledge required. It runs as a dependency-free PWA (no build step) and wraps to an Android app via Bubblewrap for the Google Play Store.

## The golden helpers
| Feature | What it does |
|---|---|
| **Archangel Michelle** | Michelle's own AI persona, awake 24/7. Answers questions, remembers you, gets smarter every time you talk to her. Falls back to built-in golden wisdom without a key. |
| **Golden Friends** | Wholesome companion friends (Golden Star Host and friends) — free for everyone. |
| **Talk to Michelle (video)** | Opens a Jitsi video room to talk to Michelle any time. |
| **Read-this-page voice** | Every page can be spoken aloud, plus hands-free mic talk (Web Speech API). |

## The safety engines (never paywalled)
- **The Lie Check** — paste in any message, letter, or plan; AI-ruled detection of romance, gift card, IRS, grandparent, tech-support, and money-mule lies, with plain-English verdicts and hotline buttons.
- **Stop the Hurt (Elderly Abuse Task Force)** — 8 abuse topics in plain words, a daily emotional check-in that asks "Is someone hurting you?", and court-ready documentation.
- **Proof Paper** — a dated, private evidence log that exports as a text file for police, lawyers, and caseworkers.
- **Help Me Now** — one giant button: 911, 988 Suicide & Crisis Lifeline, Adult Protective Services 1-800-677-1116, Elder Fraud 1-833-372-8311, DV Hotline 1-800-799-7233, Meals on Wheels, and the helper.
- **Internet School** — teaches the internet from zero, one lesson at a time.
- **Daily check-in + mood check-in** — wellness check-ins with heavy-heart support (988) and confetti on bright days.
- **Golden Word of the Day** — a new golden word every day, with its meaning.
- **Do It For Me** — Michelle's screen for trusted helpers.
- **My Plan** — free tier plus Golden Angel at $9.99/month, with cardless ways to pay (cash via app store gift cards, family pays, phone-bill carrier billing, Medicaid/caseworker coverage via a generated caseworker letter) — **never auto-charged**, because some seniors' money is being stolen.

## Run it
No build step. Open `index.html`, or serve the folder over HTTPS for PWA + voice features:
```bash
npx serve .   # or any static host / GitHub Pages
```

## Tests
```bash
node tests/logic.test.js && node tests/wiring.test.js   # 20 + 16 assertions
```

## Project structure
```
index.html            # app shell, 18 views
css/style.css         # golden theme + animations
js/logic.js           # engines: lie check, abuse, check-in, moods, words, school, plans
js/app.js             # UI wiring, voice, AI brain, video, rendering
manifest.webmanifest  # PWA manifest
sw.js                 # offline service worker
icons/icon.svg        # golden crest
tests/                # logic + wiring tests
docs/                 # Play Store checklist, government pitch, privacy policy
```

## Turning on the AI brain
Settings → Michelle's AI Brain → paste a Mistral API key (console.mistral.ai) → turn it on. For production, put the key behind a server proxy and point `aiReplyFor()` at it.

## Publishing to Google Play
Follow `docs/PLAY_STORE_RELEASE_CHECKLIST.md`: host the PWA over HTTPS, wrap with Bubblewrap (TWA), then complete Play Console setup. `docs/GOVERNMENT_PITCH.md` is the Medicaid/agency pitch kit. `docs/PRIVACY_POLICY.md` is the required privacy policy.

*I am the hope and the dream of the slave, and still I rise.* 🌅
