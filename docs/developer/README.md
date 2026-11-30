# Developer Guide

[Documentation index](../README.md) · [Project README](../../README.md)

Tài liệu dành cho developer tiếp nhận frontend Minh Sâm Bakery (Landing và CMS trong cùng ứng dụng Next.js). Backend API là hệ thống riêng; tài liệu này không thay thế hướng dẫn cài đặt Backend hoặc đặc tả API của Backend.

| Tài liệu | Nội dung |
| --- | --- |
| [Getting started](getting-started.md) | Công cụ, cài đặt, chạy local, kiểm tra |
| [Architecture](architecture.md) | Routing, source map, state, cache, security |
| [API integration](api-integration.md) | BFF, transport, validation, upload |
| [Development cookbook](development-cookbook.md) | Thêm/sửa/xóa route, module và nghiệp vụ |
| [Deployment](deployment.md) | Production build, hosting migration, rollback |
| [Maintenance](maintenance.md) | Git, CI, troubleshooting, regression |

Các đường dẫn source được đối chiếu trên main tại thời điểm soạn. Ví dụ mở rộng là quy trình đề xuất, không phải chức năng đã triển khai. Không dùng tài khoản hay dữ liệu production để thử nghiệm. Khi thay đổi code, cập nhật tài liệu tương ứng cùng PR.

## Lộ trình tiếp nhận

1. Chạy local bằng Backend test được cấp.
2. Đọc architecture và API integration; theo dõi một request sản phẩm từ CMS tới Backend.
3. Thực hiện một thay đổi nhỏ theo cookbook trên branch riêng.
4. Chạy quality gate và smoke test trên staging trước khi bàn giao.

