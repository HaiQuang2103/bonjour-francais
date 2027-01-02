# Kết nối Bonjour Français với Supabase

Khi chưa có cấu hình, bạn có thể học ở chế độ khách và xem biểu mẫu tại [trang đăng nhập cục bộ](http://localhost:3000/#login). Mỗi trình duyệt và mỗi địa chỉ web có kho IndexedDB riêng. **Trước khi đổi địa chỉ web, mở bản cũ và xuất bản sao JSON trong Cài đặt.** Không gửi bản sao cho người khác vì có thể chứa thông tin cá nhân, bài viết và trò chuyện.

## 1. Tạo tài khoản quản trị

Mở [Supabase Dashboard](https://supabase.com/dashboard), đăng ký hoặc đăng nhập, xác minh email nếu được yêu cầu. Đây là tài khoản quản trị. Học viên sẽ đăng ký riêng trong ứng dụng.

## 2. Tạo dự án

Chọn tổ chức hoặc tạo tổ chức mới. Chọn New project, đặt tên Bonjour Français, chọn vùng gần người dùng, tạo mật khẩu database mạnh và lưu vào trình quản lý mật khẩu. Nếu muốn dùng miễn phí, chọn Free và kiểm tra hạn mức hiển thị trước khi tạo. Đợi dự án hoạt động. Với dự án đã có dữ liệu, sao lưu và thử trên môi trường riêng trước khi cập nhật.

## 3. Lấy Project URL

Mở Connect của dự án, sao chép Project URL có dạng `https://<project-ref>.supabase.co`. Dùng URL API của dự án, bỏ đường dẫn trang quản trị. Thay mọi phần trong dấu < > của tài liệu bằng thông tin thật.

## 4. Lấy khóa công khai

Mở Project Settings → API Keys. Sao chép **Publishable key**. Dự án cũ có thể dùng anon key qua biến dự phòng. Không dùng mật khẩu database, khóa secret hay service_role trong mã trình duyệt. Xem [phân loại khóa](https://supabase.com/docs/guides/api/api-keys).

## 5. Thiết lập môi trường

Trong PowerShell ở thư mục dự án, giữ nguyên tệp cấu hình đã có.

```powershell
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

Mở .env.local bằng trình soạn thảo và điền giá trị lấy ở bước 3 và 4 sau dấu bằng.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Để trống NEXT_PUBLIC_SUPABASE_ANON_KEY nếu đã dùng khóa publishable. Để trống AI_URL, AI_KEY, AI_MODEL nếu chưa dùng gia sư trực tuyến. Các biến NEXT_PUBLIC được đóng gói khi build. Dừng và chạy lại sau khi chỉnh. Không commit .env.local. Không chia sẻ token hay liên kết đặt lại mật khẩu.

## 6. Cài cơ sở dữ liệu

Vào SQL Editor → New query. Mở từng tệp bên dưới, chép toàn bộ nội dung, chọn Run và kiểm tra kết quả trước khi chạy tệp tiếp theo. Dùng quyền chủ dự án. Mỗi migration chỉ chạy một lần.

1. [001_init.sql](supabase/001_init.sql) dành cho cấu trúc lưu cũ. Bỏ qua nếu đã có learner_snapshots. Dự án mới có thể bắt đầu thẳng từ 002.
2. [002_accounts.sql](supabase/migrations/002_accounts.sql) tạo hồ sơ, tiến độ, nhật ký, quyền đọc, hàm ghi và bucket. Nếu đã có bảng trùng tên hoặc bucket không phù hợp, dừng để đối chiếu. Không xóa bảng cũ.
3. [003_catalog.sql](supabase/migrations/003_catalog.sql) nạp ngân hàng câu hỏi để máy chủ đối chiếu điểm. Khi thay đổi nội dung, chạy `npx tsx scripts/seed-auth.ts` và kiểm tra thay đổi SQL trước khi áp dụng lại.
4. [004_views.sql](supabase/migrations/004_views.sql) tạo 20 view chỉ đọc trên PostgreSQL 15 trở lên. Chúng sử dụng quyền của người truy vấn.

Bật Data API cho schema public của dự án. 002 giới hạn bản lưu cũ về chỉ đọc. Khi chưa có tiến độ mới, ứng dụng đọc bản cũ cùng chủ sở hữu và đưa qua quy trình lưu mới. Không chạy lại 001 sau 002.

## 7. Bật email

Trong Authentication → Sign In / Providers, cho phép đăng ký người dùng mới và bật Email. Đặt mật khẩu tối thiểu 8 ký tự ở phía Supabase. Kiểm tra giới hạn tần suất và cấu hình SMTP riêng cho người dùng bên ngoài nếu cần. Xem [đăng nhập bằng mật khẩu](https://supabase.com/docs/guides/auth/passwords) và [SMTP](https://supabase.com/docs/guides/auth/auth-smtp).

## 8. Xác nhận email và khôi phục

Bật Confirm Email và Secure Email Change. Giữ liên kết xác nhận mặc định của mẫu thư đăng ký và khôi phục. Dùng cùng trình duyệt, hồ sơ và địa chỉ đã yêu cầu gửi thư vì PKCE cần thông tin xác minh trên máy. Kiểm tra thư rác và dùng gửi lại khi cần. Sau khi đổi mật khẩu bằng liên kết, đăng nhập lại. Nếu bật yêu cầu xác thực lại bổ sung khi đổi mật khẩu, hãy đăng xuất và đăng nhập mới trước khi đổi.

## 9. Google OAuth

Trong [Google Cloud Console](https://console.cloud.google.com/), tạo hoặc chọn dự án, cấu hình màn hình đồng ý và thêm người thử nếu ứng dụng còn ở chế độ thử. Tạo OAuth Client loại Web application. Thêm origin của web và localhost vào Authorized JavaScript origins. Sao chép Callback URL hiển thị ở Supabase → Authentication → Providers → Google vào Authorized redirect URIs của Google, thường là `https://<project-ref>.supabase.co/auth/v1/callback`. Bật Google trong Supabase, dán Client ID và Client Secret vào trang cấu hình provider, lưu lại. Giữ Client Secret ngoài frontend. Xem [hướng dẫn Google của Supabase](https://supabase.com/docs/guides/auth/social-login/auth-google).

## 10. Địa chỉ chuyển hướng

Trong Authentication → URL Configuration, đặt Site URL là địa chỉ chạy ứng dụng thật. Khi chỉ thử trên máy, dùng http://localhost:3000. Thêm vào Redirect URLs cả hai địa chỉ dưới đây và lặp lại với tên miền HTTPS thật.

- `http://localhost:3000/`
- `http://localhost:3000/?recovery=1`

Dùng chính xác origin mở trên trình duyệt, kể cả cổng. Nếu dùng một tên miền ngắn chỉ để chuyển hướng, lấy địa chỉ cuối cùng trên thanh địa chỉ cho NEXT_PUBLIC_SITE_URL. Tránh wildcard rộng cho production. Xem [Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls).

## 11. Kiểm tra ảnh đại diện

002 tự tạo bucket riêng tư avatars. Trong Storage → Buckets kiểm tra Public tắt, tối đa 500000 byte, MIME cho phép image/jpeg, image/png và image/webp. Nếu tạo thủ công, đặt đúng các thông số trước khi chạy 002. Kiểm tra các policy khác trên storage.objects để tránh quyền rộng hơn. Ảnh nằm trong thư mục UUID của chủ sở hữu. Trình duyệt giải mã và cắt ảnh thành JPEG vuông. Không tải lên bản ghi âm micro. Xem [Storage access control](https://supabase.com/docs/guides/storage/security/access-control).

## 12. Kiểm tra dữ liệu

Tạo một tài khoản thử trong ứng dụng, xác nhận email, thiết lập hồ sơ, hoàn thành bài và chờ **Đã đồng bộ**. Lấy UUID từ Authentication → Users. Trong Table Editor, lọc profiles và user_progress theo user_id. Trong SQL Editor thay <UUID> bằng UUID tài khoản thử rồi chạy từng truy vấn.

```sql
select count(*) from public.bf_catalog;
select user_id, display_name, created_at from public.profiles where user_id = '<UUID>';
select version, updated_at, payload->>'current' as lesson, payload->'cursor' as position
from public.user_progress where user_id = '<UUID>';
select * from public.user_lesson_progress where user_id = '<UUID>';
select coalesce(sum(points),0) as xp from public.user_xp_history where user_id = '<UUID>';
select event_id,version,created_at from public.user_sync_events
where user_id = '<UUID>' order by version desc limit 10;
select tablename,rowsecurity from pg_tables where schemaname='public';
```

Bản nội dung này có 558 câu hỏi. Kiểm tra version tăng sau lần học mới, điểm bài và XP khớp. SQL Editor của chủ dự án có thể vượt RLS. Để kiểm chứng phân quyền, dùng hai tài khoản thử độc lập qua ứng dụng và Data API với phiên của từng tài khoản. Không dùng khóa quản trị để thử quyền học viên. Xem [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security).

## 13. Chạy trên máy

Dùng Node.js 24, npm và Chrome. Chạy trong thư mục có package.json. Chỉ chạy npm ci khi cần cài lại thư viện và đã dừng máy chủ.

```powershell
npm.cmd ci
npm.cmd run dev
```

Mở [localhost](http://localhost:3000). Để thử PWA, dừng dev bằng Ctrl+C và chạy bản production.

```powershell
npm.cmd run build
npm.cmd start
```

Trong cửa sổ thứ hai, khi chưa đặt khóa thật, chạy bộ hồi quy ở chế độ khách. Dùng một thư mục thử riêng nếu môi trường hiện tại đã kết nối Supabase.

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run auditContent
npm.cmd run e2e
npm.cmd install --prefix .tools/checkdb --ignore-scripts --no-audit --no-fund @electric-sql/pglite@0.6.4 fake-indexeddb@6.2.9
node supabase/tests/postgres.mjs
node supabase/tests/postgres.mjs --fresh
node --import tsx supabase/tests/offline.mjs
```

Các bài kiểm tra nhúng dùng schema nền tảng tối giản và IndexedDB thử nghiệm trong bộ nhớ. Chúng không đăng nhập, gửi thư hay ghi vào dự án thật.

## 14. Triển khai Vercel

Đưa mã đã kiểm tra lên nhánh cần phát hành, trừ .env.local. Trong Vercel chọn Add New → Project, nhập repository, chọn Next.js và thư mục gốc có package.json. Dùng lệnh build của dự án `npm run build`. Trong Settings → Environment Variables thêm ba biến ở bước 5 cho Production, dùng HTTPS thật cho SITE_URL. Tách môi trường thử nghiệm khỏi production. Thêm địa chỉ vào bước 9 và 10. Deploy lại sau khi đổi biến. Thử email, Google, khôi phục và đồng bộ trên hai trình duyệt. Bản tĩnh dùng `npm run build:web` và cần phát hành riêng. API gia sư chỉ chạy trên máy chủ Next.js.

## Cách lưu và xử lý xung đột

- Ứng dụng dùng supabase-js với PKCE ở trình duyệt để hỗ trợ cả Next.js và bản tĩnh. Không dùng cookie SSR. Máy chủ kiểm tra token của API gia sư khi bật Supabase. Quyền dữ liệu nằm ở PostgreSQL, phiên Auth và Storage.
- Bốn bảng chính giữ hồ sơ, tiến độ JSONB, biên nhận và XP. Các view đọc cùng một phiên bản. Chương, thành tích, lịch ôn, thống kê và nhiệm vụ được tính từ dữ liệu học. Tổng thời gian được tổng hợp theo ngày và kỹ năng. Email do Auth quản lý.
- IndexedDB giữ riêng khách và từng UUID. Các lần ghi liên tiếp được gộp thành bản chờ mới nhất kèm UUID. Khi đang gửi, giữ thêm bản bất biến để tra biên nhận nếu mất kết nối. Chỉ bỏ bản chờ khi xác nhận đúng phiên bản và đúng chủ sở hữu. Đồng bộ khi mở, khi trở lại tab, khi có mạng và kiểm tra định kỳ 45 giây khi tab hiển thị.
- Khi hai thiết bị cùng sửa, so sánh với bản chung gần nhất. Ghép lịch sử, giữ bản nháp khác nhau và bước học xa hơn. Nếu cùng sửa một thiết lập, ưu tiên giá trị đã lưu trên máy chủ. Ảnh, nội dung trò chuyện và bài viết có thể chứa thông tin riêng. Tệp xuất không chứa mật khẩu hay token.
- Lần đầu gặp hồ sơ khách, kiểm tra email người nhận trước khi hợp nhất. Bản khách giữ nguyên và bản sao hai hồ sơ được lưu tại máy. Có thể tải trong Cài đặt. Thiết bị ghi nhận chủ sở hữu đang chuyển để tránh chuyển nhầm sang tài khoản thứ hai. Hãy xuất JSON trước khi xóa dữ liệu trình duyệt.
- Điểm hiển thị khi offline là tạm tính. Máy chủ tính lại điểm theo đáp án và khóa thưởng duy nhất. Bản quá cũ thiếu bằng chứng làm bài có thể bị giảm điểm cloud. Giữ bản gốc để đối chiếu. Thời lượng và lượt ôn vẫn dựa vào sự kiện do máy khách báo, chưa đủ để chấm thi có giám sát.
- Muốn học khi mất mạng, mở bản production lúc có mạng để tải tài nguyên và đồng bộ hồ sơ trước. Đăng nhập mới, gửi thư, tải ảnh mới, gọi AI và một số dữ liệu tra cứu cần mạng. Dùng thiết bị riêng vì đăng xuất vẫn giữ bộ nhớ học theo UUID cho các lần gửi lại. Thiết bị đang offline chỉ nhận thông báo thu hồi phiên khi kết nối lại.
- Đặt lại hoặc xóa cần đăng nhập lại trong 5 phút, đồng bộ xong và nhập đúng cụm xác nhận. Dùng tài khoản thử riêng khi kiểm tra. Việc xóa trên máy chủ không thể thu hồi tệp đã xuất hay bộ nhớ ngoại tuyến trên máy khác.

## Danh sách kiểm tra với dự án thật

| Test | Thao tác và kết quả cần đối chiếu |
|---|---|
| 1 | Đăng ký email mới, xác nhận, kiểm tra đúng một profiles và hoàn thành thiết lập |
| 2 | Đăng nhập email, thử sai mật khẩu, kiểm tra lỗi tiếng Việt |
| 3 | Tải lại khi đang đăng nhập, kiểm tra tùy chọn ghi nhớ sau khi đóng trình duyệt |
| 4 | Hoàn thành bài, chờ xác nhận, đăng xuất và đăng nhập lại, đối chiếu XP |
| 5 | Dùng cùng tài khoản trên Chrome và điện thoại, kiểm tra câu đang học và bộ từ |
| 6 | Đổi A sang B trên cùng trình duyệt, kiểm tra cả dữ liệu học, ảnh, lịch sử và cài đặt |
| 7 | Ngắt mạng sau khi tải, học và tải lại, bật mạng, đối chiếu trên thiết bị khác |
| 8 | Thử lại cùng hoạt động, kiểm tra một phần thưởng duy nhất |
| 9 | Tạo học liệu khách, hợp nhất, đối chiếu bản sao, sau đó đăng nhập B |
| 10 | Yêu cầu đặt lại, mở liên kết, đổi mật khẩu, thử lại liên kết đã dùng |
| 11 | Dùng phiên B đọc và ghi UUID A, kiểm tra không đọc được dòng nào và ghi bị từ chối |
| 12 | Ngắt mạng một máy, sửa hai bài ở hai máy, kết nối lại, kiểm tra cả hai bài và XP |
| 13 | Chạy lại bộ hồi quy và thử học, nghe, đọc, viết, ôn thẻ và DELF trên bản phát hành |
