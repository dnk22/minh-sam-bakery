# Minh Sâm Bakery

Ứng dụng web đặt bánh và quản trị cửa hàng Minh Sâm, xây dựng bằng Next.js App Router. Landing và CMS nằm trong cùng một repository và cùng một ứng dụng Next.js; Backend API là dịch vụ riêng.

## Chức năng

- **Landing:** trang chủ, danh mục, tìm kiếm, chi tiết sản phẩm và biến thể, giỏ hàng chọn từng sản phẩm, mua ngay, checkout, nhận tại cửa hàng hoặc giao hàng, thanh toán tại cửa hàng hoặc chuyển khoản QR, tải chứng từ chuyển khoản, tin tức và giới thiệu.
- **CMS:** dashboard và báo cáo, danh mục, sản phẩm, bài viết, banner, theme, đơn hàng, QR thanh toán, thông báo, tài khoản, vai trò, cấu hình hệ thống và cài đặt.
- **Phân quyền:** không suy ra quyền truy cập tài nguyên chỉ từ menu vai trò; Backend phải kiểm tra quyền theo resource và action.

## Đường dẫn chính

| Landing | CMS |
| --- | --- |
| `/` — Trang chủ | `/cms/login` — Đăng nhập |
| `/danh-muc` — Danh mục | `/cms` — Dashboard |
| `/danh-muc/[categorySlug]` — Sản phẩm theo danh mục | `/cms/categories`, `/cms/products` |
| `/danh-muc/[categorySlug]/[productSlug]` — Chi tiết | `/cms/posts`, `/cms/banners`, `/cms/themes` |
| `/tim-kiem` — Tìm kiếm | `/cms/orders/pending`, `/cms/orders/delivery`, `/cms/orders/completed`, `/cms/orders/history` |
| `/don-hang` — Giỏ hàng | `/cms/qr-payment`, `/cms/notifications` |
| `/thanh-toan` — Checkout | `/cms/users`, `/cms/roles` |
| `/tin-tuc`, `/tin-tuc/[slug]` | `/cms/system-configs`, `/cms/settings` |
| `/ve-minh-sam` — Giới thiệu | |

## Technology stack

| Thành phần | Công nghệ |
| --- | --- |
| Framework | Next.js 16.4.6, React 19.3.0 |
| Ngôn ngữ và styling | TypeScript, Tailwind CSS v4, CSS Modules |
| State | Zustand, TanStack Query |
| Forms và validation | React Hook Form, Zod |
| UI và dữ liệu | Radix UI, TanStack Table, Tiptap, Recharts |
| Package manager | pnpm — xem `packageManager` trong [package.json](package.json) |

## Kiến trúc

```mermaid
flowchart LR
    Customer[Khách hàng] --> Landing[Next.js Landing]
    Staff[Nhân viên] --> CMS[Next.js CMS]
    Landing --> Server[Next.js server / Route Handlers]
    CMS --> Server
    Server --> BE[Backend API riêng]
```

Các request server-side sử dụng Backend transport chung. Browser sử dụng các Route Handler cùng origin cho các nghiệp vụ BFF tương ứng. Database và storage thuộc phạm vi Backend, không được cài đặt bởi repository này.

### Authentication và bảo mật

CMS sử dụng BFF cùng origin và cookie HttpOnly cho access/refresh token; cookie có SameSite=Lax, Path=/ và Secure ở production. Protected Server Components xác minh tài khoản qua Backend. Luồng refresh thực hiện rotation có giới hạn; Web Locks hỗ trợ phối hợp giữa tab khi khả dụng, không bảo đảm đồng bộ giữa các server instance. Không lưu token trong process-global state hoặc chuyển token Backend sang browser JavaScript.

