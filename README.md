# Bonjour Français

Ứng dụng tự học tiếng Pháp bằng tiếng Việt. Đọc [phạm vi nội dung](CONTENT_STATUS.md) và [phần còn thiếu](TODO.md) trước khi sử dụng cho lớp học hay ôn thi.

## Truy cập từ điện thoại hoặc máy tính khác

Mở [Bonjour Français trên web](https://hocphap.netlify.app/). [Trang cũ](https://bonjour-francais-2103.h-i-quang-3138.chatgpt.site/) vẫn dùng được để xuất dữ liệu khách. Bản này chạy độc lập với máy cá nhân. Dùng trình duyệt thông thường để lưu bài học. Có thể thêm trang vào màn hình chính từ menu trình duyệt nếu thiết bị hỗ trợ.

Ở chế độ khách, mỗi trình duyệt và địa chỉ web giữ một hồ sơ riêng. Để chuyển tiến độ, mở **Cài đặt → Xuất bản sao** trên bản cũ. Chuyển tệp riêng cho chính bạn và chọn **Cài đặt → Nhập bản sao JSON** ở bản mới. Sao lưu dữ liệu đích trước khi xác nhận thay thế. Chỉ gửi đường dẫn hoặc mã QR cho người khác, không gửi tệp hồ sơ.

Bản web tĩnh trên Netlify kết nối Supabase và tải Lefff khi tra động từ lần đầu. API gia sư chỉ chạy trên bản Next.js. Dựng bản Netlify bằng `npm.cmd run build:web -- --netlify`, sau đó tải riêng thư mục `.tools/netlify-ready/hocphap` lên dự án hocphap. Không dùng lại thư mục chuyển hướng hocphap-link. Kiểm tra bằng `node scripts/check-google.mjs` và đăng nhập thật để xác nhận URL trả về.

## Mở trên Windows

Trong thư mục này, nhấp đúp **Bonjour.cmd**, giữ cửa sổ mở rồi truy cập [http://localhost:3000](http://localhost:3000) trên Chrome hoặc Edge. Nếu máy chủ đã chạy thì chỉ cần mở địa chỉ đó. Dùng đúng địa chỉ, trình duyệt và hồ sơ trình duyệt để truy cập lại IndexedDB. Đổi sang 127.0.0.1 sẽ mở một vùng dữ liệu khác. Đừng dùng cửa sổ riêng tư nếu muốn giữ tiến độ.

Chọn **Cài đặt** để thay tên Quang, mục tiêu mặc định 45 phút, trình độ A0 và giọng đọc. Chọn **Tiếp tục học**. Mỗi bài có 5 câu tính điểm. Bước 9 hiển thị điểm. Nhấn **Hoàn thành bài học** để ghi điểm tốt nhất và thưởng XP lần đầu đạt mốc. Câu mở để tự luyện, không tính điểm. Dùng **Từ vựng** để lật và đánh giá thẻ. Sau lựa chọn Quên, thẻ đến hạn sau 10 phút. Chuỗi đúng bắt đầu với khoảng cách 1 rồi 6 ngày. Mở **Ôn tập** để làm lại câu sai.

Trong **Lộ trình học**, chọn cấp và **Bản đồ** để xem từng chương năm bài. Mở **Ôn tập** để ghép cặp hoặc luyện từng dạng câu. Ở **Luyện đọc**, chọn một từ để nghe và xem nghĩa của cả cụm. Nhấn **Lưu cụm từ**, sau đó mở **Từ vựng → Cá nhân** và chọn chủ đề **Từ bài đọc**. Ở **Luyện viết**, hãy soạn nháp, kiểm tra số từ và tự đối chiếu bài mẫu. Ở **Luyện nghe** và **Luyện nói**, luyện từng câu và đổi vai trong hội thoại. Radar trong **Thống kê** thể hiện thời gian luyện bốn kỹ năng. Khi cập nhật từ 0.1, một bài đạt ở A0 tương ứng 4% của 25 bài thay vì 5% của 20 bài. Số bài đã đạt và XP vẫn được giữ.

Máy chủ chạy nền trong phiên tạo dự án có thể được dừng bằng cách xác nhận đúng tiến trình Node của dự án nghe cổng 3000 trong Task Manager rồi kết thúc tiến trình đó. Lần sau khi mở qua Bonjour.cmd, dùng Ctrl+C để dừng. Nếu có lỗi EADDRINUSE, kiểm tra máy chủ đang chạy trước khi mở thêm một bản.

## Cài lại và phát triển

Máy hiện có Node 24 và bản npm trong .tools (chỉ ở thư mục làm việc, không đưa vào Git). Trên máy khác cài Node.js 22.13+ hoặc 24 kèm npm. Cần Internet cho lần cài gói. Từ thư mục dự án chạy trong PowerShell:

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run start
```

Khi sửa mã, dừng bản production trước khi chạy `npm.cmd run dev`. Khi chuyển lại, dựng lại bằng `npm.cmd run build`. Nên dùng cổng riêng khi phát triển để tránh bộ nhớ đệm của phiên bản production. Nếu không có npm trong PATH trên máy hiện tại, thay `npm.cmd` bằng `node .tools/package/bin/npm-cli.js --cache .tools/cache`. Bonjour.cmd tự tìm Node của Codex nếu không tìm thấy trong PATH. File này khởi chạy bản đã build, không tự phát hiện thay đổi mã nguồn.

## Tệp chính

- `src/app` gồm layout Next.js, trang ứng dụng React, CSS responsive và API máy chủ. Chuyển trang dùng hash để quay lại được bằng nút Back và có thể tải lại ngoại tuyến.
- `src/model.ts` gồm IndexedDB, lịch SM-2 điều chỉnh, trạng thái, thưởng điểm, xử lý Unicode và sổ lỗi. Một hồ sơ trên một nguồn trình duyệt, không hỗ trợ nhiều người dùng chung một profile trình duyệt.
- `src/learn.tsx`, `exercise.tsx`, `deck.tsx`, `practice.tsx`, `delf.tsx` chứa các hoạt động. `home.tsx` và `more.tsx` chứa dashboard, kiểm tra, cài đặt và thống kê. `insights.tsx` vẽ biểu đồ và lịch học. `corrections.tsx` đánh dấu lỗi trong bài viết. `sync.tsx` xử lý sao lưu và đồng bộ.
- `content` chứa học liệu, xem cách thêm ở [CONTENT_STATUS.md](CONTENT_STATUS.md). `public` có minh họa, PWA, service worker. `tests` và `scripts` chứa kiểm thử và kiểm tra dữ liệu.
- Dùng CSS riêng và Lucide, biểu đồ CSS. Phông Be Vietnam Pro đóng gói qua Fontsource. Dữ liệu động từ Lefff qua french-verbs-lefff, thuật toán french-verbs của Ludan Stoecklé. Xem LICENSE trong hai gói và giấy phép tài nguyên ngôn ngữ trong french-verbs-lefff/dist/LICENSE. Hai gói động từ đã ngừng bảo trì, cần rà soát khi nâng cấp.

## Dữ liệu, thiết bị và quyền riêng tư

**Cài đặt → Xuất bản sao** ghi JSON gồm cả bài viết, hội thoại AI và hồ sơ. Giữ tệp riêng tư. Nhập bản sao sẽ thay dữ liệu hiện tại sau xác nhận. CSV chỉ dành cho thẻ, dùng UTF-8 với các cột fr,vi,topic,level. Không xóa dữ liệu trang web trước khi sao lưu. Tránh mở nhiều tab cùng chỉnh một hồ sơ. Mỗi lần lưu, ứng dụng đối chiếu phiên bản trong IndexedDB. Khi gặp xung đột, tải bản riêng nếu muốn giữ nội dung vừa sửa trước khi mở lại bản đã lưu. Trình duyệt cố ghi tạm vào sessionStorage của tab để khôi phục sau khi tải lại đột ngột. Đóng hẳn tab có thể làm mất phần chưa kịp ghi. Bản 0.2 cũng đọc bản tạm localStorage của 0.1 khi nâng cấp.

PWA hoạt động ở production. Chờ trang tải xong lần đầu, chọn cài đặt từ menu trình duyệt nếu có. Service worker lưu giao diện và học liệu. Chia động từ, đồng bộ và AI cần máy chủ. Giọng fr-FR có thể cần cài trên hệ điều hành và có thể phụ thuộc Internet. Micro cần cấp quyền. Âm thanh chỉ nghe lại trong trang đang mở. Nhận diện có thể dùng dịch vụ bên ngoài của trình duyệt. Lời nhắc chỉ chạy khi ứng dụng đang mở. Đồng hồ học chỉ tính ở màn hoạt động, dừng khi ẩn trang hoặc sau khoảng 2 phút không thao tác.

Máy chủ mở bằng Bonjour.cmd chỉ lắng nghe trên máy này. Trên điện thoại hay iPad, dùng đường dẫn HTTPS ở đầu tài liệu. Không công khai máy chủ cá nhân. Cần bổ sung xác thực và hạn mức theo người dùng trước khi mở API gia sư cho nhiều người.

## Tích hợp tùy chọn

Sao chép `.env.example` thành `.env.local` nếu chưa có, điền cấu hình rồi build và khởi động lại.

- AI_URL là URL đầy đủ của endpoint tương thích Chat Completions. AI_KEY và AI_MODEL chỉ được dùng ở máy chủ. API nhận 10 lượt gần nhất, mức học và tối đa 4 chủ đề từng làm sai. Không đặt khóa AI vào biến NEXT_PUBLIC. Khi yêu cầu chữa bài, nội dung nháp và đề bài được gửi cho dịch vụ đã chọn. Đối chiếu lại gợi ý trước khi sửa. Chi phí phụ thuộc nhà cung cấp. API giới hạn 12 lượt mỗi phút trên tiến trình cục bộ. Chỉ đặt AI_ALLOWED_ORIGIN nếu dùng một địa chỉ riêng đã kiểm soát.
- Xem [cấu hình tài khoản và đồng bộ Supabase](SUPABASE_SETUP.md). Khi có cấu hình, ứng dụng tách dữ liệu theo tài khoản và tự gửi thay đổi. Trong Cài đặt có thể tải bản đã xác nhận và bản sao trước hợp nhất. Khi chưa kết nối, dùng chế độ khách hoặc mở [biểu mẫu tài khoản](http://localhost:3000/#login).

## Kiểm tra

```powershell
npm.cmd run auditContent
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run test
npm.cmd run build
npm.cmd run start
```

Giữ máy chủ chạy, mở terminal thứ hai trong thư mục và chạy `npm.cmd run e2e`. Cấu hình Playwright dùng Google Chrome đã cài và cổng 3000. Kiểm thử dùng hồ sơ trình duyệt tách biệt. Không dùng dữ liệu cá nhân. Vitest kiểm tra thuật toán và Playwright kiểm tra hành vi trên Chrome.

