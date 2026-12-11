import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { matchesKey, type TUI } from "@earendil-works/pi-tui";
import { formatQuote } from "./quote.ts";

// フルスクリーンで会話の一部を選択した状態で「.」を押すと、選択範囲を引用として入力欄の末尾へ挿入する。
// 選択がなければ「.」は普通に入力される。

const WIDGET_KEY = "quote-selection";
const QUOTE_KEY = ".";

// Pi 本体の選択範囲の取得 API は非公開（TuiAltScreen.getActiveSelectionText）で、公開 API は
// クリップボードへの複写（copyActiveSelectionToClipboard）しかない。非公開メソッドを実行時に確かめて呼ぶ。
// 上流で名前や仕様が変わったら、文字を黙って落とさず警告を出して「.」を通常入力へ戻す。
// 上流の変更は、flake check が実際の Pi の TuiAltScreen に対して検出する。
interface SelectionSource {
  getActiveSelectionText(): string | undefined;
  resetTextSelection(): void;
}

function asSelectionSource(tui: TUI | undefined): SelectionSource | undefined {
  const candidate = tui as unknown as Partial<SelectionSource> | undefined;
  if (
    typeof candidate?.getActiveSelectionText === "function" &&
    typeof candidate.resetTextSelection === "function"
  ) {
    return candidate as SelectionSource;
  }
  return undefined;
}

export default function (pi: ExtensionAPI): void {
  let tui: TUI | undefined;
  let unsubscribe: (() => void) | undefined;
  let warned = false;

  const uninstall = () => {
    unsubscribe?.();
    unsubscribe = undefined;
    tui = undefined;
  };

  const install = (ctx: ExtensionContext) => {
    uninstall();
    // 選択範囲を持つ TUI は対話モードだけ。それ以外では何もしない。
    if (ctx.mode !== "tui" || !ctx.hasUI) return;

    // TUI 本体の参照は widget の factory からしか得られない。高さ 0 の widget で受け取る。
    ctx.ui.setWidget(
      WIDGET_KEY,
      (ownTui) => {
        tui = ownTui;
        return { render: () => [], invalidate: () => {} };
      },
      { placement: "belowEditor" },
    );

    unsubscribe = ctx.ui.onTerminalInput((data) => {
      if (!matchesKey(data, QUOTE_KEY)) return undefined;
      const source = asSelectionSource(tui);
      if (!source) {
        if (!warned) {
          warned = true;
          ctx.ui.notify("選択範囲を取得できないため、引用機能（.）を無効にしました。", "warning");
        }
        return undefined;
      }
      const selected = source.getActiveSelectionText();
      if (!selected) return undefined;

      const current = ctx.ui.getEditorText();
      ctx.ui.setEditorText(current + formatQuote(selected, current));
      source.resetTextSelection();
      return { consume: true };
    });
  };

  pi.on("session_start", (_event, ctx) => install(ctx));
  // /reload や新しいセッションでは、古い拡張インスタンスの購読を外してから新しいものが入る。
  pi.on("session_shutdown", uninstall);
}
