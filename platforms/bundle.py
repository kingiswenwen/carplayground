"""Build and verify independent local previews from one immutable Vite build."""
from __future__ import annotations

import argparse
import hashlib
from pathlib import Path
import shutil
import subprocess
import zipfile

BASE = Path(__file__).resolve().parent
APP = BASE.parent
WEB = "汽车小镇-网页版-Mac.zip"
IPAD = "汽车小镇-iPad-Xcode.zip"
ANDROID = "汽车小镇-安卓试玩.apk"


def payload(root):
    for item in sorted(root.rglob("*")):
        rel = item.relative_to(root)
        if item.is_file() and not item.is_symlink() and (
            rel.as_posix() == "index.html" or rel.parts[0] in ("assets", "media")
        ) and not any(p.startswith(".") for p in rel.parts):
            yield item, rel.as_posix()


def digest(path):
    value = hashlib.sha256()
    with path.open("rb") as f:
        for b in iter(lambda: f.read(524288), b""):
            value.update(b)
    return value.hexdigest()


def archive(file, folder, candidates):
    with zipfile.ZipFile(file, "w", allowZip64=True) as z:
        for item in sorted(candidates):
            if not item.is_file() or item.is_symlink():
                continue
            rel = item.relative_to(folder)
            if any(s.startswith(".") or s in ("__pycache__", "xcuserdata", "project.xcworkspace") for s in rel.parts):
                continue
            if item.suffix in {".pem", ".p12", ".pfx", ".mobileprovision", ".key", ".jks", ".log"}:
                raise RuntimeError("Private build file in package")
            mode = zipfile.ZIP_STORED if item.suffix in {".png", ".jpg", ".webp", ".mp3", ".woff"} else zipfile.ZIP_DEFLATED
            z.write(item, "CarTown/" + rel.as_posix(), compress_type=mode)
    with zipfile.ZipFile(file) as z:
        if z.testzip() is not None:
            raise RuntimeError("Damaged archive")


def verify(reference, folder, simulator_site=None):
    actual = {k: digest(p) for p, k in payload(reference)}
    if "index.html" not in actual or not any(k.startswith("assets/valley/pickup-") for k in actual):
        raise RuntimeError("Build the web game first")
    for archive_name, start in ((WEB, "CarTown/dist/"), (IPAD, "CarTown/Site/"), (ANDROID, "assets/site/")):
        with zipfile.ZipFile(folder / archive_name) as z:
            paths = [k for k in z.namelist() if k.startswith(start) and not k.endswith("/")]
            if len(paths) != len(actual) or any(k[len(start):] not in actual for k in paths):
                raise RuntimeError(f"File list differs in {archive_name}")
            for k in paths:
                if actual[k[len(start):]] != hashlib.sha256(z.read(k)).hexdigest():
                    raise RuntimeError(f"{archive_name}, different {k}")
        print(archive_name, len(actual), "matching files")
    if simulator_site:
        installed = {k: digest(p) for p, k in payload(simulator_site)}
        if installed != actual:
            raise RuntimeError("iPad build differs from web")
        print("iPad simulator", len(actual), "matching files")
    with (folder / "游戏文件校验.txt").open("w") as f:
        for k, v in actual.items():
            f.write(f"{v}  {k}\n")
    with (folder / "SHA256SUMS.txt").open("w") as f:
        for file in [folder / name for name in (WEB, IPAD, ANDROID)]:
            f.write(f"{digest(file)}  {file.name}\n")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dist", default=APP / "dist", type=Path)
    ap.add_argument("--out", required=True, type=Path, help="New destination directory")
    ap.add_argument("--apk", type=Path, help="Already built APK, otherwise use the Android SDK")
    ap.add_argument("--simulator-site", type=Path)
    a = ap.parse_args()
    target = a.out.resolve()
    dist = a.dist.resolve()
    if not (dist / "index.html").is_file():
        ap.error("Run npm run build")
    target.mkdir(exist_ok=False, parents=True)
    work = target / "local-work"
    site = work / "ipad" / "Site"
    for name in ("web", "ipad"):
        shutil.copytree(BASE / name, work / name, ignore=shutil.ignore_patterns("Site", "xcuserdata", "project.xcworkspace", ".DS_Store"))
    for source, key in payload(dist):
        for root in [site, work / "web" / "dist"]:
            dest = root / key
            dest.parent.mkdir(exist_ok=True, parents=True)
            shutil.copy2(source, dest)
    signed = a.apk
    if signed is None:
        subprocess.run(["bash", str(BASE / "android" / "build.sh"), str(dist), str(work / "apk")], check=True)
        signed = work / "apk" / "CarTown-valley.apk"
    shutil.copy2(signed, target / ANDROID)
    for name, label in [("web", WEB), ("ipad", IPAD)]:
        archive(target / label, work / name, (work / name).rglob("*"))
    verify(dist, target, a.simulator_site)


if __name__ == "__main__":
    main()
