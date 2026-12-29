# Meme Fighter: thiết kế

Ngày: 2026-12-28. Trạng thái: đã duyệt; thông số chi tiết là giá trị khởi điểm, sẽ chỉnh khi chơi thử. Những chỗ đổi sau khi lập kế hoạch và chạy thử bản nháp được liệt kê ở mục 16.

## 1. Ý tưởng và lý do

Game đối kháng 2D 1 vs 1 kiểu Street Fighter, chạy trên trình duyệt. Nhân vật là các meme nổi tiếng trên internet. Chủ dự án làm để chơi với bạn bè: không kiếm tiền, không phát hành công khai. Vì vậy dùng meme thoải mái, càng lầy càng tốt.

Chủ dự án chưa làm game bao giờ. Code sẽ do Claude (subagent) viết theo kế hoạch. Mọi thứ phải nằm trong file chữ (code, JSON, Markdown), không có bước nào cần kéo thả trong một editor có giao diện.

Thành công nghĩa là: gửi một link cho bạn bè → mở trình duyệt → tạo phòng hoặc vào phòng → đánh với nhau mượt, cười được. Ngoài ra chơi được với máy khi không có ai online.

## 2. Mục tiêu, không làm, phản mục tiêu

**Mục tiêu (bản đầu):**
- 2 nhân vật: Doge và Gigachad, mỗi con có 6 đòn thường, 4 chiêu đặc biệt và 1 tuyệt chiêu
- Chế độ: đánh với máy (3 mức), 2 người 1 bàn phím, luyện tập, online (tạo phòng / tìm phòng / vào bằng mã)
- Online mượt nhờ rollback netcode, kết nối thẳng P2P qua WebRTC
- Chạy trên trình duyệt máy tính (Chrome, Edge, Firefox), tải nhanh (bản build dưới 10 MB không tính âm thanh)

**Không làm (lúc này):** tài khoản/đăng nhập, bảng xếp hạng, ghép trận tự động theo trình độ, người xem, replay, điện thoại/cảm ứng, kiếm tiền, nhiều hơn 2 nhân vật (kiến trúc vẫn phải cho phép thêm dễ dàng, tối đa 8).

**Phản mục tiêu (có chạy cũng tính là thất bại):**
- Chơi online bị giật, đòn bị "dính", hoặc hai máy thấy hai trận khác nhau (desync)
- Điều khiển khó đến mức bạn bè chưa chơi game đối kháng không ra được chiêu
- Thêm nhân vật mới phải sửa lõi game thay vì chỉ thêm file dữ liệu nhân vật

## 3. Ràng buộc

- Chỉ chạy trên trình duyệt; online P2P dùng WebRTC DataChannel
- Hạ tầng trên GCP, chủ dự án có 300$ credit. **Lưu ý:** credit dùng thử hết hạn sau 90 ngày, và lúc đó mọi thứ trên GCP sẽ dừng nếu tài khoản chưa được nâng lên loại trả phí. Chi phí phải gần 0 để sau đó vẫn chạy được (xem mục 11)
- Người chơi ở Việt Nam → đặt máy chủ ở `asia-southeast1` (Singapore)
- Phần luật đánh phải **tất định** (deterministic): cùng trạng thái + cùng input → cùng kết quả, từng bit, trên mọi trình duyệt
- Bàn phím là chính; tay cầm (Gamepad API) là phụ

## 4. Các hướng đã cân nhắc

1. **Đã chọn: Phaser + TypeScript, luật đánh tự viết, rollback P2P.** Phaser nhẹ, làm cho web, toàn bộ là code nên subagent làm được từ đầu đến cuối. Luật đánh viết tách riêng bằng TS thuần, dùng số nguyên → tất định → rollback được. Máy chủ chỉ làm sảnh nên rẻ.
2. **Unity / Godot.** Bỏ. Bản web nặng, WebRTC trên web cần plugin, workflow dựa vào editor có giao diện. Vật lý của engine dùng số thực nên không tất định, đằng nào cũng phải tự viết luật đánh. Godot là phương án dự phòng tốt nhất nhưng vẫn kém Phaser cho mục tiêu này.
3. **Máy chủ chạy trận đấu (server-authoritative).** Bỏ. Mỗi input phải đi lên server rồi quay về nên trễ gấp đôi, tốn tiền máy chủ chạy liên tục, và vẫn cần dự đoán phía client.
4. **Lockstep chỉ chờ input (delay-based), không rollback.** Bỏ làm hướng chính vì mạng trễ là đánh bị dính. Tuy vậy rollback vẫn có độ trễ input cố định 2 khung hình, nên thực chất là lai giữa hai cách.

Chủ dự án đã chọn hướng 1 (chốt Phaser sau khi hỏi về Unity).

## 5. Kiến trúc tổng thể

Monorepo dùng npm workspaces, TypeScript strict:

```
packages/sim        luật đánh thuần TS: không Phaser, không DOM, không số thực, không ngẫu nhiên
packages/netcode    rollback + đồng bộ input, không phụ thuộc kiểu kết nối (transport-agnostic)
packages/protocol   kiểu dữ liệu tin nhắn giữa client và lobby, giữa 2 peer
apps/web            client Phaser + Vite: màn hình, vẽ, âm thanh, input, AI, WebRTC
apps/lobby          máy chủ sảnh Node.js + ws
infra/              script deploy GCP, cấu hình TURN
```

Luồng một khung hình:

