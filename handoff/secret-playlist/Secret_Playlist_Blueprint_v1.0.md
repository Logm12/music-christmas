# SECRET PLAYLIST — BLUEPRINT v1.0

**Trạng thái:** ĐÃ ĐƯỢC LONG DUYỆT — thiết kế và phạm vi MVP, ngày 08/12/2026.  
**Ngày lập:** 08/12/2026. **Sự kiện:** 29/12/2026, múi giờ Việt Nam.  
**Phương pháp:** VibecodeKit v6.0, bước BLUEPRINT & CONTRACT.  
**Phân vai:** Long quyết định sản phẩm; ChatGPT thiết kế và rà soát; Google Antigravity triển khai theo TIP tổng và các TIP con sau quyết định duyệt.

**Ghi nhận duyệt:** Long đã trả lời “Duyệt nhé” và yêu cầu soạn một TIP tổng chứa các TIP con cho orchestrator của Antigravity. Các mục mang nhãn “đề xuất” bên dưới là baseline đã được duyệt để triển khai và kiểm chứng; không phải số đo đã đạt. Ngân sách mua dịch vụ, môi trường phát hành và nội dung âm thanh thật vẫn theo các điều kiện vận hành ở mục 18.

## 1. Quyết định cần duyệt

Xây một website độc lập cho đêm nhạc. Khán giả quét QR, góp một bài hát đại diện cho năm 2026; BTC chuẩn bị tệp âm thanh, kiểm tra rồi đăng. Mỗi người nghe riêng trên điện thoại. Nhiều lựa chọn cùng một bản thu được gộp vào một bài, kèm số **lượt chọn**.

Phương án giao diện Giáng sinh đã được Long đồng ý. Blueprint này cụ thể hóa kiến trúc, dữ liệu, quy tắc, giao diện, phạm vi và tiêu chí nghiệm thu. Các giá trị giới hạn và mục tiêu tải bên dưới là **đề xuất để duyệt**, chưa phải kết quả kiểm thử.

| Mục | Phương án đề xuất trong Blueprint |
|---|---|
| Công nghệ | Next.js App Router, TypeScript, Tailwind CSS; Supabase Postgres, Auth, Storage; triển khai Vercel. |
| Khán giả | Không cần tài khoản; gửi tên bài và nghệ sĩ, link/biệt danh tùy chọn. |
| BTC | Tài khoản quản trị được cấp trước; tiếp nhận, ghép trùng, tải tệp, nghe thử, đăng và gỡ bài. |
| Âm thanh | MP3, tối đa 20 MiB/tệp, tối đa 15 phút/bản thu; BTC chuẩn bị tệp được phép sử dụng. |
| Công khai | Chỉ bài đã đăng và có âm thanh sẵn sàng xuất hiện trong playlist. |
| Lượt chọn | Tính từ yêu cầu đã được BTC tiếp nhận; không đồng nhất với số người duy nhất. |
| Sắp xếp | BTC đặt thứ tự; lượt chọn không tự đẩy bài lên đầu. |
| Kiểm thử tải ban đầu | 300 phiên mở trang, 100 phiên nghe đồng thời và 50 lượt gửi/phút trong 10 phút; phải đo trước khi khẳng định đạt. |
| Sau sự kiện | Có thể đóng nhận bài nhưng tiếp tục nghe; không tự xóa vào ngày diễn ra đêm nhạc. |

## 2. SCAN cho dự án mới

**Phân loại: GREENFIELD / LIGHT SCAN.** Đây là xác nhận trực tiếp của Long, không phải kết quả đã khảo sát một repository triển khai.

- Chưa có codebase sản phẩm, schema cơ sở dữ liệu, tài khoản hạ tầng hay môi trường phát hành được xác minh trong cuộc trò chuyện.
- Bản UI v0.1 và VISION v0.1 là tài liệu đầu vào đã có; mockup chưa có backend hoặc audio thật.
- Website tách khỏi Winter Lights; không kế thừa database, admin, ngày reveal hoặc cấu hình triển khai của dự án cũ.
- Khi bắt đầu, Antigravity chỉ cần xác nhận thư mục mới, đọc hướng dẫn tại workspace, kiểm tra công cụ và khởi tạo dự án. Nếu thư mục có dữ liệu sẵn, báo lại trước khi ghi đè. Không thực hiện audit một codebase cũ không tồn tại.
- Đường dẫn workspace và repository sẽ ghi theo thực tế khi giao việc; không tự coi một đường dẫn Windows cũ là workspace dự án này.

## 3. Phạm vi sản phẩm

### 3.1. Bản đầu có gì

Một trang nghe nhạc ưu tiên điện thoại; form đóng góp bài; đăng nhập và ba khu vực quản trị; lưu dữ liệu thật; tải/kiểm tra MP3; trình phát xuyên suốt các trang công khai; gộp lựa chọn; trạng thái trống/lỗi; QR dẫn tới URL chính thức; cấu hình nhận bài; hướng dẫn vận hành và bộ kiểm thử các luồng cốt lõi.

### 3.2. Ranh giới bản đầu

Nguồn nhạc được BTC chuẩn bị rồi tải lên. Link gửi từ khán giả là thông tin tham khảo, không kích hoạt công cụ tải hoặc chuyển đổi nhạc tự động. Phiên bản này không bao gồm đồng bộ nhạc ra loa sân khấu, bình luận, bình chọn bằng tim, tài khoản khán giả, nhận diện một người qua nhiều thiết bị, gacha hoặc mở khóa playlist theo giờ. Có thể xem xét riêng sau sự kiện nếu phát sinh nhu cầu.

### 3.3. Ba mốc sẵn sàng

1. **Mở nhận bài:** form và dữ liệu máy chủ hoạt động, BTC quản trị được, trang chưa có nhạc hiển thị đúng.
2. **Mở nghe thử:** có ít nhất ba tệp thử được phép sử dụng; kiểm tra phát, tua, đổi bài và lỗi trên thiết bị thật.
3. **Sẵn sàng sự kiện:** nội dung đã kiểm tra, URL/QR đã chốt, thử tải đạt và người trực BTC đã tập thao tác. Phải hoàn tất trước đêm 29/12; chưa giả định giờ bắt đầu chương trình.

## 4. Ma trận yêu cầu

