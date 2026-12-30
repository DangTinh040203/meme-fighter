import type { Sheet } from '../effects.ts';
/** Hiệu ứng riêng của Gigachad, chỉ tải khi người này vào trận. Sửa xong chạy: node tools/art/pictures/importFx.ts gigachad */
export const sheets: readonly Sheet[] = [
  // tia nổ khi trúng đòn, nón khí của cú đấm, vầng hất lên, sàn vỡ, cột sáng cắm đầu
  ['g3Hit', 'fx-g3-hit', 100, 'center', { solid: true }],
  ['g3Punch', 'fx-g3-punch2', 170, 'center', { edge: 0.075 }],
  ['g3Rise', 'fx-g3-rise', 160, 'bottom', { until: 0.895 }],
  ['g3Slam', 'fx-g3-slam', 155, 'bottom', { line: true, solid: true }],
  ['g3Drive', 'fx-g3-drive', 165, 'bottom', { edge: 0.014, tall: true }],
  ['g3Quake', 'fx-g3-quake', 166, 'bottom', { edge: 0.014, solid: true }],
  // cú búng tay
  ['g3Flick', 'fx-g3-flick', 209, 'center', { edge: 0.014, round: true, solid: true }],
  // đĩa trọng lực, vòm khí, hào quang lặp vòng
  ['g3Pull', 'fx-g3-pull', 150, 'center', { rows: 3, cells: [3, 4, 5, 6, 7, 8] }],
  ['g3Stance', 'fx-g3-stance', 160, 'bottom'],
  ['g3Aura', 'fx-g3-aura', 125, 'bottom', { until: 0.905 }],
  // tuyệt chiêu trên không: sao băng cẩm thạch và chỗ nó đâm xuống
  ['g3Meteor', 'fx-g3-meteor', 150, 'center', { solid: true }],
  ['g3Crater', 'fx-g3-crater', 196, 'bottom', { rows: 3, cells: [1, 2, 3, 6, 7, 8], until: 0.85, solid: true }],
];
