# Minh Sâm Bakery — Documentation

[Quay về README dự án](../README.md)

Markdown trong repository là nguồn tài liệu chính. DOCX/PDF có thể được xuất khi bàn giao. E2E ở đây là quy trình nghiệp vụ xuyên suốt, không phải automated E2E testing.

## Tài liệu hướng dẫn dự kiến

| Tài liệu | Phạm vi | Trạng thái |
| --- | --- | --- |
| CMS User Guide | Dashboard, danh mục, sản phẩm, đơn hàng, nội dung, theme, QR, tài khoản và cấu hình | Chưa soạn |
| Landing User Guide | Tìm kiếm, sản phẩm, giỏ hàng, đặt hàng, thanh toán | Chưa soạn |
| E2E Business Workflow Guide | CMS → Landing → Backend → CMS, xử lý ngoại lệ và checklist vận hành | Chưa soạn |
| [Developer Guide](developer/README.md) | Cài đặt, kiến trúc, thêm/sửa/xóa chức năng, API, bảo trì, triển khai độc lập nền tảng | Đã soạn V1; chờ kiểm thử môi trường thực tế |

Quick Start đã có tại [README](../README.md). Không tạo liên kết đến file chưa tồn tại.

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
