#!/usr/bin/env bash
set -euo pipefail

# Single source of truth: package.json packageManager
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
version="$(sed -n 's/.*"packageManager": "bun@\([^"]*\)".*/\1/p' "$root/package.json")"

if [ -z "$version" ]; then
	echo "error: bun version not found in package.json packageManager" >&2
	exit 1
fi

command -v unzip >/dev/null 2>&1 || (sudo apt update && sudo apt install -y unzip)
curl -fsSL https://bun.com/install | bash -s "bun-v$version"
