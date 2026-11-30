# Release notes — documentation V1.0 draft

Ngày chuẩn bị: 30/11/2026 (Asia/Ho_Chi_Minh)

Base: `67324a5ff60b15568bde79e02f54a3a02bdb5233`

Audit source: `67324a5ff60b15568bde79e02f54a3a02bdb5233`

## Nội dung đã chuẩn bị

- Sao chép ba DOCX từ gói handover sau khi SHA-256 khớp `MANIFEST.json`.
- QA-01: bỏ nhắc module báo giá khỏi README, giữ cảnh báo RBAC độc lập.
- QA-02 và QA-03: cập nhật documentation index với đường dẫn có thật và phân biệt nguồn Markdown/DOCX/PDF.
- QA-04: chuẩn hóa hai câu trong CMS Guide: chênh lệch giữa Từ ngày và Đến ngày không vượt quá 30 ngày.
- Ghi manifest 136 screenshot ở trạng thái BLOCKED với bằng chứng giới hạn môi trường.

## Chưa phát hành

- Chưa chụp/chèn 56 ảnh CMS, 41 ảnh Landing và 39 ảnh E2E.
- Chưa chuyển phụ lục F thành chỉ mục hình cuối cùng, chưa cập nhật TOC sau chèn ảnh.
- Chưa render/review toàn bộ trang và chưa xuất ba PDF.
- INT-01 đến INT-10 chưa chạy; không có xác nhận tích hợp Backend.

Rollback: revert PR tài liệu; không có migration hay thay đổi nghiệp vụ ứng dụng.
