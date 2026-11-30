# QA report — documentation V1.0 draft

## Kết quả

| Gate | Kết quả | Bằng chứng / giới hạn |
| --- | --- | --- |
| Base và audit | PASS | Branch từ `origin/main`; HEAD và commit audit đều là `67324a5ff60b15568bde79e02f54a3a02bdb5233` khi bắt đầu |
| SHA-256 DOCX đầu vào | PASS | Cả ba hash khớp `MANIFEST.json` trước chỉnh sửa |
| QA-01–QA-04 | PASS | README, docs index và hai câu trong CMS Guide đã cập nhật |
| QA-05 | KNOWN | pnpm trong package.json và CI chưa đồng nhất; không sửa trong PR docs |
| QA-06 / 136 screenshot | BLOCKED | Không có Backend test, account test hoặc fixture browser cô lập; không dùng production và không tạo ảnh giả |
| Dữ liệu nhạy cảm | PASS cho file đã thêm | Không thêm credential, token, cookie, PII, `.env` hoặc browser storage |
| TOC, layout và visual review | NOT RUN | Chỉ thực hiện sau khi chèn đủ ảnh bằng Word/render phù hợp |
| PDF | NOT RUN | Không xuất PDF draft thiếu screenshot |
| INT-01–INT-10 | NOT RUN | Không có môi trường tích hợp Backend an toàn |
| `pnpm typecheck` | PASS | Next route types và TypeScript hoàn tất |
| `pnpm lint` | PASS | ESLint hoàn tất không lỗi |
| `pnpm test` | FAIL (baseline source) | 320 PASS, 5 FAIL trên 325 test; không sửa app trong PR docs |
| `pnpm validate:navigation` | PASS | Navigation và priced-product contracts hợp lệ |
| `pnpm build` | PASS | Next.js 16.4.6 Turbopack production build hoàn tất sau khi cấp quyền mạng/local process cần thiết |
| `pnpm build:offline` | PASS | 0 Backend request trong build với mock Backend local của script |
| `pnpm exec next build --webpack` | PASS | Kiểm tra bổ sung sau lỗi sandbox/Turbopack ở lần chạy đầu; không thay thế kết quả `pnpm build` chính thức |
| CI trên Draft PR #63 | FAIL (baseline tests) | Install, TypeScript, ESLint, navigation, production build và offline build PASS; bước Automated tests FAIL cùng nhóm lỗi baseline đã tái hiện local |

## Kiểm kê screenshot

| Tài liệu | DONE | BLOCKED | Tổng |
| --- | ---: | ---: | ---: |
| CMS User Guide | 0 | 56 | 56 |
| Landing User Guide | 0 | 41 | 41 |
| E2E Business Workflow Guide | 0 | 39 | 39 |
| Tổng | 0 | 136 | 136 |

Không marker nào bị xóa để che thiếu ảnh. Marker không gắn ID trong phần hướng dẫn tác giả không được tính là screenshot thứ 137/42/57.

## Baseline test failures

`pnpm test` thất bại ở năm assertion thuộc source/test hiện có, không nằm trong diff tài liệu và không được sửa trong PR này:

1. `CMS contains no native confirmation calls`: `banner-modal.tsx` vẫn chứa `window.confirm`.
2. `login continues using the existing credentials contract and safe redirect`: test chờ lời gọi trực tiếp nhưng source bọc login bằng `withPageLoading`.
3. `theme toolbar uses the shared responsive filter group`: test chờ `filters.isActive`, source dùng draft filter.
4. `category listing links to unfiltered search next to the product count, not the homepage header`: assertion text không khớp source hiện tại.
5. `Landing has no quotation feature, quote card branch, or mock product dataset`: test đọc file `discovery-featured-card.tsx` không còn tồn tại.

Các lỗi này cần PR kỹ thuật riêng; kết quả trên không phải bằng chứng kiểm thử tích hợp Backend.

## Điều kiện gỡ blocker

1. Cấp origin Backend test/staging rõ ràng, không fallback production.
2. Cấp account test qua kênh an toàn và xác nhận role/permission cần dùng.
3. Chuẩn bị dữ liệu test hoặc cho phép fixture/mock browser cô lập cho đủ trạng thái trong manifest.
4. Chụp, rà soát thông tin nhạy cảm, chèn ảnh, cập nhật phụ lục F và TOC.
5. Render/review đủ ba DOCX, xuất và kiểm tra ba PDF trước khi đổi trạng thái phát hành.
