# Kho học liệu 0.2

**Cần kiểm duyệt chuyên môn.** Học liệu tự biên soạn trong dự án. Kiểm tra tự động mới xác minh cấu trúc và một số quy tắc, chưa có giáo viên độc lập xác nhận. A0 là bước làm quen trước A1.

| Cấp | Bài học | Thẻ có ví dụ và dịch | Câu trong ngân hàng | Bài đọc | Bài nghe chính | Mẫu viết |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A0 | 25 | 100 | 192 | 7 | 25 | 25 |
| A1 | 15 | 60 | 122 | 7 | 15 | 15 |
| A2 | 15 | 60 | 122 | 7 | 15 | 15 |
| B1 | 15 | 60 | 122 | 7 | 15 | 15 |
| Tổng | 70 | 280 | 558 | 28 | 70 | 70 |

## Cách đếm

- Tăng 20 bài, 80 thẻ, 20 bài đọc, 240 câu và 62 mẫu viết so với 0.1. Có 20 hội thoại bốn lượt và 50 hội thoại hai lượt làm nguồn cho 70 bài nghe tổng hợp. Mỗi bài có một đề viết, một nhiệm vụ nói và chế độ đổi vai. Không đếm thêm một nhiệm vụ cho mỗi lượt nói.
- 350 câu thuộc bài học, gồm 140 câu chọn đáp án và điền biên soạn, 210 câu ghép nghĩa, sắp xếp và chính tả lấy từ thẻ hay hội thoại. Ngoài ra có 70 câu nghe hiểu, 28 câu đọc hiểu, 70 lượt ghép bốn cặp dựa trên thẻ, 40 câu bổ sung trong drills.ts. Tổng là 558. Cộng 6 câu nghe riêng trong DELF thành **564 câu có đáp án**. Trong đó 8 bài dịch hỗ trợ tự đối chiếu khi khác mẫu, không kết luận sai một cách diễn đạt chỉ vì thiếu trong danh sách. Các lần tự đánh giá không tính vào tỷ lệ đúng tự động.
- Không đếm lại câu xuất hiện trong các bài kiểm tra, 6 bài đọc dùng lại trong DELF, các ô tự đánh giá, số đếm và chữ cái. DELF có thêm 5 nhiệm vụ viết và 9 phần nói. Nội dung thu gọn, chưa thể quy đổi sang thang điểm thi chính thức.
- Có 70 phần kiến thức gắn với bài và 9 bảng so sánh. Không coi 79 phần này là 79 chuyên đề ngữ pháp độc lập. IPA hiện có trên 5 thẻ, kèm danh sách âm và ví dụ ở Phát âm.
- `content/glossary.ts` có 392 cụm theo ngữ cảnh, bao phủ 28 bài đọc. Đếm theo vị trí trong bài, không cộng vào tổng thẻ. Có thể nghe cụm, lưu vào bộ cá nhân và ôn lại. Khi thêm hoặc sửa một bài đọc, cập nhật các cặp `cụm tiếng Pháp=nghĩa tiếng Việt` theo đúng thứ tự, phân tách bằng `|`. Việc đối chiếu tự động bỏ dấu câu nhưng giữ dấu tiếng Pháp.
- Bài viết mẫu được kiểm số từ theo khoảng A0 10–30, A1 40–60, A2 60–100, B1 160–200. Đơn vị chỉ gồm dấu câu rời không tính là từ.

## Thêm bài

Giữ nguyên mọi ID đã công bố, nhất là các mục trong `content/legacy-ids.json`. Không thay mặt trước thẻ nếu chưa chuyển lịch ôn. Mỗi cấp chia thành chương 5 bài theo thứ tự. Có thể thêm một khối vào cuối chuỗi `blocks` trong `content/expansion.ts`, cách các khối bằng một dòng trống. Nên viết một khối đủ năm dòng, xem bài repet. Với bài mẫu dài có thể dùng `content/samples-b1.ts` theo cùng ID.

```text
cấp~id~tên Việt~tên Pháp~mục tiêu~lý thuyết~công thức~lỗi hay gặp~4 thẻ~lượt thoại~câu hỏi~4 đáp án~giải thích~câu điền~đáp án~giải thích~nhiệm vụ nói
loại ví dụ=dịch~loại ví dụ=dịch~loại ví dụ=dịch~loại ví dụ=dịch
đề viết~câu nghe~4 đáp án~giải thích
bài đọc~dịch~câu hỏi~4 đáp án~giải thích
bài viết mẫu
```

Các cặp từ và lượt thoại dùng dấu = giữa Pháp và Việt, dấu chấm phẩy giữa các cặp. Bốn lựa chọn phân tách bằng /, đáp án đúng viết đầu tiên rồi giao diện xáo trộn. Dùng | cho nhiều đáp án nhập được chấp nhận. Xem mã loại từ và ngoại lệ số nhiều ở `examples.ts`. Mẫu viết gốc và bổ sung nằm trong `practice.ts`, `samples.ts`, `samples-b1.ts`. Các tệp a0.ts, upper.ts, reading.ts vẫn chứa bài gốc. Thêm bài luyện riêng vào `drills.ts`, bảng đối chiếu vào `comparisons.ts`. Giữ nhất quán với `src/learn.tsx` nếu đặt tên chương mới.

Chạy `npm run auditContent`, kiểm đối chiếu ngữ cảnh, nghĩa, phát âm và đáp án, rồi chạy lại các lệnh kiểm thử trong README. Chỉnh số bài kỳ vọng trong kiểm thử bản đồ nếu thay chương. Không sửa danh sách ID của bản phát hành cũ.

## Nguồn tham chiếu DELF tout public

Tham chiếu hướng dẫn của France Éducation international cho thời lượng và phần thi. Xem [A1](https://france-education-international.fr/document/manuel-candidat-delf-a1#page=14), [A2](https://www.france-education-international.fr/en/document/manuel-candidat-delf-a2#page=15), [B1](https://www.france-education-international.fr/document/manuel-candidat-delf-b1#page=7). Trong chế độ có giờ, giới hạn hai lượt phát mỗi đoạn, chuẩn bị nói 10 phút cho phần 2–3 ở A1/A2 và phần 3 ở B1. Thời lượng chính thức được dùng làm đồng hồ luyện cho đề ngắn, không phải mô phỏng đầy đủ.

