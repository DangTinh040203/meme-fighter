# Hình thật và bộ chiêu riêng: kế hoạch làm

**Mục tiêu:** ba nhân vật có bộ chiêu khác hẳn nhau, nhiều cách nối combo như BvN; Gigachad và Safecracker dùng hình như ảnh chụp, nhiều khung hình và hiệu ứng.

**Thiết kế:** `docs/superpowers/specs/2026-12-29-photo-art-and-unique-kits-design.md`

**Cách làm:** Claude tự làm trong một phiên, chủ dự án đã nói không cần duyệt từng bước (29/12/2026). Tạo hình chạy song song với viết code.

## Luật chung

- `packages/sim`: chỉ số nguyên, không `Math.random`, `Date`, không `if (char === ...)`.
- Chữ trong game bằng tiếng Anh. Không có tên thật, tên trường của người bạn.
- Mỗi phần xong: `npm run check`, rồi commit và đẩy lên `main`. Không commit `CONTEXT.MD`.

## Đổi so với bản thiết kế

- Mỗi nhân vật có thêm đòn thứ hai `extra`, bấm U nối sau chiêu: Doge đang Zoomies bấm A/D+U ra Much Zoom; Gigachad hút trúng bấm U ra Jawline Uppercut; Safecracker hiện ra sau lưng bấm U ra Invisible Dial. Nhờ vậy ba chiêu cũ vẫn còn.
- S+U của Doge bấm lần nữa thì tự kích nổ Doge giả.
- BONK dưới đất quay lại trong dạng Swole Doge.
- Đang biến hình vẫn tích nộ, nhưng chỉ bằng một nửa, để còn dùng được I.
- Chiêu đã trúng được huỷ sang một chiêu **khác**. Đây là chỗ mở ra nhiều combo nhất.

## Các phần việc

- [ ] **1. Lõi: trạng thái và dạng.** `types.ts`, `state.ts`, `damage.ts`, `step.ts`, mới `status.ts`. `FighterState` thêm `haste, power, stealth, form, formLeft, ambush, ageJ, ageK`; `defOf(f)` trả về dạng biến hình khi `form = 1`; `runOf(f)`, `dashOf(f)`. Test: hết giờ, không cộng dồn, dừng khi khựng, về dạng thường khi hết hiệp.
- [ ] **2. Lõi: hành vi mới.** `behaviors/support.ts` (`buff`, `heal`, `transform`), `behaviors/teleport.ts`, `behaviors/objects.ts` (`object`: Doge giả, két), trường `pullTo`, đạn bắn nhiều viên. Test từng luật ở mục 5 của thiết kế.
- [ ] **3. Lõi: nút và huỷ đòn.** `input.ts`, `actions.ts`: W+I, J+K, `extra`, chiêu huỷ sang chiêu. Test: J+K thiếu nộ thì đánh và nhảy như thường.
- [ ] **4. Bộ chiêu và combo.** `characters/*.ts`, `characters/forms.ts`, `combos.ts`. Mỗi nhân vật ít nhất 12 combo. Test dò combo vô hạn có sẵn phải xanh, kể cả khi đang có tác dụng.
- [ ] **5. Hình.** Gigachad, Safecracker, Day Job, Swole Doge, đồ vật và hiệu ứng mới. Xem từng tấm trước khi đưa vào.
- [ ] **6. Vẽ trong trận.** `fighterView.ts`, `FightScene.ts`, `hudView.ts`, mới `render/objects.ts`, `render/status.ts`: bóng mờ, hào quang, vật trên sàn, biểu tượng đếm giờ, hình theo dạng.
- [ ] **7. Âm thanh, How to play, tên chiêu.**
- [ ] **8. Máy đánh và cân bằng.** `ai/ai.ts`, `ai/memory.ts`; máy không thấy người tàng hình. Đo tỉ lệ hết giờ trước và sau.
- [ ] **9. Chơi thử trên trình duyệt**, xem hết bảng khung hình, sửa chỗ xấu, đẩy lên.

## Chỗ dễ hỏng, phải có test

1. Biến hình hết giờ đúng lúc đang ra đòn, đang bị vật, hoặc đạn còn đang bay.
2. Hiện ra sau lưng khi đối thủ sát tường hoặc đang bay.
3. Hai bên cùng đặt vật trên sàn, vật nổ đúng khung hết hiệp.
4. Bấm J rồi K nhanh trong combo mà lỡ biến hình.
5. Đang tàng hình mà bị đạn trúng, bị vật, hoặc hết hiệp.
