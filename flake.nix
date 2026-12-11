{
  description = "Insert a fullscreen selection into Pi's editor as a quote by pressing .";
  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";
    pi.url = "github:earendil-works/pi/v1.8.0";
  };
  outputs = { self, nixpkgs, pi, ... }:
    let
      systems = [ "x86_64-linux" "aarch64-linux" "aarch64-darwin" "x86_64-darwin" ];
      eachSystem = nixpkgs.lib.genAttrs systems;
    in {
      packages = eachSystem (system: {
        default = import ./package.nix { pkgs = nixpkgs.legacyPackages.${system}; };
      });
      checks = eachSystem (system:
        let pkgs = nixpkgs.legacyPackages.${system};
        in {
          default = pkgs.runCommand "pi-quote-selection-tests" {
            nativeBuildInputs = [ pkgs.nodejs_24 ];
          } ''
            export HOME="$TMPDIR/home"
            mkdir -p "$HOME"
            # テストは、ビルドしたパッケージの中身に対して実行する。
            export QUOTE_SELECTION_ROOT=${self.packages.${system}.default}
            node --test ${./test/quote-test.mjs}
            PI_PACKAGE_DIR=${pi.packages.${system}.default}/lib/pi \
              node ${./test/smoke-test.mjs}
            touch "$out"
          '';
        });
    };
}
