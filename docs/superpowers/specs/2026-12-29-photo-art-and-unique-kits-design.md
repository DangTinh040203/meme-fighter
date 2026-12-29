# Hình thật và bộ chiêu riêng cho từng nhân vật

Ngày 29/12/2026. Bổ sung cho `2026-12-28-meme-fighter-design.md` (mục 17, 17.1, 17.2). Chỗ nào khác nhau thì theo bản này.

## 1. Vì sao làm

Chủ dự án nói:
- Chiêu của các nhân vật na ná nhau, không đa dạng như Bleach vs Naruto (BvN). Muốn có tàng hình, hồi máu, tăng tốc và nhiều chiêu lạ hơn.
- Gigachad và Safecracker quá hoạt hình. Muốn giống đúng ảnh meme trên Google và đúng ảnh người bạn. Doge thì đã đẹp.
- Hình tạo bằng AI của GCP.

Nguyên nhân nằm trong code: Doge và Safecracker gần như chung một khuôn (U bắn, A/D+U lao tới, W+U bay lên, S+U đập), và không nhân vật nào có chiêu để lại tác dụng sau khi động tác kết thúc.

## 2. Mục tiêu

- Nhìn bộ chiêu là biết ngay ai: Doge **tăng động**, Gigachad **trâu**, Safecracker **lén lút**.
- Mỗi nhân vật có ít nhất ba chiêu mà hai người kia không có.
- Gigachad và Safecracker trông như ảnh chụp, cùng kiểu với Doge.
- Combo vẫn không vô hạn, ba mức máy đánh vẫn đúng độ khó như hiện tại.

**Không làm đợt này:** trợ thủ (phím O lúc rảnh tay như BvN), nhân vật thứ tư, chơi online, sửa hình của Doge.

**Coi như hỏng nếu:** hình bị méo hoặc mỗi dáng một mặt; tàng hình làm người chơi cùng máy không biết mình đang ở đâu; hồi máu khiến trận kéo dài vô tận.

## 3. Các cách đã cân nhắc

**Hình**
1. *Cắt đầu thật dán lên thân vẽ.* Rẻ, nhưng bản cũ đã làm vậy và nhìn rất giả.
2. *Chỉ dùng ảnh thật có sẵn.* Đúng người nhất, nhưng một nhân vật cần hơn 100 dáng mà chỉ có vài tấm.
3. **Đã chọn: AI tạo mọi dáng từ ảnh thật.** Doge đang làm theo cách này. Đã thử mỗi người một tấm bằng `gemini-3-pro-image`, ra đúng người.

**Chiêu**
1. *Giữ khuôn cũ, đổi số và hiệu ứng.* Nhanh nhưng vẫn na ná nhau.
2. *Viết lại toàn bộ chiêu.* Phải làm lại hết combo, máy đánh và cảnh tuyệt chiêu đang chạy tốt.
3. **Đã chọn: giữ chiêu đang hay, thay những ô bị trùng khuôn**, thêm một ô mới (W+I) và biến hình (J+K).

## 4. Lấy ý gì từ BvN

Từ bài viết và từ việc mở thử bản 2.6:

| BvN | Vào game mình |
|---|---|
| Obito: U không gây đòn, hiện ra sau lưng đối thủ | Safecracker, A/D+U |
| Obito dạng 2: U hút đối thủ lại | Gigachad, W+U |
| Itachi: phân thân nổ, chặn được cả đạn | Doge, S+U |
| Orihime, Karin: W+I hồi máu, Karin hồi chậm nên dễ bị phá | Doge, W+I |
| Kon, Yachiru: tăng sức đánh | Gigachad, W+I |
| Yoruichi, Sai: tăng tốc | Doge, A/D+U |
| Nộ đầy 3 vạch bấm J+K để biến hình | cả ba |

Tàng hình và két sắt làm bẫy là ý của chủ dự án và của mình, bài viết không nhắc. Chỉ lấy ý về cơ chế, không lấy hình, tên hay nhân vật của BvN.

## 5. Bộ chiêu

Tên hiện trong game bằng tiếng Anh. Số là giá trị khởi điểm, chỉnh lại theo test cân bằng. 60 khung = 1 giây. Chiêu không có trong bảng thì giữ nguyên.

### 5.1 Doge: tăng động

| Phím | Chiêu | Luật |
|---|---|---|
| A/D+U | **Zoomies** | Ra 6 khung, thu 8. Trong 5 giây: chạy +40%, lướt +25%, có bóng mờ phía sau. Đang Zoomies mà bấm L rồi J thì ra cú lao ba nhịp Much Zoom cũ |
| S+U | **Much Decoy** | Doge nhảy lùi 60 px, để lại một Doge giả trong 4 giây. Đối thủ đánh trúng hoặc chạm vào thì nó nổ: 70 sát thương, hất tung, đỡ được. Đạn bắn trúng thì đạn mất, Doge giả tan, không nổ. Mỗi lúc một con |
| W+I, 1 vạch | **Snack Break** | Ngồi ăn 90 khung, hồi dần tổng cộng 150 máu. Trúng đòn thì dừng, phần chưa hồi mất luôn |
| J+K, 3 vạch | **Swole Doge** | 12 giây: đòn thường +20% sát thương, tầm +20%, chạy chậm 10%, mỗi chiêu chịu được một đòn không bị ngắt |

