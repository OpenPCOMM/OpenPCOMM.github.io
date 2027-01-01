#!/bin/sh
# SPDX-License-Identifier: AGPL-3.0-only
#
# Put a release of the web page into the directory terminal.
#
#   tools/update-terminal.sh VERSION
#
#   VERSION   The number of the release, for example 0.1.0.
set -eu
cd "$(dirname "$0")/.."
release=https://github.com/OpenPCOMM/PCOMM/releases/download/web-v$1
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
curl -fsSL --retry 3 --output-dir "$work" --remote-name-all \
  "$release/openpcomm-web.zip" "$release/openpcomm-web.zip.sha256"
(cd "$work" && sha256sum --check --quiet openpcomm-web.zip.sha256)
rm -rf terminal
unzip -q "$work/openpcomm-web.zip" -d terminal
