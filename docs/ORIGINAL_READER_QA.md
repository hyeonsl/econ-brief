# EconBrief — Offline Original Reader QA (2026-11-22)

## Functional implementation

The existing RSS reader stored only metadata, abstracts, bookmarks and AI summaries. This iteration adds an original document download/read flow.

1. **Read Publication**: A download button appears immediately below the entire abstract and above the AI assistant. It fetches the official PDF first; successful downloads change the button to "Open saved original".
2. **Saving / bookmarking**: Pressing a bookmark in Home, Feed, Search or publication detail triggers offline document saving automatically, without asking for separate download confirmation. The bookmark remains even if the download fails; errors are visible. Existing downloaded files are reused, not repeatedly downloaded.
3. **Source resolution**: Explicit RSS PDF enclosure, an existing direct PDF URL, or official HTML metadata (`citation_pdf_url`, enclosure, PDF anchors) is used. Only HTTPS URLs are followed. If no downloadable PDF is available, a readable, public HTML article is stored as plain-text snapshot if sufficient content can be extracted. If neither works, the user can open the original official webpage online in an in-app WebView; a failed save is not represented as an offline success.
4. **Storage**: `expo-file-system` permanent document folder `econbrief-originals`; SQLite `offline_documents` maps original article ID to PDF/text filename, HTTPS source, byte size, and time. PDF downloads have a 60 MB maximum and validate the `%PDF-` header. Duplicate requests share the same in-flight download. Downloading needs suitable network access and storage.
5. **Reader**: Embedded PDF.js + WebView displays offline PDF with page navigation and zoom; the viewer asks the native filesystem for small byte ranges without loading the complete PDF into JS memory. Plain-text snapshots are shown natively. The app preserves the original file after removing a bookmark, so an explicitly downloaded source is not lost.
6. **Privacy/rights**: No EconBrief application server. PDF files are not copied to any cloud, and paywalls/login checks are not bypassed. The original publication's copyright remains with its provider. AI summaries continue to use only RSS abstracts, not PDF full text.

## Automated tests
- `npm test`: 18/18 passed (13 existing and 5 original-reader URL/content/filename tests).
- `npx tsc --noEmit`: passed.
- `npx expo export --platform android`: test as part of release build.
- Official source discovery in native-independent Node probe:
  - BOK latest Issue Note (2026-30): HTTP 200, PDF found at official `bok.or.kr/fileSrc/portal/...`.
  - BIS Working Paper 1397: HTTP 200, official `bis.org/publications/...pdf`.
  - BoC Staff Working Paper 2026-42: HTTP 200, official `bankofcanada.ca/wp-content/uploads/2026/11/swp2026-42.pdf`.
  *Live examples prove link discovery, not that all institution items have accessible PDFs.*

## Real Android emulator QA (emulator-5554)
- Rebuilt native debug APK with Expo FileSystem and React Native WebView installed; preserved local app SQLite settings/data using `adb install -r`. Metro from `C:\eb` (short build path).
- Opened actual BOK Issue Note 2026-30, navigated to abstract bottom; download button displayed.
- Pressed download: official **6,940,065-byte / 6.6 MB** PDF downloaded and persisted, and PDF.js rendered **30 pages** inside app; screenshot `qa-reader-download-result.png`.
- PDF next-page button advanced to page **2/30**, zoom button scaled the page; `qa-reader-page2.png`, `qa-reader-zoom.png`.
- Turned **Wi-Fi and mobile data off** on emulator, re-opened saved original from Read Publication without network; PDF **1/30** rendered successfully. Restored connectivity after test. Screenshot `qa-original-offline-working.png`.
- On Home > BOK, pressed the bookmark icon only for different Issue Note 2026-29 (AI productivity). After ~10 seconds, the persistent document folder gained second `.pdf` file of **4,671,217 bytes**; bookmark indicator turned active. Screenshots `qa-bookmark-before.png` and `qa-bookmark-auto.png`.
- Direct inspection via `adb shell run-as com.econbrief.reader ls -l files/econbrief-originals` verified both PDF files physically persisted.

## Native build details
- On Windows, running Gradle from `C:\eb` still hit the CMake/Ninja deep object path limit. The environment-specific workaround was to set `-DCMAKE_OBJECT_PATH_MAX=160` in **generated temporary** `C:\eb\android\app\build.gradle` under `defaultConfig.externalNativeBuild.cmake.arguments` and build only the emulator's x86_64 ABI using `-PreactNativeArchitectures=x86_64`. Result: `BUILD SUCCESSFUL`, native debug APK ~90.9 MB. This is a debug build and still requires Metro; reproduce these settings if doing another prebuild.
- Original source is at `C:\Users\gumtr\Workspace\Projects\.agent\econbrief`; the temporary `C:\eb` is only an Android build copy.
- The PDF.js browser implementation is built from `pdfjs-dist` (Apache-2.0); see package license at `node_modules/pdfjs-dist/LICENSE`. Generated `src/lib/pdf-generated.ts` is a bundled derivative. Do not redistribute a PDF's contents in a public repository.

## Known limitations
- Some official sources provide webpage-only content or block automated fetching. For those, in-app online browsing may work but offline saving may not.
- Not a full browser webpage archive (images, interactive assets and layouts are not captured in text fallback).
- No background sync or automatic download for **already existing** bookmarks prior to this release; auto download happens on the next newly enabled bookmark.
- No OCR, PDF full-text AI summarization, full PDF search, manual storage manager, or PDF export/sharing UI.
- Native debug APK remains emulator/test oriented. Production deployment should use a properly signed release build, not a debug signing key.
- Screenshot captures are saved under `qa-*.png` locally and gitignored.

## Final build / verification status (2026-11-22 21:03 KST)

- Android `assembleDebug` **succeeded** using the temporary Windows CMake path-length workaround; `C:\eb\android\app\build\outputs\apk\debug\app-debug.apk` = **90,871,025 bytes**. Installed with `adb install -r`; copied to `econbrief-debug.apk` in the original project. SHA-256: `3221A0D0CAA6EBBDAA4DFEBAC5E1D922739EDE62AEE7A585C00D7B9DCB7DF3E2`.
- Live BOK 2026-30 PDF: **6,940,065 bytes** stored, **30 pages**, PDF viewer first/second page and zoom verified.
- Offline: both Wi-Fi and mobile-data transports disabled during reopening; saved PDF rendered without a network fetch. `qa-original-offline-working.png`.
- BOK 2026-29: tapped bookmark on home list only. App saved second official PDF **4,671,217 bytes** to the same private directory; bookmark indicator changed. Verified via `run-as` file listing (previously 1 file, afterwards 2). `qa-bookmark-auto.png`.
- `npm test`: 18/18 passed. `npx tsc --noEmit`: passed. Runtime debug in the actual emulator did not crash and opened PDF.js WebView successfully.
- Release APK was attempted for **arm64-v8a** and **x86_64** but both failed on CMake 3.22.1/Ninja `ninja: error: mkdir(rngesturehandler_codegen_autolinked_build/...)` due Windows generated object-path length. Changing `CMAKE_OBJECT_PATH_MAX` to 160 and 128 did not resolve Release variants. **No working standalone release APK** is claimed. Debug APK requires Metro.
- `pdfjs-dist` uses Apache-2.0; its upstream source and LICENSE are distributed via npm, and the generated bundled file retains a header attributing pdfjs-dist. Ensure the full LICENSE is shipped with any production app.
