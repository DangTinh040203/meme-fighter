export function watchVietnameseIme(target: EventTarget, onDetect: () => void): () => void {
  const fn = (e: Event) => {
    const k = e as KeyboardEvent;
    const tag = (k.target as { tagName?: string } | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (k.code === '' && k.key.length === 1 && k.key.charCodeAt(0) > 127) onDetect();
  };
  target.addEventListener('keydown', fn);
  return () => target.removeEventListener('keydown', fn);
}
