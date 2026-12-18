# Architecture và source map

[Developer Guide](README.md)

```mermaid
flowchart LR
  L[Landing] --> R[Next server / public BFF]
  C[CMS browser] --> B[CMS BFF]
  B --> A[Backend API]
  R --> A
```

Một Next.js app, hai route group, không phải hai deployment bắt buộc. Route group trong ngoặc không xuất hiện trong URL.

| Vị trí | Trách nhiệm |
| --- | --- |
| src/app/(landing) | Route công khai: danh mục, search, chi tiết, cart, checkout, journal |
| src/app/(cms)/cms/(protected) | Route quản trị đã bảo vệ |
| src/app/api/cms, src/app/api/public | Route Handler cùng origin |
| src/cms/features | Domain CMS; API, hooks, components, schemas, lib, types |
| src/cms/components | UI tái sử dụng, toolbar, table, modal, pagination, responsive collection |
| src/landing/features | Catalog, search, product, cart, checkout, journal, banner, theme |
| src/lib/api, src/lib/contracts | Transport, lỗi, hợp đồng dùng chung |
| src/shared | Thành phần dùng chung hai bề mặt, page loading |
| src/article | Contract, registry, sanitizer, renderer bài viết |
| src/theme | Contract, color/font registry, presets, runtime |
| src/proxy.ts | Next proxy |
| tests, scripts | Kiểm tra và công cụ build |

Đọc [AGENTS.md](../../AGENTS.md) trước khi thay đổi; sử dụng docs Next đi kèm node_modules/next/dist/docs. Component chỉ phụ trách presentation và local UI; hook phụ trách workflow, URL, form và server state; adapter phụ trách endpoint/mapping; schema validation; utils pure. Shared không import ngược feature. Component có CSS Module đặt cùng thư mục stylesheet.

## State và cache

- CMS: [query provider](../../src/cms/providers/query-provider.tsx) dùng TanStack Query, staleTime 30 giây, gcTime 10 phút, không refetch khi window focus, mutation không retry; query retry có điều kiện và loại trừ lỗi session tương ứng. Không sao chép server state sang Zustand.
- Ví dụ [product mutations](../../src/cms/features/products/hooks/use-product-mutations.ts): cập nhật/invalidate query keys list/detail sau thành công, toast, blocking mutation options.
- Landing cart: [cart-store](../../src/landing/features/cart/store/cart-store.ts) persist Zustand, key minh-sam-cart-v1, version 2, skipHydration và migration. Line key theo productId/variantId; quantity hiện giới hạn 1–20. Kiểm tra hydration và migration nếu đổi schema.
- Checkout: store và hooks trong src/landing/features/checkout; submission state theo session và attempt, không retry mù khi kết quả chưa xác minh.
- Cache server khác query cache browser. Product create Route Handler revalidateTag catalog-products với profile max; không hứa cập nhật tức thời. Banner có helper revalidate riêng; active theme dùng cache tag và fallback Classic khi lỗi, negative cache ngắn. Kiểm tra tag của từng read/write path khi đổi chức năng.

## Security boundary

Backend origin và token ở server; browser dùng BFF cùng origin. Auth cookie HttpOnly, Secure production, SameSite=Lax. Protected routes cần xác minh session, mutation cần kiểm tra origin và validate server-side; Backend phải enforce quyền theo resource. Không tin input, giá, trạng thái hay permission chỉ từ browser. Xem [security audit](../cms-security-audit.md) và [session recovery](../cms-session-recovery.md) như tài liệu lịch sử, đối chiếu code hiện hành.


## Chuẩn bị chuyển sang static export

[Audit và checklist](../static-export-migration.md) ghi lại luồng Browser → transport → Backend mục tiêu. Kiến trúc đang chạy vẫn giữ BFF/session HttpOnly: không bỏ lớp bảo vệ này khi Backend chưa hỗ trợ khôi phục phiên an toàn từ trình duyệt.

Phase 2 adds opt-in, tested shared browser transport for relative API paths, credentialed session calls and memory-only access tokens. It is not wired into existing CMS or Landing routes. See the [Backend handoff](../static-export-backend-requirements.md) and [routing decision](../static-export-routing-poc.md).