Các auth handler thay đổi trạng thái kiểm tra Origin, JSON, validation, no-store và redirect nội bộ an toàn. Logout xóa cookie cục bộ kể cả khi chưa xác nhận được revoke từ Backend. Backend phải thực thi quyền truy cập tài nguyên; ẩn menu không thay thế RBAC. Không dùng mock account hay bypass production. Xem thêm [security audit](docs/cms-security-audit.md) và [session recovery](docs/cms-session-recovery.md); các tài liệu này có thể phản ánh từng giai đoạn triển khai.

## Quick start

### 1. Chuẩn bị môi trường

- Git.
- Node.js 22 (phiên bản CI đang khai báo); kiểm tra tương thích với package manager trước khi cài.
- pnpm theo trường `packageManager` trong package.json (hiện khai báo 12.23.0).
- Backend API khả dụng; tài khoản CMS hợp lệ do quản trị viên cấp nếu cần sử dụng CMS.

**Lưu ý:** CI hiện cài pnpm 11.18.0 và chạy install với `--no-frozen-lockfile`, chưa đồng nhất với package.json. Không tự thay đổi lockfile hoặc phiên bản công cụ để bỏ qua lỗi; cần thống nhất toolchain trong PR kỹ thuật riêng.

### 2. Clone và cài dependencies

```bash
git clone https://github.com/dnk22/minh-sam-bakery.git
cd minh-sam-bakery
pnpm install --frozen-lockfile
```

Nếu lockfile không đồng bộ, xác minh phiên bản pnpm và thay đổi dependencies trước. Chỉ dùng `pnpm install --no-frozen-lockfile` khi chủ động cập nhật lockfile hoặc tái hiện cấu hình CI hiện hành; review diff trước khi commit.

### 3. Cấu hình môi trường

```bash
cp .env.example .env.local
```

Trên Windows PowerShell có thể dùng `Copy-Item .env.example .env.local`.

| Biến | Mục đích |
| --- | --- |
| `NEXT_PUBLIC_BACKEND_BASE_URL` | Origin công khai, không chứa secret; mặc định theo [.env.example](.env.example). |
| `BACKEND_BASE_URL` | Override tùy chọn cho Next.js server/BFF hiện tại; nếu bỏ trống dùng origin công khai. |

Dùng Backend phù hợp với môi trường đang chạy. Auth production và tạo đơn yêu cầu HTTPS ở Backend. Không đặt credentials, token hay secret trong biến `NEXT_PUBLIC_*`; không commit `.env.local`. Tránh thực hiện đơn thử hay thay đổi dữ liệu trên Backend production.

### 4. Khởi chạy

```bash
pnpm dev
```

- Landing: http://localhost:3000
- CMS: http://localhost:3000/cms/login

Nếu port 3000 đã được sử dụng, xem địa chỉ thực tế trong terminal.

Xem [Static export migration](docs/static-export-migration.md) để biết điều kiện Backend, CORS và lý do chưa bật chế độ static.

## Scripts và kiểm tra

| Lệnh | Mục đích |
| --- | --- |
| `pnpm dev` | Development server |
| `pnpm typecheck` | Next.js type generation và TypeScript |
| `pnpm lint` | ESLint |
| `pnpm test` | Các test TypeScript trong tests/ |
| `pnpm test:auth`, `pnpm test:orders`, `pnpm test:landing-checkout` | Ví dụ test theo module; xem package.json để biết đầy đủ |
| `pnpm validate:navigation` | Kiểm tra navigation |
| `pnpm build` | Production build |
| `pnpm build:offline` | Kiểm tra build khi Backend không khả dụng |
| `pnpm start` | Chạy bản production đã build |

