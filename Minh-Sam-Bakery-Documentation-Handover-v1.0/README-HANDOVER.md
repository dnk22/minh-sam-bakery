# Minh Sâm Bakery — Documentation handover V1.0

**Trạng thái:** Bản bàn giao cho Codex; chưa phải bản phát hành cuối cùng. 3 DOCX đã soạn nội dung, đang chờ 136 screenshot và xử lý QA-01–04. Không kèm PDF cuối vì chèn ảnh sẽ làm thay đổi số trang và mục lục.

**Repository:** https://github.com/dnk22/minh-sam-bakery  
**Commit audit:** `67324a5ff60b15568bde79e02f54a3a02bdb5233`  
**Ngày bàn giao:** 30/11/2026

## Cấu trúc gói và đích trong repository

```
docs/
  user-guides/
    cms/Minh-Sam-Bakery-CMS-User-Guide-v1.0.docx
    landing/Minh-Sam-Bakery-Landing-User-Guide-v1.0.docx
  business-workflows/Minh-Sam-Bakery-E2E-Business-Workflow-Guide-v1.0.docx
CODEX-HANDOVER-PROMPT.md
QA-AND-RELEASE-CHECKLIST.md
SCREENSHOT-MANIFEST.csv
MANIFEST.json
README-HANDOVER.md
```

Các DOCX trong gói là bản đã bàn giao ở Phase 3–5, sao chép nguyên byte. Không bao gồm bản Landing trùng tên viết hoa LANDING hoặc ảnh render trung gian. README và Developer Guide Markdown hiện nằm sẵn trên main; không sao chép đè bằng snapshot cũ. Cấu trúc thư mục trên là đề xuất đích cho PR bàn giao.

## Cách sử dụng

1. Giải nén gói vào thư mục tạm bên cạnh repo (không ghi đè toàn bộ repository).
2. Mở repo trong Codex, cung cấp đường dẫn thư mục gói đã giải nén, gửi nguyên nội dung CODEX-HANDOVER-PROMPT.md.
3. Cấp môi trường staging/Backend test, tài khoản thử nghiệm qua kênh an toàn nếu có. Nếu không có, dùng fixture/mock cô lập và ghi rõ giới hạn. Không cung cấp credentials trong prompt hoặc repo.
4. Codex tạo branch, sao chép DOCX, chèn ảnh theo CSV, xử lý QA, cập nhật mục lục, render, xuất PDF, cập nhật index và tạo PR. Khi còn blocker, chỉ bàn giao bản draft có trạng thái rõ ràng.

## Kiểm kê

| Tài liệu | Trang trước chèn ảnh | Chương | Phụ lục | Screenshot |
|---|---:|---:|---:|---:|
| CMS | 57 | 18 | 6 | 56 |
| Landing | 46 | 14 | 6 | 41 |
| E2E | 59 | 14 | 7 | 39 |
| Tổng | 162 | 46 | 19 | 136 |

Số trang là số từ các bản bàn giao trước, sẽ đổi khi chèn screenshot. Danh sách 136 khung được trích trực tiếp từ DOCX, không phải ước tính; đủ route và caption, không trùng ID. MANIFEST.json có SHA-256 của từng DOCX nguyên gốc.

## Kết quả cần nhận từ Codex

- 3 DOCX hoàn chỉnh và 3 PDF cùng stem, đúng thư mục.
- Screenshot assets đã kiểm tra và manifest cập nhật; release notes/báo cáo QA.
- README, docs/README.md cập nhật đúng trạng thái. PR chưa merge để review.

Không có screenshot, PDF cuối, thay đổi source hay PR mới được tạo trong bước đóng gói này. Chưa chạy kiểm thử tích hợp Backend. Các SOP vận hành thủ công cần xác nhận với cửa hàng. Đọc QA-AND-RELEASE-CHECKLIST.md để xử lý trước khi phát hành.
