# TIP-000 — SECRET PLAYLIST: MASTER ORCHESTRATOR

**Phiên bản:** 1.0 — 08/12/2026.  
**Phương pháp:** VibecodeKit v6.0.  
**Chủ dự án:** Long. **Kiến trúc sư:** ChatGPT. **Đơn vị triển khai:** Google Antigravity cùng orchestrator/worker có sẵn.  
**Căn cứ:** Blueprint v1.0 và phạm vi MVP đã được Long duyệt ngày 08/12/2026.  
**Sự kiện:** đêm nhạc ngày 29/12/2026, múi giờ Việt Nam.  
**Trạng thái tài liệu:** sẵn sàng bàn giao để triển khai; việc soạn TIP không phải bằng chứng đã tạo ứng dụng, chạy kiểm thử hay phát hành.

## A. Lệnh điều phối tổng

Bạn là orchestrator của Google Antigravity. Hãy triển khai Secret Playlist theo **toàn bộ 10 TIP con trong tài liệu này**, tự điều phối phụ thuộc, tích hợp, kiểm thử và sửa lỗi trong phạm vi đã duyệt. Chuyển sang TIP đủ điều kiện tiếp theo sau khi hoàn tất công việc hiện tại; không kết thúc ở bản kế hoạch, scaffold hoặc giao diện mẫu.

### A1. Điểm xuất phát đã được xác nhận

- Đây là **DỰ ÁN MỚI / GREENFIELD**. Thực hiện LIGHT SCAN tại workspace đang mở. Không kế thừa codebase, database, tài khoản, ngày reveal hoặc cấu hình của Winter Lights hay một dự án Giáng sinh khác.
- Blueprint, Contract và giao diện đã được duyệt. Không mở lại RRI, không xin duyệt lại Blueprint, không yêu cầu Long phê duyệt từng TIP con.
- Long muốn một gói điều phối duy nhất. Tự chia worker nếu môi trường hỗ trợ. Nếu không có khả năng tạo worker, thực hiện cùng các TIP theo thứ tự phù hợp bằng một executor; không bịa API hoặc lệnh orchestration.
- Giữ stack đã duyệt: Next.js App Router, TypeScript, Tailwind CSS, Supabase Postgres/Auth/Storage, Vercel. Chọn phiên bản stable tương thích tại lúc khởi tạo và khóa lockfile.
- Nguồn nhạc hiện mới có tên/link. BTC sẽ chuẩn bị MP3. Có thể hoàn thiện hệ thống và kiểm chứng bằng tệp thử do mình tạo hoặc có quyền sử dụng, trong môi trường thử.

### A2. Đầu vào và thứ tự đối chiếu

Gói bàn giao được đặt tại `handoff/secret-playlist/` trong workspace:

Nếu đường dẫn mặc định chưa tồn tại do ZIP được giải nén thêm một lớp thư mục, tìm đúng tên Master TIP trong workspace đang mở và lấy thư mục chứa nó làm gốc handoff. Tự điều chỉnh đường dẫn tham chiếu; chỉ hỏi khi có nhiều phiên bản khác nhau mà không xác định được bản hiện hành.

| Tệp | Cách sử dụng |
|---|---|
| `Secret_Playlist_TIP_Master_v1.0.md` | Tài liệu này: điều phối, TIP con, hợp đồng triển khai và báo cáo. |
| `Secret_Playlist_Blueprint_v1.0.md` | Thiết kế và phạm vi đã được Long duyệt; nguồn của REQ-001…018 và AC-01…18. |
| `Secret_Playlist_UI_v0.1.html` | Bản xem giao diện đã duyệt; dùng đối chiếu hình thức. |
| `references/Secret_Playlist_UI_Source_v0.1.html` | HTML/CSS/JS nguồn của bản phác, giúp đọc bố cục và token. Chỉ là tham chiếu thiết kế. |
| `README.md` | Cách bắt đầu và prompt khởi động ngắn. |

Đọc chỉ dẫn hiện hành của Long và hướng dẫn workspace trước. Dùng Blueprint cho quyết định sản phẩm, dùng Master TIP cho phân việc và phần cụ thể hóa kỹ thuật. Khi phát hiện xung đột thực sự giữa hai tài liệu, ghi rõ vị trí/tác động, tiếp tục nhánh độc lập và xin quyết định đúng điểm còn vướng. Tên trạng thái hoặc logic trong mockup không thay thế Blueprint.

UI HTML có vỏ preview/iframe và dữ liệu mô phỏng. Khi làm sản phẩm, tái tạo component Next.js từ thiết kế. Không đưa runtime preview, thanh chuyển vai Playlist/Gửi bài/BTC, toast mô phỏng, counter trong bộ nhớ hoặc CSP của bản preview vào ứng dụng thật. Không đưa tệp tham chiếu chứa dữ liệu mẫu vào thư mục `public/` của production.

### A3. Quyền tự thực hiện và xử lý blocker

Tự thực hiện scaffold, chọn dependency tương thích, migrations, code, kiểm thử, sửa lỗi, tạo tài liệu, local build và cấu hình môi trường đã được cấp quyền cho dự án. Tự giải quyết tên biến, cách tách component, thư viện phù hợp và chi tiết kỹ thuật trong phạm vi. Ghi quyết định quan trọng vào decision log.

Khi thiếu secret/tài khoản, kiểm tra cấu hình đã có trong môi trường mà không in giá trị. Ưu tiên Supabase local nếu công cụ/Docker đã sẵn. Thiếu cloud không chặn việc làm UI, contracts, migrations, mã backend hoặc kiểm thử độc lập. Những kiểm thử cần backend thật nhưng chưa chạy phải ghi `NOT_RUN`.

Chỉ chuyển lên Long phần cần quyết định thật: thay scope/stack/nghiệp vụ, ghi đè dữ liệu chưa xác định, quyền truy cập còn thiếu, mua/nâng gói, hoặc phát hành tới môi trường chưa được chỉ định/cho phép. Chuẩn bị đầy đủ kết quả có thể làm trước khi hỏi. Nếu quyền đã được cấp trong phiên làm việc, tiếp tục theo quyền đó, không hỏi lại. Không gửi secret qua chat hoặc ghi vào báo cáo.

Giữ một danh sách blocker tập trung gồm: TIP bị ảnh hưởng, bằng chứng, phần vẫn tiếp tục được, đầu vào tối thiểu cần bổ sung. Chỉ dừng nhánh bị chặn. Việc chưa có audio sự kiện hoặc thiết bị thật phải thể hiện đúng trong readiness; không giả dữ liệu để đánh dấu hoàn tất.

## B. Các quyết định sản phẩm đã chốt

### B1. Trải nghiệm và phạm vi

Khán giả quét QR → gửi một bài đại diện cho năm 2026 → BTC tiếp nhận/ghép bài → BTC tải, kiểm tra và nghe thử MP3 → đăng vào playlist → mỗi khán giả tự nghe trên điện thoại.

Khách không có tài khoản. BTC có tài khoản được cấp trước. Không có public signup. Không hiển thị tên/biệt danh người gửi trên thẻ bài trong MVP. Chỉ phát âm thanh. Link tham khảo được lưu để BTC xem, không kích hoạt trình tải nhạc hoặc chuyển đổi nội dung tự động.

Nhiều yêu cầu cùng một bản thu được gộp vào một track. Hiển thị **lượt chọn**, tính từ yêu cầu `accepted`; không gọi là số người duy nhất. BTC quyết định ghép bản thu; cover/live/remix không tự ghép theo tên. Thứ tự `sort_order`, rồi `published_at`, rồi ID; lượt chọn không làm bài tự nhảy vị trí.

