# ACCEPTANCE CRITERIA MATRIX — Secret Playlist (AC-01 .. AC-18)

**Date:** 2026-12-09  
**Workspace:** `e:\music`  
**Overall Policy:** An AC is marked `PASS` ONLY when every required subcheck has fresh verified evidence. Any AC requiring live Supabase DB/Storage, physical mobile devices, load testing, or production deployment is marked `NOT_RUN` overall with local subchecks listed separately.

| AC | REQ | Overall | Local / Unit / E2E Subchecks | Live DB / Device / Prod Subchecks | Evidence Paths |
|---|---|---|---|---|---|
| AC-01 | REQ-002 | NOT_RUN | E2E form submit UI verified | Live DB pending row persistence `NOT_RUN` (BLK-001) | `tests/e2e/public-and-player.spec.ts` |
| AC-02 | REQ-003 | PASS | `PASS`: Zod trim/length/URL boundary tests + E2E XSS plain-text rendering | — | `tests/unit/contracts.test.ts`, `tests/e2e/public-and-player.spec.ts` |
| AC-03 | REQ-004 | NOT_RUN | `PASS`: E2E lost-response reload/retry preserves exact `idempotency_key` | Live DB 409 & closed-form replay `NOT_RUN` (BLK-001) | `tests/e2e/public-and-player.spec.ts`, `supabase/tests/rls_and_rpcs.test.ts` |
| AC-04 | REQ-017 | NOT_RUN | `PASS`: HMAC browser token unit tests | Live DB 5/10min atomic rate limit `NOT_RUN` (BLK-001) | `tests/unit/auth-and-security.test.ts`, `supabase/migrations/202612090002_rls_storage_and_rpcs.sql` |
| AC-05 | REQ-005 | NOT_RUN | `PASS`: E2E `/admin` redirect & `/api/admin/*` unauth reject; Origin guard unit test | Live RLS & non-admin user rejection `NOT_RUN` (BLK-001) | `tests/e2e/admin-guard.spec.ts`, `tests/unit/auth-and-security.test.ts` |
| AC-06 | REQ-008 | NOT_RUN | `PASS`: `PublicTrackDTO` & `buildPublicTrackProjection` unit tests | Live Storage & anon-key query check `NOT_RUN` (BLK-001) | `tests/unit/contracts.test.ts`, `tests/unit/api-services.test.ts` |
| AC-07 | REQ-006 | NOT_RUN | `PASS`: RPC exception `409 REVISION_CONFLICT` mapping unit test | Live DB accept/merge/reject/audit `NOT_RUN` (BLK-001) | `tests/unit/api-services.test.ts`, `supabase/migrations/202612090002_rls_storage_and_rpcs.sql` |
| AC-08 | REQ-007, REQ-014 | NOT_RUN | `PASS`: Vietnamese search normalization & projection order unit tests | Live DB 3-request count & no auto-merge `NOT_RUN` (BLK-001) | `tests/unit/contracts.test.ts`, `tests/unit/api-services.test.ts` |
| AC-09 | REQ-009, REQ-010 | NOT_RUN | `PASS`: Pure-TS MP3 binary validator boundary tests | Live TUS upload, lease recovery & DB trigger `NOT_RUN` (BLK-001/002) | `tests/unit/mp3-and-media.test.ts`, `src/lib/storage/mp3-validator.ts` |
| AC-10 | REQ-015 | NOT_RUN | `PASS`: E2E genuine backend error & closed/empty states (no fake demo/Play) | Production empty state check `NOT_RUN` (BLK-001) | `tests/e2e/public-and-player.spec.ts` |
| AC-11 | REQ-011 | NOT_RUN | `PASS`: E2E real MP3 playback (`currentTime > 0`), A→B generation race | Dual physical devices & real BTC MP3s `NOT_RUN` (BLK-002/003) | `tests/e2e/public-and-player.spec.ts` |
| AC-12 | REQ-012 | PASS | `PASS`: E2E `/` → `/gui-bai` → `/` preserves exact `<audio>` DOM node & playback | Physical mobile browser check tracked in AC-15 | `tests/e2e/public-and-player.spec.ts` |
| AC-13 | REQ-013 | NOT_RUN | `PASS`: E2E 404 bounded retry & error UI + unit freshness threshold | Live Storage signed-URL expiry recovery `NOT_RUN` (BLK-001) | `tests/e2e/public-and-player.spec.ts`, `tests/unit/player-engine.test.ts` |
| AC-14 | REQ-016 | NOT_RUN | `PASS`: Media freshness & error mapping unit tests | Live asset swap, B3.9 double-check & unpublish `NOT_RUN` (BLK-001) | `src/server/media/media.service.ts` |
| AC-15 | REQ-001, REQ-015 | NOT_RUN | `PASS`: E2E 360/390/768/1280 zero overflow, reduced-motion, Escape dialog | Physical iPhone Safari, Android Chrome & QR scan `NOT_RUN` (BLK-003) | `tests/e2e/public-and-player.spec.ts`, `docs/verification/screenshots/public-playlist-360.png` |
| AC-16 | REQ-018 | NOT_RUN | Load script prepared (`tests/load/load-test.mjs`) | Staging load test (300/100/50) `NOT_RUN` (BLK-001) | `docs/verification/LOAD_TEST_REPORT.md` |
| AC-17 | REQ-018 | NOT_RUN | `PASS`: `.env.example` & `MissingConfigError` unit test, `seed.local.ts` prod guard | Staging/Production separation & rollback drill `NOT_RUN` (BLK-001) | `tests/unit/auth-and-security.test.ts`, `docs/operations/DEPLOYMENT.md` |
| AC-18 | REQ-018 | NOT_RUN | `PASS`: `RUNBOOK.md` & `DEPLOYMENT.md` complete | Live independent toggle & backup/restore drill `NOT_RUN` (BLK-001) | `docs/operations/RUNBOOK.md`, `docs/operations/DEPLOYMENT.md` |

## Coverage Summary
- **ACs Overall:** `2 PASS` (`AC-02`, `AC-12`), `0 FAIL`, `16 NOT_RUN` (due to missing Supabase/Vercel environment, BTC MP3s, and physical mobile devices).
- **REQ Coverage (strict E2):** `2 / 18` (`REQ-003`, `REQ-012`) fully closed end-to-end; remaining `16 / 18` have complete production code and local unit/E2E coverage, awaiting `BLK-001..003` for live environment sign-off.
