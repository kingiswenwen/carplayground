"""Match the Xcode offline payload to its local web sources, including uncommitted edits."""
from hashlib import sha256
from pathlib import Path
import sys

root = Path(__file__).resolve().parents[1]
inputs = ['index.html', 'package.json', 'package-lock.json', 'vite.config.ts', 'tsconfig.json',
          'scripts/startup-imports.ts', 'ios/prepare.mts', 'ios/Assets.xcassets/TownIcon.appiconset/AppIcon.png']
files = [root / name for name in inputs]
for folder in ('src', 'public', 'content'):
    files.extend(path for path in (root / folder).rglob('*') if path.is_file() and path.name != '.DS_Store')
digest = sha256()
for path in sorted(files):
    digest.update(path.relative_to(root).as_posix().encode() + b'\0')
    digest.update(sha256(path.read_bytes()).digest())

site = Path(sys.argv[1])
stamp = site / 'source.sha256'
if not (site / 'index.html').is_file():
    sys.exit(1)
digest.update((site / 'index.html').read_bytes())
if sys.argv[2:] == ['--stamp']:
    stamp.write_text(digest.hexdigest())
elif not stamp.exists() or stamp.read_text() != digest.hexdigest():
    sys.exit(1)
