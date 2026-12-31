#!/bin/bash
# Builds the signed bundle for Google Play. The first run makes the upload key.
# The key and its password stay in ~/.heelak, outside the project: never commit them, and keep a copy somewhere safe.
set -euo pipefail
umask 077
export JAVA_HOME="${JAVA_HOME:-/Applications/Android Studio.app/Contents/jbr/Contents/Home}"
export HEELAK_KEYS="${HEELAK_KEYS:-$HOME/.heelak}"
key="$HEELAK_KEYS/upload.jks"
settings="$HEELAK_KEYS/keystore.properties"
here="$(cd "$(dirname "$0")/.." && pwd)"

if [ -e "$key" ] && [ ! -e "$settings" ]; then
  echo "المفتاح موجود بس ملف $settings مش موجود. رجعه من نسختك الاحتياطية."
  exit 1
fi
if [ ! -e "$key" ]; then
  echo "أول مرة: هنعمل مفتاح التوقيع. اكتب باسورد جديد: 8 حروف إنجليزي أو أرقام على الأقل."
  read -rsp "الباسورد: " HEELAK_PASS; echo
  read -rsp "اكتبه تاني: " again; echo
  [ "$HEELAK_PASS" = "$again" ] || { echo "الاتنين مش زي بعض. شغل الأمر تاني."; exit 1; }
  [[ "$HEELAK_PASS" =~ ^[A-Za-z0-9]{8,}$ ]] || { echo "لازم 8 على الأقل، حروف إنجليزي وأرقام بس."; exit 1; }
  export HEELAK_PASS
  mkdir -p "$HEELAK_KEYS"
  "$JAVA_HOME/bin/keytool" -genkeypair -keystore "$key" -alias upload -keyalg RSA -keysize 4096 -validity 10000 \
    -dname "CN=Heelak" -storepass:env HEELAK_PASS -keypass:env HEELAK_PASS
  printf 'password=%s\n' "$HEELAK_PASS" > "$settings"
  echo "المفتاح اتحفظ في $HEELAK_KEYS. خد منه نسخة في مكان آمن."
fi

cd "$here/android"
./gradlew bundleRelease -q
bundle="$here/android/app/build/outputs/bundle/release/app-release.aab"
"$JAVA_HOME/bin/jarsigner" -verify "$bundle" | grep -q "jar verified" || { echo "الملف مش متوقع."; exit 1; }
echo "جاهز للرفع: $bundle"
