# EconBrief — Full original PDF / webpage AI summarization
Verification date: 2026-11-23

## Recovery from interrupted session
- The connection-interrupted development left only `src/app/index.tsx` modified and four untracked candidate source files: `src/lib/bytes-base64.ts`, `src/lib/fulltext-summary.ts`, `src/lib/pdf-text-html.ts`, `src/ui/pdf-text-extractor.tsx`.
- Verified no other modified/untracked files, restored index from clean Git `b807d4c`, deleted only those four files, and confirmed clean Git worktree.
- Reimplemented from that clean baseline. Existing World Bank, bookmark, PDF display, original-first/abstract-first and theme behavior were not reset.

## Behavior
- In the Abstract/AI screen, **Preview extracted original text (no AI request)** loads public original content from the existing `saveOfflineOriginal` and `offlineFile` APIs. This does not contact a paid AI provider or transmit text to it.
- PDFs are processed using the existing bundled PDF.js `getTextContent` via a new background WebView that reads the saved PDF in local FileSystem binary ranges. The bridge is offline and its WebView permits only about/blob/data URLs; its content uses a restrictive CSP. The PDF is not sent to an app server.
- Public HTML originals use the already existing `extractReadablePage` routine and persisted text fallback. The extraction may include surrounding official site text or miss dynamically rendered areas. Paywalls, login and bot protections are not bypassed.
- Once a user explicitly selects **Summarize with AI**, the extracted original text is split at newlines into up to 11 sequential sections of about 13,500 characters and summarized using the user's selected OpenAI, Anthropic or Gemini API key/model. The final API call consolidates evidence notes. Small documents can use one API call; longer documents may use up to 12 API calls and incur charges.
- Page markers `[PDF p. N]` help the model reference actual PDF pages when supported. The output records document type, PDF pages read/total and source text character count. Documents exceeding the extraction/summary input limits, missing page text or with inaccessible HTML are marked partial or fail explicitly; the RSS abstract is **not** silently substituted for the original.
- PDF text extraction limits: 240 pages and 200,000 extracted characters. The AI section-input limit is 11 × 13,500 characters. Scanned/image-only pages require OCR, which is not implemented. Summaries and source coverage are cached with `fulltext-v1` model+language+format namespacing, separate from previous excerpt-only summaries.
- Cancelling analysis or navigating away aborts the active HTTP call and discards pending extraction. Per-provider API keys remain in SecureStore and are never moved to an app server.

## Tests
- Existing automated suite (27 tests) plus new fulltext coverage, chunking, truncation, cancellation, PDF HTML bridge and mocked-provider tests (7) => **34/34**.
- TypeScript `npx tsc --noEmit`: passed.
- Android Hermes export `npx expo export --platform android`: passed.
- No user's actual provider API key was used in QA, so a real billable provider response **was not** verified. Summary chunking and final combination were verified with mocked network callbacks.

## Actual Android Emulator QA
- Device: `freesia_test`, ADB `emulator-5554`, previously built debug APK + Metro JS from `C:\eb`. Existing user data was preserved.
- **Webpage:** Opened the Federal Reserve FEDS Note “When productivity booms, do interest rates rise?”, switched to Abstract/AI, tapped `원문 텍스트 미리보기 (AI 전송 없음)`; **15,486 characters** of official page text extracted successfully. Screenshot: `qa-preview-tapped.png`. The first lines include a portion of official site chrome; body extraction is heuristic, not guaranteed to isolate the article perfectly.
- **PDF:** Opened actual saved BOK Issue Note 2026-30 (previously validated as a 30-page, 6.94 MB PDF), switched to Abstract/AI and tapped preview. The initial binary bridge rejected a valid 1,507,328-byte requested range with its old 1 MiB cap. A fragmented range response triggered PDF.js `_onReceiveData` stream mismatch. Fixed by validating against file size and transmitting the exact requested range in one `PDFDataRangeTransport.onDataRange` call (up to 32 MiB per request).
- Final success: extracted **39,958 text characters from all 30/30 PDF pages**; preview begins with the real issue note title and date. Screenshot: `qa-pdf-single-range.png`.
- The temporary QA test never used a fake API key or bypassed the provider-key validation. It exercised the production local preview action.

## Known limitations
- No OCR or table-image/chart digitization; PDF text order/complex charts may be imperfect.
- Webpage extraction depends on exposed public HTML content; sites with heavy dynamic rendering or access restrictions can fail or yield non-body chrome text.
- Long documents are capped and are explicitly marked as partial if truncated.
- Additional cost and latency per AI call; no automated background summary without user request.
- Still a Metro-connected Android debug build. No independently installable signed ARM64 Release APK or configured GitHub remote.
