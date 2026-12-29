type Child = Node | string | null | false | undefined;
type Props<K extends keyof HTMLElementTagNameMap> = Partial<Omit<HTMLElementTagNameMap[K], 'style' | 'children'>> & {
  /** thuộc tính đặt bằng setAttribute: aria-*, data-*, style */
  attrs?: Record<string, string>;
};
/** Tạo một phần tử cho gọn. Chữ luôn đi qua text node nên không lo HTML lạ. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props<K> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  const { attrs, ...rest } = props;
  Object.assign(el, rest);
  for (const [k, v] of Object.entries(attrs ?? {})) el.setAttribute(k, v);
  el.append(...children.filter((c): c is Node | string => c !== null && c !== false && c !== undefined));
  return el;
}
/** Nút bấm chung của cả game. */
export const button = (label: string, onclick: () => void, className = ''): HTMLButtonElement =>
  h('button', { type: 'button', className: `btn ${className}`.trim(), onclick }, h('span', {}, label));
/** Màn hình phủ kín cửa sổ, nội dung nằm trong khung 16:9 ở giữa. */
export function screen(className: string, ...children: Child[]): { el: HTMLElement; frame: HTMLElement } {
  const frame = h('div', { className: 'frame' }, ...children);
  return { el: h('section', { className: `screen ${className}` }, frame), frame };
}
/** Chữ to kiểu truyện tranh, từng chữ cái nghiêng một chút. */
export function chunky(tag: 'h1' | 'h2' | 'div', text: string, className = ''): HTMLElement {
  const el = h(tag, { className: `chunky ${className}`.trim(), attrs: { 'aria-label': text } });
  if (tag === 'div') el.setAttribute('role', 'img');
  let n = 0;
  text.split(' ').forEach((word, w) => {
    if (w) el.append(' ');
    el.append(
      h(
        'span',
        { className: 'word', attrs: { 'aria-hidden': 'true' } },
        ...[...word].map((c) => h('span', { attrs: { style: `--tilt:${[-5, 3, -2, 5, -3, 2][n++ % 6]}deg` } }, c)),
      ),
    );
  });
  return el;
}
export const calm = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;
