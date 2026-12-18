# Maintenance, Git và troubleshooting

[Developer Guide](README.md)

## Quy trình PR

Tạo branch từ main cập nhật; scope nhỏ, mô tả mục tiêu, file thay đổi, test đã chạy/chưa chạy, ảnh UI nếu liên quan, migration/rollback nếu có. Review diff, secrets, dependency/lockfile và docs. Không merge khi quality gate chưa được xác nhận; lỗi CI phải phân biệt baseline với regression. Quy ước branch/commit feat/, fix/, docs/ là đề xuất, không khẳng định repository enforce. Sau merge xác minh deployment thực tế.

## Checklist regression

| Thay đổi | Kiểm tra tối thiểu bổ sung |
| --- | --- |
| CMS CRUD | permission, validation, query invalidation, modal mobile, empty/error |
| Landing catalog | slug, filter, pagination, ảnh, cache sau CMS mutation |
| Auth | login, refresh, logout, nhiều tab, 401/423, không lộ token |
| Checkout | cart selection, QR, proof, order timeout/uncertain, không duplicate |
| Theme/banner/post | preview, cache invalidation, dữ liệu cũ, fallback |
| Deployment | production build/start, HTTPS, Backend test, logs |

Chạy quality gate ở [getting started](getting-started.md); test tự động không thay thế manual E2E.

## Troubleshooting

| Triệu chứng | Chẩn đoán và xử lý |
| --- | --- |
| Install/build fail | Kiểm tra Node/pnpm, packageManager, lockfile, lỗi đầu tiên trong log. CI đang lệch pnpm; không bỏ qua frozen lockfile vĩnh viễn. |
| Backend không phản hồi | Xác minh BACKEND_BASE_URL, DNS/HTTPS, HTTP status, timeout và logs; xem src/lib/api/transport.ts. Không tăng timeout vô hạn. |
| CMS mất session | Kiểm tra phiên của tab, same-origin, Backend refresh/me; đọc session recovery. Không bypass auth hoặc log token. |
| Ảnh lúc hiện lúc mất | Kiểm tra URL gốc bằng GET, status 404/403, content type, storage, cache; nếu URL gốc 404 thì xử lý Backend/storage trước. Nếu 200, kiểm tra resolver/CSS/browser. Fallback chỉ cải thiện UI. |
| Dữ liệu CMS cũ | Kiểm tra query key, invalidate mutation, filter; nếu Landing cũ kiểm tra cache tag/server revalidation riêng. |
| QR lỗi | Kiểm tra public payment-qr BFF, cấu hình CMS và ảnh; delivery không thể tự chuyển sang AT_STORE. |
| Order timeout | Kiểm tra submission state/session, đối chiếu CMS/Backend trước retry; không xóa lock mù hoặc báo thành công giả. |
| Theme không đổi | Kiểm tra active config, schema, cache tag và Classic fallback, cả CMS và Landing. |
| CI fail | Mở job log Quality Gate, tái hiện lệnh lỗi; xem .github/workflows/ci.yml thay vì giả định docs/ci.md luôn mới. |

## Bàn giao sự cố

Ghi commit/deployment, thời điểm/timezone, môi trường, route, bước tái hiện, expected/actual, HTTP status và log đã ẩn PII/token. Phân loại FE, BFF, Backend, storage, hosting theo chứng cứ. Khi rollback, xác minh khả năng tương thích Backend, dữ liệu lưu trong browser và cache; không xóa dữ liệu người dùng để che lỗi.

