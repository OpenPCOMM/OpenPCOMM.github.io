#!/bin/sh
# SPDX-License-Identifier: AGPL-3.0-only
#
# Put the web page of the PCOMM repository into the directory terminal.
#
#   tools/update-terminal.sh [VERSION]
#
#   VERSION   The number of a release, for example 0.1.0. Without it, the
#             script uses the page of the latest build.
set -eu
cd "$(dirname "$0")/.."
releases=https://github.com/OpenPCOMM/PCOMM/releases/download
if [ $# -eq 0 ]; then
  release=$releases/latest-build sums=SHA256SUMS
else
  release=$releases/web-v$1 sums=openpcomm-web.zip.sha256
fi
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
curl -fsSL --retry 3 --output-dir "$work" --remote-name-all "$release/openpcomm-web.zip" "$release/$sums"
(cd "$work" && grep ' openpcomm-web.zip$' "$sums" | sha256sum --check --quiet)
rm -rf terminal
unzip -q "$work/openpcomm-web.zip" -d terminal