Các trang: `/`, `/gui-bai`, `/admin/login`, `/admin/yeu-cau`, `/admin/bai-hat`, `/admin/cai-dat`; `/admin` chuyển về trang yêu cầu sau xác thực.

Mở/đóng nhận bài và bật/tắt playlist là hai cờ độc lập. Playlist tắt trả danh sách rỗng và không cấp URL mới; form theo cờ riêng. Sau sự kiện có thể giữ trang nghe; không tự xóa nhạc/yêu cầu vào 29/12.

Ngoài phạm vi: tài khoản khán giả, nhận diện một người qua nhiều máy, nhạc đồng bộ sân khấu, video/YouTube embed, bình luận/thả tim, gacha, timed reveal, tự tải nhạc từ link, hệ thống phân tích hành vi mới.

### B2. Giá trị cố định dùng chung

| Thuộc tính | Giá trị đã duyệt |
|---|---|
| Tên tạm | Secret Playlist — 29.12.2026 |
| Câu hỏi | Nếu chỉ được chọn một bài hát để kể về năm 2026 của bạn, đó sẽ là bài nào? |
| Tên bài | Trim, bắt buộc, 1–160 ký tự |
| Nghệ sĩ | Trim, bắt buộc, 1–120 ký tự |
| Link | Tùy chọn, HTTP/HTTPS hợp lệ, tối đa 1.000 ký tự, không tự fetch |
| Biệt danh | Tùy chọn, tối đa 40 ký tự, chỉ BTC thấy |
| Audio | MP3; tối đa 20 MiB = 20 × 1.024 × 1.024 byte; tối đa 900 giây |
| Hạn mức mềm | 5 yêu cầu mới / 10 phút / mã trình duyệt; retry cũ không tiêu thụ thêm |
| URL phát | Hạn dự kiến 60 phút; làm mới trước lúc bắt đầu bài nếu còn dưới 20 phút |
| Metadata cache | Tối đa 30 giây phía máy chủ; vô hiệu sau thay đổi liên quan |
| Màu | Xanh `#123B30`; kem `#FFFAF0`; đỏ `#A02D39`; vàng `#E1BF7B` |
| Chữ / theme | Georgia/serif cho tiêu đề; system sans cho nội dung; sáng/tối theo hệ thống |
| Viewport kiểm tra | 360, 390, 768, 1.280 px |

### B3. Những bất biến phải giữ

1. Một lần gửi có UUID và payload hash do server tính từ payload đã chuẩn hóa. Cùng key/cùng payload trả receipt cũ; cùng key/khác payload trả 409. Receipt chỉ có dữ liệu tối thiểu.
2. Sau kiểm tra định dạng, tra giao dịch cũ trước cờ nhận bài, trạng thái track gợi ý và hạn mức. Retry đã lưu vẫn thành công nếu BTC vừa đóng form/gỡ track. Ghi yêu cầu mới và tiêu thụ hạn mức phải nguyên tử; dùng unique constraint và transaction.
3. Trình duyệt giữ key cùng payload đang chờ xác nhận qua reload; không tự tạo key mới khi retry. Phân biệt sửa bản nháp với gửi một lựa chọn mới. Không âm thầm thay payload của key đã gửi.
4. Request: `pending / accepted / rejected`; track: `draft / published`; asset: `awaiting_upload / checking / awaiting_review / ready / error`. Mọi sửa quyết định quản trị dùng revision và audit.
5. Tệp phân tích đạt mới `awaiting_review`; BTC được nghe preview ở trạng thái này. Chỉ xác nhận nghe đúng asset/hash mới `ready`. Publish và activate đều kiểm tra asset ready thuộc đúng track.
6. Mỗi lần tải có đường dẫn mới `tracks/{track_id}/{asset_id}.mp3`. Không ghi đè object đang dùng. Upload/complete/xác nhận nghe không tự chuyển active asset. Chuyển active asset là transaction có expected revision và audit.
7. Bucket riêng tư; tải trực tiếp từ BTC lên Storage bằng quyền đúng path; nghe trực tiếp từ Storage/CDN. JSON/API không nhận hoặc proxy toàn bộ audio cho người nghe.
8. Complete phân tích trong vòng đời request với timeout/bộ nhớ giới hạn. Lease có `check_attempt_id`, `lease_until`; kết quả attempt cũ không ghi đè attempt mới. Retry asset đã đạt không làm mất bằng chứng nghe. Không dùng tác vụ nền bị bỏ rơi sau HTTP response.
9. Mọi cấp URL phát kiểm tra DB hiện tại: playlist mở, track published, active asset ready. `playback_links` riêng tư chỉ là cache URL theo asset/version; không thay kiểm tra quyền. Sau khi chuẩn bị URL, kiểm tra lại track revision/active asset/cờ playlist trước khi trả; bỏ kết quả nếu trạng thái thay đổi. Thời điểm kiểm tra cuối là mốc cho phép: request đã được cho phép trước lúc gỡ có thể còn đang hoàn tất; request được kiểm tra sau commit gỡ phải bị chặn. Playback/admin `no-store`.
10. Gỡ bài/tắt playlist ngừng cấp URL mới. URL đã cấp, cache hoặc audio đã tải có thể còn hoạt động. Không hứa ngắt ngay mọi thiết bị. Danh sách đã mở chỉ nhận metadata mới khi tải lại dữ liệu.
11. Một phần tử audio cho vùng công khai; giữ khi chuyển `/` ↔ `/gui-bai`; dừng khi vào admin. Queue lấy snapshot thứ tự lúc bắt đầu; không tự đổi bài khi có dữ liệu mới. Cuối danh sách dừng. Mỗi lựa chọn có generation; chỉ phản hồi thuộc lựa chọn hiện tại được cập nhật nguồn/lỗi, hủy hoặc bỏ qua phản hồi cũ khi đổi bài nhanh.
12. UI “đang phát” theo media events và kết quả play thực. Lỗi nguồn/hết hạn/offline có retry hữu hạn; refresh URL tối đa một lần cho một lần lỗi, giữ vị trí chỉ khi cùng asset.
13. Dữ liệu nhập hiển thị dạng text. Public DTO không chứa nickname, yêu cầu, nháp, audit, secret hoặc token âm thanh. Service key chỉ ở server; quản trị phải có identity xác minh và membership active trên từng thao tác.
14. Production không có seed mẫu, mock fallback, bộ chuyển vai demo hoặc hardcoded mật khẩu. Thiếu cấu hình phải báo đúng lỗi; không dùng giá trị giả để vượt kiểm tra.

## C. Task Graph và quy tắc chia việc

### C1. Mười TIP con

| TIP | Kết quả | Phụ thuộc | Owner chính | Ưu tiên / độ lớn |
|---|---|---|---|---|
| TIP-001 | Light scan, scaffold, scripts, lockfile | Không | Foundation | P0 / S |
| TIP-002 | Shared contracts, API/RPC signatures, token và UI cơ sở | 001 | Architect/Integrator | P0 / M |
| TIP-003 | DB, transactions, Auth, RLS, Storage foundation | 002 | Backend foundation | P0 / L |
| TIP-004 | Trang công khai, form, tìm kiếm, trạng thái | 002 | Guest UI | P0 / M |
| TIP-005 | API nhận bài, catalog, moderation, settings | 003 | Application API | P0 / M |
| TIP-006 | Upload, kiểm tra audio, publish và URL phát | 003 | Media backend | P0 / L |
| TIP-007 | Trình phát audio thật, queue và điều hướng | 004, 005, 006 | Player | P0 / M |
| TIP-008 | Giao diện BTC, nối quản trị và upload | 005, 006 | Admin UI | P0 / M |
| TIP-009 | Tích hợp, kiểm chứng chức năng/quyền, sửa lỗi | 004, 005, 006, 007, 008 | Integrator/QA | P0 / L |
| TIP-010 | Tải, thiết bị, môi trường, QR, vận hành và bàn giao | 009 | Release/QA | P0 / L |