```
Bàn phím/tay cầm/AI → InputFrame (bitmask) → [netcode: delay, dự đoán, rollback] → sim.step(state, p1, p2) → state mới
                                                                                                        ↓
                                                                     Phaser render đọc state (không bao giờ sửa state)
```

Quy tắc cứng:
- `packages/sim` không được import gì từ `apps/*`, Phaser, DOM hay `Math.random`/`Date`/`performance`. Có lint rule và test để chặn.
- Render chỉ đọc state. Hiệu ứng và âm thanh lấy từ danh sách `events` mà sim sinh ra trong mỗi bước (xem mục 8.6).
- AI là một "nguồn input" giống bàn phím, nằm trong `apps/web`, không nằm trong sim.

## 6. Mô phỏng (packages/sim)

### 6.1 Đơn vị và vòng lặp
- 60 bước mỗi giây, cố định. Phaser dùng accumulator: tích thời gian thật, đủ 16.67 ms thì gọi một bước, không tua bù quá 5 bước; render vẽ state mới nhất. Không nội suy giữa hai state ở bản đầu.
- Khung hình logic 640×360 px, vẽ trên canvas 1280×720 (phóng 2 lần) rồi co giãn theo cửa sổ, giữ tỉ lệ, làm mịn. Chữ tiếng Việt ở 360p không đọc được.
- Vị trí và vận tốc là số nguyên theo đơn vị **subpixel = 1/100 px**. Mọi phép chia dùng `Math.trunc` hoặc dịch bit; không có số thực trong state.
- Sàn đấu cố định rộng 640 px, camera đứng yên. Tường ở x = 20 px và x = 620 px. Hai nhân vật không đi xuyên qua nhau (đẩy nhau theo hộp va chạm thân).

### 6.2 State
State là object thuần, tuần tự hoá được (JSON-safe, chỉ có số nguyên, boolean, string, mảng). Có hàm `cloneState` nhanh (copy thủ công, không dùng structuredClone trong vòng lặp nóng) và `hashState` (FNV-1a 32-bit trên dữ liệu đã chuẩn hoá) để phát hiện desync.

Gồm: số khung hình, đồng hồ hiệp, hiệp hiện tại, số hiệp thắng, freeze (siêu dừng hình), mảng 2 fighter (vị trí, vận tốc, hướng mặt, máu, nộ, trạng thái hành động, đòn đang ra + khung hình thứ mấy, hitstun/blockstun còn lại, combo count, cờ bất tử…), danh sách projectile, danh sách events của bước vừa chạy.

### 6.3 Input
`InputFrame` là bitmask 8 bit: `LEFT, RIGHT, UP, DOWN, LIGHT, HEAVY, SPECIAL` (+1 bit dự trữ). Sim tự đổi trái/phải thành tới/lùi theo hướng mặt. Sim tự nhận biết "vừa bấm" bằng cách so với input khung hình trước (lưu trong state). Nút bấm được giữ trong bộ đệm 4 khung hình: bấm sớm trong lúc đang hồi chiêu thì chiêu vẫn ra ngay khi được phép. Hướng và nút bấm lệch nhau tối đa 2 khung hình vẫn tính là cùng lúc.

Phím mặc định:
- P1: `W A S D` di chuyển, `J` Nhẹ, `K` Mạnh, `L` Chiêu
- P2 (chơi chung bàn phím): mũi tên, `Numpad1` Nhẹ, `Numpad2` Mạnh, `Numpad3` Chiêu; laptop không có cụm phím số thì dùng `,` `.` `/`
- Unikey đang bật Telex sẽ nuốt mất phím `W`: game nhận ra và hiện cảnh báo tắt bộ gõ
- Tay cầm: D-pad/cần trái, `A/X/B` (hoặc tương đương); đổi phím ở màn Cài đặt (lưu localStorage)

### 6.4 Điều khiển của người chơi
- Đi tới/lùi, nhảy (thẳng/tới/lùi, quỹ đạo cố định, không đổi hướng giữa không), ngồi
- **Đỡ:** giữ lùi = đỡ đứng, giữ lùi + xuống = đỡ ngồi. Đòn thấp phải đỡ ngồi, đòn overhead phải đỡ đứng, còn lại đỡ kiểu nào cũng được
- **Đòn thường:** Nhẹ / Mạnh khi đứng, khi ngồi, khi nhảy (6 đòn)
- **Chiêu đặc biệt:** hướng + Chiêu bấm cùng lúc (đứng yên / tới / lên / xuống). Không có lệnh xoay phím
- **Tuyệt chiêu:** Mạnh + Chiêu bấm cùng lúc (trong 2 khung hình), cần đầy nộ (1000)
- **Không có quật thường (throw) ở bản đầu.** Cách phá thế đỡ là overhead, đòn thấp và chiêu túm của Gigachad

