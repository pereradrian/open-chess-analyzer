#!/usr/bin/env bash
# Starts OpenChessStats, offering to install whatever is missing.
#
#   bin/start.sh              start on http://localhost:3000
#   bin/start.sh --yes        do not ask, install everything needed
#   bin/start.sh --no-stockfish   turn off the analysis, to share the app
#   PORT=8080 bin/start.sh    use another port
#
# Node.js and pnpm are installed in .local/, inside the project. Nothing on
# the rest of the system is changed. Stockfish is installed from the app.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

NODE_VERSION=v24.20.0
PNPM_VERSION=11.24.0
LOCAL="$PWD/.local"
export PATH="$LOCAL/node/bin:$LOCAL/pnpm/node_modules/.bin:$PATH"

ASSUME_YES=false
for option in "$@"; do
  case "$option" in
    -y | --yes) ASSUME_YES=true ;;
    --no-stockfish) export STOCKFISH=off ;;
    *)
      echo "Usage: bin/start.sh [--yes] [--no-stockfish]" >&2
      exit 2
      ;;
  esac
done

fail() {
  echo "Error: $1" >&2
  exit 1
}

# Ask a question where Enter means yes
confirm() {
  $ASSUME_YES && return 0
  local answer
  read -r -p "$1 [Y|n] " answer || return 1
  [[ -z "$answer" || "$answer" =~ ^[Yy] ]]
}

# pnpm needs Node.js 22.13 or newer
node_is_ready() {
  command -v node >/dev/null 2>&1 &&
    node -e 'const [a, b] = process.versions.node.split(".").map(Number); process.exit(a > 22 || (a === 22 && b >= 13) ? 0 : 1)'
}

install_node() {
  local os arch name temp
  case "$(uname -s)" in
    Linux) os=linux ;;
    Darwin) os=darwin ;;
    *) fail "install Node.js 22.13 or newer from https://nodejs.org" ;;
  esac
  case "$(uname -m)" in
    x86_64 | amd64) arch=x64 ;;
    aarch64 | arm64) arch=arm64 ;;
    *) fail "install Node.js 22.13 or newer from https://nodejs.org" ;;
  esac
  command -v curl >/dev/null 2>&1 || fail "curl is needed to download Node.js"

  name="node-$NODE_VERSION-$os-$arch"
  mkdir -p "$LOCAL"
  temp="$(mktemp -d "$LOCAL/download.XXXXXX")"
  # shellcheck disable=SC2064
  trap "rm -rf '$temp'" EXIT
  curl -fL --progress-bar -o "$temp/$name.tar.gz" "https://nodejs.org/dist/$NODE_VERSION/$name.tar.gz"
  curl -fsSL -o "$temp/SHASUMS256.txt" "https://nodejs.org/dist/$NODE_VERSION/SHASUMS256.txt"
  (
    cd "$temp"
    grep " $name.tar.gz\$" SHASUMS256.txt >expected.txt
    if command -v sha256sum >/dev/null 2>&1; then
      sha256sum -c expected.txt >/dev/null
    else
      shasum -a 256 -c expected.txt >/dev/null
    fi
  ) || fail "the Node.js download is corrupt, please try again"
  tar -xzf "$temp/$name.tar.gz" -C "$temp"
  rm -rf "$LOCAL/node"
  mv "$temp/$name" "$LOCAL/node"
  rm -rf "$temp"
  hash -r # Forget where an older node was found
}

if ! node_is_ready; then
  confirm "Node.js 22.13 or newer is needed. Download $NODE_VERSION into this project (about 55 MB)?" ||
    fail "Node.js is required"
  install_node
  node_is_ready || fail "Node.js could not be installed"
fi

if ! command -v pnpm >/dev/null 2>&1; then
  confirm "pnpm is needed to install the dependencies. Install it into this project?" ||
    fail "pnpm is required"
  npm install --prefix "$LOCAL/pnpm" --no-audit --no-fund --no-update-notifier --loglevel=error "pnpm@$PNPM_VERSION"
fi

# Install on the first run, and again whenever the dependencies change
if [[ ! -d node_modules ]] || ! cmp -s pnpm-lock.yaml node_modules/.installed-lock.yaml; then
  confirm "The dependencies are missing or out of date. Install them now?" ||
    fail "the dependencies are required"
  CI=true pnpm install --frozen-lockfile
  cp pnpm-lock.yaml node_modules/.installed-lock.yaml
fi

echo "Preparing the app..."
if ! output="$(pnpm run build 2>&1)"; then
  echo "$output" >&2
  fail "the app could not be built"
fi

exec node dist/index.js
