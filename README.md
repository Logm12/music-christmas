# Secret Playlist — 29.12.2026

Website độc lập cho đêm nhạc ngày **29/12/2026** (múi giờ Việt Nam): khán giả quét QR gửi bài hát đại diện cho năm 2026, BTC tiếp nhận/ghép trùng/tải và kiểm tra MP3 thật, rồi công bố playlist cho từng người tự nghe trên điện thoại.

## Yêu cầu môi trường

- Node.js `>= 22.19.0`
- `pnpm` (`pnpm-lock.yaml` là lockfile duy nhất)
- Supabase project (Postgres + Auth + Storage private bucket `secret-playlist-audio`)

## Cài đặt & chạy local

```powershell
pnpm install
Copy-Item .env.example .env.local
# Điền biến môi trường thật vào .env.local
pnpm dev
```

## Scripts kiểm tra

- `pnpm typecheck` — kiểm tra TypeScript (`tsc --noEmit`)
- `pnpm lint` — kiểm tra ESLint
- `pnpm test:unit` — chạy bộ test đơn vị (contracts, auth/security, MP3 parser, player engine)
- `pnpm test:db` — chạy integration tests đối chiếu Supabase thật (cần env Supabase test)
- `pnpm build` — build production Next.js
- `pnpm test:e2e` — chạy Playwright E2E trên production build (`next start`)
- `pnpm test:load` — chạy load test baseline (cần staging URL)

## Tài liệu vận hành & kiểm chứng

- `docs/orchestration/STATE.md` — trạng thái điều phối TIP-001..TIP-010
- `docs/operations/RUNBOOK.md` — hướng dẫn vận hành BTC
- `docs/operations/DEPLOYMENT.md` — hướng dẫn triển khai & rollback
- `docs/verification/AC_MATRIX.md` — ma trận nghiệm thu AC-01..AC-18
- `docs/reports/MASTER_COMPLETION_REPORT.md` — báo cáo tổng hợp bàn giao
