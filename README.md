# Meme Fighter

Game đối kháng 1 vs 1 chạy trên trình duyệt. Có năm nhân vật Doge, Gigachad, Safecracker, Spin Cat và Cocky: đánh với máy (Dễ, Vừa, Khó), 2 người 1 máy và luyện tập.
Chưa có chơi online.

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
- **U**, **A/D + U**, **W + U**, **S + U**: bốn chiêu khác nhau; **U** trên không là chiêu thứ năm. Vài chiêu có đòn thứ hai, bấm **U** lần nữa. Chiêu đã trúng thì nối được sang chiêu khác.
- **K rồi I** (hoặc cùng lúc): tuyệt chiêu trên không, tốn 1 vạch nộ, mỗi lần nhảy một lần. **S + I** dưới đất: đại chiêu, tốn 3 vạch nộ. **A/D + J** khi đứng sát: vật, phá được thế đỡ. **L** khi nằm sàn: bật dậy nhanh.
- **W + I**: chiêu hỗ trợ, tốn 1 vạch nộ (hồi máu, tăng sức, tàng hình). **J + K** cùng lúc khi đủ 3 vạch: biến hình 12 giây (Gigachad không có biến hình). Đang biến hình thì **S + I** chỉ tốn 1 vạch, nhưng đánh xong là hết biến hình.
- **S + L**: áp sát đối thủ, cũng dùng để huỷ động tác sau khi đòn hoặc chiêu trúng, rồi đánh tiếp; trên không thì lao xuống. **W + L**: lướt chéo lên.
- Combo mẫu: J J, W + J, K, J J, U. Mỗi nhân vật có khoảng 20 combo, xem trong **How to play**.
- Bấm sớm tới 10 khung (khoảng 0,17 giây) vẫn được tính. Mỗi chiêu và đòn nặng chỉ dùng được một lần trong một combo, dùng lại thì đối thủ ngã.
- Chỉ đỡ được phía trước mặt; đang giữ S thì bấm A hoặc D để quay. Đỡ và lướt tốn thể lực (thanh xanh lá), đỡ tới cạn thì vỡ thủ và choáng.
- `Esc` tạm dừng, `F1` hiện khung va chạm. Tắt Unikey trước khi chơi. Đổi phím trong Settings.
- Phím tắt của trình duyệt bị chặn khi chơi. Riêng Ctrl+W, Ctrl+T, Ctrl+N chỉ chặn được khi bấm **Fullscreen** (Chrome, Edge); giữ `Esc` để thoát toàn màn hình.
- Chữ trong game là tiếng Anh. Đỡ đòn cũng được cộng nộ.