S/M/L là độ lớn tương đối, không phải cam kết số phút. Ước lượng thời gian thực tế từ môi trường và kết quả TIP-001, ghi sai số nếu cần. Không hạ tiêu chí để đạt một thời lượng giả định.

```mermaid
flowchart TD
    T1["001 · Khởi tạo"] --> T2["002 · Hợp đồng chung"]
    T2 --> T3["003 · DB và quyền"]
    T2 --> T4["004 · UI khán giả"]
    T3 --> T5["005 · API nghiệp vụ"]
    T3 --> T6["006 · Audio backend"]
    T4 --> T7["007 · Trình phát"]
    T5 --> T7
    T6 --> T7
    T5 --> T8["008 · UI BTC"]
    T6 --> T8
    T7 --> T9["009 · Tích hợp và QA"]
    T8 --> T9
    T9 --> T10["010 · Vận hành và bàn giao"]
```

### C2. Cách thực thi tiết kiệm usage

- Mặc định tối đa **hai worker triển khai đồng thời**, chỉ khi file và phụ thuộc không chồng chéo. Orchestrator tự điều chỉnh xuống một worker khi một nhánh chặn nhánh kia hoặc môi trường hạn chế.
- Chạy 003 và 004 song song sau khi contracts xong; 005 và 006 song song sau foundation; 007 và 008 song song khi API sẵn. Không tạo nhiều agent chỉ để đọc lại cùng tài liệu.
- Orchestrator đọc toàn bộ gói một lần. Mỗi worker nhận TIP của mình, B2/B3, phần contracts liên quan, giới hạn file, tiêu chí và đầu ra phụ thuộc; không nạp lại toàn bộ lịch sử chat hoặc VibecodeKit cho mỗi lượt.
- Chỉ chạy kiểm thử liên quan sau mỗi TIP. Tích hợp đầy đủ ở 009; tải và thiết bị ở 010. Sau sửa lỗi, chạy lại nhóm bị ảnh hưởng và mở rộng khi có rủi ro cụ thể.
- Lỗi cùng nguyên nhân sửa ba lần chưa tiến triển: dừng sửa theo phỏng đoán, ghi giả thuyết/bằng chứng và điều tra nguyên nhân. Orchestrator tự điều phối sửa lỗi kỹ thuật trong scope.
- Không bắt buộc framework agent mới, service mới, dependency mới hoặc công cụ thương mại chỉ để chạy quy trình này.

### C3. Sở hữu file

| Vùng | Người ghi chính |
|---|---|
| Manifest, lockfile, cấu hình build/test, root layout/global CSS, shared contracts, generated DB types | Orchestrator/integrator; áp dụng thay đổi tập trung |
| `supabase/migrations/`, `supabase/tests/`, `src/lib/supabase/`, `src/lib/auth/`, cache helper chung | TIP-003 |
| `(public)` pages, UI/components/hooks tại `features/requests/`, component trình bày catalog | TIP-004 |
| Route JSON và server services tại `src/server/requests/`, `src/server/catalog/`, `src/server/admin/` | TIP-005 |
| `src/server/media/`, `src/lib/storage/` và media routes | TIP-006 |
| `components/player/`, audio engine | TIP-007 |
| `app/admin/`, `features/admin/` | TIP-008 |
| Integration tests, báo cáo tổng, cấu hình triển khai | TIP-009/010, lần lượt hoặc file riêng |

Worker không tự sửa vùng của worker khác. Server services của 005 không đặt chung file với UI/hooks của 004; các barrel export chung do integrator quản lý. Nếu cần thay dependency, contract, schema hoặc layout chung, báo diff dự kiến cho orchestrator; orchestrator áp dụng và đồng bộ các nhánh. Migration đã áp dụng được bổ sung bằng migration mới. Mọi RPC mới của 005/006 phải được owner schema cập nhật; tránh hai migration số trùng hoặc schema cạnh tranh.

Dùng worktree/branch nếu công cụ có sẵn và đáng dùng; nếu làm chung thư mục thì khóa quyền ghi theo file. Không chạy đồng thời các test/reset/load cùng phá một DB. Hợp nhất thay đổi và làm kiểm tra kiểu trước khi khởi động TIP phụ thuộc.

### C4. Checkpoint và điều kiện tiếp tục

Tạo `docs/orchestration/STATE.md`: TIP, owner, trạng thái, phụ thuộc, commit/mốc code, báo cáo, blocker, bước kế tiếp. Trạng thái đang chạy có thể `TODO / IN_PROGRESS`; báo cáo kết thúc dùng `DONE / PARTIAL / BLOCKED`.

`DONE` nghĩa là tiêu chí riêng của TIP đã được kiểm chứng. Một TIP UI hoàn tất bằng fixture chỉ hoàn tất phần trình bày được ghi trong TIP; không khiến AC dữ liệu thật thành PASS. Các phụ thuộc thực thi/integration chỉ đạt khi có bằng chứng tương ứng. Nếu backend chưa chạy, có thể viết mã phụ thuộc theo contracts nhưng giữ nhánh ở PARTIAL đến khi kiểm chứng được.

Sau mỗi TIP lưu checkpoint ngắn rồi tiếp tục tự động. Khi hết phiên/context, tiếp tục từ STATE và báo cáo mới nhất, không làm lại các TIP đã đạt với cùng mốc code.

Các việc chuẩn bị của TIP-010 — cấu hình môi trường để mở khóa tích hợp, runbook, scripts tải và kịch bản thiết bị — có thể làm khi TIP-009 còn PARTIAL. Chỉ chạy tải lớn sau khi gate chức năng liên quan đạt; chỉ phát hành khi đủ các kiểm tra trước phát hành và quyền/môi trường đã xác định. Chuẩn bị sớm không đồng nghĩa TIP-010 đã DONE.

## D. Các TIP con

### TIP-001 — LIGHT SCAN và khởi tạo dự án mới

**Header:** P0; độ lớn S; phụ thuộc: không; REQ-001, REQ-018; hỗ trợ AC-17. Workspace: thư mục dự án mới đang được Long mở, xác minh đường dẫn thực tế trước thao tác.

**Đọc:** chỉ dẫn workspace, Master A–C, Blueprint 2/6/15. LIGHT SCAN đủ biết thư mục, Git status, Node/package manager, Docker/Supabase CLI nếu có và biến cấu hình theo tên. Không scan toàn ổ đĩa hoặc tái sử dụng một app khác.

**Làm:**

1. Ghi `docs/orchestration/SCAN_REPORT.md` ngắn: GREENFIELD, đường dẫn, công cụ, hướng dẫn áp dụng, file sẵn có và khoảng trống. Nếu thư mục chỉ có gói handoff vẫn là dự án mới. Nếu có code/sửa đổi khác, giữ nguyên và xác định ranh giới trước khi ghi.
2. Khởi tạo Next.js App Router + TS + Tailwind stable tương thích. Chọn một package manager, một lockfile và runtime phù hợp theo tài liệu chính thức tại lúc làm. Nếu scaffold không nhận thư mục có handoff, scaffold trong thư mục tạm do task tạo rồi di chuyển có đối chiếu; giữ tài liệu gốc.
3. Cấu hình alias, lint, typecheck, test runner, Playwright và build scripts. Dùng scripts thực trong manifest, không giả định lệnh của phiên bản framework cũ.
4. Tạo README chạy local, `.env.example` chỉ có tên biến và giải thích, phân tách server/client imports. Ghi `docs/orchestration/VERSIONS.md` với phiên bản/nguồn tra cứu; không cài lại liên tục.
5. Tạo STATE, decision log và skeleton báo cáo; khởi tạo Git local nếu phù hợp. Không yêu cầu remote repository để bắt đầu.

