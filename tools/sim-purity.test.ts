import { ESLint } from 'eslint';
import { expect, test } from 'vitest';

const cwd = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const eslint = new ESLint({ cwd });
const messages = async (code: string, file = 'packages/sim/src/x.ts') =>
  (await eslint.lintText(code, { filePath: `${cwd}${file}` }))[0]!.messages.map((m) => m.ruleId ?? m.message);

const [SYNTAX, GLOBALS, IMPORTS] = ['no-restricted-syntax', 'no-restricted-globals', 'no-restricted-imports'];
test.each([
  ['export const a = Math.random();', SYNTAX],
  ['export const a = Math.floor(1);', SYNTAX],
  ["export const a = Math['random']();", SYNTAX],
  ['const { random } = Math; export const a = random();', SYNTAX],
  ['const M = Math; export const a = M.trunc(1);', SYNTAX],
  ['export const a = 0.5;', SYNTAX],
  ['export const a = 1e-3;', SYNTAX],
  ['export const a = (n: number) => n / 2;', SYNTAX],
  ['export const a = (n: number) => Math.trunc(n / 2 + 1);', SYNTAX],
  ['export const f = (n: number) => { n /= 2; return n; };', SYNTAX],
  ['export const a = (n: number) => n ** 2;', SYNTAX],
  ["export const a = import('pkg');", SYNTAX],
  ['export const a = Date.now();', GLOBALS],
  ['export const a = globalThis.Date.now();', GLOBALS],
  ['export const a = performance.now();', GLOBALS],
  ["import { z } from 'zod'; export const a = z;", IMPORTS],
  ["import type { A } from 'pkg'; export type B = A;", IMPORTS],
  ["export * from 'pkg';", IMPORTS],
])('sim không được viết: %s', async (code, rule) => {
  expect(await messages(code)).toContain(rule);
});

test.each([
  'export const a = (n: number) => Math.trunc((n * 3) / 2);',
  'export const a = 0x811c9dc5 + 0x1e3 + 1_000_000;',
  "import { x } from '../y.ts'; export const a = x;",
  'export const a = (n: number) => Math.max(0, Math.min(n, Math.abs(n))) + Math.sign(n) + Math.imul(n, 3);',
  "export const a = '0.5 / 2'; export const b = (n: number) => n >> 1; // 0.5 / 2",
])('sim được viết: %s', async (code) => {
  expect(await messages(code)).toEqual([]);
});

test('luật này không đụng tới phần còn lại của dự án', async () => {
  const code = "import { z } from 'zod'; export const a = [z, Math.random() / 2, Date.now(), 0.5];";
  for (const file of ['apps/web/src/x.ts', 'packages/sim/test/x.test.ts']) expect(await messages(code, file)).toEqual([]);
});
