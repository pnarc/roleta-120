set -x
n(){ echo "::notice title=$1::$(echo "$2" | tr '\n' ' ' | cut -c1-900)"; }
ui(){ for i in 1 2 3; do adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1 && break; sleep 3; done; adb shell cat /sdcard/u.xml | python3 -c "
import sys,re
s=sys.stdin.read()
print(' ~ '.join(x for m in re.findall(r'text=\"([^\"]*)\"|content-desc=\"([^\"]*)\"',s) for x in m if x))"; }
tapt(){ adb shell cat /sdcard/u.xml | python3 -c "
import sys,re
s=sys.stdin.read()
for m in re.finditer(r'<node [^>]*>',s):
  t=m[0]
  if 'text=\"$1\"' in t and ('Button' in t or 'clickable=\"true\"' in t):
    a=list(map(int,re.findall(r'\d+',re.search(r'bounds=\"([^\"]*)\"',t)[1])));print((a[0]+a[2])//2,(a[1]+a[3])//2);break" | xargs -r adb shell input tap; sleep 2; }
adb install teste.apk > i.txt 2>&1; n instalar "$(cat i.txt)"
adb logcat -c
adb shell am start -W -n pt.roleta120.app/.MainActivity > s.txt; n abrir "$(cat s.txt)"; sleep 15
n ecra1 "$(ui)"
tapt 17; tapt 5; ui >/dev/null; tapt 23
n depois_de_17_5_23 "$(ui)"
adb shell am force-stop pt.roleta120.app; sleep 1
adb shell am start -W -n pt.roleta120.app/.MainActivity; sleep 8
n reaberta "$(ui)"
adb install -r teste.apk; adb shell am start -W -n pt.roleta120.app/.MainActivity; sleep 8
n apos_reinstalar_por_cima "$(ui)"
tapt Conta; n conta "$(ui)"
adb exec-out screencap -p > ecra.png
n erros "$(adb logcat -d | grep -E 'FATAL|AndroidRuntime|chromium.*(ERROR|CONSOLE)|roleta120' | tail -8)"
n webview "$(adb shell dumpsys package com.google.android.webview | grep versionName | head -1)"
exit 0