**Nghiệm thu riêng:**

- T01-1 — Given thư mục mới có handoff, When scaffold, Then tài liệu giữ nguyên, source app được tạo, có đúng một lockfile.
- T01-2 — Given môi trường đã cài dependency, When chạy scripts thực, Then shell app build/typecheck được hoặc blocker cụ thể được ghi; không dùng env giả để giả PASS.
- T01-3 — Given file môi trường mẫu, When đọc và kiểm tra Git, Then không có mật khẩu/token thật, workspace/phiên bản được báo đúng.

**Giới hạn:** không tạo app trong `E:\Christmas` hoặc đường dẫn dự án cũ do suy đoán. Không publish ở bước này.

**Kiểm chứng/báo cáo:** health checks tối thiểu và diff scaffold; `docs/reports/TIP-001.md` theo mẫu F. Tiếp tục TIP-002.

### TIP-002 — Đóng băng hợp đồng và nền giao diện

**Header:** P0; M; phụ thuộc TIP-001; liên quan toàn bộ REQ-001…018 ở mức contracts; hỗ trợ AC-02/06/09/12/15. Owner: integrator. File: `src/shared/contracts/`, token/global CSS và UI cơ sở.

**Đọc:** B2/B3, Blueprint 5–11, hai tệp UI tham chiếu. Hợp đồng là một nguồn chung cho mọi nhánh.

**Làm:**

1. Tạo enum, schema validation đề xuất Zod, DTO public/admin, error envelope, các mã lỗi và đường dẫn theo Blueprint 10. Wire JSON dùng tên nhất quán; giữ `expected_revision`, `asset_id`, `check_attempt_id`, `lease_until`, `expires_at`, `duration_seconds`. Timestamp ISO/UTC trong API; hiển thị theo Việt Nam.
2. Chốt request payload và canonical hashing: `idempotency_key`, `title`, `artist`, `reference_url`, `nickname`, `selected_track_id`. Normalize xác định ở server; trường optional rỗng dùng một dạng nhất quán. Receipt tối thiểu gồm ID/thời điểm nhận và chỉ báo replay, không trả nguyên hàng DB.
3. Tách PublicTrackDTO khỏi AdminTrackDTO; PublicPlaylistDTO có cờ nhận bài/mở playlist. PlaybackDTO có URL, asset/version, expiry và duration. ApiError có `code`, `message`, `fieldErrors?`, `requestId`; UI xử lý bằng code.
4. Ghi chữ ký transaction/RPC ở `docs/orchestration/CONTRACTS.md`: submit+rate, moderation, metadata/order, validation lease/finalize, listen-confirm, activate, publish/unpublish, settings. Chốt quy tắc actor và revision; không nhận quyền quản trị từ payload guest.
5. Chốt interface player (`loadTrack`, play/pause, seek, next/previous, state/error), typed API client và cache invalidation helper dùng chung. Một owner quản lý audio.
6. Tạo token màu/chữ/spacing, Button/Input/Field/Dialog và shell theo thiết kế. Chừa điểm gắn PlayerProvider ở public layout; admin shell tách riêng. Các trạng thái UI được minh họa trong test harness riêng, không seed trang production.

**Nghiệm thu riêng:**

- T02-1 — Given dữ liệu valid/invalid ở biên độ dài, When chạy cùng schema, Then client/server dùng cùng kết quả và nội dung tiếng Việt được giữ.
- T02-2 — Given public DTO, When kiểm tra kiểu/serialization, Then không có trường riêng tư hoặc URL có token.
- T02-3 — Given contracts và các consumer mẫu hiện có, When kiểm tra types/enums/DTO/RPC signatures, Then có một nguồn chung, không có enum asset cũ `missing` hoặc hai định nghĩa cạnh tranh. Kiểm tra mọi consumer sau tích hợp thuộc TIP-009.
- T02-4 — Given shell 360 px, When xem focus/nhãn và khoảng trống player, Then cấu trúc sử dụng được; ghi kiểm tra thật đã chạy, không coi ảnh mock là bằng chứng.

**Giới hạn:** không bổ sung tính năng/brand mới; điều chỉnh API trong Blueprint chỉ khi chi tiết tương đương được ghi rõ. Thay đổi hợp đồng ảnh hưởng nghiệp vụ cần quyết định đúng cấp.

**Kiểm chứng/báo cáo:** schema tests và typecheck có mục đích; `TIP-002.md`. Sau hợp nhất, cho TIP-003 và TIP-004 chạy theo C2.

### TIP-003 — Supabase, schema, transaction và quyền

**Header:** P0; L; phụ thuộc TIP-002; REQ-004…010, REQ-016…018; AC-03/05/06/07/08/09/14/17. Owner schema duy nhất.

**File:** `supabase/migrations/`, `supabase/tests/`, `src/lib/supabase/`, `src/lib/auth/`, shared cache helper; `.env.example` qua integrator.

**Làm:**

1. Tạo `event_settings`, `song_requests`, `tracks`, `audio_assets`, `admin_members`, `moderation_audit`, `rate_limit_windows`, `playback_links`. Một event; có event FK/index phù hợp, request/track revision, unique event+idempotency key, path bất biến và liên kết asset–track. Accepted phải có track; published phải có asset hợp lệ qua cơ chế DB/transaction thực thi được.
2. Triển khai các RPC nguyên tử đã chốt. Chặn ghi trạng thái nhạy cảm qua đường khác. Count từ accepted requests, index `(event_id, status, track_id)`. Audit cùng transaction; đua revision và đua idempotency có kết quả xác định.
3. Tạo Supabase clients server/browser theo SDK stable. `requireAdmin` xác minh identity và `admin_members.active` trong từng thao tác. Khi RPC chạy qua server privilege, actor lấy từ identity đã xác minh; RPC chỉ có grant cho caller phù hợp, không tin actor khách gửi.
4. RLS và grant tối thiểu cho tất cả dữ liệu riêng tư; deny truy cập direct public/non-admin. Private bucket, upload chỉ đúng đường dẫn được cấp, không overwrite. Kiểm tra cả API/RPC/Storage trực tiếp. Service key ở server-only.
5. Tạo helper cache metadata chung cho 005/006; invalidation sau transaction thành công. Admin/auth/playback không dùng cache công khai. Bảo vệ thao tác admin dựa cookie bằng cơ chế xác thực và kiểm tra origin phù hợp.
6. Hướng dẫn tạo admin đầu tiên qua công cụ có quyền đã cấp; không public signup, không mật khẩu hardcode. Seed chỉ chạy trong local/test với guard môi trường, tách production.

**Nghiệm thu riêng:**

- T03-1 — Given DB sạch của môi trường thử, When chạy migrations, Then schema/RPC/constraints khởi tạo lại được, không cần chỉnh tay bí mật.
- T03-2 — Given hai submit cùng key đồng thời, When transaction chạy, Then đúng một Request và một lần tính hạn mức; sai hash bị 409.
- T03-3 — Given guest/user thường/BTC, When gọi trực tiếp tài nguyên, Then chỉ vai trò được phép đọc/ghi đúng phạm vi, không lộ nháp/Request/token.
- T03-4 — Given revision cũ hoặc asset sai track/chưa ready, When gọi mutation, Then bị chặn, không có audit hoặc trạng thái thành công một phần.

