# DEPLOYMENT & ROLLBACK GUIDE — Secret Playlist

## 1. Tách biệt môi trường
- **Development / Local:** dùng `.env.local`, chỉ được phép chạy `supabase/seed.local.ts` khi `ALLOW_LOCAL_SEED=true` và `NODE_ENV !== 'production'`.
- **Staging / Preview:** dùng project Supabase riêng và Vercel Preview. Có thể seed 500 tracks / 5.000 requests để chạy `tests/load/load-test.mjs`.
- **Production:** project Supabase riêng, **tuyệt đối không seed dữ liệu mẫu**.

## 2. Biến môi trường bắt buộc
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_SITE_URL` (URL chính thức dùng cho QR)
- `SUPABASE_SERVICE_ROLE_KEY` (server-only)
- `SUPABASE_AUDIO_BUCKET` (`secret-playlist-audio`)
- `BROWSER_TOKEN_SECRET` (chuỗi ngẫu nhiên >= 32 ký tự, server-only)

## 3. Áp dụng Migration & Deploy
1. Chạy lần lượt hai file migration trên Supabase target:
   - `supabase/migrations/202612090001_initial_schema.sql`
   - `supabase/migrations/202612090002_rls_storage_and_rpcs.sql`
2. Xác nhận bucket `secret-playlist-audio` ở trạng thái **Private (`public = false`)**.
3. Deploy Next.js lên Vercel từ `pnpm-lock.yaml` (`pnpm build`).
4. Tạo QR chính thức sau khi chốt URL production:
   ```powershell
   $env:TARGET_URL="https://<production-domain>"
   $env:ENV_LABEL="production"
   node scripts/generate-qr.mjs
   ```

## 4. Quy trình Rollback
- Nếu phiên bản UI/API mới gặp sự cố, thực hiện **Vercel Instant Rollback** về deployment ổn định liền trước.
- Không reset hoặc drop schema Postgres; các migration thiết kế theo hướng additive/backward-compatible để rollback code không làm mất dữ liệu bài hát hoặc yêu cầu đã nhận.