### 6.5 Luật đánh chung
- Mỗi đòn có: startup / active / recovery (khung hình), hitbox theo từng khung hình (hình chữ nhật tương đối với nhân vật, tự lật theo hướng mặt), sát thương, hitstun, blockstun, đẩy lùi, chiều cao đòn (`mid | low | overhead | unblockable`), có làm ngã không, nộ nhận được, có thể huỷ sang chiêu nào
- Hurtbox: mỗi trạng thái có hurtbox riêng (đứng, ngồi, nhảy)
- **Huỷ đòn (cancel):** đòn thường trúng hoặc bị đỡ → được huỷ sang chiêu đặc biệt. Nhẹ huỷ được sang Mạnh (chain). Chiêu đặc biệt trúng → huỷ được sang tuyệt chiêu
- **Combo:** đòn tiếp theo trúng khi đối thủ còn hitstun thì tính là combo. Giảm sát thương: từ đòn thứ 3, mỗi đòn giảm thêm 10%, tối thiểu còn 30%
- Trúng đối thủ đang ở trên không → đối thủ bay ra sau rồi ngã (không có juggle ở bản đầu, trừ khi chiêu ghi rõ)
- **Ngã (knockdown):** nằm 40 khung hình, bất tử cho đến khi đứng dậy xong
- **Sát thương khi đỡ (chip):** chiêu đặc biệt và tuyệt chiêu gây 10% sát thương khi bị đỡ; đòn thường không. Chip được phép hạ gục
- **Nộ:** 0–1000. Ra đòn trúng nhận nộ bằng sát thương; bị trúng nhận một nửa sát thương; đỡ nhận 1/4. Giữ nộ qua các hiệp
- **Hitstop:** khi trúng, cả hai đứng hình 6 khung hình (Mạnh 8, chiêu 10)
- Đụng nhau cùng lúc (trade): cả hai cùng trúng
- Projectile chạm projectile: cả hai biến mất

### 6.6 Hiệp và trận
- Mỗi hiệp 99 giây (5940 khung hình). Thắng 2 hiệp là thắng trận
- KO khi máu về 0. Hết giờ thì ai còn nhiều % máu hơn thắng; bằng nhau thì cả hai được tính thắng hiệp. Nếu cả hai cùng đạt 2 hiệp thì đánh thêm hiệp quyết định (vẫn hoà thì hoà trận)
- Đầu hiệp đếm "3-2-1-ĐÁNH!" (sim có trạng thái `intro`, input bị bỏ qua), cuối hiệp render loé sáng và rung màn hình (không làm chậm), sim chỉ cần trạng thái `roundEnd` dài 120 khung hình

### 6.7 Dữ liệu nhân vật
Mỗi nhân vật là một module dữ liệu trong `packages/sim/src/characters/<id>.ts`: chỉ số chung + bảng đòn. Logic đặc biệt (ví dụ thế phản đòn, cinematic túm) được khai báo bằng các "hành vi" có sẵn trong lõi (`projectile`, `dash`, `counter`, `commandGrab`, `armor`, `invuln`, `cinematic`, `multiHitField`), không viết `if (character === 'doge')` trong lõi. Thêm nhân vật = thêm file dữ liệu + sprite, chỉ thêm hành vi mới khi thật sự cần.

## 7. Hai nhân vật

Thông số là giá trị khởi điểm (đơn vị: khung hình, px, máu).

### 7.1 Đòn thường chung (cả hai dùng chung khung, mỗi nhân vật nhân hệ số)

| Đòn | Startup | Active | Recovery | Sát thương | Chiều cao | Ghi chú |
|---|---|---|---|---|---|---|
| Đứng Nhẹ | 4 | 2 | 8 | 30 | mid | chain sang Mạnh |
| Đứng Mạnh | 8 | 3 | 16 | 70 | mid | |
| Ngồi Nhẹ | 5 | 2 | 9 | 25 | low | |
| Ngồi Mạnh | 9 | 3 | 20 | 60 | low | làm ngã (quét chân) |
| Nhảy Nhẹ | 5 | 6 | – | 35 | overhead | |
| Nhảy Mạnh | 8 | 5 | – | 65 | overhead | |

Gigachad: sát thương ×1.2, startup +2. Doge: tầm đòn ngắn hơn 10%.

### 7.2 Doge: nhanh, đánh xa, lừa đối thủ
Máu 900. Đi tới 3.0 px/khung, lùi 2.5, nhảy cao 110 px.

- **Such Wow** (Chiêu, đứng yên): bắn chữ "WOW" (Comic Sans, màu loè loẹt) bay thẳng 6 px/khung. Startup 12, recovery 25, sát thương 60. Mỗi lúc chỉ có 1 chữ trên màn hình
- **Much Zoom** (tới + Chiêu): lướt tới 160 px trong 14 khung hình, trúng trong lúc lướt. Startup 8, sát thương 80. Bị đỡ thì thiệt −10 (dễ bị phạt)
- **To The Moon** (lên + Chiêu): cưỡi tên lửa Dogecoin bay lên, dùng chống đối thủ nhảy vào. Startup 3, bất tử khung 1–5, sát thương 110, recovery 30 + đáp đất
- **Bonk** (xuống + Chiêu): vụt gậy từ trên xuống, overhead. Startup 20, sát thương 90, bị đỡ vẫn lời +2
- **Tuyệt chiêu: Dogecoin Rain** (Mạnh + Chiêu): dừng hình 30 khung, rồi đồng xu rơi khắp màn hình trong 90 khung hình, 12 đòn × 25 = 300 sát thương. Đỡ kiểu nào cũng được (chip 10%)

### 7.3 Gigachad: chậm, trâu, đòn đau
Máu 1100. Đi tới 2.0 px/khung, lùi 1.6, nhảy cao 90 px.

