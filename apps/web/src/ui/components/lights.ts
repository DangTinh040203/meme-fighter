import { h } from '../dom.ts';
const SPANS = 3,
  BULBS = 15;
/** Dây đèn quán vỉa hè căng ngang phía trên màn hình. */
export function lights(): HTMLElement {
  const el = h('div', { className: 'lights', attrs: { 'aria-hidden': 'true' } });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'),
    wire = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  svg.setAttribute('viewBox', '0 0 300 100');
  svg.setAttribute('preserveAspectRatio', 'none');
  wire.setAttribute('d', `M0,0 ${'q50,80 100,0 '.repeat(SPANS)}`);
  svg.append(wire);
  el.append(svg);
  for (let i = 0; i < BULBS; i++) {
    const t = (i + 0.5) / BULBS,
      u = (t * SPANS) % 1; // vị trí trong một nhịp dây võng (parabol, trũng nhất 40%)
    el.append(h('i', { attrs: { style: `left:${t * 100}%;top:${u * (1 - u) * 160}%;animation-delay:${-(i * 0.7) % 3}s` } }));
  }
  return el;
}