**Giới hạn:** migrations chỉ áp dụng lên local/staging được xác định; không reset DB thật. Nếu thiếu môi trường, hoàn thiện mã/migrations/tests và ghi kiểm thử thực chưa chạy.

**Kiểm chứng/báo cáo:** DB integration tests cho quyền, race, transaction; helper auth tests và generated types. `TIP-003.md`; sau hợp nhất mở TIP-005/006.

### TIP-004 — UI khán giả, form và tìm kiếm

**Header:** P0; M; phụ thuộc TIP-002; REQ-001…004, REQ-012/014/015; hỗ trợ AC-01/02/03/10/12/15. File: public pages, request UI và catalog presentation; không ghi player engine.

**Làm:**

1. Dựng trang `/` và `/gui-bai` từ UI đã duyệt, có ngày 29.12.2026, câu hỏi gốc, tìm kiếm, lượt chọn, nút gửi. Search không phân biệt hoa/thường/dấu; thứ tự ổn định. Dùng typed API client.
2. Form đúng B2; gợi ý chỉ từ published tracks; nhập bài mới vẫn được. Nhãn/validation rõ, link tham khảo tùy chọn. Thành công chỉ sau phản hồi máy chủ đã xác nhận.
3. Giữ draft và giao dịch chưa xác nhận qua reload. Retry cùng key/payload; không clear form khi timeout. Key mới dành cho lựa chọn mới rõ ràng. Tránh double submit bằng UI và dựa server làm nguồn đúng cuối cùng.
4. Trạng thái chưa có nhạc, playlist tắt, form đóng, đang gửi, backend lỗi và không có kết quả tìm kiếm phải phân biệt. Dùng copy Blueprint 7.3; không Play giả hoặc tự chuyển sang demo khi API lỗi.
5. Responsive 360/390/768/1280, focus/labels, tương phản, reduced-motion, khoảng chừa mini-player và hành vi bàn phím. Form không bị thanh phát che nút gửi.

**Nghiệm thu riêng:**

- T04-1 — Given playlist rỗng hoặc tắt, When mở trang, Then hiển thị thông điệp đúng và CTA phù hợp, không có bài mẫu/Play vô dụng.
- T04-2 — Given form sai/đúng, When gửi qua typed adapter, Then lỗi gắn trường và success chỉ theo phản hồi xác nhận.
- T04-3 — Given phản hồi bị mất, When reload và retry, Then key/payload cũ còn nguyên; backend proof của một hàng được hoàn tất ở 005/009.
- T04-4 — Given viewport nhỏ và keyboard/focus, When thao tác form/modal, Then nội dung không tràn, vùng điều khiển sử dụng được.

**Giới hạn:** fixture chỉ trong test harness. Có thể DONE phần UI riêng khi chưa có API, nhưng AC-01/03 end-to-end chưa PASS. Không nhúng preview runtime hoặc mô phỏng thời gian phát.

**Kiểm chứng/báo cáo:** kiểm tra hành vi form/error cùng số viewport cần thiết, ảnh của app thật nếu chạy được; `TIP-004.md`. Ghép dữ liệu thật ở 009.

### TIP-005 — API catalog, nhận bài và quản trị nghiệp vụ

**Header:** P0; M; phụ thuộc TIP-003; REQ-002…008, REQ-014/017/018; AC-01…08, AC-18. File: API JSON và `src/server/requests/`, `src/server/catalog/`, `src/server/admin/`; không sửa UI/hooks hoặc media routes.

**Endpoint thuộc TIP:** `GET /api/playlist`; `POST /api/requests`; `GET /api/admin/requests`; `POST /api/admin/requests/{id}/decision`; `GET /api/admin/tracks`; `POST /api/admin/tracks`; `PATCH /api/admin/tracks/{id}`; `PATCH /api/admin/event`. Áp dụng auth/DTO/error envelope chung.

**Làm:**

1. Public playlist chỉ published, metadata hợp lệ, count từ DB, thứ tự chuẩn; playlist tắt trả mảng rỗng và cờ. Cache máy chủ tối đa 30 giây; không lộ DTO riêng tư. Search/gợi ý giữ cùng quy tắc với UI.
2. Submit validate ở server, canonical hash, gọi transaction idempotency+rate theo đúng thứ tự B3. Receipt 201 mới/200 replay; hash mismatch 409; 429 có Retry-After. Mã trình duyệt được tạo/duy trì ở server với cookie phù hợp, không coi là người duy nhất. Không khóa cả IP chung của Wi-Fi.
3. Admin lists có filter/phân trang/revision; create draft, sửa metadata/thứ tự, accept/reject/ghép lại và settings gọi RPC với actor xác minh. PATCH metadata không đổi publish state, active asset hoặc count.
4. Invalidate metadata cache sau mutation ảnh hưởng công khai. Đối xử nội dung là text; link chỉ mở theo thao tác BTC, không server-fetch.

**Nghiệm thu riêng:**

- T05-1 — Given submit valid, When gửi và đọc lại bằng admin, Then tồn tại pending thật, receipt không giả lập.
- T05-2 — Given server đã lưu nhưng response mất, When reload/retry ba lần kể cả sau đóng form/gỡ gợi ý, Then một hàng/một lần hạn mức; khác payload cùng key 409.
- T05-3 — Given nhiều browser codes chung IP, When gửi hợp lệ và một browser gửi dồn, Then khách hợp lệ không bị khóa chung, browser vượt hạn mức nhận thời gian retry.
- T05-4 — Given ba Request cùng bản thu, When accept rồi repeat/retarget/reject, Then count đúng, audit/revision đúng, thứ tự không đổi theo lượt và bản cover không tự ghép.
- T05-5 — Given guest giả status/count/actor, When gọi API trực tiếp, Then không nâng quyền hoặc thay dữ liệu bị bảo vệ.

**Kiểm chứng/báo cáo:** dùng real DB/API cho các transaction và quyền; test harness chỉ inject mất response sau khi commit để kiểm chứng retry. `TIP-005.md` kèm query đối chiếu số hàng đã lọc thông tin riêng tư.

### TIP-006 — Vòng đời âm thanh và cấp URL phát

**Header:** P0; L; phụ thuộc TIP-003; REQ-008…011/013/016; AC-05/06/09/13/14. File: storage/validation services, media routes, audio tests; schema thay đổi qua owner 003.

**Endpoint thuộc TIP:** upload-intent, asset detail, complete, preview, listen-confirmation, activate-asset, publish, unpublish và public playback theo đúng Blueprint 10.

**Làm:**

1. Upload intent tạo asset/path mới; cấp quyền đúng path để trình duyệt BTC TUS/resumable trực tiếp lên private Storage. Kiểm tra phương án signed upload theo SDK hiện tại; không đưa service key ra browser, không upload qua JSON Function, không dùng upsert cho active asset.
2. Complete xác minh object tồn tại và số byte thực, phân tích MP3 thực/duration ≤900 giây, hash nội dung ở server. Mimetype hoặc đuôi file không đủ. Giới hạn đọc 20 MiB, timeout/bộ nhớ; đồng bộ trong request.
3. Lease/attempt ID điều khiển concurrency. Lượt cũ không finalize sau lượt mới. Quá hạn có thể retry; asset đã đạt trả trạng thái hiện tại. Hỏng file → error có lý do, giữ track nháp/bản cũ.
4. Technical pass → awaiting_review; preview cho BTC trước ready; listen-confirmation gắn asset/hash/actor/time → ready. Cho phép activate đúng track/expected revision. Publish kiểm tra lại đầy đủ, không tin UI. Audit nguyên tử.
5. Playback kiểm tra trạng thái DB mới, cấp/tái dùng URL còn hạn theo version, rồi kiểm tra lại revision/active asset/cờ playlist trước khi trả asset/version/expiry/duration, `no-store`. Nếu trạng thái đổi trong lúc ký URL, bỏ kết quả và thử lại có giới hạn hoặc trả lỗi nhất quán; không phát URL vừa chuẩn bị cho trạng thái cũ. `playback_links` riêng tư. URL gần hết hạn được thay đúng ngưỡng B2. Áp dụng mốc cho phép ở B3.9 cho race với gỡ/tắt/thay bài.
6. Thay tệp giữ active asset cũ đến khi BTC chủ động activate bản mới ready. Không xóa object cũ như file tạm khi người nghe có thể đang dùng.

