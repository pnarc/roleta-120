#!/bin/sh
# Escreve versao.json, que diz às apps instaladas que há uma página nova. Uso: android/versao.sh 2
set -e
cd "$(dirname "$0")/.."
soma() { sha256sum "$1" | cut -d' ' -f1; }
printf '{"versao":%d,"ficheiros":{"index.html":"%s","engine.js":"%s","fonts.css":"%s"}}\n' \
  "${1:?falta o número da versão}" "$(soma index.html)" "$(soma engine.js)" "$(soma fonts.css)" > versao.json
