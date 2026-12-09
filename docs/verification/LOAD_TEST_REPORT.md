# LOAD TEST REPORT — Secret Playlist (AC-16)

**Trạng thái:** `NOT_RUN`  
**Lý do (Blocker):** Chưa có môi trường Staging với Supabase DB/Storage thật (`BLK-001`).

## Baseline đã duyệt cần đo trước sự kiện (Blueprint 12.1)
- Dữ liệu thử trên staging: 500 tracks, 5.000 song_requests.
- 300 phiên mở trang đồng thời (ramp 2 phút, giữ 10 phút).
- 100 phiên nghe đồng thời từ Storage có Range/seek/đổi bài.
- 50 yêu cầu gửi/phút trong 10 phút (có retry và nhiều browser chung IP).
- Chỉ tiêu đạt: API p95 < 2 giây, lỗi 5xx < 1%, 0 mất dữ liệu/nhân bản retry, audio bắt đầu < 3 giây ở >= 95% mẫu.

## Lệnh chạy khi staging sẵn sàng
```powershell
$env:BASE_URL="https://<staging-url>"
pnpm test:load
```