- **Phonk Flex** (Chiêu, đứng yên): gồng cơ tạo sóng chấn động chạy dọc mặt đất 200 px rồi tan. Startup 16, sát thương 70, đòn thấp. Giáp 1 đòn ở khung 4–15 (ăn đòn vẫn không bị ngắt, vẫn mất máu)
- **Average Enjoyer Suplex** (tới + Chiêu): túm rồi quật. Startup 6, tầm 60 px, không đỡ được, sát thương 150, làm ngã. Không túm được đối thủ đang trên không, đang hitstun hoặc blockstun. Trượt thì recovery 40
- **Jawline Uppercut** (lên + Chiêu): đấm móc bằng cằm. Startup 5, bất tử khung 1–6, sát thương 120, recovery 35
- **Sigma Stance** (xuống + Chiêu): thế phản đòn, bắt được ở khung 3–25. Bị đánh bằng đòn cận chiến (đòn thường hoặc chiêu không phải projectile) thì không mất máu và tự đánh trả 100 sát thương, làm ngã. Projectile vẫn trúng bình thường, đây là cách Doge đối phó. Trượt thì recovery 20
- **Tuyệt chiêu: Gigachad Mode** (Mạnh + Chiêu): dừng hình 30 khung, rồi túm tầm 80 px (startup 5). Trúng thì cinematic 120 khung hình (màn hình trắng đen, nhạc phonk), 400 sát thương. Trượt thì recovery 50

### 7.4 Thế cân bằng dự kiến
Doge đánh từ xa bằng Such Wow, Gigachad phải áp sát. Gigachad có Sigma Stance để bắt Doge áp sát bừa, nhưng ăn trọn projectile. Bonk ép Gigachad phải đỡ đứng, Phonk Flex ép Doge phải đỡ ngồi.

## 8. Online

### 8.1 Luồng người chơi
1. Nhập biệt danh (lưu localStorage)
2. Sảnh: danh sách phòng công khai đang chờ (tên phòng, chủ phòng, ping ước tính), nút **Tạo phòng** (tên, công khai/riêng tư) và ô **Vào bằng mã**
3. Trong phòng: thấy người kia, cả hai chọn nhân vật, bấm Sẵn sàng. Chủ phòng bấm Bắt đầu khi cả hai sẵn sàng
4. Kết nối P2P → đếm ngược → đánh → màn kết quả có **Đánh lại** (cả hai đồng ý), **Đổi nhân vật** (về phòng) và **Rời phòng**
5. Mỗi phòng có một link `/?room=MÃ`, bạn bè bấm vào là tới thẳng phòng

Mã phòng: 5 ký tự in hoa, bỏ các ký tự dễ nhầm (0/O, 1/I).

### 8.2 Máy chủ sảnh (apps/lobby)
- Node.js + `ws`, trạng thái giữ trong RAM (danh sách người, phòng). Chạy đúng **1 instance** (Cloud Run `max-instances=1`), nên không cần database
- Nhiệm vụ: quản lý phòng, chuyển tiếp tín hiệu WebRTC (SDP offer/answer, ICE candidate) giữa 2 người trong phòng, cấp thông tin TURN tạm thời
- Phòng đóng khi chủ phòng rời đi hoặc 30 phút không ai bấm gì. Rớt mạng thì giữ chỗ 30 giây để nối lại. Client gửi ping 20 giây/lần để giữ kết nối
- Ai mở sảnh mà không làm gì 15 phút (ngoài phòng) thì bị ngắt: Cloud Run tính tiền chừng nào còn kết nối mở
- Hai người phải chạy cùng một bản game, khác bản thì không cho vào phòng và nhắc bấm F5. Khác bản nghĩa là luật đánh có thể khác, trận sẽ lệch nhau
- Tin nhắn là JSON có trường `type`, kiểu dữ liệu chung khai báo trong `packages/protocol`, kiểm tra dữ liệu đầu vào ở server (zod)
- Sau khi P2P đã thông, kết nối WebSocket vẫn giữ để biết trạng thái phòng và để đánh lại

### 8.3 WebRTC
- 1 DataChannel `ordered: false, maxRetransmits: 0` cho input (mất gói thì thôi, gói sau đã gửi kèm), 1 DataChannel tin cậy cho điều khiển trận (bắt đầu, đánh lại, hash kiểm tra desync)
- ICE: STUN công cộng của Google + TURN cho mạng không nối thẳng được (dùng dịch vụ nào thì xem mục 11). Lobby cấp username/password có hạn 12 giờ, client không chứa khoá cố định

### 8.4 Rollback (packages/netcode)
- Không phụ thuộc WebRTC: nhận một interface `Transport { send(bytes), onReceive }` để test được bằng transport giả
- **Input delay** mặc định 2 khung hình (chỉnh được 0–4 trong Cài đặt)
- **Dự đoán:** thiếu input đối thủ thì coi như họ giữ nguyên input cuối
- **Rollback tối đa 8 khung hình:** lưu snapshot state trong bộ đệm vòng. Input thật đến khác dự đoán → nạp lại snapshot, chạy lại đến khung hiện tại trong cùng một lần render
- Thiếu input đối thủ quá 8 khung → tạm dừng mô phỏng (đứng hình) chờ gói đến
- **Gói input:** mỗi gói chứa số khung + **mọi** input chưa được đối thủ xác nhận, cũ nhất trước, tối đa 32 + khung tiếp theo mình đang chờ. Mã hoá nhị phân gọn (không JSON)
- **Đồng bộ thời gian:** mỗi bên ước lượng mình đi trước bao nhiêu khung. Đi trước quá 1 khung (trung bình 30 lần đo) thì bỏ một bước cho đến khi cân
- **Phát hiện desync:** mỗi 60 khung, gửi hash state của khung đã xác nhận đủ input hai bên. Lệch → hiện "Lỗi đồng bộ", kết thúc trận, ghi log
- **Mất kết nối:** không nhận gói 5 giây → báo đối thủ rời trận, người còn lại thắng. Đóng tab thì báo ngay. Không đếm 5 giây khi tab của mình đang ẩn
- **Tab bị ẩn:** trình duyệt ngừng vẽ, nên trận chạy tiếp theo nhịp gói tin nhận được, để người kia không bị đứng hình
- **Hết trận** chỉ được tính khi khung đó đã có đủ input thật của hai bên; KO do dự đoán có thể bị rollback xoá
- Bắt đầu trận: chủ phòng gửi `start { matchId, characters }` qua kênh tin cậy, hai bên khởi tạo state giống hệt rồi chạy sau đếm ngược

