#!/bin/sh
# Cria o APK assinado, sem Gradle. Em Ubuntu:
#   apt install default-jdk-headless aapt apksigner zipalign dalvik-exchange libandroid-23-java
# Uso: CHAVE=/caminho/roleta120.jks SENHA=... android/construir.sh saida.apk
set -e
: "${CHAVE:?}" "${SENHA:?}"; SAIDA=$(realpath -m "${1:?falta o ficheiro de saída}")
cd "$(dirname "$0")/.."
SDK=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
mkdir -p "$T/assets/www/fonts" "$T/classes" "$T/dex"
cp index.html engine.js fonts.css versao.json "$T/assets/www/"; cp fonts/* "$T/assets/www/fonts/"
javac -nowarn -source 8 -target 8 -bootclasspath "$SDK" -d "$T/classes" android/src/pt/roleta120/app/*.java
dalvik-exchange --dex --min-sdk-version=24 --output="$T/dex/classes.dex" "$T/classes"
aapt package -f -M android/AndroidManifest.xml -S android/res -A "$T/assets" -I "$SDK" -F "$T/a.apk" "$T/dex"
zipalign -f 4 "$T/a.apk" "$T/b.apk"
apksigner sign --ks "$CHAVE" --ks-pass env:SENHA --out "$SAIDA" "$T/b.apk"
rm -f "$SAIDA.idsig"
apksigner verify "$SAIDA"
