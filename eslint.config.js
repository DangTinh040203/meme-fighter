import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig(globalIgnores(['**/dist/', 'test-results/', 'art-input/']), js.configs.recommended, tseslint.configs.recommended, {
  files: ['packages/sim/src/**/*.ts'],
  rules: {
    'no-restricted-globals': [
      'error',
      {
        globals: [
          { name: 'Date', message: 'Sim không có đồng hồ, dùng số khung.' },
          { name: 'performance', message: 'Sim không có đồng hồ, dùng số khung.' },
        ],
        checkGlobalObject: true,
      },
    ],
    'no-restricted-imports': [
      'error',
      { patterns: [{ regex: '^(?!\\.\\.?/)', message: 'Sim chỉ import file của chính nó (./ hoặc ../).' }] },
    ],
    'no-restricted-syntax': [
      'error',
      {
        selector: "MemberExpression[object.name='Math'][property.name!=/^(trunc|min|max|abs|imul|sign)$/]",
        message: 'Chỉ được dùng Math.trunc, min, max, abs, imul, sign.',
      },
      { selector: "MemberExpression[object.name='Math'][computed=true]", message: 'Không truy cập Math bằng ngoặc vuông.' },
      { selector: ":not(MemberExpression) > Identifier[name='Math']", message: 'Không đặt tên khác cho Math.' },
      { selector: 'Literal[raw=/^[0-9_]*[.]|^[0-9_]+e/i]', message: 'Chỉ dùng số nguyên.' },
      {
        selector:
          ":not(CallExpression[callee.object.name='Math'][callee.property.name='trunc']) > BinaryExpression[operator='/']",
        message: 'Chỉ được chia trong Math.trunc(a / b).',
      },
      { selector: "AssignmentExpression[operator='/=']", message: 'Viết x = Math.trunc(x / y).' },
      { selector: "BinaryExpression[operator='**'], AssignmentExpression[operator='**=']", message: 'Không dùng ** trong sim.' },
      { selector: 'ImportExpression', message: 'Không import động trong sim.' },
      { selector: 'TSImportType[source.value!=/^[.]{1,2}[\\u002F]/]', message: 'Sim chỉ import file của chính nó.' },
    ],
  },
});
