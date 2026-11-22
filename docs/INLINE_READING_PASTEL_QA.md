# EconBrief — Inline original reading and pastel themes (2026-11-23)

## Requested behavior

- Tapping any publication from Home, Feed, Saved or Search opens the original reader, not the RSS abstract details screen.
- The app first checks its existing local original. A saved PDF opens immediately and is available offline.
- Otherwise it checks the public official source for a PDF: RSS enclosure, direct URL, or official HTML PDF metadata / document links. When found, the existing validated 60 MB capped PDF download pipeline stores the PDF locally and opens the built-in PDF.js reader. A failed PDF retrieval falls back to the official online webpage without claiming an offline PDF exists.
- For an HTML-only publication, the official webpage opens in the embedded HTTPS WebView, preserving the provider's actual layout and content. No made-up full text and no rehosting of copyrighted files.
- Reader title bar actions: document icon to show the existing Abstract / AI assistant screen; bookmark icon to save the original automatically; globe icon (while PDF or loading) to switch to the official webpage. The abstract screen still has the explicit Download/Open saved original action.
- Rapid navigation is protected by request serial numbers: a delayed asynchronous PDF lookup/download cannot reopen a document after the user pressed Back or switched tabs.
- Existing bookmarked material and locally downloaded PDFs remain preserved. A previously downloaded text snapshot remains usable offline if fetching the original webpage fails.

## Pastel appearance

- All eight theme palettes (orange, ocean, emerald, violet, teal, rose, crimson and amber) now use low-chroma light backgrounds (white/off-white) and dark backgrounds (charcoal with a very subtle tone tint).
- Cards, inputs and chip highlights are correspondingly muted. Accent foregrounds also use dusty/pastel hues. Primary buttons automatically use dark foreground in dark mode, white in light mode; their contrast is verified in an automated test.
- Theme options, user-selected accent and Light/System/Dark preferences remain compatible with the saved setting schema.

## Automated verification
- `npm test`: 23 tests passed, including direct PDF/enclosure, metadata PDF discovery, HTML-only routing, all color palettes background chroma and contrast.
- `npx tsc --noEmit`: passed.
- `npx expo export --platform android`: passed; Hermes Android JavaScript bundle about 5.1 MB.
- React Native native APIs used are unchanged from the prior debug APK; only app JavaScript/TypeScript is updated.

## Limits
- The PDF detection may require a short network request and downloading a paper before it becomes visible. Official providers with blocked HTML, unavailable PDF, authentication or paywalls may be read only via online WebView, and not all sites permit embedding.
- Existing AI features still analyze only the feed excerpt, not the full PDF.

## Actual Android emulator QA (2026-11-23)

The original `freesia_test` AVD was restarted headlessly with `-gpu swiftshader_indirect -no-window -no-audio` after the graphics driver and ADB registration failed with other launch modes. The already installed native debug APK was reused (no new native APIs); JavaScript/TypeScript was synced to `C:\eb\src` and delivered by the Metro dev server to `emulator-5554`. After Metro started, a force-stop and restart of EconBrief resolved an initial missing-script/black-screen state. This is a development build, not a standalone release APK.

Verified screen captures saved locally in the original project directory (gitignored):
- `qa-pastel-restart.png`: Home loaded with Light / Ocean Blue, off-white surfaces and subdued blue accents.
- `qa-tap-pdf.png`: tapping the actual Bank of Korea Issue Note 2026-30 in the Home list opened the previously downloaded 30-page PDF **directly**, without an abstract-first page.
- `qa-tap-html.png`: tapping the Fed FEDS Note “When productivity booms, do interest rates rise?” opened the official Federal Reserve HTML page **inside the app's WebView** with the actual article body, not just the RSS excerpt.
- `qa-settings-pastel.png`: Light/Ocean Blue preferences and all eight color swatches.
- `qa-dark-pastel.png`, `qa-dark-orange-pastel.png`, `qa-dark-home-pastel.png`: the Dark/Ocean Blue and Dark/Orange palettes have charcoal backgrounds and muted selected tabs, chips and buttons.
- `qa-abstract-secondary.png`: the PDF reader's document icon opened the original Abstract and AI reading assistant screen on demand.
- `qa-prefs-restored.png`: after checking alternate palettes, restored the existing Light/Ocean Blue appearance and returned to Home.

**Result:** Inline PDF/WebView routing, abstract access and both Light and Dark pastel UI were directly verified on Android. User bookmarks and the saved BOK PDF persisted in the existing emulator app data. Automated tests: 23/23 passed; TypeScript passed; Android Hermes JS production export succeeded. An ordinary phone-ready release APK was not built in this iteration.
