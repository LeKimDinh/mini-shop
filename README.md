# mini-shop

Phần quản lý đơn hàng của một shop nhỏ.

- Node.js 24 trở lên, chạy thẳng TypeScript, không cần cài thêm thư viện.
- Dữ liệu nằm trong SQLite (`node:sqlite`).

```
npm test
npm start
```

## Quy tắc nghiệp vụ

- Tiền là số nguyên, đơn vị đồng.
- Mã đơn có dạng `DH` và một số tăng dần, ví dụ `DH1`, `DH1024`.
- Đơn mới ở trạng thái `pending`. Từ đó chuyển sang `paid` hoặc `cancelled`.
- `paid` và `cancelled` là trạng thái cuối, không đổi nữa.

## Tài liệu

- [Cổng báo giao dịch ngân hàng](docs/cong-bao-giao-dich.md)
