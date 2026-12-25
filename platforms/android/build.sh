#!/bin/bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
src="${1:?Provide the built web directory}"
out="${2:?Provide a new build folder}"
sdk="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
tools="$sdk/build-tools/37.0.0"
api="$sdk/platforms/android-37.0/android.jar"
test -s "$src/index.html"
mkdir -p "$out/classes" "$out/dex"
"$tools/aapt2" compile --dir "$here/res" -o "$out/res.zip"
"$tools/aapt2" link -I "$api" --manifest "$here/AndroidManifest.xml" -o "$out/base.apk" "$out/res.zip"
javac -source 17 -target 17 -classpath "$api" -d "$out/classes" "$here/src/dev/cartown/valley/TownActivity.java"
"$tools/d8" --min-api 26 --lib "$api" --output "$out/dex" "$out"/classes/dev/cartown/valley/*.class
python3 - "$out" "$src" <<'PY'
import pathlib,sys,zipfile
out=pathlib.Path(sys.argv[1])
src=pathlib.Path(sys.argv[2])
with zipfile.ZipFile(out/'base.apk','a') as z:
    z.write(out/'dex/classes.dex','classes.dex')
    for item in sorted(src.rglob('*')):
        if not item.is_file() or item.is_symlink(): continue
        rel=item.relative_to(src)
        if item.name!='index.html' and rel.parts[0] not in ['media','assets']:continue
        if any(n.startswith('.') for n in rel.parts):continue
        z.write(item,'assets/site/'+str(rel),compress_type=zipfile.ZIP_DEFLATED if item.suffix in ('.js','.css','.html','.json') else zipfile.ZIP_STORED)
PY
"$tools/zipalign" -f 4 "$out/base.apk" "$out/aligned.apk"
# Isolated, disposable test signing identity. Never read a personal signing key.
if [[ ! -f "$out/review.p12" ]]; then
 keytool -genkeypair -alias preview -keystore "$out/review.p12" -storepass android -keypass android -keyalg RSA -keysize 2048 -dname 'CN=CarTown local preview' -validity 60 >/dev/null
fi
"$tools/apksigner" sign --ks "$out/review.p12" --ks-pass pass:android --out "$out/CarTown-valley.apk" "$out/aligned.apk"
"$tools/apksigner" verify --verbose "$out/CarTown-valley.apk"
