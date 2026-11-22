# EconBrief — World Bank and reading preferences QA
Date: 2026-11-23

## Implemented

1. Added **World Bank** as optional eighth institution, selectable in Home + section editor or Feed source settings without changing existing subscriptions. Its three independent channel IDs and Korean/English labels are:
   - Policy Research Working Papers (`working`, exact API document type `Policy Research Working Paper`)
   - Country Economic Memoranda (`country`, exact document type `Country Economic Memorandum`)
   - World Development Reports (`development`, exact document type `World Development Report`)

   Source is the official no-key World Bank Documents & Reports v3 JSON API: `https://search.worldbank.org/api/v3/wds`. Each selected channel requests 30 documents with `docty_exact`, descending document-date default, and an end-date of today. It normalizes World Bank title, HTML-escaped abstract, ISO date, HTTPS official report URL and PDF link; excludes other document types and non-official URLs. The official Documents & Reports API may change coverage/availability without notice.

2. Added Preferences → **Default publication view** selection:
   - **Abstract first** opens the existing Read Publication page with metadata, RSS/API abstract and AI summary. The existing **Official original** control switches to the original reader.
   - **Original first** (existing default) opens the official original reader with automatic PDF-vs-HTML routing. Its document icon switches to the abstract.
   - The choice is persisted in SQLite and is shared by Home, Feed, Saved and Search list taps; user preferences including existing subscriptions are preserved on migration. Korean and English UI strings are included.

3. Removed the dedicated **Download original** button and its progress row beneath the abstract. **Bookmark** remains in the abstract and original readers and automatically saves the official PDF or permitted text excerpt into the on-device app document directory. Viewer PDF caching can still occur on first open; no extra manual "save" control is needed.

4. Fixed a pre-existing original reading edge case exposed by a World Bank PDF: a local *page-text* fallback previously short-circuited an available official PDF. `saveOfflineOriginal` can now replace that cached text fallback with a downloadable PDF, and clears the old text file once the PDF is saved. World Bank API PDF addresses are normalized directly to the official `documents1.worldbank.org` file host to avoid an unnecessary redirect.

## Tests and actual Android results

- `npm test`: 27 automated tests passed, including four new World Bank type/metadata/date/PDF/HTTPS tests and existing source, PDF and UI tests.
- `npx tsc --noEmit`: passed.
- `npx expo export --platform android`: succeeded.
- `node tests/worldbank-live.cjs`: the actual API returned **30 valid records in each of the three channels** on 2026-11-23. The first working paper was dated 2026-11-20, and had title, abstract and official PDF link.
- Android emulator `emulator-5554` with the existing Debug APK and updated Metro bundle:
  - `qa-reading-pref.png`: Preferences shows Korean labels for the two reading modes.
  - `qa-abstract-first.png`: with Abstract first selected, tapping a BOK publication opens the abstract, not a WebView; its separate download button is absent.
  - `qa-wb-add-sheet.png`: World Bank appears in the Home institution editor as an available add chip.
  - `qa-worldbank-added.png`: adding World Bank led to live World Bank working papers appearing on Today alongside existing subscribed sources.
  - `qa-wb-abstract-reader.png`: World Bank publication opened in the Abstract-first view with full available abstract and bookmark button, without dedicated download.
  - `qa-wb-diagnostic.png`: after restoring Original first, same World Bank publication automatically opened a **96-page ~5.5MB official PDF** in the built-in offline reader. This also confirmed the text-cache-to-PDF upgrade.
- QA screenshots remain local to the authorized desktop project folder and are excluded from Git.

## Boundaries

The API provides *public* documents only and is not a guarantee of unrestricted calls or PDFs for every record. Recent results are type-scoped and may include translations/multiple official editions. The World Bank per-channel download window is 30 documents per refresh, not a complete archive. No server account, proprietary API key or paywall bypass was added. Existing debug APK still uses Metro; no standalone release APK or GitHub remote push was part of this work.