Trước khi mở PR thay đổi code:

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm validate:navigation
pnpm build
pnpm build:offline
```

Các test tự động không thay thế kiểm thử nghiệp vụ E2E trên môi trường có Backend. CI được định nghĩa tại [.github/workflows/ci.yml](.github/workflows/ci.yml).

## Cấu trúc source code

```text
src/
├── app/           # App Router, route groups, API Route Handlers
│   ├── (landing)/ # Trang công khai
│   ├── (cms)/     # Trang quản trị
│   └── api/       # BFF CMS và public
├── cms/           # Features, components, hooks, config, providers
├── landing/       # Features, components, hooks, lib, styles
├── lib/           # Backend transport, contracts, banner logic
├── shared/        # Thành phần dùng chung
├── article/       # Nghiệp vụ và layout bài viết
├── theme/         # Theme engine
└── proxy.ts       # Next.js proxy
tests/             # Automated tests
scripts/           # Validation / build utilities
docs/              # Tài liệu
```

### Phát triển và bảo trì

- Đọc [AGENTS.md](AGENTS.md) và tài liệu Next.js đi kèm phiên bản đang cài trước khi sửa code.
- Tổ chức theo feature; component phụ trách UI, hook phụ trách React workflow, API adapter phụ trách endpoint/mapping, schema phụ trách validation, utility giữ pure.
- Tái sử dụng shared components khi phù hợp. Shared code không import ngược feature; tránh duplicate HTTP client và state.
- Khi thêm/sửa route hoặc module, kiểm tra navigation, contract, validation, loading/error state và test tương ứng.
- Khi xóa chức năng, kiểm tra route, menu, imports, API, cache/query keys, tests và tài liệu liên quan trước khi xóa. Không xóa dữ liệu Backend nếu chưa có quy trình và quyền phù hợp.
- Cập nhật tài liệu cùng PR khi hành vi nghiệp vụ hoặc cách cài đặt thay đổi.

## Production deployment

Không bắt buộc Vercel. Với môi trường Node.js tương thích, cấu hình biến môi trường, cài dependencies và thực hiện:

```bash
pnpm build
pnpm start
```

Đây là quy trình Next.js server tiêu chuẩn, không phải xác nhận đã kiểm thử trên mọi hosting. Cấu hình HTTPS, domain, reverse proxy nếu cần, logging, restart/health monitoring và rollback theo hạ tầng thực tế. Không sử dụng static export thay cho server nếu chưa thiết kế lại các Route Handler và authentication. Dùng storage lâu dài cho ảnh ở Backend; không dựa vào filesystem tạm thời của hosting.

Môi trường tham khảo hiện tại: [Landing](https://minh-sam-bakery.vercel.app/) và [CMS](https://minh-sam-bakery.vercel.app/cms/login). URL có thể thay đổi khi chuyển hosting.

## Documentation

Xem [Documentation index](docs/README.md) để biết tài liệu hiện có và kế hoạch CMS User Guide, Landing User Guide, E2E Business Workflow Guide, Developer Guide. Các hướng dẫn chưa hoàn thành được đánh dấu rõ, không coi là đã bàn giao.

## Troubleshooting

| Hiện tượng | Kiểm tra |
| --- | --- |
| Không chạy được install/build | Node.js, pnpm, lockfile, output TypeScript/ESLint |
| Không gọi được API | BACKEND_BASE_URL, HTTPS, tình trạng Backend và server logs |
| Không đăng nhập được CMS | Tài khoản hợp lệ, cookie, Backend auth; không bypass bảo mật |
| Ảnh không hiển thị | URL ảnh gốc, HTTP status, storage Backend và cache; fallback không khôi phục file đã mất |
| QR không khả dụng | Cấu hình QR và trạng thái API; kiểm tra lại phương thức nhận bánh |
| Đơn hàng chưa rõ kết quả | Đối chiếu đơn trong CMS/Backend trước khi gửi lại để tránh đơn trùng |

Khi báo lỗi, ghi lại môi trường, route, bước tái hiện, HTTP status và log đã loại bỏ thông tin nhạy cảm.

### Phase 2 static migration

The approved target is Nginx static hosting with a same-origin API proxy. The app still uses Next.js runtime; the isolated routing fixture is not the Bakery frontend. See [Backend handoff](docs/static-export-backend-requirements.md), [routing PoC](docs/static-export-routing-poc.md) and [Nginx setup](deploy/nginx/README.md).
