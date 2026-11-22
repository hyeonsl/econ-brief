# EconBrief — English UI and institutional expansion
Verified 2026-11-22 on connected Android emulator.

## Changes

**Localization.** Add persistent Korean/English language choice in Preferences. UI navigation, institution names, publication categories, configuration sheets, keywords, model settings, buttons, error messages and relative publication times are translated with `src/lib/i18n.ts`. The original publication title/abstract content remains in the language published by the institution. The AI summary language is independently configured in AI settings.

**Compact navigation.** Home title and search, feed title/settings and other top title bars are 54 React Native layout units (formerly 72); bottom menu is 54 (formerly 66). Institutional and category tabs remain pinned while only the title collapses on scroll. Home and Feed maintain swipe navigation. Divider lines stay removed.

**Image setting.** Remove feed 'Hide images' switch and the underlying `Prefs.hideImages` data field (old saved keys are ignored during migration). When an official feed supplies image metadata, the article card can still display it. The separate show-abstract setting is unchanged.

## Added sources

Existing BOK, BIS, Fed, ECB are preserved with their existing user subscriptions. Three optional institutions with 11 live no-key RSS channels were added. Default publication types are available immediately when adding them; subscriptions for existing users are not changed automatically.

| Institution | Category | Official feed URL | Parsed item count on verification |
|---|---|---|---|
| BoC | Staff Working Papers | https://www.bankofcanada.ca/content_type/working-papers/feed/ | 10 |
| BoC | Staff Analytical Notes | https://www.bankofcanada.ca/content_type/staff-analytical-notes/feed/ | 10 |
| BoC | Staff Discussion Papers | https://www.bankofcanada.ca/content_type/discussion-papers/feed/ | 10 |
| BoC | Monetary Policy Report | https://www.bankofcanada.ca/content_type/mpr/feed/ | 10 |
| RBA | Research Discussion Papers | https://www.rba.gov.au/rss/rss-cb-rdp.xml | 1 |
| RBA | Bulletin | https://www.rba.gov.au/rss/rss-cb-bulletin.xml | 2 |
| RBA | Financial Stability Review | https://www.rba.gov.au/rss/rss-cb-fsr.xml | 1 |
| RBA | Statement on Monetary Policy | https://www.rba.gov.au/rss/rss-cb-smp.xml | 1 |
| SNB | Working Papers | https://www.snb.ch/public/rss/en/papers | 20 |
| SNB | Research Reports | https://www.snb.ch/public/rss/en/researchreports | 2 |
| SNB | Quarterly Bulletin | https://www.snb.ch/public/rss/en/quartbul | 4 |

These are the number of entries returned by the feed at verification, not a guarantee of history, frequency, or future availability. Short RSS histories from RBA are normal. World Bank generic document search mixes administrative documents, and the research-only result endpoint tested returned an older 2025 batch, so it was deliberately not integrated in this stage. KDI, NBER, IMF may require separate per-source API/rights analysis.

## QA and limitations

- `npm test`: 7/7 unit tests passed: prior RSS cases plus bilingual rendering and new source parsing.
- `npm run test:institutions`: all 11 new official RSS channels parsed with valid publication titles and HTTPS links (11/11 success).
- `npx tsc --noEmit` and `npx expo export --platform android`: passed.
- Android Emulator (emulator-5554): Korean Preferences, English Preferences, English Home, English Menu and English institution edit modal verified. Added BoC in modal and opened BoC tab; fetched latest BoC publications with official URLs.
- QA images `qa-i18n-*.png`, `qa-boc-feed-visible.png` are stored locally and excluded from Git.

**Not done:** English automatic translation of source title/abstract, user API real paid call, on-device release APK bundling or Play Store deployment. The previously produced `econbrief-debug.apk` needs Metro and does not package the new JS changes without Metro.