**Nghiệm thu riêng:**

- T06-1 — Given thiếu file, MP3 hỏng, >20 MiB, >900 giây hoặc chưa nghe thử, When gọi API publish/activate trực tiếp, Then bị chặn; asset hợp lệ awaiting_review nghe preview được.
- T06-2 — Given complete bị ngắt hoặc hai lượt chạy, When lease hết hạn và retry, Then kết quả phục hồi có kiểm soát, attempt cũ không ghi đè; complete lại không xóa xác nhận nghe.
- T06-3 — Given track published, When upload/validate bản mới, Then bản cũ còn dùng; sau activate, playback mới trả version mới, asset sai track bị từ chối.
- T06-4 — Given nháp/track đã gỡ/playlist tắt, When xin playback mới, Then không nhận URL; guest không preview/upload/list bucket. Trì hoãn bước chuẩn bị URL rồi gỡ/đổi asset phải khiến kiểm tra cuối loại kết quả cũ. Kiểm tra media URL thực hỗ trợ đọc và Range.

**Kiểm chứng/báo cáo:** fixture MP3 có quyền hoặc tự tạo, source/hash ghi rõ; test boundary bằng API/storage thật. Mock parser chỉ hỗ trợ unit, không thay bằng chứng MP3 thật. `TIP-006.md` không chứa signed URL có token.

### TIP-007 — Trình phát audio thật

**Header:** P0; M; phụ thuộc TIP-004/005/006; REQ-011…014; AC-11/12/13/14/15. File: `components/player/`, audio engine; tích hợp public layout qua orchestrator.

**Làm:**

1. Một Audio/PlayerProvider cho public layout. Mini-player và full sheet gửi lệnh vào cùng engine; chuyển trang giữ element/queue/currentTime. Đi vào admin dừng nguồn public, tránh phát trùng preview.
2. Play/pause, seek, trước/sau, duration/currentTime, hàng đợi snapshot theo thứ tự BTC. Bắt đầu từ thao tác người dùng; tự chuyển bài sau khi ended, xử lý play rejection; cuối queue dừng.
3. Chỉ gắn nguồn bài đang chọn, không preload cả playlist. Lấy PlaybackDTO thật; đối chiếu asset version; URL gần hết hạn làm mới trước phát. Dùng selection generation để kết quả cũ không ghi đè bài vừa chọn hoặc lỗi mới; hủy/bỏ qua request không còn hiện hành. Refresh một lần khi lỗi nguồn phù hợp; không retry vô hạn hoặc âm thầm đổi sang bài khác.
4. State theo events `playing`, `waiting`, `pause`, `ended`, `error` và promise play. UI không tự chạy timer để giả audio. Khi URL mới cùng asset, thử khôi phục vị trí; asset khác/đã gỡ báo rõ.
5. Full sheet có focus/close đúng; safe area, keyboard và màn hình nhỏ; Media Session là progressive enhancement. Ghi giới hạn nghe nền theo thiết bị đã thử.

**Nghiệm thu riêng:**

- T07-1 — Given MP3 thật đã publish, When phát/tua/chuyển bài, Then media chạy thật, time từ audio, queue không bị metadata mới thay đổi. Chọn A rồi B với response A chậm hơn phải giữ B là lựa chọn cuối, không bị A ghi đè.
- T07-2 — Given đang nghe, When `/` → `/gui-bai` → `/`, Then cùng element và vị trí tiếp tục; hai browser contexts có state độc lập.
- T07-3 — Given 404/offline/URL hết hạn/play bị chặn, When phát, Then UI đúng trạng thái, retry hữu hạn và có thao tác phục hồi; không hiện đang phát sai.
- T07-4 — Given public đang phát, When unmount public provider hoặc rời public layout trong harness, Then audio public dừng; modal focus và safe area được kiểm tra. Luồng vào admin và nghe preview thật được hoàn tất ở TIP-009 sau khi TIP-008 sẵn.

**Kiểm chứng/báo cáo:** trình duyệt với audio thật; đo currentTime/event/network, không thay audio engine bằng mock trong bằng chứng playback. Ghi rõ emulation vs thiết bị thật. `TIP-007.md`.

### TIP-008 — Giao diện và thao tác BTC

**Header:** P0; M; phụ thuộc TIP-005/006; REQ-005…010/014/016/018; AC-05/07/08/09/14/18. File: admin pages và features/admin.

**Làm:**

1. Login và server guard đúng, session hết hạn có phản hồi rõ. Không public signup/đăng nhập mẫu; không menu BTC ở thanh chuyển vai công khai.
2. Yêu cầu: filter pending/accepted/rejected, dữ liệu gốc, tìm track/ghép, tạo draft, accept/reject và ghi chú nội bộ theo Blueprint. Nếu schema chưa có trường ghi chú, phối hợp owner schema bổ sung trường riêng tư; không đưa vào public DTO. Hiển thị revision conflict để reload và quyết định lại.
3. Bài hát: metadata, thứ tự, count, trạng thái draft/published và asset hiện tại. Upload trực tiếp với tiến độ/retry; hiển thị awaiting_upload/checking/awaiting_review/ready/error bằng tiếng Việt.
4. Preview tệp đã kiểm tra, xác nhận nghe, chọn dùng asset, đăng/gỡ. Bằng chứng nghe được ghi theo thao tác BTC, không tự xác nhận sau upload. Thay tệp cho thấy rõ bản đang phát và bản chờ xử lý.
5. Cài đặt: tên/lời giới thiệu, nhận bài và mở playlist độc lập. Hiển thị kết quả chỉ sau server confirm; lỗi không xóa nội dung đang sửa. Sắp xếp playlist có thể dùng nút lên/xuống, không bắt buộc thư viện kéo thả.

**Nghiệm thu riêng:**

- T08-1 — Given user ngoài BTC, When mở admin/call mutation, Then không truy cập được; BTC hợp lệ vận hành được.
- T08-2 — Given ba yêu cầu cùng bài và một cover, When dùng UI xử lý, Then count/track/audit đúng, không auto-merge cover.
- T08-3 — Given bài nháp chưa ready, When thao tác đăng, Then UI giải thích điều kiện còn thiếu và API vẫn chặn; ready rồi chọn dùng/đăng thành công.
- T08-4 — Given hai BTC hoặc session hết hạn/mạng lỗi, When lưu, Then conflict/auth/error được hiển thị, không ghi đè hoặc báo thành công giả.

**Kiểm chứng/báo cáo:** một luồng admin end-to-end trên backend thật, tập trung ghép/upload/đăng và trạng thái lỗi; `TIP-008.md`. Không tạo một bộ test lặp toàn bộ RPC đã kiểm chứng.

### TIP-009 — Tích hợp và QA chức năng

