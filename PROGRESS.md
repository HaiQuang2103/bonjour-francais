# Bonjour Français 0.2

## Bản web đa thiết bị

- Đã phát hành [bản web công khai](https://bonjour-francais-2103.h-i-quang-3138.chatgpt.site) trên Sites, phiên bản 1. Mã QR nằm ở Bonjour-QR.png. Giữ kho GitHub riêng tư và máy chủ cục bộ chỉ lắng nghe trên máy cá nhân.
- Xác minh trên trang công khai với hai hồ sơ Chrome chưa đăng nhập ở 375 và 1366 px. Cả hai trả HTTP 200, hiển thị đúng chiều rộng, lưu tên sau khi tải lại, không chia sẻ hồ sơ. Đã thử tra động từ và chọn cụm từ trong bài đọc. Chưa thử trên điện thoại vật lý.
- Bản web thử cục bộ đạt 17/17 kiểm thử giao diện. Bỏ qua hai kiểm thử chỉ gọi trực tiếp API động từ của máy chủ Next.js vì bản web tra động từ bằng Lefff trong trình duyệt. Vitest đạt 14/14. Các bước chuyển dữ liệu riêng giữa các thiết bị có trong README.md.

Ứng dụng chạy tại [localhost cổng 3000](http://localhost:3000). Xem [hướng dẫn mở lại](README.md), [kiểm kê học liệu](CONTENT_STATUS.md) và [các việc chưa hoàn tất](TODO.md).

## Phần đã triển khai tiếp từ 0.1

- Giữ 15 mục điều hướng. Thêm bản đồ chương và ôn tích lũy, 5 bài mới ở mỗi cấp A0, A1, A2, B1. Tổng 70 bài, 280 thẻ có ví dụ song ngữ, 558 câu trong ngân hàng chính và 6 câu riêng cho đề nghe. Không cộng bản sao của các câu dùng lại.
- Bổ sung ghép bốn cặp, dịch có phương án thay thế và tự đối chiếu, tìm và sửa lỗi, nghe điền từ, hoàn thành hội thoại, điền mạo từ, giới từ và chia động từ. Các lượt tự đánh giá được tách khỏi tỷ lệ chấm tự động.
- Có 28 bài đọc kèm dịch, câu hỏi, giải thích, tóm tắt và 392 cụm tra cứu được trong ngữ cảnh. Có thể nghe và lưu cụm trong bộ cá nhân. Có 70 đề viết kèm bài mẫu theo số từ của cấp, danh sách tự kiểm, 70 hội thoại có đổi vai, luyện nhắc lại từng câu.
- Thêm 9 bảng so sánh, mở rộng tra động từ phản thân, giống chủ ngữ và lựa chọn trợ động từ. Sửa một số kết quả chia sai. Không bảo đảm mọi trường hợp ngoại lệ trong tiếng Pháp.
- Thêm lịch theo tháng, biểu đồ thời gian theo kỹ năng, mục tiêu tuần, chuỗi dài nhất. Đề DELF rút gọn có thời gian chuẩn bị, lưu lượt nghe, giữ nguyên bài đọc khi cập nhật. Gia sư hỗ trợ đánh dấu đoạn sai xác định được duy nhất và hiển thị văn bản khi thiếu cấu trúc.
- Tách CSS hoạt động để sửa lỗi mất bố cục bản đồ và ghép cặp trong bản dựng. Kiểm thử trình duyệt đã bổ sung kiểm tra cách dàn trang.

## Tương thích và bảo toàn dữ liệu

Giữ IndexedDB bonjour-francais phiên bản 1, kho profiles, khóa local. Không xóa hay khởi tạo lại dữ liệu cũ. Thêm mã phiên bản tùy chọn để ngăn tab cũ ghi đè. Có bản tạm khi tải lại và lựa chọn xuất bản riêng khi xung đột. Giữ mã 50 bài, 200 khóa thẻ, 308 câu trong ngân hàng cũ và tham chiếu bài đọc của đề rút gọn. Tiến độ tính theo tổng bài mới, ví dụ 1 bài A0 đã đạt hiển thị 4% thay cho 5%.

## Xác minh 0.2

- Bản production trả HTTP 200 tại http://localhost:3000. Node 24 và npm CLI trong .tools. Lint, typecheck, auditContent và build thành công. Vitest đạt 14/14, Playwright đạt 19/19 trên Chrome, gồm lưu cụm từ ở chiều rộng 375 px, tải lại và lật thẻ cá nhân. Đối chiếu ID, đáp án, lựa chọn, độ dài bài mẫu, ví dụ, vị trí và độ phủ cụm từ.
- Kiểm thử Chrome dùng hồ sơ độc lập, bao gồm mô phỏng nâng cấp hồ sơ 0.1 có bài dở, XP, bản nháp và lịch thẻ, sửa đồng thời hai tab, tải lại, ngoại tuyến, các màn hình và bài tập. Không dùng hồ sơ học tập thật của chủ máy.
- Gia sư được kiểm tra bằng phản hồi mô phỏng. Chưa kiểm tra tài khoản Supabase, nhà cung cấp AI, micro hay giọng nói thật. Chưa kiểm duyệt chuyên môn toàn bộ học liệu. Các việc tiếp theo được ghi theo phạm vi trong TODO.md.

## Nhật ký bản 0.1

Bản 0.1 đã được thử chạy bằng Bonjour.cmd và khởi chạy ở nền. Xem [README](README.md) để khởi động lại, [kho học liệu](CONTENT_STATUS.md) để thêm bài, [TODO](TODO.md) để tiếp tục.

| Giai đoạn | Đã thực hiện | Phạm vi |
| --- | --- | --- |
| 1 | Next.js, React, TypeScript, CSS, Lucide, font cục bộ, tranh mèo, 15 mục, giao diện nhỏ, sáng tối, IndexedDB | Hồ sơ đơn, giao diện Việt |
| 2 | Lộ trình, bài 10 bước, 20 bài A0, thẻ, CSV, đánh dấu, chấm Unicode, bàn phím dấu, báo lỗi cục bộ | Ngưỡng 80%, học lại, tiếp tục sau tải lại |
| 3 | 10 bài A1, SM-2 điều chỉnh, lỗi sai, mục tiêu, XP, chuỗi ngày và huy hiệu | Cá nhân hóa theo cấp, bài dở, thẻ đến hạn và lỗi |
| 4 | 10 bài A2, 10 bài B1, bốn kỹ năng, chia động từ Lefff, thống kê | Một phần chương trình, còn cần thêm bài và hiệu đính |
| 5 | API gia sư, kiểm tra đầu vào, chương và cấp, ba lượt DELF rút gọn, PWA, migration Supabase, chọn bản lưu | Đã kiểm tra luồng cục bộ, chưa kiểm thử AI và Supabase thật |
| 6 | Lint, TS, Vitest, Playwright, audit và build | Chưa nghiệm thu trên nhiều thiết bị thật hoặc dịch vụ từ xa |

### Xác minh bản 0.1

- npm run lint, npm run typecheck, npm run build, npm run auditContent đều thành công với Node 24.24.0. Dùng npm CLI cục bộ 11.6.2 vì shell ban đầu thiếu lệnh npm.
- npm run test đạt 6/6. Chuẩn hóa, dung sai dấu, SM-2, mốc 80/100, thưởng ngày, lỗi sai, số đếm.
- npm run e2e đạt 9/9 với Google Chrome. Kiểm tra 15 màn, console và tràn ngang ở 1440 và 390 px. Có thêm thử ở 375 và 820 px. Đã thử đổi tên, sáng tối và tải lại, làm bài đầu, 4/5 câu, 20 XP và tiến độ 5% A0, sửa lỗi, ôn thẻ, tra cứu, kiểm tra đầu vào, DELF B1 rút gọn, nhập và xuất dữ liệu, bài nghe đọc viết, tải lại khi offline, thông báo thiếu giọng và micro.
- Đã sửa trường hợp tải lại quá nhanh khi đổi chế độ sáng tối bằng bản lưu tạm trong lúc IndexedDB chưa ghi xong. Thử lại thành công.
- Không có lỗi console nghiêm trọng trong kịch bản điều hướng đã chạy. Không suy ra mọi nút, mọi câu hỏi hoặc mọi trình duyệt đều đã được thử. Không thu giọng thật của người dùng.


## Tài khoản và đồng bộ Supabase · bản cục bộ

- Đã thêm đăng ký, đăng nhập, khôi phục, Google, thiết lập hồ sơ, quản lý dữ liệu và ảnh. Khách tiếp tục dùng kho cũ. Đọc [hướng dẫn cấu hình và kiểm thử](SUPABASE_SETUP.md).
- IndexedDB tách theo UUID, bản chờ và biên nhận, sao lưu trước hợp nhất. SQL 002–004 có RLS, phiên đang hoạt động, tính XP, 558 câu đối chiếu và 20 view.
- Đã chạy lint, typecheck, 18 kiểm thử Vitest, 21 kiểm thử Chrome ở bản Next production, auditContent, build và build:web. PostgreSQL nhúng kiểm tra quyền, ảnh theo đường dẫn, XP, phiên bản, đặt lại và xóa. IndexedDB thử nghiệm kiểm tra cách ly hồ sơ và xác nhận đến trễ.
- Chưa có cấu hình dự án Supabase thật. Chưa xác nhận đăng nhập, email, OAuth, Storage thật hay đồng bộ hai thiết bị. Chưa cập nhật website công khai.

## Phát hành tài khoản trên web · 02/01/2027 (giờ Việt Nam)

- Sites đã phát hành bản công khai 492b0fa. Đường dẫn https://hocphap.netlify.app chuyển tới https://bonjour-francais-2103.h-i-quang-3138.chatgpt.site. Khi dựng lại cho Sites, đặt NEXT_PUBLIC_SITE_URL bằng địa chỉ đích HTTPS trước khi chạy npm run build:web.
- Chrome ở chiều rộng 390 và 1440 px qua đường dẫn ngắn đều trả HTTP 200, tải cấu hình email Auth thật, mở đăng ký và vào chế độ khách. Người dùng đã thấy trạng thái đồng bộ trên localhost.
- Chưa thử đăng nhập tài khoản thật qua web công khai hoặc đồng bộ giữa hai thiết bị. Cần đối chiếu URL xác nhận email và khôi phục trong Supabase. Google chưa bật.

## Sửa thông báo đăng ký · 02/01/2027

- Auth Logs cho thấy POST /signup trả 429 email rate limit exceeded. Bản công khai 919050a phân biệt giới hạn email với giới hạn đăng nhập và chỉ hiện Google khi Auth settings bật provider. Typecheck, lint, 19 kiểm thử và build:web đạt.
- Còn cần thiết lập SMTP riêng, Google OAuth, xác minh URL chuyển hướng và thử gửi thư thật. Không tắt xác nhận email.

## Netlify trực tiếp · 02/01/2027

- Đã triển khai bản tĩnh 6b38bc31b35d5b596877adf5 lên hocphap.netlify.app, thay chuyển hướng 302. Giữ trang Sites để lấy lại dữ liệu khách theo tên miền.
- HTTP 200, 34 tài nguyên khớp, HTML có phần Netlify bổ sung. Trình duyệt mở được đăng nhập, trang chủ và lộ trình tại /#1. Xác nhận yêu cầu OAuth đi tới Google đúng callback. Đã xác nhận cả hai URL Netlify được lưu trong Supabase. Nút đăng nhập trên Netlify mở đúng trang Google Accounts. Chưa kiểm tra bước quay về bằng tài khoản thật.
