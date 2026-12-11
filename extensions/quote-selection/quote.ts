// 選択範囲を、入力欄へ挿入する引用の文字列にする。Pi には依存しない。
// 入力欄が空なら `> 選択範囲\n`、何か入力済みなら `\n> 選択範囲\n`。
// 複数行の選択は Markdown の blockquote として読めるよう、各行の先頭に `> ` を付ける。
export function formatQuote(selected: string, editorText: string): string {
  const quoted = selected
    .split("\n")
    .map((line) => `> ${line}`)
    .join("\n");
  const prefix = editorText.length > 0 ? "\n" : "";
  return `${prefix}${quoted}\n`;
}
