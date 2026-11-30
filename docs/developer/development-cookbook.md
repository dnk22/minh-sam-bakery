# Development cookbook

[Developer Guide](README.md)

Các recipe dưới đây là hướng dẫn thay đổi, không phải patch đã chạy. Xác nhận contract Backend trước khi sửa nghiệp vụ. Dùng module gần nhất làm mẫu; không copy nguyên feature rồi để lại tên/query key cũ.

## 1. Thêm route Landing

Tạo page.tsx trong src/app/(landing)/<route>, đặt feature tương ứng trong src/landing/features nếu có nghiệp vụ. Chọn Server Component mặc định, client boundary chỉ khi cần state/event. Thêm metadata, link điều hướng nếu cần; xử lý loading/empty/error, responsive, data unavailable. Không thêm route group vào URL. Test truy cập trực tiếp, reload, điều hướng, mobile, Backend offline.

## 2. Thêm module CMS

Dùng products làm reference:
- Route: src/app/(cms)/cms/(protected)/products/page.tsx.
- Feature: src/cms/features/products/{components,hooks,api,schemas,lib,types.ts}; components/products-page, products-collection, products-toolbar, product-modal, product-fields, product-columns.
- Backend integration: src/app/api/cms/products/{route.ts,[id]/route.ts}, products.client.ts, products.server.ts, product-bff.ts.
- Navigation: src/cms/config/navigation.ts (cmsNavigation, breadcrumbs/active state).
- Test: tests/cms-products.test.ts; thêm suite phù hợp và script riêng nếu cần.

Thứ tự: contract → schema/type → adapter/BFF → query keys/hooks → presentation → navigation → tests. Route protected không thay thế quyền Backend. Chỉ hiển thị action thật sự được hỗ trợ.

## 3. Sửa form, table, search/filter

Form: đọc product-fields, product-modal, use-product-form, product.schema.ts, product-form-mapper.ts; thay đổi field ở schema, default values/mapping, UI và request contract. Kiểm tra create/edit, validation client/server, error, reset và mobile.

Table: đọc product-columns, products-collection, products-toolbar, use-product-filters, use-product-search; dùng shared data-table, responsive-collection, toolbar, pagination, filter-group, row-actions. Không nhét label nghiệp vụ vào shared. Khi đổi filter, cập nhật query params, query key, pagination reset, kiểm tra Enter/click và không gửi request ngoài ý muốn. Kiểm tra empty/error/loading, overflow mobile, action confirmation và keyboard.

## 4. Shared component, hook, utility

Tìm trong src/cms/components, src/shared trước. Chỉ extract khi có trách nhiệm rõ hoặc tái sử dụng thật. Props typed, không import feature từ shared; styles colocated. React workflows vào hook, phép biến đổi thuần vào lib/utils. Test các consumer sau khi đổi interface.

## 5. Thêm layout bài viết

Đọc [article contract](../article-layout-contract.md) và code src/article/contracts/article-layout.ts, registry/article-layout-registry.ts, renderer/article-renderer.tsx, html/article-sanitize.ts. Registry hiện có editorial, photo-story, product-story version 1. Thêm key/schema/default factory, nhánh editor trong src/cms/features/posts/components/layout-content-form, renderer và CSS. Giữ tương thích document đã lưu theo key/version, sanitize HTML, không render raw HTML chưa kiểm tra. Test pnpm test:article-layouts và pnpm test:landing-journal; preview và đọc bài cũ/mới.

## 6. Thêm vị trí Banner

src/lib/banner/positions.ts là registry; hiện home_hero, home_gifting, about_hero và products_hero cũ không còn render. Thêm key/label/page/description sau khi thống nhất Backend; thêm điểm render trong Landing, kiểm tra CMS selector, query và helper revalidate ở src/lib/banner. Không xóa key legacy trước khi kiểm tra dữ liệu đã lưu. Test pnpm test:banners và pnpm test:landing-banners.

## 7. Mở rộng Theme

Đọc src/theme/contracts, colors, fonts, presets, runtime; CMS src/cms/features/themes và Landing src/landing/features/theme. Khi thêm token: schema/default, semantic mapping, contrast, CSS consumer, editor/import, activation/cache và fallback. Không đổi ý nghĩa token cũ mà không có migration. Test pnpm test:themes, pnpm test:theme, pnpm test:landing-theme; kiểm tra cả CMS preview và Landing. Xem [Theme notes](../theme-management-v1.md).

## 8. Sửa cart/checkout

src/landing/features/cart/{store,logic.ts,selection.ts,types.ts}; checkout/{hooks,store,utils,validation.ts,api,components}; src/lib/contracts/order và qr-payment. Đổi field theo contract, mapping, validation và receipt/session persistence. Đừng xóa session lock khi kết quả order chưa rõ: kiểm tra với Backend/CMS trước khi retry; bảo toàn các line chưa mua, không gửi double click. Delivery hiện yêu cầu BANK_TRANSFER; QR không khả dụng phải xử lý, chuyển khoản cần proof upload trước confirm. Test pnpm test:landing-cart, pnpm test:landing-checkout; kiểm tra reload/back, lỗi upload, timeout, thành công và lỗi Backend.

## 9. Sửa trạng thái/action đơn hàng

src/cms/features/orders/lib/order-views.ts là cấu hình FE: pending gồm PENDING_CONFIRMATION/NEED_CALLBACK, confirm/reject; delivery CONFIRMED, complete/reject; completed COMPLETED, detail; history REJECTED/COMPLETED, detail. Kiểm tra canPerformOrderAction và targetOrderStatus, types/schema, api, use-order-mutations, modal/columns. Không thêm transition chưa được Backend hỗ trợ. Test pnpm test:orders và báo cáo liên quan; smoke test trên staging, không sửa đơn thật.

## 10. Xóa chức năng an toàn

1. Xác định route, menu, feature, API handler, shared imports, query keys/cache, storage keys, tests, docs và dữ liệu phụ thuộc. Dùng git grep theo tên, route và endpoint.
2. Chốt có cần deprecate/redirect/migration cho link hoặc dữ liệu cũ; xác minh Backend và người sở hữu dữ liệu.
3. Gỡ navigation và entry point, rồi gỡ consumer/implementation không còn dùng. Không xóa shared code còn consumer hoặc dữ liệu Backend bằng thao tác FE.
4. Cập nhật contract, tests và docs. Chạy toàn bộ quality gate, kiểm tra route cũ và luồng liên quan.
5. Mở PR có rollback plan; giữ commit nhỏ để revert nếu cần.

## 11. Thay đổi API/dependency

API: phối hợp Backend trước, ưu tiên tương thích ngược khi triển khai lệch thời điểm; sửa validator, mapping, query keys, UI và tests. Dependency: kiểm tra Node/pnpm, release notes, cập nhật package.json và lockfile cùng nhau, review transitive changes, build/test; không nâng toàn bộ stack chỉ vì một lỗi. Xem [maintenance](maintenance.md).

