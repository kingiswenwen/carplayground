"""Pack the native, unsigned Xcode project without local signing or workspace files."""
import hashlib
from pathlib import Path
import shutil
import subprocess
import sys
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED, ZIP_STORED

root = Path(__file__).resolve().parents[1]
out = Path(sys.argv[1]).resolve()
out.mkdir(parents=True, exist_ok=True)
project = root / 'ios'
# Only take tracked project files plus the outputs of prepare.mts. Never archive
# an Xcode working directory wholesale (it may contain a local account or team).
tracked = subprocess.check_output(['git', 'ls-files', '-z', '--', 'ios'], cwd=root)
files = [root / name.decode() for name in tracked.split(b'\0') if name]
files = [p for p in files if p.suffix in {'.swift', '.pbxproj', '.xcscheme', '.xcprivacy'}
         or p.name in {'check.sh', 'Contents.json', 'README.md'}
         or p == project / 'Assets.xcassets/TownIcon.appiconset/AppIcon.png'
         or (p.parent == project / 'Sounds' and (p.suffix in {'.m4a', '.wav'} or p.name == 'lines.json'))]
files.append(project / 'Assets.xcassets/AppIcon.appiconset/AppIcon.png')
media = project / 'TownContent'
for pattern in ('*.webp', '*.mp3', 'CAR*.json', 'CAR*.bin', 'street.json', 'street.bin', 'library.json'):
    files.extend(media.glob(pattern))
if not all((media / name).is_file() for name in ('library.json','street.json','street.bin')) or not any(media.glob('CAR*.bin')):
    raise SystemExit('Run npx tsx ios/prepare.mts before packaging')
archive = out / 'CarTown-Xcode.zip'
with ZipFile(archive, 'w') as bundle:
    for path in sorted(files):
        if path.is_symlink() or not path.is_file():
            raise SystemExit('Invalid input ' + str(path.relative_to(root)))
        entry = ZipInfo('CarTown/' + path.relative_to(project).as_posix())
        entry.external_attr = (0o100755 if path.name == 'check.sh' else 0o100644) << 16
        entry.compress_type = ZIP_STORED if path.suffix in {'.webp', '.mp3', '.png'} else ZIP_DEFLATED
        bundle.writestr(entry, path.read_bytes())
with ZipFile(archive) as bundle:
    bad = bundle.testzip()
    if bad:
        raise SystemExit('Corrupt entry ' + bad)
with archive.open('rb') as f:
    digest = hashlib.file_digest(f, 'sha256').hexdigest()
(out / 'SHA256.txt').write_text(f'{digest}  {archive.name}\n')
shutil.copyfile(project / 'README.md', out / 'Install.txt')
for device in ('iPhone', 'iPad'):
    shutil.copyfile(root / f'docs/ios/{device}.jpg', out / f'{device}.jpg')
print(len(files), 'files', digest)
