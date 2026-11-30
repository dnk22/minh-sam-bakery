# QA & release checklist — Minh Sâm Bakery V1.0

Căn cứ: main `67324a5ff60b15568bde79e02f54a3a02bdb5233`. Các checklist dưới đây là tiêu chí bàn giao, không phải kết quả kiểm thử thực tế.

| ID | Phát hiện Phase 6 | Hành động | Trạng thái ban đầu |
|---|---|---|---|
| QA-01 | README nhắc route báo giá placeholder | Bỏ phần báo giá, giữ cảnh báo quyền tài nguyên. Không xóa route trong PR docs. | OPEN |
| QA-02 | docs/README.md còn ghi 3 guide Chưa soạn | Cập nhật link đến file thật và trạng thái bản thảo/phát hành đúng thực tế | OPEN |
| QA-03 | Index nói Markdown là nguồn chính cho mọi tài liệu | Markdown kỹ thuật; DOCX người dùng; PDF bản đọc | OPEN |
| QA-04 | CMS Guide diễn đạt khoảng ngày tối đa 30 ngày chưa chính xác | Sửa hai chỗ thành chênh lệch giữa Từ ngày và Đến ngày không vượt 30 ngày, theo `src/cms/features/orders/lib/order-format.ts` | OPEN |
| QA-05 | pnpm package.json 12.23.0, CI 11.18.0, no-frozen-lockfile | Giữ cảnh báo đã có, ticket/PR kỹ thuật riêng | KNOWN TECHNICAL DEBT |
| QA-06 | Thiếu screenshot thực tế | Chèn và kiểm tra đủ 56 CMS + 41 Landing + 39 E2E | PENDING |

## Kiểm thử tích hợp chưa thực hiện

| ID | Điều cần kiểm tra | Ưu tiên | Trạng thái |
|---|---|---|---|
| INT-01 | Checkout timeout rồi bắt đầu session mới, kiểm tra trùng đơn | Cao | NOT RUN |
| INT-02 | Chứng từ URL tuyệt đối: contract tạo đơn chấp nhận nhưng CMS chỉ tự tải `/uploads/` | Cao | NOT RUN |
| INT-03 | Đã chuyển khoản nhưng tạo đơn thất bại hoặc không xác minh được | Cao | NOT RUN |
| INT-04 | Backend thực thi phân quyền resource/action | Cao | NOT RUN |
| INT-05 | Giá thay đổi giữa lúc thêm giỏ và tạo đơn | Cao | NOT RUN |
| INT-06 | Hai nhân viên cùng chuyển trạng thái một đơn | Cao | NOT RUN |
| INT-07 | Backend tạo thông báo đơn mới đầy đủ | Trung bình | NOT RUN |
| INT-08 | Dashboard đồng bộ sau khi hoàn thành đơn | Trung bình | NOT RUN |
| INT-09 | Landing đồng bộ cache sau CMS mutation | Trung bình | NOT RUN |
| INT-10 | Độ bền storage ảnh Backend | Trung bình | NOT RUN |

Không dùng production để tái hiện. Nếu chưa có môi trường test, giữ NOT RUN và ghi giới hạn trong tài liệu/PR. Không nhầm kiểm thử UI mock với tích hợp Backend. Những vấn đề này cần ticket riêng nếu xác minh có lỗi; không tự sửa trong PR docs. Chủ cửa hàng cần xác nhận SOP nội bộ trước khi áp dụng.

## Release gates

- [ ] Base main mới nhất; review diff so với commit audit và kiểm tra AGENTS.md.
- [ ] Đối chiếu SHA-256 bản DOCX đầu vào với MANIFEST.json.
- [ ] QA-01–04 xử lý; QA-05 có ghi chú; QA-06 hoàn thành đủ 136 mã.
- [ ] Manifest mỗi ID có status, đường dẫn, evidence; không còn BLOCKED/PENDING.
- [ ] Không lộ PII, secrets, credentials; không có mutation production.
- [ ] Nội dung kỹ thuật/SOP đã phân biệt source, mock và kiểm chứng thực tế.
- [ ] Cỡ chữ ≥12 pt, giãn dòng 1.5, khổ A4, font và palette đồng bộ.
- [ ] Cập nhật TOC, bookmark/hyperlink, số trang, caption và phụ lục hình.
- [ ] Render và review toàn bộ trang của 3 DOCX, không clipping/overflow.
- [ ] Xuất 3 PDF đúng nội dung DOCX, kiểm tra số trang/tiếng Việt/hyperlink.
- [ ] docs/README.md và README cập nhật; mọi relative link tồn tại.
- [ ] PR chỉ thay đổi tài liệu/tài sản ảnh và báo cáo release; không đổi app/CI.
- [ ] Ghi lệnh kiểm tra, kết quả và giới hạn; kiểm tra CI nếu chạy.
- [ ] Mở PR, không tự merge; báo cáo blocker nếu chưa đủ gate.
