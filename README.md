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
| `/danh-muc/chi-tiet/?slug=...` — Sản phẩm theo danh mục | `/cms/categories`, `/cms/products` |
| `/danh-muc/san-pham/?category=...&slug=...` — Chi tiết | `/cms/posts`, `/cms/banners`, `/cms/themes` |
| `/tim-kiem` — Tìm kiếm | `/cms/orders/pending`, `/cms/orders/delivery`, `/cms/orders/completed`, `/cms/orders/history` |
| `/don-hang` — Giỏ hàng | `/cms/qr-payment`, `/cms/notifications` |
| `/thanh-toan` — Checkout | `/cms/users`, `/cms/roles` |
| `/tin-tuc`, `/tin-tuc/chi-tiet/?slug=...` | `/cms/system-configs`, `/cms/settings` |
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

## Kiến trúc và chạy local

Nginx phục vụ HTML/RSC/JS/CSS từ `out/` và reverse proxy `/api/v1/`, `/uploads/` đến Backend riêng. CMS và Landing đọc dữ liệu nghiệp vụ ở browser, không dùng Next BFF hoặc Next server sau build. CMS dùng hợp đồng Bearer/JSON của Backend, không dùng cookie. Access token chỉ ở bộ nhớ; refresh token chỉ ở `sessionStorage` của tab để khôi phục khi reload. Đây là quyết định tương thích tạm thời: XSS cùng origin có thể đọc refresh token. Backend vẫn chịu trách nhiệm phân quyền, Origin và xác thực dữ liệu giao dịch.

```sh
git clone https://github.com/dnk22/minh-sam-bakery.git
cd minh-sam-bakery
git switch feat/static-export
pnpm install --frozen-lockfile  # Node 24, pnpm 12.23.0
pnpm dev
```

[.env.example](.env.example) mô tả cấu hình. Không đặt secrets trong biến `NEXT_PUBLIC_*`. Khi không đặt origin public, browser gọi API tương đối qua proxy cùng origin; dev/staging khác origin chỉ dùng khi Backend có chính sách CORS phù hợp. Không tạo đơn thử trên production. Xem [Getting started](docs/developer/getting-started.md) để chạy full app với Backend fixture trên loopback.

## Scripts và kiểm tra

| Lệnh | Mục đích |
| --- | --- |
| `pnpm dev` | Development server |
| `pnpm typecheck` | Next.js type generation và TypeScript |
| `pnpm lint` | ESLint |
| `pnpm test` | Các test TypeScript trong tests/ |
| `pnpm test:auth`, `pnpm test:orders`, `pnpm test:landing-checkout` | Ví dụ test theo module; xem package.json để biết đầy đủ |
| `pnpm validate:navigation` | Kiểm tra navigation |
| `pnpm build` | Xuất static HTML/JS/CSS vào `out/` |
| `pnpm build:offline` | Kiểm tra build khi Backend không khả dụng |
| `pnpm start` | Serve file tĩnh từ `out/` trên loopback |

Trước khi mở PR thay đổi code:

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm validate:navigation
pnpm build
pnpm build:offline
```

Các test tự động không thay thế kiểm thử nghiệp vụ E2E trên môi trường có Backend. CI của nhánh này: [Static Export Readiness](.github/workflows/static-export-readiness.yml).

## Cấu trúc source code

```text
src/
├── app/           # App Router, route groups, fixed shells
│   ├── (landing)/ # Trang công khai
│   ├── (cms)/     # Trang quản trị
│   └── theme-preview/ # Preview đã xác thực
├── cms/           # Features, components, hooks, config, providers
├── landing/       # Features, components, hooks, lib, styles
├── lib/           # Backend transport, contracts, banner logic
├── shared/        # Thành phần dùng chung
├── article/       # Nghiệp vụ và layout bài viết
└── theme/         # Theme engine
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

## Deployment

`pnpm build` tạo `out/`; `pnpm verify:static` xác minh entrypoints và assets; `pnpm start` phục vụ file trực tiếp để smoke test. Artifact CI là bản full app được kiểm tra bằng fixture, không phải bản được phép chuyển production.

Xem [Nginx deployment](docs/developer/deployment.md), [Backend requirements](docs/static-export-backend-requirements.md) và [completion roadmap](docs/static-export-completion-roadmap.md) trước khi bật real auth hoặc checkout. Xác nhận SEO, legacy redirects và rollback cùng với người phụ trách Backend.

## Documentation

Xem [Documentation index](docs/README.md) để biết tài liệu hiện có và kế hoạch CMS User Guide, Landing User Guide, E2E Business Workflow Guide, Developer Guide. Các hướng dẫn chưa hoàn thành được đánh dấu rõ, không coi là đã bàn giao.

## Troubleshooting

| Hiện tượng | Kiểm tra |
| --- | --- |
| Không chạy được install/build | Node.js, pnpm, lockfile, output TypeScript/ESLint |
| Không gọi được API | Proxy same-origin, NEXT_PUBLIC_BACKEND_BASE_URL và tình trạng Backend |
| Không đăng nhập được CMS | Tài khoản hợp lệ, phiên của tab, Backend Bearer/JSON; không bypass bảo mật |
| Ảnh không hiển thị | URL ảnh gốc, HTTP status, storage Backend và cache; fallback không khôi phục file đã mất |
| QR không khả dụng | Cấu hình QR và trạng thái API; kiểm tra lại phương thức nhận bánh |
| Đơn hàng chưa rõ kết quả | Đối chiếu đơn trong CMS/Backend trước khi gửi lại để tránh đơn trùng |

Khi báo lỗi, ghi lại môi trường, route, bước tái hiện, HTTP status và log đã loại bỏ thông tin nhạy cảm.

### Phase 2 static migration

The approved target is Nginx static hosting with a same-origin API proxy. The app still uses Next.js runtime; the isolated routing fixture is not the Bakery frontend. See [Backend handoff](docs/static-export-backend-requirements.md), [routing PoC](docs/static-export-routing-poc.md) and [Nginx setup](deploy/nginx/README.md).
