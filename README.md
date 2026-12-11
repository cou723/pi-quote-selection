# pi-quote-selection

Pi のフルスクリーンで会話の一部を選択し、`.` を押すと、選択範囲を引用として入力欄へ挿入する Pi 拡張。

## 動き

マウスで選択した状態で `.` を押す。

| 入力欄 | 挿入される文字列 |
| --- | --- |
| 空 | `> 選択範囲` と改行 |
| 何か入力済み | 改行、`> 選択範囲`、改行（入力欄の末尾に追加） |

- 複数行を選択したときは、Markdown の引用として読めるよう、全行の先頭に `> ` を付ける。
- 挿入後は選択を解除する。選択のコピー（Pi の `fullscreenCopyOnSelect`）は、マウスを離した時点で済んでいて、この拡張は関与しない。
- 選択がないときの `.` は、普通の文字として入力される。選択が残っている間は、入力欄で `.` を打っても引用になる。ピリオドを打ちたいときは、先に選択を解除する。
- 対話モード（TUI）でだけ有効。print・JSON・RPC では何もしない。設定ファイルはない。

## 導入

Pi 1.8.0 以降が必要。選択範囲を持つのはフルスクリーン（`tuiMode: "fullscreen"`、既定）のときだけで、通常描画（regular）では引用されない。

```sh
pi -e git:github.com/cou723/pi-quote-selection
pi install git:github.com/cou723/pi-quote-selection
```

再現性が要るときは Git のコミットを固定する。Nix では `nix build github:cou723/pi-quote-selection` で作った結果を `pi -e ./result` で読み込める。同じ拡張を二重に読み込まないこと。

## Pi の非公開 API に依存している

Pi は、選択範囲の文字列を取り出す公開 API を持たない。公開されているのは、選択をクリップボードへ複写する `copyActiveSelectionToClipboard()` だけ。
この拡張は、TUI 本体の非公開メソッド `getActiveSelectionText()` と `resetTextSelection()` を、実行時に存在を確かめて呼ぶ。TUI 本体の参照は、高さ 0 の widget の factory から受け取る。

Pi の更新でメソッドが無くなったときは、警告を 1 回出して `.` を通常入力へ戻す。`nix flake check` は実際の Pi の `TuiAltScreen` に対して、この 2 つのメソッドが残っているかを確かめる。

## 限界

- 引用の挿入位置は、カーソルではなく入力欄の末尾。
- 入力欄の `getEditorText()` は、貼り付けの折りたたみ（`[paste #1 ...]`）を展開した文字列を返す。折りたたまれた貼り付けがあるときは、挿入後に展開された状態になる。
- 選択範囲の文字列は、画面に描画された内容（折り返しや装飾を除いたもの）から作られる。元の Markdown とは一致しないことがある。

## 開発

```sh
PI_PACKAGE_DIR=<pi の lib/pi> pnpm test
nix flake check
```

`test/quote-test.mjs` は引用の整形の単体テスト。`test/smoke-test.mjs` は、実際の Pi の拡張ローダーで拡張を読み込み、擬似の TUI で `.` の動作を確かめる。どちらもネットワークやモデルを使わない。マウス選択を含む実際の操作は、フルスクリーンの Pi で確かめる。

## License

MIT
