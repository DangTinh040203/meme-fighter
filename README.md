# Meme Fighter

Game đối kháng 1 vs 1 chạy trên trình duyệt. Bản MVP có Doge và Gigachad: đánh với máy (Dễ, Vừa, Khó), 2 người 1 máy và luyện tập.
Chưa có online, âm thanh; hình hiện tại chỉ là tạm.

## Chạy

Cần Node 26 trở lên.

```bash
npm install
npm run dev      # mở http://localhost:5173
```

## Phím

| | Di chuyển | Nhẹ | Mạnh | Chiêu |
|---|---|---|---|---|
| Người 1 | W A S D | J | K | L |
| Người 2 | phím mũi tên | Số 1 hoặc `,` | Số 2 hoặc `.` | Số 3 hoặc `/` |

- Giữ lùi để đỡ; ngồi đỡ đòn thấp, đứng đỡ đòn từ trên xuống.
- Chiêu, tới + Chiêu, lên + Chiêu, xuống + Chiêu: bốn chiêu khác nhau.
- Mạnh + Chiêu cùng lúc khi đầy thanh nộ: tuyệt chiêu.
- `Esc` tạm dừng, `F1` hiện khung va chạm. Tắt Unikey trước khi chơi. Đổi phím trong Cài đặt.

## Kiểm tra

```bash
npm run check    # kiểu dữ liệu, lint, test
npm run e2e      # chơi thử tự động trên Chrome
```

Kế hoạch và thiết kế: [docs/superpowers/plans/2026-12-28-overview.md](docs/superpowers/plans/2026-12-28-overview.md)
