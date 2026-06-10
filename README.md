# landingPage-ui-admin

Trang admin tĩnh giúp chỉnh sửa nội dung và thư viện ảnh của landingPage thông qua backend `landingPage-be` (TiDB + Cloudinary).

## Kiến trúc
- HTML/CSS/JS thuần, dễ deploy lên bất kỳ static host (Vercel, Netlify, GitHub Pages, Railway Static, ...).
- Giao tiếp với API qua biến `lp_api_base` lưu trong `localStorage`. Mặc định là `https://your-railway-app.up.railway.app` – hãy click vào chip trạng thái ở góc phải để đổi.
- Các endpoint sử dụng:
  - `GET /api/content` + `PUT /api/content`
  - `GET /api/images` + `POST/PUT/DELETE /api/images`
  - `GET /api/options` + `POST /api/options`
  - `GET /api/options/:slug`, `PUT /api/options/:slug`, `DELETE /api/options/:slug`
  - `PUT /api/options/:slug/items` (upsert theo nhóm)

## Chạy local
```bash
cd landingPage-ui-admin
python3 -m http.server 4173 # hoặc bất kỳ static server nào
# mở http://localhost:4173
```
- Nhấn vào badge "Disconnected" để nhập URL backend thực tế (ví dụ `https://lp-be-production.up.railway.app`).

## Tính năng
- CRUD text block (section hero/services/contact, ...): thêm mới, duplicate, xóa ngay trên UI rồi "Lưu tất cả".
- Tạo ảnh mới bằng upload file hoặc chỉ nhập URL; preview gallery dạng card.
- Modal chỉnh sửa ảnh, xóa ảnh, đồng bộ width/height.
- Toast feedback, indicator trạng thái API.
- Khối "Option groups" để quản lý 7 nhóm câu hỏi khảo sát (rooms, styles, colour combo, habits, ...):
  - Thêm/xóa nhóm, chỉnh slug/title/multi-select.
  - Upsert các lựa chọn kèm `image_url`, `accent_color`, `metadata` JSON (để lưu icon, màu phụ, variants...).

## Tùy biến/ bảo mật
- Đây là trang nội bộ nên nên deploy trên subdomain riêng và đặt Basic Auth / Cloudflare Access.
- Nếu backend có auth header (Bearer token), chỉ cần chỉnh sửa hàm `fetchJSON` trong `app.js` để thêm header.
# landing-page-admin