| Mã | Yêu cầu | Căn cứ | Thiết kế / nghiệm thu |
|---|---|---|---|
| REQ-001 | Website riêng, vào qua QR, ưu tiên điện thoại | Long xác nhận | Mục 5, 7, AC-15 |
| REQ-002 | Gửi lựa chọn trực tiếp, không cần tài khoản | Phương án đã đồng ý | Mục 5, 8, AC-01 |
| REQ-003 | Tên bài/nghệ sĩ bắt buộc; link/biệt danh tùy chọn | Đặc tả đề xuất | Mục 8, AC-02 |
| REQ-004 | Gửi lại khi lỗi mạng không nhân bản | VISION đã đồng ý | Mục 8, 10, AC-03 |
| REQ-005 | BTC đăng nhập và có quyền quản trị | VISION đã đồng ý | Mục 11, AC-05 |
| REQ-006 | BTC tiếp nhận, từ chối và ghép yêu cầu | Luồng đã đồng ý | Mục 5, 9, AC-07 |
| REQ-007 | Gộp đúng bản thu; số lượt có thể đối chiếu | Long xác nhận | Mục 9, AC-08 |
| REQ-008 | Bản nháp và yêu cầu chờ xử lý là riêng tư | VISION đã đồng ý | Mục 9–11, AC-06 |
| REQ-009 | Lưu thông tin trước, bổ sung tệp âm thanh sau | Long xác nhận | Mục 6, 9, AC-09 |
| REQ-010 | Chỉ đăng khi tệp hợp lệ và đã nghe thử | VISION đã đồng ý | Mục 6, 9, AC-09 |
| REQ-011 | Audio-only, mỗi người có phiên nghe riêng | Long xác nhận | Mục 7, AC-11 |
| REQ-012 | Mở form/tìm kiếm không khởi động lại bài | UI đã đồng ý | Mục 7, AC-12 |
| REQ-013 | Xử lý mất mạng, nguồn lỗi, URL hết hạn | VISION đã đồng ý | Mục 7, AC-13 |
| REQ-014 | Tìm kiếm và thứ tự ổn định do BTC quản lý | Đặc tả đề xuất | Mục 5, 7, AC-08 |
| REQ-015 | Giao diện Giáng sinh và trạng thái trống thật | Long xác nhận | Mục 7, AC-10, AC-15 |
| REQ-016 | Tải nhạc có tiến độ; thay tệp không phá bản đang nghe | Đặc tả đề xuất | Mục 6, 9, AC-14 |
| REQ-017 | Hạn chế spam, không khóa cả mạng Wi-Fi sự kiện | Đặc tả đề xuất | Mục 8, AC-04 |
| REQ-018 | Thử tải, tách môi trường, kiểm tra QR và vận hành | Nhu cầu sự kiện đông người | Mục 12–14, AC-16–18 |

## 5. Trang, vai trò và luồng sử dụng

### 5.1. Các trang

| Đường dẫn | Người dùng | Chức năng |
|---|---|---|
| `/` | Công khai | Bìa chương trình, gửi bài, tìm kiếm, danh sách đã đăng, trình phát. |
| `/gui-bai` | Công khai | Form, gợi ý bài có sẵn, trạng thái gửi và xác nhận. |
| `/admin/login` | BTC | Đăng nhập bằng tài khoản được cấp trước. |
| `/admin/yeu-cau` | BTC có quyền | Lọc chờ xử lý/đã tiếp nhận/từ chối, ghép bài, ghi chú nội bộ. |
| `/admin/bai-hat` | BTC có quyền | Bản nháp/đã đăng, upload audio, nghe thử, đăng/gỡ, thứ tự. |
| `/admin/cai-dat` | BTC có quyền | Tên chương trình, lời giới thiệu, mở/đóng nhận bài, bật/tắt playlist. |

`/admin` chuyển về danh sách yêu cầu sau xác thực. Trang công khai không có nút chuyển vai BTC như thanh điều hướng của mockup; thanh đó chỉ dùng xem các màn hình thiết kế. Trang thành công là trạng thái của `/gui-bai`, không công khai nội dung yêu cầu qua URL đoán được.

### 5.2. Khán giả gửi bài

Quét QR vào trang chủ, chọn **Gửi bài hát**, điền tên/nghệ sĩ. Gợi ý chỉ tìm trong bài đã công khai; chọn gợi ý sẽ điền đúng metadata và track tham chiếu. Không có kết quả thì vẫn gửi tên bài mới được.

Sau khi máy chủ xác nhận lưu, hiển thị **“Đã nhận lựa chọn của bạn. BTC sẽ kiểm tra và đăng bài khi âm thanh sẵn sàng.”** Yêu cầu trùng vẫn chờ BTC tiếp nhận, không tự tăng lượt chỉ bằng việc bấm nút. Khách có thể trở lại playlist hoặc gửi lựa chọn khác; hệ thống không hứa xác minh chính xác một người/một bài.

### 5.3. Khán giả nghe

Chọn một bài hoặc **Phát playlist**, bắt đầu từ thao tác người dùng. Mỗi máy có hàng đợi riêng, theo thứ tự playlist tại lúc bắt đầu. Bài mới được BTC thêm không tự làm đổi bài đang nghe. Đến cuối danh sách thì dừng; tự phát tiếp bài sau được thử khi bài kết thúc, nếu trình duyệt chặn thì hiện nút tiếp tục.

### 5.4. BTC vận hành

BTC tiếp nhận yêu cầu và xác nhận đúng nghệ sĩ/phiên bản. Nếu bài đã có, ghép vào track đó. Nếu chưa có, tạo track nháp và ghép yêu cầu vào nháp. Khi có MP3, tải tệp, chờ kiểm tra, nghe thử và xác nhận. Sau đó mới đăng vào playlist. Thao tác thay trạng thái có ghi ai thực hiện và lúc nào.

## 6. Kiến trúc và lựa chọn công nghệ

### 6.1. Stack đề xuất

