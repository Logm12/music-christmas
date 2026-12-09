# DECISION LOG — Secret Playlist

| ID | Date | Topic | Decision | Rationale |
|---|---|---|---|---|
| DEC-001 | 2026-12-09 | Package Manager | Use `pnpm` with single `pnpm-lock.yaml` | Installed locally, fast deterministic lockfile; no `package-lock.json` created. |
| DEC-002 | 2026-12-09 | Handoff Version Gap | Use `Secret_Playlist_TIP_Master_v1.0.md` + `Secret_Playlist_Blueprint_v1.0.md` as product/DAG source while implementing all v1.1 deliverables (`SKILLS_MANIFEST`, `CLEANUP_REPORT`, A4/A5/C5/C6/C7) | `READ_MAP.md` and `v1.1` file do not exist in `handoff/secret-playlist/`. |
| DEC-003 | 2026-12-09 | Pure-TS MP3 Validation | Implement real binary MPEG Layer III frame parser in `src/lib/storage/mp3-validator.ts` (ID3v2/v1 skip, sync/bitrate/sample-rate frame scan, duration <= 900s, <= 20 MiB, SHA-256) | `ffmpeg`/`ffprobe` is unavailable in environment and Vercel serverless functions; pure-TS parser runs deterministically in Node.js request lifecycle. |
| DEC-004 | 2026-12-09 | Snowfall Effect (C6) | Implement subtle canvas snowfall + frost motes in `SnowfallAmbient.tsx` with `pointer-events: none`, `aria-hidden="true"`, tab-visibility pause, and `prefers-reduced-motion: reduce` static fallback | Honors user request for snowfall effects while preserving readability, focus, and reduced-motion accessibility. |
| DEC-005 | 2026-12-09 | Execution Mode (A4) | Single executor running TIP-001..TIP-010 sequentially along the DAG | Matches prompt default ("Mặc định một executor") and avoids file contention. |
