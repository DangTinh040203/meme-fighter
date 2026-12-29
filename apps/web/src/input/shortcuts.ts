/** Phím chức năng người chơi có thể cần thật: tải lại, toàn màn hình, công cụ lập trình. */
const KEEP = new Set(['F5', 'F11', 'F12']);
/** Chữ và dấu mà trình duyệt tự làm gì đó khi bấm một mình: cuộn trang, đổi ô chọn, tìm nhanh trong trang. */
const SINGLE = new Set(['Slash', 'Quote', 'Backspace']);
/** Phím này có phải phím tắt của trình duyệt mà lúc chơi dễ bấm nhầm không. */
export function isBrowserShortcut(
  e: Pick<KeyboardEvent, 'code' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'>,
  playing: boolean,
): boolean {
  if (KEEP.has(e.code)) return false;
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && /^Key[IJC]$/.test(e.code)) return false; // công cụ lập trình
  if (e.ctrlKey || e.metaKey || e.altKey) return true;
  if (/^F\d+$/.test(e.code) || SINGLE.has(e.code)) return true;
  // trong menu vẫn cần Tab, Space và mũi tên để chọn nút, chỉnh thanh âm lượng
  return playing && (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow'));
}
/** Chặn phím tắt trên cả trang, và hỏi lại trước khi đóng tab giữa trận (trình duyệt không cho trang web chặn Ctrl+W, Ctrl+T, Ctrl+N). */
export function guardShortcuts(target: Window, playing: () => boolean): () => void {
  const key = (e: KeyboardEvent) => {
    if (isBrowserShortcut(e, playing())) e.preventDefault();
  };
  const leave = (e: BeforeUnloadEvent) => {
    if (playing()) e.preventDefault();
  };
  target.addEventListener('keydown', key, { capture: true });
  target.addEventListener('beforeunload', leave);
  return () => {
    target.removeEventListener('keydown', key, { capture: true });
    target.removeEventListener('beforeunload', leave);
  };
}
/** Toàn màn hình. Chrome và Edge cho giữ luôn cả Ctrl+W ở chế độ này; muốn thoát thì giữ Esc hoặc bấm F11. */
export async function toggleFullscreen(): Promise<void> {
  if (document.fullscreenElement) return document.exitFullscreen();
  await document.documentElement.requestFullscreen();
  const { keyboard } = navigator as Navigator & { keyboard?: { lock?(): Promise<void> } };
  await keyboard?.lock?.();
}
