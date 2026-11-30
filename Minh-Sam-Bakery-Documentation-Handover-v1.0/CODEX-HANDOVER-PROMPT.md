# Prompt Codex — Phase 7: Documentation Release

Bạn là developer phụ trách bàn giao tài liệu Minh Sâm Bakery, repository `dnk22/minh-sam-bakery`. Hoàn thành Phase 7 trên branch riêng `docs/documentation-release-v1` (nếu đã tồn tại, kiểm tra và chọn tên không xung đột). Base là main mới nhất. Căn cứ audit tài liệu: `67324a5ff60b15568bde79e02f54a3a02bdb5233`. Đọc AGENTS.md, README.md, docs/README.md, docs/developer/ và toàn bộ file trong gói handover trước khi sửa. Không giả định commit audit vẫn là HEAD. Nếu HEAD thay đổi, review diff từ commit audit để xác định nội dung bị ảnh hưởng.

## 1. Phạm vi và nguyên tắc

- Ba DOCX đã hoàn chỉnh nội dung ở cấp FE/BFF source, chưa có screenshot. Giữ bố cục, các chương, phụ lục, sơ đồ, bảng biểu và nội dung đã xác minh. Chỉ chỉnh khi QA hoặc source mới chứng minh cần thay đổi. Không viết lại cả tài liệu.
- Markdown là nguồn chính của README và Developer Guide; DOCX là bản chỉnh sửa chính của ba hướng dẫn nghiệp vụ, PDF là bản đọc/phát hành. Không tạo thêm bản Markdown trùng lặp toàn bộ nội dung DOCX.
- Không sửa nghiệp vụ app, xóa route legacy, đổi package manager, chỉnh CI hay Backend trong PR tài liệu. Không tự merge PR. Báo riêng các lỗi phần mềm phát hiện.
- Không sử dụng tài khoản hoặc dữ liệu khách hàng production, không tạo đơn thật, không chuyển khoản thật, không sửa QR thật. Không đưa token, cookie, mật khẩu, thông tin cá nhân, ảnh chứng từ thật, file .env hoặc browser storage vào repository/log/screenshot.
- Không tuyên bố đã kiểm thử Backend nếu chỉ kiểm tra FE, mock hoặc source. SOP nội bộ, hoàn tiền, sản xuất, đối soát thủ công và phân quyền thực tế cần được chủ cửa hàng/Backend xác minh; giữ ghi chú giới hạn.

## 2. Chuẩn bị tài liệu và môi trường

1. Sao chép đúng ba DOCX từ thư mục `docs/` trong gói vào repo theo cấu trúc tương ứng. Kiểm tra SHA-256 với MANIFEST.json trước sửa. Không ghi đè các file khác trong repo. Duy trì đúng tên Landing phân biệt hoa/thường.
2. Đọc package.json, CI, .env.example. Dùng môi trường local/staging với Backend test được cấp rõ ràng; không để fallback origin production. Xác minh URL đích trước mọi thao tác mutation. Nếu không có Backend test hoặc account test, có thể dựng fixture/mock ở môi trường cô lập bằng interception browser automation, không thay app code production. Ghi rõ ảnh minh họa dữ liệu giả lập trong caption hoặc ghi chú, không coi mock là kiểm thử tích hợp. Nếu không thể tái hiện màn hình đúng, đánh dấu BLOCKED trong manifest thay vì tạo ảnh giả.
3. Ưu tiên Playwright hoặc công cụ browser được cấp để chụp screenshot thật của UI. Dùng desktop 1440×900 và mobile 390×844 làm viewport tham khảo, thay đổi khi cần để thấy đủ nội dung. Kiểm tra trạng thái loading/error/empty/success theo từng yêu cầu.

## 3. Hoàn thiện 136 screenshot

SCREENSHOT-MANIFEST.csv được trích từ các khung DOCX, có ID, đường dẫn file, route, yêu cầu và caption. CMS 56, Landing 41, E2E 39. Mã hình là khóa định danh; không ghép theo thứ tự trang cũ.

- Đọc route, requirement và caption của từng mã. Chuẩn bị fixture đủ biến thể, sản phẩm, đơn, trạng thái, QR thử nghiệm, bài viết, banner, theme, thông báo, account/role giả lập. Chụp đúng route và trạng thái đã mô tả. Không tự bịa UI, không dùng ảnh AI thay screenshot.
- Lưu screenshot theo ID, ví dụ `docs/assets/screenshots/cms/CMS-02-01-01.png`; tương tự `landing`, `e2e`. Chỉ lưu ảnh đã loại bỏ thông tin nhạy cảm; nếu dùng cùng ảnh cho hai tài liệu phải đúng yêu cầu của cả hai mã và ghi nguồn tương ứng.
- Thay khung bảng có marker `SCREENSHOT_PLACEHOLDER · <ID>` bằng ảnh inline, giữ tỷ lệ, không kéo giãn, không cắt mất control quan trọng. Không xóa nhầm các bảng nghiệp vụ hoặc phần hướng dẫn chèn ảnh. Giữ caption và mã hình (có thể đưa ID vào alt text/caption để truy vết). Chú thích thao tác bằng callout gọn nếu cần. Chèn ảnh trong vùng nội dung A4, đảm bảo chữ UI dễ đọc khi in hoặc xem PDF.
- Ghi `status=DONE` chỉ khi ảnh đã chèn và kiểm tra; điền `image_path`, `evidence` (môi trường, viewport, fixture/mock hay Backend test, ghi chú). Dùng `BLOCKED` và nguyên nhân nếu không thể làm. Không bỏ marker để che thiếu ảnh. Không nhầm các lần xuất hiện marker trong phần hướng dẫn với khung thật.
- Đổi phần hướng dẫn Codex trong phụ lục F của mỗi bản phát hành thành chỉ mục hình/ghi chú nguồn screenshot phù hợp; giữ 6/6/7 phụ lục tương ứng và cập nhật mục lục. Không để chỉ dẫn dành cho tác giả trong bản đọc cuối nếu không cần.

