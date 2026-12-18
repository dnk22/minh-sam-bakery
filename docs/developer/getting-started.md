# Getting started

[Developer Guide](README.md)

## Công cụ và môi trường

Git, Node.js và pnpm; Backend API riêng và tài khoản CMS được cấp. Nguồn xác định phiên bản: [package.json](../../package.json), [CI workflow](../../.github/workflows/ci.yml). Hiện Next 16.4.6, React 19.3.0; packageManager khai báo pnpm 12.23.0, CI dùng Node 22 và pnpm 11.18.0. Hai khai báo pnpm chưa đồng nhất: xác minh Node tương thích với phiên bản pnpm thực tế trước khi chọn. Không coi việc cài thành công bằng một phiên bản là xác nhận build tái lập.

## Cài đặt

```bash
git clone https://github.com/dnk22/minh-sam-bakery.git
cd minh-sam-bakery
node --version
pnpm --version
pnpm install --frozen-lockfile
cp .env.example .env.local
```

PowerShell: dùng `Copy-Item .env.example .env.local`. Nếu frozen install lỗi, đọc lỗi và kiểm tra packageManager/lockfile; CI hiện dùng `pnpm install --no-frozen-lockfile`. Chỉ sử dụng tùy chọn này khi cần tái hiện CI hoặc chủ động cập nhật lockfile; xem git diff, không commit thay đổi ngoài phạm vi. Cần PR kỹ thuật riêng để đồng bộ phiên bản.

## Environment

[.env.example](../../.env.example) khai báo BACKEND_BASE_URL, server-only. Sửa giá trị trong .env.local sang origin Backend test, không thêm đường dẫn /api/v1, không thêm NEXT_PUBLIC_. [backend-client.ts](../../src/lib/api/backend-client.ts) có fallback origin Render hiện tại khi biến không được đặt; vì vậy phải cấu hình rõ ràng để tránh thao tác nhầm production. HTTPS bắt buộc ở production với các request đặt requireHttps. Không commit token, tài khoản, chứng từ hoặc .env.local.

```bash
pnpm dev
```

Mở http://localhost:3000 và http://localhost:3000/cms/login (hoặc port terminal thông báo). Kiểm tra danh mục, đăng nhập bằng account test, mở danh sách sản phẩm; nếu lỗi xem Network và terminal trước khi sửa code. Không có mock login được hỗ trợ trong production.

## Quality gate

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm validate:navigation
pnpm build
pnpm build:offline
```

test chạy tests/*.test.ts bằng Node test runner với experimental strip types; xem package.json để chạy suite riêng, ví dụ pnpm test:products, pnpm test:landing-checkout. Build offline kiểm tra khả năng build khi Backend không sẵn sàng, không chứng minh mọi tính năng chạy offline. Sau build có thể chạy pnpm start. Smoke test với Backend test là bước riêng; không tự tạo đơn trên production.


### Chuẩn bị cho static export

Dùng `NEXT_PUBLIC_BACKEND_BASE_URL` cho origin công khai, không có secret. `BACKEND_BASE_URL` vẫn có thể override phía Next.js server trong giai đoạn chuyển tiếp. `pnpm check:static-backend <frontend-origin>` kiểm tra CORS bằng GET/OPTIONS không tạo dữ liệu. Xem [static export migration](../static-export-migration.md); hiện vẫn dùng `pnpm dev` và Next.js server.

For the planned static target, leave the public Backend origin unset for browser same-origin requests. For the existing BFF, the server override still applies. Use the current Next.js runtime until migration is complete; the isolated browser PoC and its test instructions are in [Static routing PoC](../static-export-routing-poc.md).
