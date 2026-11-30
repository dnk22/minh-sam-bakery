# API integration

[Developer Guide](README.md)

## Trace thực tế: CMS Products

1. [products.client.ts](../../src/cms/features/products/api/products.client.ts) gọi cmsApiClient với /products; query page, limit, search, status, categoryId và flags.
2. [Route Handler](../../src/app/api/cms/products/route.ts) tại /api/cms/products kiểm tra session, parse query; POST kiểm tra same origin, JSON, schema.
3. [product-bff.ts](../../src/cms/features/products/api/product-bff.ts) hỗ trợ access/error mapping/no-store JSON.
4. [products.server.ts](../../src/cms/features/products/api/products.server.ts) server-only gọi backendRequest /api/v1/products; accessToken, validate response, no-store.
5. [backend-client.ts](../../src/lib/api/backend-client.ts) và [transport.ts](../../src/lib/api/transport.ts) build URL, serialize query/body, Bearer token, timeout mặc định 12 giây, abort, kiểm tra HTTP và envelope code/message/data rồi validate data.
6. CMS query/mutation cập nhật cache và thông báo. POST còn invalidates tag catalog-products trên server.

```mermaid
sequenceDiagram
  participant UI as CMS
  participant BFF as Route Handler
  participant BE as Backend
  UI->>BFF: POST /api/cms/products
  BFF->>BFF: Origin, session, schema
  BFF->>BE: POST /api/v1/products
  BE-->>BFF: Envelope
  BFF-->>UI: Validated result / error
```

## Khi thêm endpoint

Xác nhận contract Backend (method, path, query, body, response, error, permission). Cập nhật type/schema và runtime validator trước adapter; encode path params; dùng shared transport và cmsApiClient, không tạo client thứ hai. Route mutation phải kiểm tra same-origin, content type, auth, validation; dùng error mapping và no-store. Gắn AbortSignal cho read nếu phù hợp; không log token/PII. Test HTTP non-2xx, envelope code non-2xx, invalid JSON/data, timeout/abort và validation. Không giả định mọi lỗi là network.

## Landing

Catalog endpoints được khai báo tại [endpoints.ts](../../src/landing/features/catalog/endpoints.ts): category-specific products và related-other; xem repository.ts, response-data.ts, pricing.ts cùng feature khi thay đổi. Checkout public BFF có orders/create, payment-qr, payment-upload dưới src/app/api/public. Shared order/QR types nằm src/lib/contracts. Chứng từ chuyển khoản không phải xác nhận tiền đã vào tài khoản; Backend/cửa hàng vẫn cần đối chiếu.

## Upload ảnh

[uploads.server.ts](../../src/cms/lib/api/uploads.server.ts) gửi FormData tới /api/v1/uploads/images, query folder, timeout 60 giây. BFF tại src/app/api/cms/uploads/images/route.ts; validation và asset URL helpers tại src/cms/lib/api và src/lib/api. Không tự set Content-Type multipart boundary khi dùng FormData; transport xử lý. Kiểm tra loại/kích thước file theo validation thật, response URL, public origin, HTTPS và fallback khi lỗi. Việc chuyển Cloudinary/R2 hoặc xóa object vật lý thuộc Backend, chưa được xác nhận ở repository này.