| Thành phần | Lựa chọn | Lý do trong dự án này |
|---|---|---|
| Web và API | Next.js App Router + TypeScript | Một dự án cho giao diện và các thao tác máy chủ; giữ trình phát ở layout công khai. |
| Giao diện | Tailwind CSS, token màu, icon Lucide | Theo bản phác đã duyệt; dễ thay nhận diện sau. |
| Form / hợp đồng dữ liệu | Schema dùng chung, đề xuất Zod | Dùng cùng quy tắc kiểm tra ở client và server; server quyết định cuối cùng. |
| Dữ liệu | Supabase Postgres | Transaction, ràng buộc duy nhất, truy vấn số lượt, kiểm soát quyền. |
| Đăng nhập BTC | Supabase Auth | Dùng phiên đăng nhập cùng danh sách quản trị được cấp quyền. |
| Âm thanh | Supabase Storage, bucket riêng tư | Giữ nhạc nháp riêng tư; phát bằng URL có thời hạn được server cấp. |
| Triển khai | Vercel | Tách Preview/Production; phù hợp dự án Next.js. |
| Kiểm thử | Vitest, Playwright, công cụ thử tải phù hợp | Tập trung quy tắc dữ liệu, các luồng thật và tải sự kiện. |

Khi khởi tạo, dùng các bản stable tương thích tại thời điểm thực hiện, ghi rõ phiên bản và khóa lockfile. Không cố định theo một phiên bản cũ từ dự án Winter Lights. Phiên bản Node LTS phải thỏa yêu cầu framework đã chọn.