### 8.5 Thứ tự người chơi
Chủ phòng luôn là P1 (bên trái), khách là P2. Sim không có khái niệm "của mình"; client tự biết mình là P1 hay P2.

### 8.6 Hiệu ứng, âm thanh và rollback
Sim sinh `events` (trúng đòn, đỡ, ra chiêu, KO…) kèm số khung. Render giữ danh sách hiệu ứng đã phát theo khoá `(frame, loại, fighter)`. Khi rollback chạy lại thì không phát trùng; nếu sự kiện bị huỷ do rollback thì hiệu ứng ngắn cứ để chạy hết (chấp nhận được), còn âm thanh dài như nhạc phonk thì chỉ bật khi sự kiện đã nằm ở khung được xác nhận.

## 9. Máy đánh (AI)

- Nằm trong `apps/web`, mỗi khung đọc state (chỉ đọc) và trả về `InputFrame` cho P2
- Có **độ trễ phản xạ**: chỉ "thấy" state cách đây N khung. Dễ 30, Vừa 15, Khó 8
- Hành vi theo luật ưu tiên, mỗi nhân vật có tham số riêng:
  - Giữ khoảng cách ưa thích (Doge xa, Gigachad gần)
  - Đối thủ nhảy vào → chống bằng To The Moon / Jawline Uppercut (xác suất theo độ khó)
  - Đối thủ ra đòn trong tầm → đỡ đúng kiểu (xác suất: Dễ 20%, Vừa 50%, Khó 85%)
  - Đối thủ hồi chiêu hớ → phạt bằng combo có sẵn (Khó luôn phạt, Dễ hiếm khi)
  - Đủ nộ và đối thủ trong tầm → tuyệt chiêu
- Không đứng yên quá khoảng 90 khung, không mở màn quá 3 lần liền bằng một đòn
- Ngẫu nhiên dùng PRNG có seed (để test lặp lại được)

## 10. Client (apps/web)

### 10.1 Màn hình
Menu làm bằng HTML thường phủ lên canvas, Phaser chỉ vẽ trận đấu.

Màn chính → Đánh với máy / 2 người 1 máy / Luyện tập / Online / Cài đặt → Chọn nhân vật (2 ô, có tên + mô tả 1 dòng) → Trận đấu → Kết quả.

HUD trong trận: hai thanh máu ở trên (máu mất hiện vệt đỏ rút dần), đồng hồ ở giữa, chấm số hiệp thắng, tên nhân vật, thanh nộ ở dưới, chữ "3 HIT COMBO" bên phía người đánh.

```
 [DOGE ██████████░░░ ●○]      99      [○○ ░░░██████████ GIGACHAD]

          (Doge)                                (Gigachad)
 ─────────────────────────────────────────────────────────────
 [NỘ ████░░░░]                                  [NỘ ██░░░░░░]
```

### 10.2 Luyện tập
Đối thủ là bù nhìn: chọn đứng / ngồi / nhảy / đỡ hết / đỡ sau đòn đầu. Máu và nộ tự hồi. Phím `F1` bật/tắt hiển thị hitbox (đỏ), hurtbox (xanh), đẩy (vàng), có ở mọi chế độ khi chạy dev, riêng luyện tập thì có cả khi build thật. Hiện frame data của đòn vừa trúng (lời/thiệt bao nhiêu khung).

### 10.3 Hình ảnh và âm thanh
- Giai đoạn 1–4: nhân vật là hình chữ nhật có màu (Doge vàng cam, Gigachad xám), có mũi tên chỉ hướng mặt, đổi màu theo trạng thái. Đủ để chơi thử và chỉnh thông số
- Giai đoạn 5: sprite sheet hoạt hình ít khung hình (giật giật, cố tình "rẻ tiền" cho hợp meme). Mỗi nhân vật có `sprites.png` + `animations.json` ánh xạ `(trạng thái/đòn, khung thứ mấy) → khung ảnh`. Sim không biết gì về hình
- Âm thanh meme tự làm: tiếng "boom" khi trúng mạnh, "bonk", "wow", nhạc phonk cho Gigachad Mode, nhạc nền sàn đấu. Bật/tắt và chỉnh âm lượng ở Cài đặt
- Hình vẽ bằng code (con rối SVG dựng thành `sprites.png`), âm thanh tổng hợp bằng code trong trình duyệt. Không dùng ảnh chụp, AI tạo ảnh hay file tải về, nên không vướng bản quyền

