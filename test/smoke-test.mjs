// 実際の Pi の拡張ローダーと、Pi の TuiAltScreen で確かめる。
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = process.env.QUOTE_SELECTION_ROOT ?? fileURLToPath(new URL('../', import.meta.url));
const piDir = process.env.PI_PACKAGE_DIR;
if (!piDir) throw new Error('Set PI_PACKAGE_DIR to the Pi lib/pi directory');
const moduleAt = (p) => import(pathToFileURL(join(piDir, p)));
const { loadExtensions } = await moduleAt('node_modules/@earendil-works/pi-coding-agent/dist/core/extensions/loader.js');
const { TuiAltScreen } = await moduleAt('node_modules/@earendil-works/pi-tui/dist/index.js');

// 拡張が頼る非公開メソッドが、実際の Pi に残っていること。Pi の更新で名前が変わったらここで気づく。
for (const name of ['getActiveSelectionText', 'resetTextSelection']) {
  assert.equal(typeof TuiAltScreen.prototype[name], 'function', `TuiAltScreen.${name}`);
}

const loaded = await loadExtensions([join(root, 'extensions/quote-selection/index.ts')], root);
assert.deepEqual(loaded.errors, []);
const [extension] = loaded.extensions;
const start = extension.handlers.get('session_start')[0];
const shutdown = extension.handlers.get('session_shutdown')[0];

// 擬似 TUI と擬似コンテキスト。選択範囲だけを差し替える。
function setup(mode = 'tui') {
  const state = { editor: '', selection: undefined, resets: 0, subscribed: 0, unsubscribed: 0, notices: [] };
  const tui = {
    getActiveSelectionText: () => state.selection,
    resetTextSelection: () => { state.resets++; },
  };
  let handler;
  const ctx = {
    mode,
    hasUI: true,
    ui: {
      setWidget: (_key, factory, options) => {
        assert.equal(options.placement, 'belowEditor');
        const widget = factory(tui, {});
        assert.deepEqual(widget.render(80), [], '高さ 0 の widget');
      },
      onTerminalInput: (h) => { handler = h; state.subscribed++; return () => { state.unsubscribed++; }; },
      getEditorText: () => state.editor,
      setEditorText: (text) => { state.editor = text; },
      notify: (message) => state.notices.push(message),
    },
  };
  return { state, ctx, press: (data) => handler?.(data) };
}

{
  const { state, ctx, press } = setup();
  start({}, ctx);
  assert.equal(press('.'), undefined, '選択がなければ通常入力');
  assert.equal(press('x'), undefined);
  state.selection = 'a\nb';
  assert.deepEqual(press('.'), { consume: true });
  assert.equal(state.editor, '> a\n> b\n');
  assert.equal(state.resets, 1, '挿入後に選択を解除する');
  assert.deepEqual(press('.'), { consume: true });
  assert.equal(state.editor, '> a\n> b\n\n> a\n> b\n', '入力済みなら先頭に改行');
  assert.equal(press('\x1b[46u') !== undefined, true, 'Kitty キーボードプロトコルの「.」');
  shutdown({});
  assert.equal(state.unsubscribed, 1, 'session_shutdown で購読を外す');
}
{
  // 対話モード以外では何もしない。
  const { state, ctx } = setup('print');
  start({}, ctx);
  assert.equal(state.subscribed, 0);
}
{
  // /reload 相当を繰り返しても、購読を重ねない。
  const { state, ctx } = setup();
  for (let i = 0; i < 3; i++) start({}, ctx);
  assert.equal(state.subscribed - state.unsubscribed, 1);
}
console.log('loader and selection checks passed');