**Căn cứ:** layout chung của Next.js có thể giữ trạng thái qua điều hướng. Thiết kế đặt một PlayerProvider trong layout công khai để tận dụng đặc tính này; vẫn phải kiểm chứng bằng luồng nghe thật. [Next.js — Layouts and Pages](https://nextjs.org/docs/app/getting-started/layouts-and-pages).

### 6.2. Luồng dữ liệu

```mermaid
flowchart TD
    U["Khán giả trên điện thoại"] --> W["Next.js Web và API"]
    B["BTC đã đăng nhập"] --> W
    W --> D["Postgres: bài và yêu cầu"]
    W --> A["Supabase Auth"]
    B -->|"Tải MP3 trực tiếp"| S["Storage riêng tư và CDN"]
    W -->|"Cấp URL khi được phép"| U
    U -->|"Nghe MP3 trực tiếp"| S
```

API xử lý JSON, quyền và trạng thái. Tệp upload đi trực tiếp từ trình duyệt BTC lên Storage bằng quyền cấp cho đường dẫn cụ thể; tệp phát đi từ Storage/CDN tới người nghe. Điều này tránh đưa toàn bộ MP3 qua request/response của Vercel Function. Giới hạn payload của Function phụ thuộc cấu hình; kiến trúc không dựa vào beta tăng giới hạn. [Vercel — Functions Limits](https://vercel.com/docs/functions/limitations).

### 6.3. Quy trình tải và kiểm tra âm thanh

1. BTC chọn track; API xác thực BTC và tạo `asset_id` cùng đường dẫn mới `tracks/{track_id}/{asset_id}.mp3`.
2. Server cấp quyền upload cho đúng đường dẫn, không cho ghi đè asset hiện có.
3. Trình duyệt tải MP3 trực tiếp; có phần trăm tiến độ, lỗi rõ và thử lại. Dùng TUS/resumable để phù hợp tệp lớn và mạng chập chờn. Supabase khuyến nghị phương án này cho tệp có thể vượt 6 MB hoặc cần tiếp tục khi gián đoạn. [Supabase — Resumable Uploads](https://supabase.com/docs/guides/storage/uploads/resumable-uploads).
4. Endpoint hoàn tất xác minh object thực sự tồn tại, dung lượng, cấu trúc MP3 và thời lượng. Không chỉ tin phần mở rộng/MIME do client khai báo. Dữ liệu phân tích gắn với asset/version, không tự lấy tên/ảnh từ tag của file để xuất bản. Phân tích đạt chuyển sang `awaiting_review` — chờ BTC nghe thử.
5. BTC được cấp URL preview của asset `awaiting_review`, nghe đúng tệp đã lưu và xác nhận; ghi người nghe/lúc nghe. Bằng chứng nghe thử gắn với asset ID và dấu nhận dạng nội dung.
6. Chỉ asset kiểm tra đạt và được xác nhận mới có `ready`; lỗi được giữ ở `error` để xử lý hoặc thay tệp. BTC chọn dùng asset ready cho track, rồi đăng bài; thay tệp của bài đang đăng cũng qua thao tác chọn dùng này.

Server đọc tệp từ Storage trong bước phân tích giới hạn 20 MiB; đây là kiểm tra một lần, không phải proxy mọi lượt nghe. MVP phân tích đồng bộ trong vòng đời request, có timeout và giới hạn bộ nhớ. Mỗi asset có `check_attempt_id` và `lease_until`; nếu request bị ngắt, lần thử lại sau khi khóa hết hạn có thể tiếp tục xác minh cùng asset. Kết quả của lượt kiểm tra cũ không được ghi đè lượt mới. API trạng thái cho UI đọc kết quả, tránh giữ nhãn “đang kiểm tra” vô hạn. Gọi complete lại với asset đã đạt/ready trả trạng thái hiện có, giữ bằng chứng nghe thử. Khi kiểm tra chưa hoàn thành, asset mới chưa được dùng để đăng hoặc thay bản đang phát.

### 6.4. Cấp URL phát và gỡ bài

Endpoint playback kiểm tra mới trạng thái `published`, cài đặt playlist và đúng active asset `ready`. Sau đó trả URL có thời hạn cùng `asset_version`, `expires_at`, `duration_seconds`. Mặc định đề xuất thời hạn URL 60 phút; làm mới trước khi bắt đầu bài nếu còn dưới 20 phút, phù hợp giới hạn bài 15 phút.

Tái sử dụng URL theo asset/version bằng cache phía máy chủ để giảm cấp URL lặp; mỗi lần cấp lại cho client vẫn kiểm tra quyền công khai. Cache URL là dữ liệu riêng tư, không được truy vấn trực tiếp bằng public key. API playback và các trang admin dùng `no-store`; cache URL nội bộ không phải cache phản hồi có quyền.

Gỡ bài cập nhật DB, vô hiệu cache metadata và ngừng cấp URL mới ngay sau transaction. Màn hình đã mở vẫn có thể giữ danh sách cũ cho đến khi tải lại dữ liệu; playback luôn kiểm tra DB mới nên bài vừa gỡ không được cấp quyền phát mới từ thẻ bài cũ. Metadata từng công khai có thể còn trên màn hình/cache, còn bản nháp chưa đăng không được trả từ đầu. URL đã phát hành, CDN và phần audio đã tải có thể còn hoạt động. **Không cam kết gỡ bài sẽ ngắt tức thì mọi thiết bị.** Supabase nêu token hết hạn không tự xóa cache, và dùng đường dẫn mới khi thay nội dung giúp tránh nhận bản cũ. [Supabase — Smart CDN](https://supabase.com/docs/guides/storage/cdn/smart-cdn).

## 7. Đặc tả giao diện và trình phát

### 7.1. Hệ thiết kế

| Thành phần | Đặc tả |
|---|---|
| Tên tạm | Secret Playlist — 29.12.2026; ngày sự kiện hiển thị, không có đếm ngược tự mở. |
| Màu | Xanh thông `#123B30`; kem `#FFFAF0`; đỏ rượu `#A02D39`; vàng nhạt `#E1BF7B`. |
| Nền | Theo phác thảo: kem ở chế độ sáng, xanh đêm ở chế độ tối; theo hệ thống, không thêm nút đổi theme riêng trong MVP. |
| Chữ | Tiêu đề Georgia/serif; nội dung system sans; ưu tiên dấu tiếng Việt và ít tải font. |
| Bìa | Đĩa nhạc và chi tiết Giáng sinh như bản đã duyệt; tách component để thay poster sau. |
| Chuyển động | Nhẹ, có thể tắt theo reduced-motion; không dùng chuyển động làm dấu hiệu duy nhất của trạng thái phát. |
| Màn hình | Ưu tiên 360/390 px; tablet 768 px; desktop 1280 px. Kiểm tra tràn, vùng bấm và bàn phím. |
| Khả năng tiếp cận | Nhãn form thật, focus rõ, tương phản kiểm tra, tên cho nút icon, thông báo lỗi đọc được. |

Trang chủ có lời giới thiệu ngắn, nút gửi bài, tìm kiếm, các track và lượt chọn. Tìm kiếm không phân biệt hoa/thường và dấu tiếng Việt. Thứ tự mặc định `sort_order`, sau đó `published_at`, rồi ID để kết quả ổn định. Không đổi thứ tự tự động theo số lượt.

### 7.2. Trình phát

Một phần tử audio nằm ở layout chung của `/` và `/gui-bai`. Trang admin tách vùng phát thử; khi đi vào admin, dừng trình phát công khai để tránh hai nguồn cùng phát.

Điều khiển gồm phát/tạm dừng, trước/sau, tua và thời lượng. Trạng thái gồm chưa chọn bài, đang tải, đang phát, tạm dừng, đang chờ mạng, kết thúc, lỗi. UI chỉ báo “đang phát” sau sự kiện phát thực; không giả lập tiến độ bằng timer. Chỉ bài đang chọn được gắn nguồn, không nạp sẵn toàn bộ MP3.

Trên điện thoại, thanh phát có vùng an toàn và nội dung trang chừa khoảng trống. Khi bàn phím mở ở form, có thể thu gọn thanh điều khiển nhưng audio vẫn giữ; không để thanh phát che nút gửi. Trình phát đầy đủ mở bằng sheet/dialog có nút đóng và trả focus đúng vị trí.

HTML audio cung cấp nền tảng điều khiển và sự kiện phát. HTTP range requests cần được kiểm tra trên URL âm thanh thật để hỗ trợ tua hiệu quả. [MDN — Audio](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/audio), [MDN — Range requests](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Range_requests).

Media Session là cải tiến nếu trình duyệt hỗ trợ. Nghe khi khóa màn hình/chuyển ứng dụng phải kiểm tra trên thiết bị thật và ghi giới hạn; không coi đây là khả năng bảo đảm trên mọi trình duyệt. [MDN — Media Session](https://developer.mozilla.org/en-US/docs/Web/API/Media_Session_API).

### 7.3. Trống và lỗi

- Không có bài công khai: **“Playlist đang được chuẩn bị. Gửi bài hát của bạn cho đêm nhạc.”** Có nút gửi, không có Play giả.
- Form lỗi mạng: giữ nội dung và idempotency key; **“Chưa xác nhận được việc gửi. Bạn có thể thử lại.”**
- Bài không phát được: thông báo riêng tại trình phát; cho thử lại hoặc chọn bài khác, không lặp vô hạn.
- URL hết hạn: lấy URL mới một lần, cố giữ vị trí nếu vẫn cùng asset; nếu asset thay đổi hoặc bài đã gỡ, thông báo đúng trạng thái.
- Mất backend: báo không tải được danh sách; không thay bằng dữ liệu demo như thể là dữ liệu thật.
- Đóng nhận bài: form báo đã đóng, trang nghe tiếp tục hoạt động nếu playlist đang mở.
- Tắt playlist: trả danh sách rỗng và hiện **“Playlist đang tạm đóng”**, không có nút Play. Form vẫn theo cờ nhận bài riêng. Cờ tắt ngừng cấp URL mới; âm thanh đã cấp/tải có cùng giới hạn như khi gỡ bài.

## 8. Form, giới hạn và chống gửi trùng

| Trường | Quy tắc đề xuất |
|---|---|
| Tên bài | Bắt buộc, sau trim 1–160 ký tự; giữ dấu/cách viết gốc. |
| Nghệ sĩ | Bắt buộc, sau trim 1–120 ký tự. |
| Link tham khảo | Tùy chọn, tối đa 1.000 ký tự, URL HTTP/HTTPS hợp lệ; chỉ lưu tham khảo, không tự fetch. |
| Biệt danh | Tùy chọn, tối đa 40 ký tự; mặc định chỉ BTC thấy. |
| Track gợi ý | Tùy chọn; server kiểm tra ID hợp lệ và đang công khai tại thời điểm gửi. |

Client hỗ trợ nhập; server kiểm tra lại. Nội dung nhập hiển thị dạng text. Link ngoài trong admin được mở theo thao tác rõ ràng; không thực thi HTML/JavaScript từ nội dung yêu cầu.

**Idempotency:** một lần gửi có UUID và payload hash. Cùng key/cùng dữ liệu trả lại kết quả cũ. Cùng key/khác dữ liệu trả `409`. DB có unique constraint; việc vô hiệu hóa nút gửi chỉ là hỗ trợ UI. Key mới chỉ tạo khi người dùng bắt đầu một lựa chọn mới.

Trình duyệt giữ key và payload đã gửi qua tải lại trang cho tới khi nhận xác nhận, rồi xóa trạng thái chờ. Server kiểm tra định dạng và tra giao dịch cũ trước: nếu key/payload đã được lưu thì trả receipt cũ, kể cả BTC vừa đóng nhận bài hoặc gỡ track gợi ý. Chỉ giao dịch mới đi qua kiểm tra cờ nhận bài, track gợi ý còn công khai và hạn mức. Việc ghi Request và tiêu thụ hạn mức mới phải nguyên tử để hai request đồng thời không vượt cơ chế chống trùng.

**Giới hạn mềm:** đề xuất 5 yêu cầu mới/10 phút cho một mã trình duyệt; lưu giới hạn bằng dữ liệu nguyên tử phía máy chủ, không dựa riêng vào RAM của một Function. Đây là giảm spam, không phải định danh người thật. Retry hợp lệ bằng key cũ không tạo thêm lượt và không bị tính như yêu cầu mới. Không áp dụng quy tắc một IP/một bài; IP chung của Wi-Fi không bị khóa chỉ vì nhiều khách hợp lệ. Hạn chế toàn cục/IP chỉ bật sau khi đánh giá mẫu bất thường và tải thực tế; phản hồi `429` có thời gian thử lại.

## 9. Dữ liệu và quy tắc nghiệp vụ

### 9.1. Các bảng chính

| Bảng | Dữ liệu chính | Ràng buộc |
|---|---|---|
| `event_settings` | Tên, ngày, lời giới thiệu, nhận bài, mở playlist | Một sự kiện; thay đổi có audit. |
| `song_requests` | Dữ liệu khách gửi, idempotency key/hash, trạng thái, track_id, revision, thời gian | Unique theo event/key; accepted phải có track_id; giữ nội dung gốc; revision tăng cùng quyết định và trả trong DTO quản trị. |
| `tracks` | Tên chuẩn, nghệ sĩ, phiên bản, draft/published, active_asset_id, sort_order, revision | published phải tham chiếu asset ready đã xác nhận; không auto-merge theo tên. |
| `audio_assets` | Track, object_path bất biến, trạng thái, bytes, loại/thời lượng, dấu nội dung, check_attempt_id, lease_until, kết quả kiểm tra/nghe thử | Mỗi lần thay tệp có asset_id mới; không ghi đè asset đang phát. |
| `admin_members` | Auth user_id, active | Chỉ tài khoản trong danh sách có quyền quản trị. |
| `moderation_audit` | Người thao tác, đối tượng, hành động, thời gian, thay đổi cần truy vết | Ghi cùng transaction với thao tác dữ liệu; không chứa secret/URL có token. |

Hai bảng kỹ thuật riêng tư: `rate_limit_windows` cho hạn mức gửi nguyên tử, và `playback_links` cho URL đã ký theo asset/version. Chúng không trả qua API công khai; bản ghi hết hạn có thể dọn theo thời hạn kỹ thuật. Không tự xóa yêu cầu hoặc nhạc thật theo lịch kỹ thuật này.

### 9.2. Trạng thái

| Đối tượng | Trạng thái | Chuyển đổi chính |
|---|---|---|
| Request | pending, accepted, rejected | BTC tiếp nhận/ghép, từ chối hoặc sửa quyết định; mỗi lần đều audit. |
| Track | draft, published | Đăng khi qua điều kiện; gỡ về draft, giữ dữ liệu và yêu cầu liên quan. |
| Asset | awaiting_upload, checking, awaiting_review, ready, error | Tạo ý định tải; phân tích; đạt kỹ thuật chờ nghe thử; xác nhận mới ready; lỗi giữ để xử lý. |

`accepted` không có nghĩa bài đã đăng. Ví dụ 10 yêu cầu được ghép vào một track nháp vẫn được ghi nhận nội bộ, nhưng track đó chưa có mặt trong danh sách nghe.

### 9.3. Gộp và số lượt

Tên được chuẩn hóa phục vụ tìm kiếm, không làm khóa duy nhất cho bản thu. Cùng tên nhưng khác nghệ sĩ, cover, live hoặc remix không tự gộp. BTC chọn đúng track đích.

Số lượt được tính từ `COUNT(song_requests WHERE status='accepted' AND track_id=...)`; không tin counter do trình duyệt gửi. Có index `(event_id, status, track_id)` phù hợp. Duyệt lại cùng một yêu cầu không tăng số lượt. Chuyển yêu cầu từ track A sang B cập nhật đúng cả hai qua transaction. Cache metadata phía máy chủ tối đa 30 giây; màn hình đang mở nhận số mới khi tải lại dữ liệu. Không cam kết cập nhật tự động trong 30 giây, không cần realtime.

### 9.4. Đăng, thay tệp và thao tác đồng thời

Chọn dùng asset là transaction riêng: kiểm tra quyền, expected revision, asset thuộc đúng track, trạng thái ready và bằng chứng nghe thử; sau đó chuyển `active_asset_id`, tăng revision và ghi audit. Thao tác này dùng cho cả bản đầu và bản thay thế; PATCH metadata không được đổi con trỏ asset hoặc trạng thái đăng.

Publish là transaction: kiểm tra quyền, khóa/kiểm tra revision của track, kiểm tra active asset thuộc đúng track và ready cùng bằng chứng nghe thử, cập nhật trạng thái và audit. Hai BTC sửa cùng phiên bản thì người đến sau nhận `409` để tải lại, tránh ghi đè im lặng.

Khi thay audio của bài đã đăng, asset cũ tiếp tục phục vụ; asset mới được tải và kiểm tra độc lập. Chuyển active_asset_id bằng transaction sau khi đạt. Người đang nghe có thể hoàn tất bản cũ; lần phát mới nhận bản mới. Thay tệp làm mất hiệu lực bằng chứng nghe thử của tệp mới, không kế thừa từ bản cũ.

Các thay đổi ảnh hưởng danh sách công khai — tiếp nhận/ghép lại/từ chối, sửa metadata/thứ tự, đăng/gỡ, kích hoạt asset và cài đặt playlist — vô hiệu cache metadata sau khi transaction thành công. Upload, complete và xác nhận nghe thử không tự chuyển active asset.

## 10. Hợp đồng API ở mức Blueprint

Các endpoint dưới đây là thiết kế để duyệt, chưa tồn tại. JSON lỗi thống nhất có `code`, `message`, `fieldErrors` nếu phù hợp và `requestId`; không trả stack trace hoặc thông tin bí mật.

| Endpoint đề xuất | Hành vi |
|---|---|
| `GET /api/playlist` | Metadata sự kiện, cờ mở playlist và track published; khi tắt trả danh sách rỗng. Không gồm URL audio có token hoặc dữ liệu người gửi. Cache tối đa 30 giây. |
| `POST /api/requests` | Kiểm tra định dạng và idempotency trước; giao dịch mới mới kiểm tra cờ nhận bài, track và giới hạn; lưu pending, trả receipt tối thiểu. |
| `POST /api/tracks/{id}/playback` | Kiểm tra công khai và asset hiện tại; cấp URL phát/version/expiry, `no-store`. |
| `GET /api/admin/requests` | Danh sách riêng tư có phân trang/lọc; cần quyền BTC. |
| `POST /api/admin/requests/{id}/decision` | Accept/ghép/reject trong transaction, kèm expected revision. |
| `GET /api/admin/tracks` | Danh sách và trạng thái track/asset có phân trang/lọc; cần quyền BTC. |
| `POST /api/admin/tracks` | Tạo nháp. |
| `PATCH /api/admin/tracks/{id}` | Sửa metadata hoặc thứ tự có kiểm tra revision. |
| `POST /api/admin/tracks/{id}/upload-intent` | Tạo asset mới và quyền upload trực tiếp; chỉ nhận metadata nhỏ. |
| `GET /api/admin/assets/{id}` | Đọc trạng thái kiểm tra và khả năng thử lại cho BTC, `no-store`. |
| `POST /api/admin/assets/{id}/complete` | Xác minh object/MP3 đồng bộ, idempotent theo asset; đạt thì awaiting_review. Có timeout/khóa xử lý hết hạn và lỗi thử lại rõ ràng. |
| `POST /api/admin/assets/{id}/listen-confirmation` | Ghi BTC đã nghe đúng phiên bản; chỉ hoàn tất ready khi kiểm tra kỹ thuật cũng đạt. |
| `POST /api/admin/assets/{id}/preview` | Cấp URL nghe thử asset awaiting_review hoặc ready cho BTC, `no-store`. |
| `POST /api/admin/tracks/{id}/activate-asset` | Nhận asset_id và expected_revision; kiểm tra cùng track/ready, chuyển active asset và audit nguyên tử. |
| `POST /api/admin/tracks/{id}/publish` | Chạy đầy đủ điều kiện đăng trên server. |
| `POST /api/admin/tracks/{id}/unpublish` | Gỡ danh sách và ngừng cấp URL mới, giữ lịch sử. |
| `PATCH /api/admin/event` | Mở/đóng nhận bài, playlist và metadata sự kiện. |

HTTP dự kiến: 201 cho yêu cầu mới; 200 cho retry thành công hoặc thao tác hoàn tất; 400 lỗi đầu vào; 401/403 quyền; 404 bài không công khai; 409 xung đột/đang có lượt kiểm tra khác/đã đóng nhận; 422 tệp không phù hợp; 429 giới hạn; 5xx lỗi hệ thống có thông báo thử lại. Kiểm tra tệp đang giữ khóa trả thời điểm có thể thử lại; không yêu cầu một worker nền chưa được triển khai.

## 11. Quyền, riêng tư và cấu hình

Guest chỉ đọc DTO công khai và gửi qua endpoint đã kiểm tra. Không mở quyền đọc danh sách Request, nickname, ghi chú, draft, bảng audit hoặc cache URL cho guest. Tên và biệt danh người gửi không xuất hiện trên thẻ nhạc của MVP.

BTC cần cả phiên đăng nhập hợp lệ và `admin_members.active=true`. Xác minh trên từng endpoint/RPC cần quyền, không chỉ ẩn nút hoặc bảo vệ layout. Dùng chính sách RLS và grant tối thiểu cho bảng/Storage; kiểm thử cả truy cập trực tiếp bằng publishable key. Khóa secret/service role chỉ dùng ở server; nó có thể bypass RLS nên endpoint sử dụng khóa này phải tự kiểm tra quyền đầy đủ. [Supabase — RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [Storage access control](https://supabase.com/docs/guides/storage/security/access-control).

Tài khoản đầu tiên và danh sách BTC do Long thiết lập theo hướng dẫn, không có public signup. Auth server dùng phương pháp kiểm tra token được tài liệu hỗ trợ; không lấy session do client cung cấp làm bằng chứng đủ cho quyền quản trị. Phản hồi làm mới phiên không được cache chung. [Supabase — SSR client](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs).

Biến môi trường cần mô tả trong `.env.example`: URL Supabase, publishable key, server secret key, site URL, bucket âm thanh, secret cho mã hạn mức. Tên chính xác đi theo SDK stable khi khởi tạo. Chỉ biến thực sự công khai mới dùng tiền tố `NEXT_PUBLIC_`; token, mật khẩu và signed URL không nằm trong log/báo cáo.

## 12. Hiệu năng, chi phí và mục tiêu tải

### 12.1. Mục tiêu cần kiểm chứng

| Hạng mục | Mốc đề xuất để duyệt |
|---|---|
| Quy mô dữ liệu thử | 500 track và 5.000 Request tổng hợp, không phải dữ liệu thật dự kiến. |
| Phiên mở trang | 300 phiên đồng thời, tăng dần trong 2 phút, giữ 10 phút. |
| Nghe | 100 phiên nghe đồng thời từ Storage, có Range/seek và đổi bài. |
| Gửi | 50 yêu cầu/phút trong 10 phút; có retry, nhiều trình duyệt chung IP. |
| Chất lượng dữ liệu | Không mất yêu cầu đã xác nhận; retry một giao dịch không tạo nhiều bản ghi. |
| API | p95 dưới 2 giây cho đọc/gửi ở môi trường đã ghi; lỗi 5xx dưới 1%. |
| Audio | Bắt đầu trong 3 giây ở ít nhất 95% mẫu trên mạng thử ổn định; ghi rõ thiết bị và điều kiện mạng. |
| Điện thoại | Kiểm tra thật Safari iPhone và Chrome Android; trình duyệt mở từ ứng dụng QR được kiểm tra thêm nếu được dùng. |

Các mốc này là baseline kiểm thử để tránh thiết kế cho vài lượt bấm. Chưa có số khách thực tế, vì vậy chúng không chứng minh sức tải đủ cho toàn sự kiện. Nếu BTC dự báo cao hơn, điều chỉnh bài thử và gói dịch vụ trước phát hành.

### 12.2. Dự trù băng thông

Minh họa với audio 128 kbps, tính theo dữ liệu âm thanh thuần, GB thập phân:

| Giả định | Dữ liệu âm thanh xấp xỉ |
|---|---:|
| 500 người, mỗi người nghe 20 phút | 9,6 GB |
| 1.000 người, mỗi người nghe 30 phút | 28,8 GB |

Công thức: người nghe × phút/người × 60 × bitrate bit/giây ÷ 8 ÷ 1.000.000.000. Chưa cộng overhead, nghe lại và tua. Đây là phép tính kịch bản, không phải dự báo số người hoặc báo giá.

Tại ngày kiểm tra 08/12/2026, Supabase công bố Free có 5 GB uncached và 5 GB cached, Pro có 250 GB mỗi loại; hai loại hạn mức riêng. Không coi Free là 10 GB dùng linh hoạt cho bất kỳ loại traffic nào. Chọn gói phát hành sau khi đối chiếu tải, băng thông và ngân sách Long duyệt. [Supabase — Egress usage](https://supabase.com/docs/guides/platform/manage-your-usage/egress).

Metadata công khai được cache ngắn; audio tải theo bài; URL được tái sử dụng hợp lý theo phiên bản. Không gắn sẵn nguồn của hàng trăm bài khi mở trang. Theo dõi egress trong lúc thử tải vì bản thân thử tải cũng tiêu thụ dữ liệu.

## 13. Môi trường, vận hành và sau sự kiện

- **Development:** dữ liệu tổng hợp; tệp âm thanh thử được phép dùng, không lẫn dữ liệu khách thật.
- **Staging/Preview:** môi trường backend tách biệt production; tối thiểu DB/Storage không dùng chung dữ liệu thật. Ghi chi phí hoặc giới hạn tài khoản nếu cần dự án Supabase thứ hai.
- **Production:** URL ổn định, dữ liệu mẫu không seed; QR trỏ URL chính thức, không trỏ URL preview của một commit.

Trước mở nhận bài: kiểm tra lưu dữ liệu, quyền BTC, lỗi mạng, cờ đóng/mở, trạng thái trống và QR thật. Trước mở nghe: kiểm tra tệp từ nguồn đã lưu, Range/seek, hết hạn URL và thao tác gỡ/thay bài. Trước sự kiện: thử tải, thử mạng tại địa điểm nếu có thể, người trực BTC và cách khôi phục bản triển khai.

Backup gồm metadata và bản gốc audio do BTC giữ. Có hướng dẫn xuất dữ liệu, khôi phục và rollback giao diện; migration phải tương thích để rollback code không làm mất dữ liệu mới. Không dọn nhạc/DB thật như cache tạm. Sau 29/12 có thể tắt nhận yêu cầu; giữ playlist theo thời hạn/ngân sách được quyết định riêng.

## 14. Tiêu chí nghiệm thu

| Mã | Kịch bản và kết quả bắt buộc | Yêu cầu |
|---|---|---|
| AC-01 | Guest không đăng nhập gửi hợp lệ; admin tải lại vẫn thấy đúng bản ghi pending. | 002 |
| AC-02 | Trống/khoảng trắng/quá dài/URL sai bị báo đúng trường; dữ liệu giống HTML không chạy mã. | 003 |
| AC-03 | Server đã lưu nhưng phản hồi mất; tải lại trang và retry 3 lần cùng key vẫn 1 Request, kể cả BTC vừa đóng nhận/gỡ track gợi ý. Đổi payload cùng key nhận 409. | 004 |
| AC-04 | Nhiều client chung IP gửi hợp lệ; client gửi dồn bị hạn chế rõ, retry giao dịch cũ vẫn tra kết quả được. | 017 |
| AC-05 | Guest và user đăng nhập nhưng không thuộc BTC không thể đọc admin, upload, publish hay gọi trực tiếp API/RPC bảo vệ. | 005 |
| AC-06 | Public API/Storage không trả Request, nickname, draft hoặc URL nghe thử; payload guest không đổi status/count. | 008 |
| AC-07 | BTC accept/ghép/reject đúng trạng thái và audit; thao tác dùng revision cũ không ghi đè. | 006 |
| AC-08 | Ba yêu cầu cùng bản thu được tiếp nhận tạo 3 lượt ở 1 track; duyệt lại không tăng. Bản cover không tự gộp; thứ tự không nhảy theo lượt. | 007, 014 |
| AC-09 | Thiếu tệp, sai MP3, quá 20 MiB/15 phút, tải lỗi hoặc chưa nghe thử đều không publish được kể cả gọi API trực tiếp. Tệp đạt kỹ thuật được preview trước ready; request kiểm tra bị ngắt có thể thử lại, không kẹt checking vô hạn. | 009, 010 |
| AC-10 | Production chưa có bài hiển thị trạng thái chuẩn bị và nút gửi; không có mẫu giả, nút Play vô dụng hoặc trình phát giả. | 015 |
| AC-11 | Phát/dừng/tua/trước/sau hoạt động với audio thật; hai máy có trạng thái nghe độc lập; một máy không phát hai bài cùng lúc. | 011 |
| AC-12 | Đang nghe chuyển `/` sang `/gui-bai` rồi về; bài và vị trí tiếp tục, không tạo audio element mới. | 012 |
| AC-13 | Nguồn 404, mất mạng, URL hết hạn và trình duyệt chặn phát có thông báo đúng, thử lại hữu hạn, không báo đang phát sai. | 013 |
| AC-14 | Thay tệp tạo asset mới và bằng chứng mới; bản cũ còn nghe khi upload; activate-asset chỉ nhận asset ready thuộc đúng track, rồi lượt phát mới nhận bản mới. Gỡ bài ngừng cấp URL mới. | 016 |
| AC-15 | 360/390 px, bàn phím, focus, safe area, modal và nhãn nút sử dụng được; QR thật mở đúng production. | 001, 015 |
| AC-16 | Chạy bài tải mục 12, lưu môi trường/kết quả; chỉ đạt khi số đo thỏa mốc đã duyệt. | 018 |
| AC-17 | Preview và production tách dữ liệu; không secret trong bundle/log; production không có seed mẫu; thử rollback có bằng chứng. | 018 |
| AC-18 | BTC đóng nhận bài, form báo đúng, playlist vẫn nghe; tắt riêng playlist trả danh sách rỗng, ngừng cấp URL mới và không tự đóng form. Có hướng dẫn vận hành, giữ dữ liệu và phục hồi. | 018 |

Không đặt mục tiêu coverage phần trăm theo số dòng code. Ưu tiên kiểm thử logic idempotency/gộp/publish transaction, quyền DB/Storage và luồng end-to-end thật. Báo cáo từng AC bằng PASS/FAIL/NOT_RUN, phân biệt kiểm thử tự động và thiết bị thực. Mockup trước đó không phải bằng chứng các tiêu chí này đạt.

## 15. Cấu trúc dự án dự kiến

| Đường dẫn / nhóm | Trách nhiệm |
|---|---|
| `src/app/(public)/layout.tsx` | Public shell, một PlayerProvider và MiniPlayer. |
| `src/app/(public)/page.tsx` | Trang playlist. |
| `src/app/(public)/gui-bai/page.tsx` | Form và xác nhận. |
| `src/app/admin/` | Login, yêu cầu, bài hát và cài đặt; guard server theo từng thao tác. |
| `src/app/api/` | Các route JSON và cấp quyền tệp; không chứa luồng proxy audio cho khách. |
| `src/components/player/` | Audio engine, queue, mini/full player, Media Session nếu hỗ trợ. |
| `src/features/requests/`, `tracks/`, `admin/` | UI và logic ứng dụng theo tính năng. |
| `src/shared/contracts/` | DTO, schema validation, error codes và các enum dùng chung. |
| `src/lib/supabase/`, `auth/`, `storage/` | Adapter dịch vụ, xác thực BTC và cấp quyền tệp. |
| `supabase/migrations/`, `supabase/tests/` | Schema, ràng buộc, transaction/RPC, RLS và tests quyền. |
| `tests/unit/`, `tests/e2e/`, `tests/load/` | Kiểm tra quy tắc, luồng thật và tải. |
| `docs/` | Blueprint được duyệt, cấu hình, hướng dẫn BTC và báo cáo nghiệm thu. |

Thư mục là phương án tổ chức để duyệt, chưa phải repo đã tạo. CSS, bố cục và nội dung tham chiếu từ UI v0.1; logic trạng thái trong mockup không được dùng thay backend thật.

## 16. Dự kiến các khối việc sau khi duyệt

1. Khởi tạo dự án mới, token giao diện và hợp đồng dữ liệu.
2. Schema, quyền, tài khoản BTC và lưu yêu cầu thật.
3. Giao diện khán giả, form và xử lý retry.
4. Quản trị, gộp yêu cầu và quy tắc publish.
5. Upload/kiểm tra âm thanh và trình phát xuyên trang.
6. Tích hợp, kiểm thử tải/thiết bị, cấu hình production và bàn giao.

Đây là dự kiến phân việc trong Blueprint. Task Graph, TIP chi tiết và prompt Antigravity sẽ được lập từ bản đã duyệt; chưa tuyên bố giao hay triển khai các khối trên.

## 17. CONTRACT — Phạm vi nghiệm thu để duyệt cùng Blueprint

“Contract” trong VibecodeKit ở đây là thống nhất công việc và đầu ra, không phải hợp đồng pháp lý.

| Đầu ra | Tiêu chuẩn bàn giao |
|---|---|
| Website và mã nguồn | Luồng khán giả/BTC hoạt động theo bản thiết kế; repo và lockfile đầy đủ. |
| Backend và cấu hình | Migration, quyền, Storage, Auth, env mẫu và hướng dẫn khởi tạo tài khoản BTC. |
| Hệ thống nghe nhạc | Audio thật từ tệp BTC cung cấp; các AC liên quan phát, tua, retry và publish đạt. |
| Vận hành | URL/QR đã kiểm tra, cách upload/duyệt/gỡ/đóng nhận, backup/rollback. |
| Kiểm chứng | Báo cáo AC, bằng chứng lỗi đã sửa, mục chưa chạy và giới hạn thực tế. |

Các giới hạn phạm vi ở mục 3.2 áp dụng. Hoàn tất mockup hoặc build thành công chưa đủ để gọi là website sẵn sàng sự kiện. BTC chịu trách nhiệm chuẩn bị nguồn âm thanh và nội dung; phần triển khai phải xác minh hệ thống xử lý và phát những tệp đó đúng đặc tả.

## 18. Những việc cần chốt trước phát hành

| Việc còn mở | Có thể tiếp tục đến đâu | Thời điểm phải chốt |
|---|---|---|
| Tệp âm thanh thật chưa có | Dựng UI, form, dữ liệu, admin và kiểm thử bằng audio mẫu được phép dùng | Trước nghiệm thu nghe nhạc/nội dung thật |
| Số người đồng thời chưa xác nhận | Dùng baseline kiểm thử mục 12 | Trước xác nhận đủ tải sự kiện |
| Ngân sách/gói hosting chưa duyệt | Thiết kế và triển khai môi trường thử trong hạn mức phù hợp | Trước mua/nâng gói hoặc phát hành rộng |
| Tài khoản BTC, URL và quyền quản lý hạ tầng | Chuẩn bị cấu hình, hướng dẫn bootstrap | Trước mở nhận bài công khai |
| Thời gian giữ playlist sau sự kiện | Giữ dữ liệu, không tự xóa | Trước quyết định dừng dịch vụ/xóa dữ liệu |

Không có lý do từ SCAN để trì hoãn Blueprint: dự án mới đã được Long xác nhận. Trước BUILD, các điều kiện cấu hình cần thiết được ghi vào TIP phù hợp; phần độc lập vẫn có thể làm. Trước phát hành, phải giải quyết điều kiện chặn thật của môi trường, nội dung và tải.

## 19. Xác nhận Blueprint

**Đã duyệt ngày 08/12/2026:** kiến trúc, phạm vi MVP, giới hạn, giao diện và tiêu chí nghiệm thu trong bản này. Không cần xin duyệt lại trước Task Graph hoặc từng TIP con.

Bước tiếp theo đã được Long yêu cầu: một TIP tổng chứa Task Graph và các TIP con cho orchestrator của Antigravity tự điều phối. Nếu có thay đổi phạm vi/kiến trúc/nghiệp vụ sau này, cập nhật đúng phần bị ảnh hưởng và mã yêu cầu liên quan; các lựa chọn triển khai thông thường được xử lý trong TIP.
