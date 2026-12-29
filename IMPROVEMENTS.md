# Earth Angels — Full Pass (Dec 29, 2026, with Michelle's explicit go-ahead)

Repo: michellemcbean5-droid/earth-angels · Local: ~/workspace/apps-build/earth-angels
Patch: ~/workspace/apps-build/earth-angels.patch · **Not pushed** (parent agent pushes after review).

## Baseline vs final

| Check | Baseline | Final |
|---|---|---|
| `node tests/logic.test.js` | 20 passed, 0 failed | **21 passed, 0 failed** |
| `node tests/wiring.test.js` | 16 passed, 0 failed | **19 passed, 0 failed** |
| `node tests/providers.test.js` | (did not exist) | **17 passed, 0 failed** |
| Native `tsc --noEmit` (native/, local typescript binary) | clean, exit 0 | **clean, exit 0** |

Web total: 36 → **57 tests, all green.** Native typecheck run via `node node_modules/typescript/bin/tsc --noEmit` after `npm install --legacy-peer-deps --bin-links=false` (plain `npx tsc` in this VM fetches the wrong `tsc` package — environment quirk, not a repo defect).

## The 10-API AI layer

New file `js/providers.js`: a config-driven registry of 10 providers. A helper picks a provider in Settings and pastes its key **on the elder's own phone**; keys live only in local app state (`aiKeys` map, plus the legacy `aiKey` for Mistral). **No key or secret is hardcoded anywhere** — a test scans the file for key-shaped strings. `aiReplyFor()` in `js/app.js` now calls the single door `aiChat()`: any failure (no key, brain off, offline, provider error, picture-only provider) returns null and the built-in rule-based golden wisdom answers, exactly as before. The original direct-Mistral fetch remains as a safety net if `providers.js` ever fails to load. Old v6 saved settings (Mistral key + model name) resolve automatically via `providerForModel`.

## Improvements — honest count: 50

### AI providers (the 10 APIs)
1. OpenAI provider integration (chat-completions shape, gpt-4o-mini / gpt-4o)
2. Anthropic Claude provider integration (Messages API shape, x-api-key, browser-access header)
3. Google Gemini provider integration (generateContent shape, model in URL)
4. Mistral AI provider integration (moved into the registry; was the lone hardwired call)
5. Groq provider integration (OpenAI-compatible, Llama models)
6. DeepSeek provider integration (OpenAI-compatible)
7. Cohere provider integration (Chat v2 shape)
8. Hugging Face provider integration (router, OpenAI-compatible)
9. Stability AI provider integration (image kind — honestly registered as picture-maker, excluded from chat)
10. Replicate provider integration (model predictions shape, Prefer: wait)
11. Config-driven registry core: per-provider saved keys, legacy v6 state migration, unknown-model fallback to provider default
12. `aiChat()` single door: 20-second timeout, graceful null on any failure, golden-wisdom fallback; legacy Mistral safety net kept
13. Settings brain UX: provider picker, model list rebuilt per provider, saved-key hint in the key field, toggle accepts a previously saved key, ON note names the active provider

### Tests
14. New `tests/providers.test.js` — 17 tests: registry integrity, no-hardcoded-secrets scan, request/parse shapes for all five API styles, fallback behavior against a fake fetch
15. Wiring suite +3 tests: provider picker and script load order, service-worker v7 guards, accessibility markers
16. Logic suite +1 test: Proof Paper length caps

### Seniors-first accessibility
17. PIN boxes: per-digit aria-labels and a labelled group; name field uses `autocomplete="name"`; PIN boxes `autocomplete="off"`
18. Sign-in errors announced via `role="alert"`
19. Screen-reader-only labels for all three chat inputs; chat logs are `aria-live="polite"` regions
20. Page navigation moves focus to the new page's heading for screen readers
21. Spoken replies pick a voice matching the chosen language
22. Visible gold `:focus-visible` ring for keyboard and switch users
23. All buttons guaranteed ≥56px tall; day/mood chips ≥56px in both dimensions
24. `prefers-reduced-motion` calm mode: CSS stills animations and hides the sky; confetti stands down in JS too
25. Muted text darkened (`--ink-soft` #7a6a4d → #66552f) for stronger contrast on cream

### UX, states, and robustness
26. "Thinking…" bubble in Talk, Ask Michelle, and Golden Friends while a reply is composed
27. Golden Friends input sends on Enter, like the other two chats
28. Lie Check with nothing shown or said gives a gentle plain-words prompt instead of a confusing verdict
29. Scam photo preview object URLs are revoked when replaced (no slow memory leak)
30. PIN digits are cleared from the screen after sign-in
31. Offline banner in plain words ("your angel still works") that appears on disconnect and hides on reconnect
32. Speech stops when the app is switched away from (visibilitychange)
33. Proof Paper entries are HTML-escaped when rendered — typed text can no longer inject markup (security)
34. Proof Paper validation caps in logic: story 500 chars, who 80 chars
35. Service worker v7: caches `providers.js`; passes non-GET and cross-origin (AI) requests straight through; offline fallback serves the shell only for page navigations, honest 504 otherwise
36. Manifest gains `id`, `scope`, `dir`, and `display_override` for a reliable install identity
37. Install meta tags for Android/iOS (`mobile-web-app-capable`, `apple-mobile-web-app-*`)
38. `<noscript>` plain-words message if JavaScript is off
39. `role="main"` landmark on the app container
40. Enter in the Lie Check text box runs the check
41. Enter in the Proof Paper "Who" box saves the note
42. Help screen: the "Call Michelle" button explains itself when her number is not saved yet
43. Settings phone fields use `autocomplete="tel"`
44. Proof Paper inputs carry `maxlength` matching the logic caps (500 / 80)
45. All three chat inputs capped at `maxlength="1000"` against pathological pastes
46. Language select gets an `aria-label`
47. `voiceschanged` warm-up so the first spoken reply already uses the right voice
48. Dead no-op line removed from `renderMood`
49. Chat bubbles use `overflow-wrap: anywhere` — long pasted words cannot break the layout
50. Chat logs use `overscroll-behavior: contain` — scrolling a chat no longer yanks the page

## Changed files
- `js/providers.js` — **new** (the 10-provider registry + `aiChat`)
- `js/app.js` — provider wiring, thinking bubbles, escaping, focus, offline banner, Enter keys, guards
- `js/logic.js` — Proof Paper length caps
- `index.html` — provider picker, labels/aria, offline note, noscript, meta tags, maxlengths, script tag
- `css/style.css` — 56px targets, focus ring, sr-only, thinking bubble, calm mode, contrast, overflow guards
- `sw.js` — v7 cache, same-origin GET guard, navigation-only fallback
- `manifest.webmanifest` — id/scope/dir/display_override
- `tests/providers.test.js` — **new** (17 tests)
- `tests/wiring.test.js` — +3 tests
- `tests/logic.test.js` — +1 test
- (native/ untouched; its package-lock install noise was reverted)

## Play route status (as found)
- **PWA → TWA (recommended, unchanged):** the real product is the dependency-free PWA. Once hosted on HTTPS, wrap with Bubblewrap as a Trusted Web Activity for Google Play. The v7 service worker and manifest `id`/`scope` make the wrap cleaner.
- **Native skeleton:** `native/` (Expo SDK 52, package `com.bigstarzmedia.angels`) typechecks clean but remains a placeholder (~600-line App.tsx) far behind the PWA in features. Not the ship route today.