## 11. Hạ tầng (GCP, asia-southeast1)

- **Web tĩnh:** Firebase Hosting (miễn phí, có CDN)
- **Lobby:** Cloud Run, `min-instances=0`, `max-instances=1`, timeout 3600 giây (WebSocket), 512 MB RAM. Tính tiền theo số giờ có người mở sảnh, không ai mở thì 0$. Client tự kết nối lại nếu bị ngắt
- **TURN, chủ dự án chọn một trước khi làm giai đoạn 5:**
  - A: coturn trên Compute Engine `e2-micro`, IP tĩnh, mở UDP 3478 + dải port relay. Khoảng 11–12$/tháng, kể cả khi không ai chơi
  - B (đề xuất): Cloudflare TURN. Miễn phí 1.000 GB/tháng, không phải trông máy chủ, cần một tài khoản Cloudflare
- Script deploy trong `infra/` dùng `gcloud` + `firebase` CLI. Không cần Terraform
- URL lobby và TURN được cấu hình lúc build qua biến môi trường Vite

## 12. Kiểm thử

- **Vitest** cho `sim`, `netcode`, `lobby`
- Sim:
  - Test tất định: chạy 2 lần cùng một chuỗi input ngẫu nhiên có seed (10.000 khung) → hash giống hệt
  - Test snapshot: chạy thẳng đến khung N so với chạy đến K, clone, chạy tiếp → giống hệt
  - Test frame data từng đòn: startup/active/recovery, lời/thiệt khi đỡ khớp bảng ở mục 7
  - Test luật: đỡ đúng/sai chiều cao, chip, combo scaling, Sigma Stance bắt đòn cận chiến nhưng không bắt projectile, túm không được người đang blockstun, hết giờ
- Netcode: 2 peer chạy trong cùng một tiến trình qua transport giả có trễ 0–150 ms, jitter, mất 5% gói; sau 3.600 khung hai bên có hash state trùng nhau
- Lobby: test logic phòng + test tích hợp bằng WebSocket thật
- Lint rule chặn `Math.random`, `Date`, `performance`, số thực dạng literal và import ngoài trong `packages/sim`
- Chơi thử bằng tay ở cuối mỗi giai đoạn

## 13. Các giai đoạn

1. **Khung game:** monorepo, sim cơ bản (đi, nhảy, ngồi, đỡ, 6 đòn thường, hitbox, máu, hiệp đấu), client Phaser vẽ hình chữ nhật, 2 người 1 bàn phím, F1 hiện hitbox. *Xong khi:* đánh nhau được trên 1 máy, các test tất định chạy qua
2. **Hai nhân vật đầy đủ:** chiêu đặc biệt, tuyệt chiêu, nộ, combo, HUD, màn chọn nhân vật, chế độ luyện tập. *Xong khi:* mọi chiêu ở mục 7 ra được và test frame data chạy qua
3. **Máy đánh:** AI 3 mức. *Xong khi:* Dễ thì người mới thắng được, Khó đỡ và phạt được
4. **Online:** lobby, tạo/tìm/vào phòng, WebRTC, rollback, đánh lại, chạy local bằng 2 cửa sổ. *Xong khi:* test netcode với mạng giả chạy qua và 2 cửa sổ đánh mượt với trễ giả lập 100 ms
5. **Hình, tiếng, phát hành:** sprite, âm thanh, Cài đặt (đổi phím, âm lượng, input delay), tay cầm, deploy GCP. *Xong khi:* gửi link cho bạn bè chơi được qua internet

## 14. Để lại cho người làm

- Chọn thư viện nhỏ (zod, PRNG…), cấu trúc file chi tiết bên trong mỗi package
- Giá trị gravity và vận tốc nhảy cụ thể để đạt đúng độ cao nhảy
- Hình dạng và kích thước hitbox/hurtbox từng đòn (hợp lý với bảng frame data)
- Bố cục chi tiết các màn menu (miễn gọn và dễ đọc)
- Font chữ, màu sắc giao diện

## 15. Các quyết định do Claude đưa ra (chủ dự án có thể đổi)

- Ra chiêu bằng hướng + nút Chiêu, không xoay phím; tuyệt chiêu bằng Mạnh + Chiêu
- Không có quật thường ở bản đầu; không juggle
- Sàn đấu cố định 1 màn hình, không cuộn camera
- Chủ phòng luôn là P1; phòng công khai hoặc riêng tư bằng mã
- Máy chủ lobby giữ dữ liệu trong RAM, 1 instance
- Thông số máu, tốc độ, frame data ở mục 7
- Cho phép hai bên chọn cùng một nhân vật (bên P2 đổi màu)
- Đồng hồ hiệp dừng trong lúc dừng hình tuyệt chiêu và cinematic
- Dùng Phaser 4.3.0 và TypeScript 6.0.3 (TypeScript 7 chưa được công cụ lint hỗ trợ)

## 16. Đổi so với bản đã duyệt

Trước khi viết kế hoạch, mọi con số và luật được chạy thử trên một bản nháp để ngoài dự án. Dưới đây là những chỗ phải đổi và lý do.

**Đổi vì bản cũ chạy sai:**

