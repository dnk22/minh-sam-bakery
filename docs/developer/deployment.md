# Deployment độc lập nền tảng

[Developer Guide](README.md)

Vercel là môi trường tham khảo hiện tại, không phải yêu cầu bắt buộc. Backend và storage là dịch vụ riêng. Quy trình dưới đây là baseline Next.js server, chưa xác nhận đã triển khai trên VPS/container cụ thể.

## Chuẩn bị và chạy

Chọn host hỗ trợ Node.js tương thích với Next và pnpm trong repository; cài dependency bằng lockfile đã đồng bộ. Đặt `NEXT_PUBLIC_BACKEND_BASE_URL` là origin công khai, không chứa secret; `BACKEND_BASE_URL` chỉ dùng nếu cần override cho Next.js server hiện tại. Chạy:

```bash
pnpm build
pnpm start
```

Với port tùy chọn có thể truyền `pnpm start --port 3000` theo CLI Next; kiểm tra địa chỉ terminal. Không dùng static export vì có Route Handlers, server-only requests và CMS session. Không cam kết output standalone/Docker đã cấu hình: kiểm tra next.config.ts trước khi chọn packaging.

## Hạ tầng

- HTTPS cho frontend và Backend, reverse proxy chuyển đúng host/protocol, kiểm tra cookie Secure và same-origin. Không mở API nội bộ không cần thiết.
- Process supervisor/container restart policy, log có lọc token/PII, health check HTTP không tạo mutation.
- Storage ảnh lâu dài ở Backend; kiểm tra URL tuyệt đối/tương đối và CDN sau migration.
- Với nhiều instance, xác minh cache invalidation giữa instance và refresh token rotation của Backend; không giả định cache/local state tự đồng bộ.
- Kiểm tra build khi Backend offline bằng pnpm build:offline; runtime vẫn cần Backend cho nghiệp vụ.

## Migration checklist

1. Lưu commit release, cấu hình env, domain, DNS/SSL, Backend origin và quy trình rollback. Không copy secrets vào docs.
2. Build/deploy staging ở host mới, kiểm tra CMS login/refresh/logout, public catalog, QR, ảnh, cache invalidation, mobile.
3. Dùng dữ liệu test kiểm tra order create và CMS xử lý, không tạo đơn production; xác minh timeout, lỗi và logs.
4. Chuyển domain sau khi staging đạt yêu cầu; theo dõi error/latency, giữ release trước để rollback.
5. Rollback frontend về artifact/commit trước nếu cần; thay đổi Backend/schema cần kế hoạch tương thích riêng, không tự restore database.

Vercel/VPS/Docker/managed Node hosting chỉ là lựa chọn triển khai. Không thêm hướng dẫn provider cụ thể chưa kiểm thử. CI hiện kiểm tra PR/push main, không phải quy trình deploy chung. Xem [workflow](../../.github/workflows/ci.yml).


Xem [static export migration](../static-export-migration.md) để biết phương án Vercel/Nginx, CORS, auth, redirect và các gate cần hoàn tất trước khi chuyển khỏi runtime hiện tại.

The approved future topology is same-origin [Nginx static files + private API upstream](../../deploy/nginx/README.md). The existing Next server is the rollbackable application runtime until the Backend cookie-session and module cutover gates are verified; the routing PoC artifact is not this application.
