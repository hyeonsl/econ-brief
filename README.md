# EconBrief — Android-first Research Reader

React Native / Expo SDK 58 prototype with **no application backend**. The device fetches public research feeds directly and stores the user's preferences and bookmarks locally.

## Navigation

- **홈**: EconBrief title and search action, horizontally scrollable Today + subscribed agency tabs, '+' agency management with reorder controls, optional channel filter. Today displays all home subscriptions sorted by publication date.
- **피드**: separately customized agency/channel subscriptions, keyword filtering and saved/bookmarked articles. The feed settings action opens institution/type selection, keyword management and AI settings pages.
- **메뉴**: shortcuts to home institution order, feed settings, keywords, optional AI configuration, and information.

## Sources (initial)

| Agency | Channels | Access |
|---|---|---|
| Bank of Korea | BOK Issue Notes, Economic Outlook, BOK Research | public RSS |
| Bank for International Settlements | BIS and FSI Publications | public RSS 1.0 RDF |
| Federal Reserve | FEDS, IFDP, FEDS Notes | public RSS |
| European Central Bank | Working Papers, Research Bulletin | public RSS |

The real feed URLs are configured in `src/lib/sources.ts`. Each agency can have a separate adapter and native publication categories, while the unified local item model remains shared.

## Tech

- React Native + Expo Router + TypeScript
- `fast-xml-parser`: RSS 2.0 / Atom / RDF RSS 1.0 conversion
- `expo-sqlite`: local research entries, settings, bookmarks, and AI summary cache
- `expo-secure-store`: opt-in OpenAI API key storage
- User-initiated AI summary: OpenAI Chat Completions; excerpt/abstract-based only
- Remote source failures are isolated by channel and presented without blocking cached articles

## Run

```powershell
npm install
npx tsc --noEmit
node verify-feeds.cjs
npx expo export --platform android
npx expo run:android --device
```

Android Studio and Android SDK are required for native builds. The default PDF action opens the official source URL; an embedded PDF smart reader is **not** implemented yet.

## Important limits

- The application has no continuous server-side crawling and does not guarantee instant push notifications.
- The user may incur charges from their own AI provider. No OpenAI key is bundled.
- RSS item descriptions are not necessarily full papers. AI labels summarize the provided abstract/excerpt, not the full PDF.
- RSS/API availability, rate limits, published categories, and copyright vary by institution. Do not redistribute full papers automatically.
- Background sync, PDF extraction, cross-device sync, provider-independent AI APIs, and automatic semantic keyword expansion are deferred.
- User's private API key is intentionally excluded from exported settings and source code.

## Prototype QA

- Public representative RSS probes: BOK, BIS, Fed, ECB Working Papers, ECB Research Bulletin; all responded with nonempty entries on Nov 22, 2026.
- TypeScript strict compilation and Expo Android JS export are available.
- **Verified Android runtime:** installed the ~90 MB debug APK on the `freesia_test` Android emulator (`emulator-5556`); Home displayed 334 fetched items, keyword feed displayed 66 matching items, and Menu rendered correctly. QA screenshots are in the project folder.
- `econbrief-debug.apk` is a **development-client build** requiring a reachable Metro server (not a standalone release). For Windows native CMake builds, the path under `.agent` exceeded Windows path limits; `build-short.ps1` builds from a short temporary copy at `C:\eb` while preserving the requested project folder.
