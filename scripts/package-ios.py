"""Create the unsigned iOS source archive from the same game used by the simulator."""
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root))
from platforms.bundle import archive, digest, stage_ios


def main(output: Path):
    output.mkdir(parents=True, exist_ok=True)
    result = output / 'CarTown-Xcode.zip'
    with TemporaryDirectory() as staging:
        project = Path(staging) / 'CarTown'
        stage_ios(project, root / 'ios' / 'Site')
        archive(result, project, project.rglob('*'))
    checksum = digest(result)
    (output / 'SHA256.txt').write_text(f'{checksum}  {result.name}\n', encoding='utf-8')
    print(result.name, checksum)


if __name__ == '__main__':
    main(Path(sys.argv[1]).resolve())
