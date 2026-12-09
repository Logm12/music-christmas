# DEVICE & QR VERIFICATION CHECKLIST (AC-11, AC-12, AC-15)

**Trạng thái hiện tại:** `NOT_RUN` (chưa có thiết bị điện thoại thật và URL staging/production).

| Mục kiểm tra | Thiết bị / Trình duyệt | Kết quả | Ghi chú |
|---|---|---|---|
| Quét QR thật mở đúng URL | iPhone Safari / Android Chrome / Zalo Webview | NOT_RUN | Chờ URL chính thức |
| Phát / tạm dừng / tua Range | iPhone Safari | NOT_RUN | |
| Phát / tạm dừng / tua Range | Android Chrome | NOT_RUN | |
| Chuyển `/` ↔ `/gui-bai` giữ nguyên bài | iPhone Safari & Android Chrome | NOT_RUN | Đã PASS trên Chromium Desktop E2E |
| Bàn phím mở ở `/gui-bai` không che nút gửi | iPhone Safari (360–390 px) | NOT_RUN | |
| Khóa màn hình / chuyển app (Media Session) | iPhone Safari & Android Chrome | NOT_RUN | Ghi nhận giới hạn thực tế của từng trình duyệt |
