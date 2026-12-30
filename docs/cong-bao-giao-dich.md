# Cổng báo giao dịch ngân hàng

Cổng theo dõi tài khoản ngân hàng của shop. Mỗi khi có giao dịch, cổng gửi một request `POST` tới địa chỉ đã đăng ký.

## Request

Header `X-Signature` là HMAC-SHA256 của **nguyên văn body**, viết dạng hex, dùng khóa bí mật chung.

```json
{
  "transactionId": "GD-20261230-000123",
  "direction": "in",
  "amount": 250000,
  "content": "MBVCB.7712.DH1024 chuyen tien",
  "occurredAt": "2026-12-30T09:15:00+07:00"
}
```

| Trường | Ý nghĩa |
|---|---|
| `transactionId` | Mã giao dịch, mỗi giao dịch ngân hàng có một mã duy nhất |
| `direction` | `in` là tiền vào, `out` là tiền ra |
| `amount` | Số tiền, số nguyên dương, đơn vị đồng |
| `content` | Nội dung chuyển khoản. Ngân hàng có thể đổi chữ hoa/thường và thêm chữ ở trước, ở sau |
| `occurredAt` | Thời điểm giao dịch. Một số ngân hàng không cung cấp, khi đó là `null` |

## Trả lời

- Trả HTTP 200 trong vòng 5 giây để báo đã nhận.
- Với mọi mã khác, hoặc khi quá 5 giây, cổng gửi lại tối đa 8 lần trong 24 giờ.
- Một giao dịch có thể được gửi nhiều hơn một lần, kể cả khi shop đã trả 200.