BONK dưới đất (S+U cũ) bỏ. BONK trên không và cú kết của I vẫn còn.

### 5.2 Gigachad: trâu

| Phím | Chiêu | Luật |
|---|---|---|
| W+U | **Gravity of the Jawline** | Ra 14 khung, bất tử khung 1–6 để vẫn chống được người nhảy vào. Hút đối thủ phía trước trong 260 px, cả khi đang bay, về còn 50 px; 30 sát thương. Bị đỡ thì chỉ kéo nửa đường. Hút trúng rồi bấm U lần nữa thì ra Jawline Uppercut cũ |
| W+I, 1 vạch | **Sigma Grindset** | 6 giây: sát thương +20%, hồi máu bằng 30% sát thương gây ra, chạy chậm 15% |
| J+K, 3 vạch | **Ascended** | 12 giây: to gấp 1,25 lần (cả vùng ăn đòn cũng to theo), mọi đòn chịu được một đòn không bị ngắt, nhận ít hơn 15% sát thương, không nhảy tầng hai |

### 5.3 Safecracker: lén lút

| Phím | Chiêu | Luật |
|---|---|---|
| A/D+U | **Back Door** | Ra 10 khung, thu 8, không gây sát thương. Biến mất rồi hiện ra sau lưng đối thủ, cách 45 px, quay mặt về họ. Tốn 200 thể lực. Nối được từ đòn thường đã chạm. Đối thủ sát tường thì đứng sát tường và đẩy họ ra |
| S+U | **Safe Trap** | Đặt két cách 70 px phía trước, tồn tại 6 giây. Đối thủ đứng dưới đất chạm vào thì bị nhốt 45 khung, 40 sát thương, rồi văng lên. Nhảy qua được, bắn đạn vào thì két vỡ. Mỗi lúc một cái, mỗi combo chỉ nhốt một lần |
| W+I, 1 vạch | **Nobody Home** | Tàng hình 4 giây. Ra đòn hoặc trúng đòn là hiện hình. Đòn đầu tiên từ lúc tàng hình +30% sát thương |
| J+K, 3 vạch | **Day Job** | Tháo mũ, thành kỹ sư áo trắng, 12 giây: U bắn ba phát liền, két bật ra ngay lập tức, tầm đòn thường +25% (thước cuộn), chạy +10% |

### 5.4 Luật chung

- **W+I** là ô mới, tốn 1 vạch, chỉ dùng dưới đất. Trước đây W+I ra chiêu I; giờ I ở mọi hướng còn lại vẫn như cũ.
- **J+K** bấm cách nhau không quá 2 khung, chỉ khi rảnh tay dưới đất và đủ 3 vạch. Thiếu nộ thì J và K chạy như thường. Vậy 3 vạch có hai cách tiêu: S+I đánh một phát thật đau, hoặc J+K mạnh lên lâu dài.
- Đang biến hình thì không tích nộ. Hết hiệp hoặc hết giờ thì về dạng thường.
- Các tác dụng kéo dài đếm bằng khung hình, dừng khi khựng đòn và khi đang chiếu cảnh tuyệt chiêu. Dùng lại chiêu khi còn tác dụng thì tính giờ lại từ đầu, không cộng dồn.
- Tàng hình: cả hai người thấy một bóng rất mờ và bụi dưới chân, vì chơi chung một màn hình. Đối thủ không tự quay mặt về phía người tàng hình, và S+L không tự bám theo.
- Máy đánh không được "thấy" người tàng hình: nó chỉ nhớ chỗ cuối cùng còn thấy.

## 6. Hình

- **Gigachad:** ảnh mẫu là tấm gốc của meme. Đen trắng như meme. Cởi trần, quần thể thao đen, không găng. Người to hơn bản thử.
- **Safecracker:** ảnh mẫu là tấm ngồi trước két: mũ trùm đen hở mắt, cởi trần, quần đùi đen, chân đất. Dáng người giữ đúng như ảnh, không thêm cơ hay mỡ. Dạng Day Job dùng hai tấm áo sơ mi trắng, quần tây đen.
- **Riêng tư:** không để tên thật, tên trường hay bằng khen của người bạn trong hình, code hay tài liệu. Ảnh gốc chỉ nằm trong `art-input/` (git bỏ qua). Hình đã dựng được đẩy lên repo riêng tư. **Trước khi đưa game lên web hoặc mở công khai repo thì phải hỏi lại:** người bạn có đồng ý không, và Gigachad là ảnh người thật có bản quyền.
- **Thứ tự làm:**
  1. Mỗi nhân vật một tấm gốc, chủ dự án xem và duyệt.
  2. Từ tấm gốc đã duyệt mới tạo các tấm dáng, mỗi tấm sáu hình, nền xanh lá phẳng, quay mặt sang phải.
  3. Xem từng tấm, tấm nào sai mặt, méo tay chân hay quay sai hướng thì làm lại.
