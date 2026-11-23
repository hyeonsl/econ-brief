# EconBrief — Multimodal AI + standalone Android Release QA
Date: 2026-11-23

## Functionality shipped
- PDF summaries now send the **original PDF document** to the user's selected compatible multimodal provider rather than stripping charts and formulas using PDF.js. `src/lib/vision-ai.ts` implements:
  - OpenAI Responses API `input_file` (inline base64 or official HTTPS `file_url`), `input_image`
  - Anthropic Messages API `document` blocks (base64 or URL) and image blocks
  - Google Gemini GenerateContent API `inlineData` for PDF and images
- PDF up to 12 MiB is read from the local private original file and sent inline (not via an EconBrief server). For larger PDFs, OpenAI and Anthropic can use the original public HTTPS file URL if the official host allows fetching; Gemini and PDFs above 45 MiB fall back to the existing text-extraction/segmented summary **with an explicit warning that visual elements were not analyzed**. All providers retain their own model-specific size, token and page limits. API input failures are surfaced; none are treated as a successful multimodal summary.
- Public HTML publications: the local official article body is included with up to **four** relevant PNG/JPEG/WebP figure images downloaded directly from its page URLs; captions or alt text are sent with each image. GIF/SVG, dynamically drawn `canvas` charts, inaccessible assets and anything beyond size/count limits are not claimed to have been analyzed. The result flags possible missing visuals. Per-image 3 MiB, total images 8 MiB.
- Image files are checked against JPEG/PNG/WebP magic bytes before sending. Supports inline base64 `data:image` tags. Filters obvious logos, avatars, tiny icons, trackers and non-HTTPS sources. Source text/captions/images are explicitly treated as untrusted data in AI instructions.
- Long HTML is summarized in segments before a joint text+image synthesis step; visual-free HTML uses the prior source-text summarizer. Existing offline PDF viewer, text preview, bookmarks, World Bank sources, reading mode and pastel themes remain intact.
- API calls happen only when the user explicitly presses **AI summary**. Personal keys stay on-device in Expo SecureStore; content goes directly to the chosen provider. Costs depend on model/tokens/media. Cache namespace changed to `visual-v2` to avoid re-labeling older text-only results as visually analyzed.

## Tests
- `npm test`: **43/43 passed**, including image discovery, HTML graphics retrieval with mocked native file downloads, image signature checks, large/small PDF routing, request serialization for all three API providers and response extraction.
- `npx tsc --noEmit`: passed.
- `npx expo export --platform android`: Android Hermes bundle built (about 5.2 MiB).
- Real paid inference using OpenAI, Anthropic or Gemini API keys **was not executed**. Unit tests verify the network request body format, not that all currently selectable model IDs are vision-capable or have active quotas.

## Linux standalone build
The previous Windows build failed at CMake/Ninja generated object paths. A fresh Ubuntu WSL2 build uses Android SDK/NDK/CMake, Linux Node.js 22, JDK 17 and Gradle, avoiding Windows path limits.

- Gradle command: `./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a --no-daemon --console=plain --max-workers=2`
- Result: **BUILD SUCCESSFUL** (569 tasks). Artifact `econbrief-standalone-arm64.apk`, **40,062,334 bytes**, SHA-256 `f1b9f60638cd8b1a8402159c742ee4de4e3a9533b3c60731fd6760c4a043dcc7`.
- Second command: `./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a,x86_64 --no-daemon --console=plain --max-workers=2`.
- Result: **BUILD SUCCESSFUL** (581 tasks; 67 executed, 514 up-to-date). Artifact `econbrief-standalone-universal.apk`, **67,068,108 bytes**, SHA-256 `c0333b9985fae9cc72156df124f7239791515d6c7701324f233159f8e50aa704`.
- Both are **standalone Release APKs containing bundled Hermes JS**, so they do not require Metro. APK v2 signature verified by Android `apksigner`. The signing certificate is `CN=Android Debug` with SHA-256 digest `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c`. **They are signed for internal testing, NOT a Google Play production release.** This certificate matched the previously installed local debug APK, so an in-place update was possible without deleting SQLite data.
- Android package `com.econbrief.reader`, `targetSdkVersion=36`, min SDK 24.
- Reproducible scripts: `scripts/setup-linux-android.sh`, `scripts/build-linux-apk.sh`, `scripts/build-linux-universal.sh`.
- No user API keys or `.env.local` copied to the Linux release project (rsync excludes `.env*`). The source is copied from the Windows authorized project to `/home/econbrief-build` in the user's existing Ubuntu WSL2 distribution.

## Actual standalone Android emulator QA
- `freesia_test` AVD, device `emulator-5554`. Removed all ADB reverse port forwarding; installed `econbrief-standalone-universal.apk` using `adb install -r` and started app with `am start -n com.econbrief.reader/.MainActivity`.
- Verified app renders the existing Home Today feed with Fed and World Bank items using the **embedded JavaScript bundle**, without Metro. Existing subscriptions and cached document list were preserved. Screenshot `qa-standalone-home.png`.
- Opened real Federal Reserve research article, verified the Abstract/AI reading page displays the new warning that PDF or web text+figures are transmitted on request, with Preview Extracted Text and Generate AI Summary buttons. Screenshot `qa-standalone-summary.png`.
- No fatal React Native JavaScript exceptions detected in last checked logcat sample.
- **Physical ARM64 phone installation and a paid multimodal API summary were not verified**; the standalone APK's native installation and UI navigation are confirmed on x86_64 emulator with the universal build.

## Known limitations
- A visually rich PDF can fail provider-specific file size, page-count, model capability or rate limits. Unsupported larger Gemini documents are handled by a text-only fallback with prominent warning.
- Static external/inline SVG charts, JavaScript canvas and third-party iframe charts are not reliably captured for visual analysis. They are flagged as potentially omitted; PNG/JPEG/WebP charts and the actual PDF original are handled.
- Official HTML sites can restrict downloads, return placeholders or require JavaScript. In these cases the existing text-only path is used and the omission is indicated.
- Cached text-only summaries from earlier releases stay in storage but are not shown as visual-v2 results.