| Chỗ | Trước | Bây giờ | Vì sao |
|---|---|---|---|
| Gói input (8.4) | gửi 10 input gần nhất | gửi mọi input chưa được xác nhận, cũ nhất trước, tối đa 32 | rớt 10 gói liền (khoảng 0,17 giây) là cả hai đứng hình mãi mãi; 465/500 lần chạy thử bị |
| Đồng bộ thời gian (8.4) | đi trước quá 1 khung thì bỏ bước | thêm luật: chỉ đo khi có gói mới, đủ 30 lần đo mới quyết định | không có thì cả hai cùng bỏ bước, trận chậm lại vô ích |
| Hết trận (8.4) | hết máu là hết trận | chờ tới khi khung đó có đủ input thật của hai bên | KO do dự đoán có thể bị rollback xoá |
| Tab bị ẩn (8.4) | chưa nói tới | trận chạy theo nhịp gói tin nhận được | trình duyệt ngừng vẽ tab ẩn, người kia sẽ bị đứng hình |

**Thêm cho dễ chơi:**
- Hướng và nút Chiêu lệch nhau 1 đến 2 khung vẫn tính là cùng lúc. Bấm nhảy rồi bấm Chiêu ngay vẫn ra chiêu lên. Không có luật này thì người mới rất hay ra nhầm chiêu.
- Đang khựng vì đỡ thì coi như vẫn giữ lùi, chỉ cần đúng cao hoặc thấp.
- P2 có thêm phím `,` `.` `/` cho laptop không có cụm phím số. Game cảnh báo khi Unikey nuốt phím.
- Mỗi phòng online có link riêng để gửi thẳng cho bạn.

**Chốt những chỗ trước đây để ngỏ:**
- Thứ tự ưu tiên: trúng cùng khung thì đòn đánh thắng cú túm; hai cú túm cùng khung thì cùng trượt; túm thắng giáp và thế phản đòn.
- Dogecoin Rain tính là một đòn khi giảm sát thương combo, nên đánh trần đúng 300. Chỉ đồng xu cuối làm ngã.
- Đạn chạm đạn thì cả hai biến mất. Đối thủ hết máu giữa cảnh Gigachad Mode thì chạy hết cảnh rồi mới KO.
- Chưa có hurtbox riêng cho từng đòn (6.5); thêm khi thật sự cần.
- KO không làm chậm hình (6.6) mà loé sáng và rung, vì làm chậm khi chơi online sẽ lệch nhịp hai máy.
- Menu là HTML, canvas vẽ ở 1280×720. Phiên bản ghim: Phaser 4.3.0, TypeScript 6.0.3.

**Thêm khi viết kế hoạch giai đoạn 3, 4, 5:**
- Rớt kết nối tới sảnh thì phòng giữ chỗ 30 giây, vì Cloud Run tự cắt kết nối sau tối đa 60 phút.
- Máy đánh mức Khó đỡ khoảng 78% số đòn khi đo thật, không phải đúng 85%: 85% là xác suất định đỡ, có đòn không kịp đỡ.
- Còn một lỗ hổng chưa sửa: bấm liên tục Jawline Uppercut thật nhanh bằng Gigachad thắng máy mức Khó khoảng một nửa số trận. Hướng sửa ghi trong kế hoạch giai đoạn 3.
- Đấu gương thì người 2 dùng bộ ảnh riêng: Shiba đen, Gigachad vàng.

**Tiền (mục 11):** TURN tự dựng tốn khoảng 11 đến 12$ mỗi tháng, không phải 7 đến 9$. Vì vậy có thêm phương án B miễn phí để chọn.

## 17. Đổi cách chơi (2026-12-29)

Chủ dự án muốn chơi giống Bleach vs Naruto. Mục này **thay** mọi chỗ ở trên nói về nút bấm, đỡ đòn, đòn thường và di chuyển. Nhân vật, chiêu, tuyệt chiêu giữ nguyên. Số liệu đúng nằm trong `packages/sim/src/constants.ts` và `characters/`.

- **Nút:** Đánh, Nhảy, Lướt, Chiêu, Tuyệt chiêu (bảng phím trong README). Không còn Nhẹ/Mạnh, không còn giữ lùi để đỡ, không còn đòn thấp/cao.
- **Quay mặt:** theo hướng bấm. Ra đòn mà không giữ hướng thì tự quay về phía đối thủ.
- **Đỡ:** giữ xuống, chỉ đỡ phía trước, mất thể lực; cạn thì vỡ thủ, choáng 75 khung.
- **Đòn thường:** chuỗi 4 đòn, hất tung, quét chân, đòn lướt, hai đòn trên không. Bị đánh trên không thì nảy lên, combo tối đa 10 đòn hoặc 20 nhịp rồi phải ngã (xem 17.2).
- **Di chuyển:** chạy, nhảy hai tầng, đổi hướng trên không, lướt ngang/chéo/lao xuống/áp sát; lướt xuyên qua đối thủ.
- **Nộ:** chia 3 vạch. I là tuyệt chiêu một vạch, S + I là đại chiêu ba vạch, O thoát combo tốn một vạch và 300 thể lực. Mỗi lần đỡ (đòn thường, chiêu hay đạn) được nửa sát thương gốc + 10 nộ.
- **Vật** bằng A/D + J khi đứng sát, **chiêu trên không** bằng U, **bật dậy nhanh** bằng L khi nằm sàn.

Còn lại: biến hình J + K và trợ thủ.

### 17.1 Bộ chiêu làm lại (29/12/2026)

Thay cho danh sách chiêu ở phần nhân vật phía trên; số liệu chính xác nằm trong `packages/sim/src/characters/`.

