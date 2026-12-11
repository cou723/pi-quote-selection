import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = process.env.QUOTE_SELECTION_ROOT ?? fileURLToPath(new URL('../', import.meta.url));
const { formatQuote } = await import(`${root}/extensions/quote-selection/quote.ts`);

test('入力欄が空なら「> 選択範囲」と改行', () => {
  assert.equal(formatQuote('hello', ''), '> hello\n');
});

test('入力済みなら先頭に改行を足す', () => {
  assert.equal(formatQuote('hello', 'memo'), '\n> hello\n');
});

test('複数行の選択は各行に「> 」を付ける', () => {
  assert.equal(formatQuote('a\nb', ''), '> a\n> b\n');
  assert.equal(formatQuote('a\n\nb', 'x'), '\n> a\n> \n> b\n');
});
