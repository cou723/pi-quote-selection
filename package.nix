{ pkgs }:
pkgs.runCommand "pi-quote-selection" {} ''
  mkdir -p "$out/extensions/quote-selection"
  cp ${./extensions/quote-selection/index.ts} "$out/extensions/quote-selection/index.ts"
  cp ${./extensions/quote-selection/quote.ts} "$out/extensions/quote-selection/quote.ts"
  cp ${./package.json} "$out/package.json"
  cp ${./README.md} "$out/README.md"
  cp ${./LICENSE} "$out/LICENSE"
''