| Phím | Doge (940 máu) | Gigachad (1100 máu) |
|---|---|---|
| J J J J | chạm mũi, tát, lắc mông, quay khúc xương rồi chóng mặt | chọc một ngón, gồng bắp tay, hích ngực, búa hai tay |
| W + J / S + J | hất bát cơm / đào đất | nâng tạ bằng đối thủ / hít đất rung sàn |
| U | bắn chữ WOW | Phonk Drop: sóng nhạc rồi hai nhịp cột nhạc |
| A/D + U | lao theo bóng tennis, 3 nhịp | nâng đối thủ 3 lần rồi quật |
| W + U | cưỡi tên lửa, 3 nhịp | húc cằm hai nhịp |
| S + U | BONK | thế phản đòn, trúng thì đeo kính râm |
| U trên không | BONK từ trên trời | ngồi ghế vô hình rơi xuống |
| I | GỒNG: phồng cơ bắp, đấm liên hoàn, BONK (180) | Chém Hàm: bốn nhát chém bằng quai hàm (180) |
| S + I | Bay Lên Trăng (340) | Gigachad Mode (400) |

Hình trung gian giữa các dáng do `tools/art/tween.ts` tự vẽ. Hai dáng khác kiểu thân (đứng, bốn chân, ngồi) thì đổi hẳn ở giữa đường, không trộn khớp.

### 17.2 Nối đòn thành combo (29/12/2026)

Danh sách combo nằm trong `packages/sim/src/combos.ts`; test, máy đánh và màn How to play cùng đọc từ đó.

**Vì sao trước đây rời rạc:** mọi đòn kết (J4, quét chân, J2 trên không) làm đối thủ ngã ngay, mà đang ngã thì miễn đòn; chiêu chỉ huỷ được sang tuyệt chiêu; chữ WOW trúng mà không huỷ được gì; BONK ra quá chậm; bộ nhớ nút chỉ 4 khung.

**Luật mới:**
- J4, quét chân và J2 trên không hất đối thủ lên. Đang bay thì ăn tiếp được, chạm đất mới tính là ngã (`juggle`).
- Chiêu đã trúng thì huỷ được bằng S + L (300 thể lực) để đánh tiếp. Bị đỡ thì không, phải chịu hở.
- Đòn nhiều nhịp chờ nhịp cuối rồi mới huỷ, nên bấm sớm không mất nhịp nào.
- Hất tung kéo đối thủ lại gần. Sau J J trên không bấm U để đóng xuống sàn.
- J4 đánh đối thủ vào tường thì họ bật ngược lên, đủ lâu để đánh tiếp.
- Tạ Người túm được cả người đang khựng vì trúng đòn. BONK ra nhanh hơn 5 khung nhưng bị đỡ thì thiệt 2 khung.
- Bộ nhớ nút 10 khung; đang khựng vì đỡ thì vẫn 4 khung để không tự bỏ thế đỡ.

**Chống combo vô hạn:** mỗi chiêu, mỗi đòn nặng chỉ dùng một lần trong một combo, dùng lại thì đối thủ ngã. Từ đòn thứ 6 khựng ngắn dần và nảy thấp dần. Quá 10 đòn hoặc 20 nhịp thì ngã. Sát thương giảm 10% mỗi đòn từ đòn thứ ba, thấp nhất 30%, riêng tuyệt chiêu thấp nhất 70%. Test cho máy tìm mọi cách nối: nặng nhất khoảng 43% máu khi không có nộ, 52% khi dùng một vạch.

| Doge | Phím | Nhịp | % máu Doge / Gigachad |
|---|---|---|---|
| Bad Dog | J J J J, U | 6 | 19 / 16 |
| Air Bud | J J, W+J, K, J J, U | 6 | 22 / 19 |
| Dig Site | S+J, S+U, S+L, J J, W+U | 7 | 30 / 26 |
| Gym Membership (1 vạch) | J J, A/D+U, S+L, J J, U, I | 17 | 37 / 32 |
| Moon Mission (3 vạch) | J J J, S+U, S+I | 10 | 42 / 36 |
| Fetch! * | J J, A/D+U, S+L, J J, W+U | 10 | 27 / 23 |
| Lick, Yeet, Rocket * | A/D+J (vật), J J, W+U | 6 | 21 / 18 |
| Bounce House * (sát tường) | J J J J, J J, W+U | 10 | 24 / 21 |

| Gigachad | Phím | Nhịp | % máu Doge / Gigachad |
|---|---|---|---|
| Leg Day | J J J J, W+U | 7 | 26 / 23 |
| Three Sets | J J, A/D+U | 3 | 22 / 19 |
| Alley-Oop | J, W+J, K, J J, U | 5 | 25 / 21 |
| Jawline Tax (1 vạch) | J J, U, S+L, J, I | 10 | 33 / 28 |
| Final Form (3 vạch) | J J J, S+I | 8 | 45 / 39 |
| Drop and Give Me One * | S+J, U, S+L, J, W+U | 7 | 30 / 25 |
| Free Spotter * | A/D+J (vật), J J, W+U | 5 | 24 / 21 |
| Wall Sit * (sát tường) | J J J J, J J, W+U | 9 | 28 / 24 |

\* không hiện trong How to play, nhưng máy đánh biết dùng.

**Máy đánh:** mỗi lần mở màn, Dễ 6%, Vừa 35%, Khó 60% cơ hội theo một combo mẫu.
