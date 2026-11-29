# AI proxy — AI Design Assistant

Trang trên **claude.ai** dùng Claude trực tiếp qua tài khoản người xem, không cần proxy.
Bản trên **GitHub Pages** là trang tĩnh, nên cần một proxy nhỏ giữ API key ở phía server.

## Cách cấu hình (Cloudflare Workers, gói miễn phí)

1. Tạo API key tại https://console.anthropic.com (không chia sẻ, không commit key).
2. `npm i -g wrangler` → `wrangler login`.
3. Trong thư mục này: `wrangler init` (chọn dùng `worker.js` có sẵn) rồi `wrangler deploy`.
4. Đặt biến môi trường:
   - `wrangler secret put ANTHROPIC_API_KEY`
   - Trong dashboard → Settings → Variables: `ALLOWED_ORIGIN=https://papaverace.github.io`,
     `MODEL_DEFAULT=<model id>` (tra tên model mới nhất tại https://docs.claude.com).
5. Mở `index.html`, tìm hằng `AI_ENDPOINT` và điền URL worker (ví dụ `https://aida-proxy.<tên>.workers.dev`).
6. Commit, push. Thanh trạng thái của trợ lý sẽ hiện "AI: API qua proxy".

## Lưu ý

- Mọi lượt gọi AI tính phí vào API key của bạn. Nên đặt giới hạn chi tiêu trong console.
- `ALLOWED_ORIGIN` chặn trang khác dùng proxy của bạn, nhưng không thay thế xác thực người dùng.
  Nếu cần giới hạn ai được dùng, hãy thêm đăng nhập (ví dụ Cloudflare Access).
- Trên GitHub Pages, phiên làm việc và bộ tiêu chí chỉ lưu trên trình duyệt của từng người (localStorage)
  và chưa có phân quyền; muốn đồng bộ và phân quyền cần thêm backend có tài khoản.
