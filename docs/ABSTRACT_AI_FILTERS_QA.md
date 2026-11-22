# EconBrief — Research reading, AI providers & multi-select filters
Verified 2026-11-22 on Windows remote DESKTOP-HYEONSL / Android emulator `emulator-5554`.

## Improvements

### 1. Abstract paragraph formatting
Previously RSS processing flattened HTML markup and every newline into spaces. `cleanFeedText` now decodes nested entities, preserves BR as newlines, paragraph/section closing tags as paragraph breaks, list item breaks, and original line breaks. `formatAbstractForReading` adds breaks at existing sentence boundaries for long legacy cached plaintext that cannot be reconstructed from its earlier HTML. It does not translate, paraphrase or invent abstract content. Both article preview (when enabled) and detail use the formatting.

### 2. AI provider registration and use
Previously OpenAI Chat Completions only. `src/lib/ai.ts` now supports:
- OpenAI: `POST https://api.openai.com/v1/chat/completions`, bearer token
- Anthropic: `POST https://api.anthropic.com/v1/messages`, `x-api-key`, `anthropic-version`, text blocks
- Gemini: `POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`, `x-goog-api-key`, candidate parts

Selected provider has a separate device-local SecureStore key and a separate editable model name. Existing OpenAI key is kept at its original secure-storage key name. Existing settings migrate to per-provider models with defaults; legacy OpenAI model preserved. Only explicit Summary button triggers the network request. Excerpts are untrusted input, sent to the selected provider only with the user key, and summaries never claim full-PDF analysis. A 45-second abort timeout and provider-specific error parsing were added. Per-publication summary cache matches provider and model to avoid displaying output from a different provider. **No production API key or billable inference request was used in QA.**

API request shapes were checked against official documentation, but entitlement/model availability varies by account and date; users may edit the model identifier.

### 3. Home and Feed multi-select behavior
Removed the `All` chip. Selected source publication types and interest keywords are independent multi-select chips. No chips selected **or** all chips selected => show all publications within the subscribed institution/source scope. Partial selection => show any matching selected source types or keywords (OR). No new user setting is required for transient filter state; selection is per institution during navigation.

The scrollable filter strips now float over the article list with transparent container/background and opaque individual pills. This permits the list text to remain visible between pills when the list scrolls. An initial top inset prevents first-row text obscuration. The top title folds on scroll, institution/Feed tabs remain pinned.

### 4. Feed navigation
Removed Following. Only `Feed` and `Saved` remain in top tabs, horizontal swipe order and history. No subscribed item was deleted. A previously configured empty feed subscription remains empty until the user chooses a source.

## Automated checks
- `npm test`: 13/13 cases including paragraph extraction, legacy cached paragraph formatting, filter zero/all/partial, provider-specific request & response schemas, prior RSS tests.
- `npx tsc --noEmit`: passed.
- `npx expo export --platform android`: passed.
- Existing live official institution feed checks remain available with `npm run test:institutions`.

## Actual Android QA
- `qa-home-new-filter.png` — BOK shows only configured publication types with no All option.
- `qa-home-filter-chosen.png` — selecting Issue Notes highlights only that chip and retains matching articles.
- `qa-home-filter-overlay.png` — after scrolling, the title collapses but category chips remain, and the underlying article headline is visible between pills.
- `qa-feed-new.png` — Feed/Saved only; keyword chips with no All option. Initial emulator preference had 0 subscribed feed institutions, correctly showing empty state.
- `qa-feed-keyword-chosen.png` — inflation keyword checked.
- `qa-feed-with-source.png` — enabling BOK feed source shows inflation-related BOK publications matching selected keyword.
- `qa-ai-providers.png`, `qa-ai-anthropic-selected.png`, `qa-ai-gemini-selected.png` — provider choices and provider-specific model ID/key placeholder switch.
- `qa-abstract-detail-top.png`, `qa-abstract-detail-scroll.png` — real BOK article abstract visibly has paragraph spacing in article reader.
- QA PNG files reside in source project folder and are gitignored.

## Boundaries
This is a React Native/Expo prototype. Android uses a debug development APK with Metro running. Standalone release APK generation remains unresolved on the Windows CMake environment. No GitHub remote was configured for this project as of this test; commit is local `main` only.