- **Tên dáng giữ nguyên** như trong `tools/art/pictures/list.ts` để cảnh tuyệt chiêu chạy tiếp. Chỉ thêm dáng mới cho chiêu mới.
- Người chơi thứ hai cùng nhân vật thì đổi màu: Gigachad ánh vàng, Safecracker mũ và quần màu đỏ đậm.
- **Số lượng ước tính:** Gigachad khoảng 23 tấm, Safecracker khoảng 21, Day Job khoảng 8, chiêu mới và hiệu ứng khoảng 10. Tính cả làm lại thì khoảng 90 tấm, ước chừng 10–15 USD tiền credit GCP.

## 7. Phần kỹ thuật

- `packages/sim` vẫn chỉ dùng số nguyên và cho kết quả giống hệt nhau mỗi lần chạy. Không viết `if (char === ...)` trong lõi.
- **Trạng thái mới của nhân vật:** số khung còn lại của từng tác dụng (nhanh, mạnh, tàng hình), dạng đang dùng và số khung còn lại.
- **Vật trên sàn mới trong `GameState`:** Doge giả và két, mỗi người tối đa một. `cloneState` và `hashState` phải tính cả chúng.
- **Hành vi mới** (cạnh `dash`, `counter`…): `buff`, `heal`, `teleport`, `pull`, `placeObject`, `followUp`, `transform`. Mỗi loại một file trong `behaviors/`.
- **Ô chiêu mới:** `support` (W+I), `transform` (J+K).
- **Dạng biến hình** là lớp thay đổi đặt trên dữ liệu nhân vật gốc, chỉ ghi phần khác.
- **Màn hình:** biểu tượng nhỏ cạnh thanh nộ cho tác dụng đang chạy, có vòng đếm ngược. How to play thêm W+I, J+K và combo mới.
- **Âm thanh:** mỗi chiêu mới một tiếng, mỗi lần biến hình một câu thoại, theo cách đang làm.
- **Máy đánh:** hồi máu khi máu thấp và đối thủ ở xa, dịch chuyển để phạt đòn hụt, đặt két khi đối thủ hay lao vào, né Doge giả và két, biến hình khi đủ nộ và đang an toàn. Dễ thì ít dùng, Khó thì dùng đúng lúc.

### Combo phải viết lại

Tám combo đang dùng chiêu bị thay: *Dig Site, Gym Membership, Moon Mission, Fetch!* của Doge và *Lost and Found, Breaking and Entering, Jackpot, Express Shipping* của Safecracker. Combo Gigachad kết bằng W+U thì thành W+U, U. Mỗi nhân vật có thêm ít nhất hai combo dùng chiêu mới, ví dụ Safecracker: J J, A/D+U ra sau lưng, J J, W+U.

## 8. Kiểm tra thế nào là xong

- Test cho từng luật ở mục 5, gồm cả: ăn đang dở bị đánh thì mất phần còn lại; đạn làm vỡ két; tàng hình hết khi ra đòn; J+K thiếu nộ thì không biến hình.
- Chạy hai lần cùng một chuỗi nút thì kết quả giống hệt, có đủ vật trên sàn và biến hình.
- Bấm loạn vẫn không có combo vô hạn. Giới hạn sát thương combo như mục 17.2; khi đang có tác dụng hay biến hình thì được cao hơn tối đa một phần tư.
- Hồi máu: hai máy mức Khó đánh nhau, số hiệp hết giờ không tăng quá 5 điểm phần trăm so với hiện tại (đo bản hiện tại trước khi sửa).
- Tỉ lệ thắng giữa ba nhân vật do máy cùng mức điều khiển nằm trong khoảng 40–60%.
- Xem hết bảng khung hình của Gigachad và Safecracker, rồi chơi thử trên trình duyệt trước khi báo xong.

## 9. Thứ tự làm

1. Tấm gốc của hai nhân vật, chờ duyệt. Song song: phần lõi (trạng thái, hành vi, nút mới) kèm test.
2. Tạo hết các tấm dáng. Song song: ghép bộ chiêu, combo mới, biểu tượng trên màn hình.
3. Đưa hình vào game, hiệu ứng, âm thanh, How to play.
4. Dạy máy đánh, chỉnh cân bằng, chơi thử.

Xong phần nào đẩy lên GitHub phần đó.

## 10. Những chỗ mình tự quyết, đổi được

- Gigachad quay lại đen trắng (bản hiện tại đang có màu).
- Biến hình kéo dài 12 giây chứ không giữ tới hết trận.
- Bỏ BONK dưới đất của Doge và Heavy Shipping, Invisible Dial của Safecracker.
- Jawline Uppercut thành cú thứ hai của W+U.
- Mọi con số ở mục 5.