| | Doge (hiếu động) | Gigachad (trâu) | Safecracker (ranh ma) | Spin Cat (phân thân) | Cocky (gà chọi, chỉ đánh bằng chân) |
|---|---|---|---|---|---|
| U | Boomerbone: xương trúng cả lúc bay đi lẫn lúc bay về, giữ U là Fetch! (chớp tới chỗ xương, hất đối thủ lên) | đấm "Loading...": giữ để gồng; trúng là địch đứng hình thật lâu, gồng đầy thì bay | Child Lock: quăng xích có ổ khoá, trói đứng tại chỗ và khoá U 3 giây | Cat Sandwich: phân thân chạy từ sau lưng tới, kẹp hai bên | Bag Head: ném túi cói trùm lên đầu, trúng rồi bấm U nữa là bay tới đạp |
| A/D + U | Zoomies: chạy xuyên qua đối thủ nhiều vòng, sau đó nhanh hơn 5 giây | Wall Delivery: túm (cả người đang khựng), bế chạy rồi quật nảy lên | Back Door: qua cửa ra sau lưng rồi đạp cửa trúng họ, giữ U là vặn núm hất lên | giống U | Extra Crispy: tràng đá liên hoàn đẩy địch đi |
| W + U | tên lửa chở cả hai lên trời, giữ U là Bad Landing: dộng bụng xuống, địch nảy sàn, nối tiếp được | chụp người đang bay hay đang khựng, cắm đầu xuống; giữ U là hút lại bằng quai hàm | Grappling Key: móc trúng thì giật cả hai lên trời, nối J J U | Spin Up: xoay bay lên, U nữa là Big Spin | Chickens Can Fly: đạp địch bay lên trời, U nữa là gót chân bổ xuống |
| S + U | thả Doge giả phát nổ, bấm nữa thì tự kích nổ | gồng cơ: khí nổ hất địch lên, ai đánh vào thì bị phản đòn | đặt két bẫy, ngậm họ rồi nhả lên; trên không: Key Drop đóng đinh xuống sàn | OIIA!: hét hai nhịp, U nữa là hét to hơn | Scratch Ticket: bới đất, bụi làm địch loạng choạng; trên không: đẻ trứng nổ |
| W + I | ăn vặt, hồi 150 máu | 6 giây: tay dài hơn, đòn thường không bị cắt, đau hơn 10%, hút máu | tàng hình 4 giây | Moon Spin: hai con mèo ném cả mặt trăng xuống | Cock-a-Doodle-Boom: gáy, giữ càng lâu càng mạnh, đang gáy mà bị đánh là mất hết |
| J + K | Swole Doge, bộ đòn khác hẳn: sóng BONK, húc tàu hoả, vòi rồng lửa kéo người vào, đạp từ mặt trăng, Swole Storm, mưa thiên thạch, phim riêng PLANET BONK | không có | Day Job: kỹ sư đánh xa bằng thước gấp, thước dây kéo người lại, bản vẽ, con dấu khổng lồ, dàn giáo đội lên trời, quả tạ, máy bay giấy | OIIA Overdrive: mèo vàng, bộ chiêu mới hẳn: vuốt vàng năm nhát, chớp ra sau lưng, sao chổi, Falling Sun, S + I là luồng nắng dài hết màn hình | Grandpa Mode, lão gà miền Tây: ném nón xoáy, đi xuyên qua rồi đòn mới nổ, quàng khăn quật qua đầu, rải thóc gọi gà con, ngồi nón đáp xuống, trà đá hồi máu, một cú đá hết màn hình, túi khổng lồ, phim riêng Gone Fishing |

## Sân đấu

Đánh với máy và 2 người thì mỗi sân có luật riêng; luyện tập là sân phẳng. Thứ của sân đỡ được bằng S, không bao giờ là đòn kết liễu.

| Sân | Luật |
|---|---|
| Honk Honk Alley | hẻm Sài Gòn xế chiều: ngỗng chở hàng chạy ngang, có báo trước: đỡ hoặc nhảy qua |
| Sack Race Mill | nhà máy xay lúa miền Tây giữa trưa: sàn là băng chuyền, chạy một lúc, nghỉ, rồi đổi chiều |
| Banyan Moon | cây đa chú Cuội trên cung trăng: trọng lực thấp, nhảy bổng |
| Frozen Paddy | ruộng bậc thang Sa Pa sáng sương giá: sàn băng trơn, còn đà trượt |
| Soggy Old Town | phố cổ Hội An đêm mùa nước lên: lội nước, chạy và lướt chậm |
| Totally Fine Grill | quán bún chả Hà Nội quá lửa lúc chạng vạng: máu rỉ dần (không xuống dưới 60), cột lửa phụt hai bên |

Gigachad là đô vật: không có đạn, chuỗi J ba nhát làm địch khựng để vật tiếp, S + J dậm sàn hai bên, I đi bộ tới đặt một ngón tay lên trán rồi búng (đòn đánh không cản được). Mỗi lần vật trúng đau thêm 3%, tối đa 5 lần.

## Kiểm tra

```bash
npm run check    # kiểu dữ liệu, lint, test
npm run e2e      # chơi thử tự động trên Chrome
```

Kế hoạch và thiết kế: [docs/superpowers/plans/2026-12-28-overview.md](docs/superpowers/plans/2026-12-28-overview.md)
