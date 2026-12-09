# RUNBOOK VẬN HÀNH BTC — Secret Playlist (29.12.2026)

## 1. Tạo tài khoản BTC đầu tiên (Không có public signup)
1. Mở Supabase Dashboard → **Authentication → Users → Add user** (nhập email + mật khẩu cho thành viên BTC).
2. Sao chép `User UID` vừa tạo và chạy SQL trong Supabase SQL Editor:
   ```sql
   INSERT INTO public.admin_members (user_id, display_name, active)
   VALUES ('<USER_UID>', 'BTC Admin', true);
   ```
3. Đăng nhập tại `/admin/login`.

## 2. Tiếp nhận và ghép yêu cầu (`/admin/yeu-cau`)
- Chọn tab **Chờ xử lý**.
- Đọc tên bài, nghệ sĩ, biệt danh (chỉ BTC thấy) và mở **link tham khảo** nếu cần đối chiếu bản thu.
- **Ghép bài có sẵn:** chọn đúng track đích trong dropdown rồi bấm **Tiếp nhận & ghép bài**. Số `lượt chọn` tự tính từ các yêu cầu `accepted`.
- **Bài mới:** bấm **Tạo bản nháp mới** (cover/live/remix luôn tạo/giữ bản riêng, không tự gộp).
- **Từ chối:** bấm **Từ chối**. Nếu gặp lỗi xung đột `409` (hai BTC thao tác cùng lúc), bấm **Tải lại** rồi quyết định lại.

## 3. Tải MP3, nghe thử và đăng bài (`/admin/bai-hat`)
1. Chọn **Tải tệp MP3** (tối đa **20 MiB**, tối đa **15 phút = 900 giây**).
2. Hệ thống tải thẳng lên Storage riêng tư và kiểm tra cấu trúc MP3 đồng bộ:
   - Nếu trạng thái **Tệp lỗi · cần tải lại**, đọc lý do và tải lại tệp đúng chuẩn MP3.
   - Nếu trạng thái **Đạt kỹ thuật · chờ BTC nghe thử**, bấm **Nghe thử** để phát bằng trình nghe nội bộ BTC.
3. Sau khi nghe đúng bản thu, bấm **Xác nhận đã nghe đúng bản thu** (trạng thái chuyển sang **Sẵn sàng phát**).
4. Bấm **Chọn dùng vN** để gắn asset làm `active_asset_id`.
   - Khi thay tệp của bài đã đăng: bản cũ vẫn phát cho người đang nghe cho đến khi BTC bấm **Chọn dùng** bản mới.
5. Bấm **Đăng bài** để đưa lên playlist công khai, hoặc **Gỡ khỏi playlist** để ẩn và ngừng cấp URL phát mới.

## 4. Đóng nhận bài / Tắt playlist độc lập (`/admin/cai-dat`)
- **Mở cổng nhận bài hát mới (`/gui-bai`):** tắt cờ này khi kết thúc nhận bài; trang nghe `/` vẫn hoạt động bình thường.
- **Bật playlist công khai (`/`):** tắt cờ này nếu muốn tạm đóng nghe nhạc (trả danh sách rỗng và ngừng cấp URL phát mới, không tự đóng form gửi bài).

## 5. Sao lưu & giữ dữ liệu sau 29/12/2026
- Không tự động xóa nhạc hoặc yêu cầu sau đêm nhạc.
- Backup định kỳ bằng `pg_dump` (metadata + `song_requests` + `tracks` + `moderation_audit`) và lưu trữ bản gốc MP3 ngoại tuyến tại BTC.