**Header:** P0; L; phụ thuộc TIP-004…008; đối chiếu toàn bộ REQ/AC, tập trung AC-01…14 và phần desktop/responsive của AC-15. Owner integrator/QA.

**Làm:**

1. Hợp nhất source/types/migrations, nối UI với API/Storage thật, gắn PlayerProvider đúng vị trí. Xóa đường đi mock khỏi build production; test fixture giữ trong test harness. Không đưa HTML tham chiếu ra public.
2. Chạy chuỗi thật: guest gửi → BTC ghép/tạo nháp → upload MP3 → validation → nghe xác nhận → activate/publish → guest nghe/tua/chuyển trang → thay/gỡ bài. Kiểm tra ít nhất ba MP3 thử để có queue thật. Thử public đang phát rồi vào admin/nghe preview để xác nhận chỉ một nguồn phát trong tab. Đối chiếu mọi consumer với contracts chung sau tích hợp.
3. Kiểm tra request lost-response/reload/retry, shared-IP, revision race, raw permission bypass, public DTO, broken file/lease recovery, empty/closed states và audio errors. Tái sử dụng bằng chứng cấp module khi vẫn đúng code/environment, bổ sung đúng mắt xích tích hợp.
4. Kiểm tra 360/390/768/1280, keyboard navigation, labels/focus/dialog/reduced-motion/tương phản. Không dùng screenshot đẹp thay kiểm tra tương tác.
5. Chạy lint/typecheck/build và suite liên quan theo scripts thực. Tự sửa lỗi trong scope; ghi root cause và chạy lại nhóm ảnh hưởng. Chuẩn bị ma trận AC tổng duy nhất.

**Nghiệm thu riêng:**

- T09-1 — Given DB và Storage thử thật, When chuỗi guest–BTC–guest chạy, Then dữ liệu/âm thanh không phụ thuộc bộ nhớ hoặc fixture production.
- T09-2 — Given code tích hợp cuối, When kiểm tra quyền/transaction/playback, Then các AC cốt lõi có bằng chứng đúng mốc code, không còn P0 FAIL chưa sửa.
- T09-3 — Given phần thiết bị/production/load chưa chạy, When tổng hợp, Then để NOT_RUN và ghi owner/đầu vào; không nâng toàn AC thành PASS vì một phần đã đạt.

**Kiểm chứng/báo cáo:** `docs/verification/AC_MATRIX.md` và `docs/reports/TIP-009.md`; ảnh/log/trace đã lọc token. Chuỗi dữ liệu và audio phải đạt trước thử tải. Chuẩn bị code đủ để 010 hoàn tất môi trường và vận hành.

### TIP-010 — Thử tải, thiết bị và bàn giao vận hành

**Header:** P0; L; phụ thuộc TIP-009; REQ-001/011/013/015/018; hoàn tất AC-15…18 và phần thiết bị liên quan. Không được đổi các chỉ tiêu đã duyệt để lấy PASS.

**Làm theo các nhánh có đủ điều kiện:**

1. **Môi trường:** local/test, preview/staging và production tách dữ liệu. Kiểm tra dự án đích/biến cấu hình/redirect URL/bucket/admin. Staging có dữ liệu thử; production không seed. Chuẩn bị deployment từ source/lockfile thật, chọn gói theo quyền/ngân sách đã có; không tự mua/nâng gói.
2. **Tải:** seed riêng staging 500 tracks/5.000 requests tổng hợp; 300 phiên trang ramp 2 phút/giữ 10 phút; 100 phiên audio đồng thời có Range/seek/đổi bài; 50 submission/phút trong 10 phút, có retry/shared-IP. Ghi rõ ba nhóm có chạy đồng thời hay tách; nếu tách, không kết luận đã đạt tải kết hợp. HTTP/Range load mô phỏng không được gọi là 100 điện thoại thật.
3. **Chỉ tiêu:** API p95 <2 giây, 5xx <1%; không mất yêu cầu đã xác nhận/không nhân bản retry; audio bắt đầu <3 giây ở ≥95% mẫu trên mạng thử ổn định được mô tả. Dùng số đo media thật cho start latency; thời gian HTTP response không tự chứng minh audio đã phát. Ghi số mẫu, warm/cold cache, device/network, môi trường và code. Kiểm tra quota trước chạy, tránh lặp tải lớn vô cớ.
4. **Thiết bị:** ít nhất Safari trên iPhone thật và Chrome trên Android thật cho phát/tua/chuyển trang/keyboard/safe area và QR. Webview từ ứng dụng quét QR được thử nếu sử dụng. Khóa màn hình/chuyển ứng dụng ghi kết quả hỗ trợ và giới hạn; không hứa mọi browser phát nền. Nếu không có thiết bị, tạo kịch bản ngắn để Long/BTC chạy, giữ phần đó NOT_RUN và tiếp tục việc khác.
5. **Vận hành:** `docs/operations/RUNBOOK.md` cho tạo admin, nhận/ghép/upload/nghe/đăng/gỡ/thay, đóng form và playlist, xử lý upload/lỗi nguồn. `DEPLOYMENT.md` ghi env theo tên, URL/project ownership, cách phát hành/rollback. Thử xuất/khôi phục metadata trên môi trường thử; BTC giữ bản gốc audio. Rollback code tương thích dữ liệu mới, không reset production.
6. **Phát hành và QR:** nếu Long đã chỉ định môi trường và cho phép phát hành trong phiên thực thi, deploy và kiểm chứng tại đó. Nếu chưa có, hoàn tất preview, cấu hình/kế hoạch release và chỉ đưa một yêu cầu quyết định cuối với kết quả xem được. URL production ổn định mới dùng tạo QR chính thức; QR staging phải gắn nhãn thử. Quét QR thật tới production mới đánh dấu phần QR PASS.
7. **Dọn và bàn giao:** xóa tệp tạm/cache do task tạo khi không còn cần, dừng process thử do task mở. Giữ fixtures có ích, ảnh/log bằng chứng, migrations, lockfile, tài liệu, secret đúng nơi và audio/data thật. Chỉ xóa source unused sau kiểm tra tham chiếu và convention framework; không quét xóa toàn ổ/thư mục hoặc cache dùng chung.

**Nghiệm thu riêng:**

- T10-1 — Given staging đã qua chức năng, When chạy baseline tải, Then báo số đo thật và kết luận từng chỉ tiêu; chưa chạy/thiếu quota là NOT_RUN, không PASS ước lượng.
- T10-2 — Given thiết bị/URL thật, When kiểm tra thao tác và quét QR, Then ghi model/browser/ngày/kết quả; emulator được ghi riêng.
- T10-3 — Given preview và production, When kiểm tra config/data/secrets/rollback, Then tách môi trường, không lộ key/seed và dữ liệu mới được giữ.
- T10-4 — Given BTC dùng runbook, When đóng nhận bài hoặc tắt playlist độc lập, Then trạng thái đúng; tài liệu khôi phục và giữ nguồn nhạc đầy đủ.

**Kiểm chứng/báo cáo:** `TIP-010.md`, báo cáo tải/thiết bị/ops, cập nhật AC_MATRIX và `MASTER_COMPLETION_REPORT.md` theo F. Nếu chỉ còn điều kiện cần Long, ghi chính xác và bàn giao phần hoàn tất; không gọi toàn hệ thống sẵn sàng sự kiện khi còn gate bắt buộc chưa đạt.

## E. Ma trận truy vết và nghiệm thu chung

### E1. REQ → TIP → AC

