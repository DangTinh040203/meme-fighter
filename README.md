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

Cách bấm theo kiểu Bleach vs Naruto.

| | Người 1 | Người 2 |
|---|---|---|
| Chạy | A D | ← → |
| Đỡ (giữ) | S | ↓ |
| Đánh | J | Số 1 hoặc `,` |
| Nhảy, bấm lần nữa để nhảy hai tầng | K | Số 2 hoặc `.` |
| Lướt | L | Số 3 hoặc `/` |
| Chiêu | U | Số 4 hoặc `;` |
| Tuyệt chiêu (1 vạch nộ) | I | Số 5 hoặc `'` |
| Thoát combo khi đang bị đánh (1 vạch nộ) | O | Số 6 hoặc `[` |

- **J J J J**: chuỗi 4 đòn khác nhau. **W + J**: hất tung. **S + J**: quét chân. **L rồi J**: đánh khi lướt. Trên không J J được hai đòn.
- **U**, **A/D + U**, **W + U**, **S + U**: bốn chiêu khác nhau; **U** trên không là chiêu thứ năm.
- **K rồi I** (hoặc cùng lúc): tuyệt chiêu trên không, tốn 1 vạch nộ, mỗi lần nhảy một lần. **S + I** dưới đất: đại chiêu, tốn 3 vạch nộ. **A/D + J** khi đứng sát: vật, phá được thế đỡ. **L** khi nằm sàn: bật dậy nhanh.
- **S + L**: áp sát đối thủ, cũng dùng để huỷ động tác sau khi đòn hoặc chiêu trúng, rồi đánh tiếp; trên không thì lao xuống. **W + L**: lướt chéo lên.
- Combo mẫu: J J, W + J, K, J J, U. Mỗi nhân vật có 6 combo trong **How to play**, thẻ **Doge combos** và **Gigachad combos**.
- Bấm sớm tới 10 khung (khoảng 0,17 giây) vẫn được tính. Mỗi chiêu và đòn nặng chỉ dùng được một lần trong một combo, dùng lại thì đối thủ ngã.
- Chỉ đỡ được phía trước mặt; đang giữ S thì bấm A hoặc D để quay. Đỡ và lướt tốn thể lực (thanh xanh lá), đỡ tới cạn thì vỡ thủ và choáng.
- `Esc` tạm dừng, `F1` hiện khung va chạm. Tắt Unikey trước khi chơi. Đổi phím trong Settings.
- Phím tắt của trình duyệt bị chặn khi chơi. Riêng Ctrl+W, Ctrl+T, Ctrl+N chỉ chặn được khi bấm **Fullscreen** (Chrome, Edge); giữ `Esc` để thoát toàn màn hình.
- Chữ trong game là tiếng Anh. Đỡ đòn cũng được cộng nộ.

## Kiểm tra

```bash
npm run check    # kiểu dữ liệu, lint, test
npm run e2e      # chơi thử tự động trên Chrome
```

Kế hoạch và thiết kế: [docs/superpowers/plans/2026-12-28-overview.md](docs/superpowers/plans/2026-12-28-overview.md)
