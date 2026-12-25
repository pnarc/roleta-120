#!/bin/sh
# Marca uma versão nova da página: muda VERSAO em index.html e escreve versao.json,
# que as apps instaladas leem. "apk" é o versionCode do APK em apk/. Uso: android/versao.sh 4
set -e
cd "$(dirname "$0")/.."
V=$(printf %d "${1:?falta o número da versão}")
sed -i "s/const VERSAO=[0-9]*;/const VERSAO=$V;/" index.html
grep -q "const VERSAO=$V;" index.html
APK=$(sed -n 's/.*versionCode="\([0-9]*\)".*/\1/p' android/AndroidManifest.xml)
soma() { sha256sum "$1" | cut -d' ' -f1; }
printf '{"versao":%d,"apk":%d,"ficheiros":{"index.html":"%s","engine.js":"%s","fonts.css":"%s"}}\n' \
  "$V" "$APK" "$(soma index.html)" "$(soma engine.js)" "$(soma fonts.css)" > versao.json
