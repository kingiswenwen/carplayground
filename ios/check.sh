#!/bin/sh
set -eu
cd "$(dirname "$0")"
python3 - <<'PY'
import hashlib, json
from pathlib import Path

site = Path('Site')
entry = (site/'index.html').read_text(encoding='utf-8')
if 'src="./assets/' not in entry or not all(any((site/'assets/valley').glob(name+'-*.glb')) for name in ('pickup','harbour','transit','island-cars')):
    raise SystemExit('Run npx tsx ios/prepare.mts to build the 3D town')
models = json.loads(Path('../content/vehicle-models.json').read_text())
if not models or len({m['id'] for m in models}) != len(models):
    raise SystemExit('Empty or duplicate vehicle list')
reviews = json.loads(Path('../content/vehicle-review.json').read_text())
approved = {(r['id'], r['sha256']) for r in reviews if r['display']}
if not approved or not approved.issubset({(m['id'], m['sha256']) for m in models}):
    raise SystemExit('Invalid showroom audit')
for model in models:
    if (model['id'], model['sha256']) not in approved:
        if any((site/model[field]).exists() for field in ('file','playFile') if model.get(field)):
            raise SystemExit('Unapproved model '+model['id'])
        continue
    for field, checksum in [('file', 'sha256'), ('playFile', 'playSha256')]:
        if model.get(field) and hashlib.sha256((site/model[field]).read_bytes()).hexdigest() != model[checksum]:
            raise SystemExit(f"Vehicle mismatch {model['id']}")
print(f"3D town ready. {len(approved)} reviewed vehicles and their gameplay models verified.")
PY
if [ "$(uname)" = Darwin ]; then
    work=$(mktemp -d)
    trap 'rm -rf "$work"' EXIT
    plutil -lint -- CarTown.xcodeproj/project.pbxproj PrivacyInfo.xcprivacy
    xcodebuild -project CarTown.xcodeproj -scheme CarTown -sdk iphonesimulator \
      -destination 'generic/platform=iOS Simulator' -derivedDataPath "$work/build" \
      CODE_SIGNING_ALLOWED=NO build
fi
