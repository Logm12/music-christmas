# Secret Playlist — Bàn giao cho Antigravity

Blueprint v1.0 và phạm vi MVP đã được Long duyệt ngày 08/12/2026. Đây là **dự án mới** dành cho đêm nhạc 29/12/2026.

## Bắt đầu

1. Giải nén gói ZIP vào một thư mục dành riêng cho dự án. Chọn thư mục chứa `handoff/` làm workspace trong Antigravity.
2. Dán prompt bên dưới cho orchestrator. Mọi TIP con đã nằm trong Master TIP; không cần dán lần lượt 10 prompt.
3. Cho orchestrator tự triển khai, tự kiểm tra và tiếp tục các nhánh đủ điều kiện. Nếu cần tài khoản/biến môi trường, thiết lập trực tiếp trong môi trường dự án; không đưa secret vào báo cáo.
4. Khi có báo cáo tổng, gửi `docs/reports/MASTER_COMPLETION_REPORT.md` và `docs/verification/AC_MATRIX.md` lại ChatGPT để rà theo Blueprint.

## Prompt dán vào Antigravity

```text
Bạn là orchestrator của Google Antigravity, triển khai theo VibecodeKit v6.0.

Đây là DỰ ÁN MỚI. Tôi đã duyệt Blueprint v1.0 và phạm vi MVP của Secret Playlist.

Đọc handoff/secret-playlist/Secret_Playlist_TIP_Master_v1.0.md,
Blueprint và các tệp UI tham chiếu trong cùng gói. Nếu đường dẫn gói bị lồng
do cách giải nén, tìm đúng tệp theo tên trong workspace hiện tại.

Thực hiện TIP-000 để điều phối toàn bộ TIP-001 đến TIP-010 theo DAG.
Bắt đầu bằng LIGHT SCAN rồi khởi tạo app mới. Không tái dùng dự án Winter Lights.
Tự phân công các nhánh độc lập, chốt shared contracts, tích hợp, kiểm thử,
sửa lỗi trong phạm vi và tiếp tục đến khi hoàn tất phần có đủ điều kiện.
Không dừng để xin duyệt lại kế hoạch, Blueprint hoặc từng TIP con.

Nếu thiếu đầu vào thật, ghi blocker cụ thể, tiếp tục phần độc lập và gom
những việc cần tôi vào một danh sách. Tôn trọng các quyền đã có trong phiên.
Ghi PASS/FAIL/NOT_RUN theo bằng chứng; mock hoặc build thành công không thay
kiểm thử dữ liệu/audio thật, thiết bị thật, tải và production.

Lưu checkpoint sau mỗi TIP. Kết thúc bằng:
- docs/reports/MASTER_COMPLETION_REPORT.md
- docs/verification/AC_MATRIX.md
- ứng dụng chạy được trong môi trường có quyền và tài liệu vận hành.

Bắt đầu thực hiện ngay theo Master TIP.
```

## Trong gói có gì?

- [TIP tổng và 10 TIP con](Secret_Playlist_TIP_Master_v1.0.md).
- [Blueprint đã duyệt](Secret_Playlist_Blueprint_v1.0.md).
- [Bản xem giao diện](Secret_Playlist_UI_v0.1.html).
- [Nguồn HTML/CSS/JS tham chiếu](references/Secret_Playlist_UI_Source_v0.1.html). Đây là fragment thiết kế; dùng bản xem giao diện để mở trực tiếp.

Các tệp UI là mockup tham chiếu. Gói này là tài liệu giao việc, chưa chứa ứng dụng production hoặc kết quả kiểm thử ứng dụng.