| REQ | TIP chịu trách nhiệm chính | AC tổng |
|---|---|---|
| REQ-001 | 001, 004, 010 | AC-15 |
| REQ-002 | 004, 005 | AC-01 |
| REQ-003 | 002, 004, 005 | AC-02 |
| REQ-004 | 003, 004, 005 | AC-03 |
| REQ-005 | 003, 005, 008 | AC-05 |
| REQ-006 | 003, 005, 008 | AC-07 |
| REQ-007 | 003, 005, 008 | AC-08 |
| REQ-008 | 003, 005, 006 | AC-06 |
| REQ-009 | 003, 006, 008 | AC-09 |
| REQ-010 | 003, 006, 008 | AC-09 |
| REQ-011 | 006, 007, 010 | AC-11 |
| REQ-012 | 004, 007 | AC-12 |
| REQ-013 | 006, 007, 009 | AC-13 |
| REQ-014 | 004, 005, 007, 008 | AC-08 |
| REQ-015 | 002, 004, 007, 010 | AC-10, AC-15 |
| REQ-016 | 003, 006, 008 | AC-14 |
| REQ-017 | 003, 005 | AC-04 |
| REQ-018 | 001, 003, 009, 010 | AC-16, AC-17, AC-18 |

TIP-009 hợp nhất bằng chứng toàn bộ; TIP-010 hoàn tất điều kiện ngoài local. Mỗi AC có một dòng kết luận tổng, có thể có nhiều subcheck. Chỉ PASS toàn AC khi mọi phần bắt buộc đều đã đạt. Không tự chuyển AC của Contract sang N/A/DEFERRED để đạt tổng số.

### E2. Quy tắc ghi bằng chứng

`AC_MATRIX.md` gồm: AC, subcheck cần thiết, TIP, PASS/FAIL/NOT_RUN, môi trường, commit/mốc source, lệnh hoặc thao tác, ngày/thiết bị, đường dẫn bằng chứng và phần còn thiếu.

Phân biệt unit/mock, integration DB/Storage thật, browser với audio thật, device thật và production. Build thành công, ảnh chụp hoặc fixture không thay các tầng còn thiếu. Khi code thay đổi phần đã kiểm chứng, chạy lại kiểm tra bị ảnh hưởng trước khi giữ PASS.

Coverage yêu cầu = số REQ có đủ bằng chứng đạt / 18; công bố riêng AC pass/fail/not-run. Không dùng số dòng code, số test hoặc số file đã tạo làm mức hoàn tất sản phẩm.

### E3. Tiêu chí AC từ Blueprint đã duyệt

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

## F. Báo cáo, trạng thái cuối và lệnh bắt đầu

### F1. Completion Report cho mỗi TIP

Lưu `docs/reports/TIP-xxx.md`; giữ ngắn, dẫn tới bằng chứng thay vì dán toàn bộ log.

```text
COMPLETION REPORT — TIP-xxx
Status: DONE | PARTIAL | BLOCKED
Workspace / branch / commit hoặc mốc source:
Dependencies thực tế đã dùng:
Files changed: đường dẫn + mục đích
Acceptance riêng Txx-x: PASS | FAIL | NOT_RUN; lệnh/thao tác; bằng chứng
AC tổng được hỗ trợ: phần nào đã kiểm chứng, phần nào còn mở
Checks: lệnh thực + exit/result + môi trường
Deviations: thay đổi trong scope và lý do; xung đột nếu có
Blockers: thiếu gì, ảnh hưởng TIP nào, phần vẫn làm được
Next: TIP đủ điều kiện tiếp theo / bước sửa cụ thể
```

### F2. Báo cáo tổng để Long mang lại ChatGPT

Tạo `docs/reports/MASTER_COMPLETION_REPORT.md`:

1. Project/workspace, Blueprint/TIP version, source mốc cuối, stack thực tế.
2. Bảng 10 TIP và DONE/PARTIAL/BLOCKED; không khai đã chạy worker nếu thực hiện tuần tự.
3. Link local/preview/production thực có; phân biệt link thử và chính thức.
4. Luồng đã hoạt động với dữ liệu/audio thật; dữ liệu/audio nào là thử.
5. AC-01…18: PASS/FAIL/NOT_RUN và bằng chứng; coverage REQ theo mẫu E2.
6. Kết quả build/lint/typecheck, quyền/DB/E2E, thiết bị, tải, backup/rollback; không in secret/token.
7. Các quyết định triển khai đã tự xử lý và sai lệch còn cần Long.
8. Tệp tạm/cache đã dọn và những artefact được giữ để tái hiện; không báo dọn khi chưa làm.
9. Đầu vào còn cần: tên cấu hình/quyền, audio sự kiện, thiết bị/URL/ngân sách nếu thực sự thiếu; mỗi mục kèm phần bị chặn và cách bổ sung.
10. Bước tiếp theo cụ thể, tối thiểu để hoàn tất.

Đánh giá readiness theo ba dòng độc lập:

- **Mở nhận bài:** READY/BLOCKED, dựa dữ liệu, quyền, form, môi trường và URL/QR tương ứng đã kiểm chứng.
- **Nghe thử:** READY/BLOCKED, có audio thật dùng thử và luồng phát/đổi/tua/đăng đã kiểm chứng.
- **Sẵn sàng sự kiện:** READY/BLOCKED, chỉ READY khi nội dung BTC, thiết bị, tải, production/QR và các AC bắt buộc đã đủ. Ghi phạm vi quy mô đã thử, không suy ra đủ cho số khách chưa xác nhận.

Nếu đã triển khai hết mã nhưng còn kiểm tra/đầu vào bắt buộc, tổng trạng thái là PARTIAL với danh sách cụ thể. Trình tự phát hành là: đạt các kiểm tra trước phát hành trên staging → có quyền và môi trường đích xác định → deploy → kiểm tra production/QR → kết luận readiness cuối. Các subcheck cần production được giữ NOT_RUN trước deploy; không đòi chúng phải PASS rồi mới cho deploy. Khi Long đã cho phép hành động phát hành trong phiên, không tự tạo thêm một vòng duyệt cho cùng hành động.

### F3. Bắt đầu ngay

Đọc gói handoff, LIGHT SCAN workspace và thực hiện TIP-001. Hoàn tất rồi chuyển TIP-002, chốt shared contracts và điều phối DAG. Lưu checkpoint sau mỗi TIP, tự sửa lỗi trong scope, tiếp tục mọi nhánh không bị chặn. Kết thúc bằng báo cáo tổng và ứng dụng chạy được trong môi trường có quyền, cùng điều kiện phát hành còn thiếu nếu có.

## G. Tài liệu kỹ thuật để kiểm tra tại thời điểm triển khai

Các nguồn sau hỗ trợ lựa chọn kỹ thuật trong Blueprint. Antigravity đối chiếu phiên bản/SDK thực trước khi dùng lệnh; không lấy cú pháp cũ chỉ vì có trong ví dụ.

- [Next.js — Layouts and Pages](https://nextjs.org/docs/app/getting-started/layouts-and-pages)
- [Supabase — SSR client](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs)
- [Supabase — Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase — Storage access control](https://supabase.com/docs/guides/storage/security/access-control)
- [Supabase — Resumable uploads](https://supabase.com/docs/guides/storage/uploads/resumable-uploads)
- [Supabase — Smart CDN](https://supabase.com/docs/guides/storage/cdn/smart-cdn)
- [Supabase — Egress usage](https://supabase.com/docs/guides/platform/manage-your-usage/egress)
- [Vercel — Function limits](https://vercel.com/docs/functions/limitations)
- [MDN — Audio](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/audio)
- [MDN — Range requests](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Range_requests)
- [MDN — Media Session](https://developer.mozilla.org/en-US/docs/Web/API/Media_Session_API)