## 4. Sửa các vấn đề QA tài liệu

Đọc QA-AND-RELEASE-CHECKLIST.md. Xử lý QA-01 đến QA-04: bỏ dòng nhắc module báo giá trong README (giữ lưu ý RBAC độc lập); cập nhật docs/README.md, nguồn chỉnh sửa chính và đường dẫn có thật; chuẩn hóa CMS Guide về độ chênh lệch 30 ngày giữa hai mốc, gồm hai câu ở chương đơn hàng và xử lý lỗi. Không sửa pnpm/CI ở PR này. Không tuyên bố đã fix lỗi tích hợp INT-01…INT-10; nếu có test môi trường an toàn, ghi kết quả và bằng chứng riêng, nếu không ghi NOT RUN.

## 5. Dàn trang, kiểm tra và xuất PDF

- A4; Noto Serif cho heading, Noto Sans cho body; cỡ chữ văn bản tối thiểu 12 pt, kể cả caption, bảng, header/footer; line spacing 1.5. Giữ màu Burgundy–Gold, header/footer, số trang, cấu trúc chương. Không giảm cỡ chữ hoặc nén dòng để ép số trang cũ. Số trang sẽ thay đổi sau khi thêm ảnh.
- Cập nhật TOC field thật và cached display/page numbers, giữ hyperlink/bookmark. Trong Word có thể Update entire table; khi tự động hóa bằng LibreOffice UNO phải xác minh index, page fields và liên kết sau save/export. Không chỉ bật updateFields rồi coi mục lục đã cập nhật. Kiểm tra các hình, bảng không bị chia sai trang, heading/caption không bị lẻ, không có trang trắng ngoài chủ đích, font tiếng Việt đúng.
- Render lại đủ ba tài liệu, kiểm tra trực quan tất cả trang. Dùng công cụ DOCX/PDF phù hợp có sẵn; nếu thiếu font hoặc trình render, ghi blocker, không tạo PDF thiếu chính xác. Xuất PDF cùng tên stem và cùng thư mục DOCX; kiểm tra tìm kiếm/copy tiếng Việt, số trang, hyperlink, file mở được. Không commit ảnh render từng trang hoặc PDF trung gian.
- Xác nhận 136 ID đã xử lý, 0 khung placeholder chưa hoàn thành ở bản phát hành; đảm bảo các liên kết README/docs có đích tồn tại. Kiểm tra dữ liệu nhạy cảm và metadata. Lưu log kết quả QA ở `docs/release/v1.0/` (manifest đã cập nhật, release notes, báo cáo QA gọn); không commit file tạm, account, fixture có dữ liệu thật.

## 6. Bàn giao và PR

- Nếu tất cả release gate đạt, cập nhật docs/README.md liên kết DOCX/PDF và trạng thái phát hành V1.0. Nếu còn blocker, chỉ ghi bản dự thảo, không ghi “đã phát hành” và không xuất PDF giả hoàn chỉnh. Giữ ghi chú giới hạn kiểm thử Backend. Có thể mở draft PR khi còn blocker, với danh sách cụ thể.
- Git diff --check; review phạm vi thay đổi, kiểm tra links và binary file. Không thay đổi app code hoặc CI để làm pass. Chạy quality gate theo AGENTS.md/CI nếu môi trường cho phép; ghi rõ lệnh, PASS/FAIL/NOT RUN và nguyên nhân. Kiểm tra CI thực tế sau push; không khẳng định PASS khi chưa có kết quả.
- Commit theo nhóm hợp lý, push branch và mở PR base main. Title đề xuất: `docs: finalize Minh Sam Bakery documentation v1.0`. Không merge. PR body có commit audit và HEAD, danh sách file, số screenshot đã chèn/chưa chèn theo tài liệu, QA-01…06, INT-01…10, kiểm tra định dạng/link, kết quả build/test nếu có, blockers và hướng dẫn rollback (revert docs PR).
- Trả về báo cáo: branch, commit, PR URL, số trang thực tế của từng DOCX/PDF, số ID DONE/BLOCKED, kết quả kiểm tra, danh sách giới hạn và bước cần người dùng quyết định. Không báo hoàn tất nếu còn thiếu screenshot hoặc PDF, không tạo giao dịch thật để đạt chỉ tiêu.
