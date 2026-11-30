# Minh Sâm Bakery — Documentation

[Quay về README dự án](../README.md)

Markdown là nguồn chỉnh sửa chính cho README và Developer Guide. DOCX là nguồn chỉnh sửa chính cho ba hướng dẫn nghiệp vụ; PDF sẽ là bản đọc/phát hành sau khi hoàn tất screenshot và release gate. E2E ở đây là quy trình nghiệp vụ xuyên suốt, không phải automated E2E testing.

## Tài liệu hướng dẫn nghiệp vụ

| Tài liệu | Phạm vi | Trạng thái |
| --- | --- | --- |
| [CMS User Guide](user-guides/cms/Minh-Sam-Bakery-CMS-User-Guide-v1.0.docx) | Dashboard, danh mục, sản phẩm, đơn hàng, nội dung, theme, QR, tài khoản và cấu hình | Bản thảo V1.0; chờ screenshot và PDF |
| [Landing User Guide](user-guides/landing/Minh-Sam-Bakery-Landing-User-Guide-v1.0.docx) | Tìm kiếm, sản phẩm, giỏ hàng, đặt hàng, thanh toán | Bản thảo V1.0; chờ screenshot và PDF |
| [E2E Business Workflow Guide](business-workflows/Minh-Sam-Bakery-E2E-Business-Workflow-Guide-v1.0.docx) | CMS → Landing → Backend → CMS, xử lý ngoại lệ và checklist vận hành | Bản thảo V1.0; chờ screenshot và PDF |
| [Developer Guide](developer/README.md) | Cài đặt, kiến trúc, thêm/sửa/xóa chức năng, API, bảo trì, triển khai độc lập nền tảng | Đã soạn V1; chờ kiểm thử môi trường thực tế |

Quick Start đã có tại [README](../README.md). Trạng thái release, screenshot còn thiếu và các giới hạn kiểm thử được ghi tại [release draft V1.0](release/v1.0/README.md). Không có PDF phát hành cho đến khi toàn bộ release gate đạt.

## Tài liệu kỹ thuật hiện có

- [CI](ci.md)
- [CMS security audit](cms-security-audit.md)
- [CMS session recovery](cms-session-recovery.md)
- [CMS login redesign](cms-login-redesign.md)
- [CMS theme management](cms-theme-management-v1.md)
- [Theme management](theme-management-v1.md)
- [Article layout contract](article-layout-contract.md)
- [Landing journal integration](landing-journal-integration.md)
- [Landing banners review](landing-banners-review.md)
- [Landing prerender resilience](landing-prerender-resilience.md)

Các tài liệu trên được giữ nguyên trong PR nền tảng; có thể chứa ghi chú lịch sử chưa đồng bộ với code hiện tại (ví dụ cấu hình pnpm/lockfile trong ci.md). Đối chiếu source, package.json và workflow trước khi áp dụng.

## Quy chuẩn cập nhật

Tài liệu thao tác cần có điều kiện ban đầu, đường dẫn, các bước, kết quả, ngoại lệ và screenshot thực tế nếu có. Developer Guide cần chỉ rõ file liên quan, dependency và regression checks. Không đưa credentials, dữ liệu khách hàng thật hay tính năng chưa xác minh vào hướng dẫn.

Cập nhật các tài liệu liên quan cùng PR khi thêm, sửa hoặc xóa chức năng. Hướng dẫn triển khai chung phải độc lập hosting; hướng dẫn riêng theo provider chỉ bổ sung khi đã xác minh.
