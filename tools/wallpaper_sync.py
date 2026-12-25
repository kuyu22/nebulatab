"""Mirror the active Wallpaper Engine media file into a user-owned folder.

No network, desktop recording, administrator privileges, or registry changes.
Python 3.10+. See README.md for the Windows launch command.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

MEDIA = {".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif", ".webm", ".mp4"}


def media_source(active: Path, library: Path) -> tuple[Path, bool]:
    root = library.resolve()
    path = active.resolve()
    if not path.is_relative_to(root):
        raise ValueError("Wallpaper outside the selected library")
    if path.suffix.lower() in MEDIA and path.is_file():
        return path, False
    folder = path if path.is_dir() else path.parent
    manifest = (folder / "project.json").resolve()
    if not manifest.is_relative_to(root) or manifest.stat().st_size > 2_000_000:
        raise ValueError("Invalid project.json")
    project = json.loads(manifest.read_text(encoding="utf-8-sig"))
    if not isinstance(project, dict):
        raise ValueError("Invalid project metadata")
    for key in ("file", "preview"):
        name = project.get(key)
        if not isinstance(name, str) or not name:
            continue
        candidate = (folder / name).resolve()
        if (candidate.is_relative_to(folder) and candidate.suffix.lower() in MEDIA
                and candidate.is_file()):
            return candidate, key == "preview"
    raise ValueError("No compatible media or preview in this project")


def publish(source: Path, preview: bool, dest: Path) -> None:
    """Publish metadata last, so a reader never sees a partial copy."""
    dest.mkdir(parents=True, exist_ok=True)
    name = f"wall-{time.time_ns()}{source.suffix.lower()}"
    metadata = dest / "current.json"
    if metadata.is_symlink():
        raise ValueError("Refusing a linked manifest")
    existing = {}
    if metadata.exists():
        existing = json.loads(metadata.read_text(encoding="utf-8"))
        if not isinstance(existing, dict) or existing.get("app") != "NebulaTab":
            raise ValueError("Use a dedicated, empty sync folder")
    with tempfile.TemporaryDirectory(dir=dest) as tmp:
        temp = Path(tmp)
        shutil.copyfile(source, temp / name)
        (temp / "current.json").write_text(json.dumps({
            "app": "NebulaTab", "file": name, "preview": preview
        }), encoding="utf-8")
        os.replace(temp / name, dest / name)
        os.replace(temp / "current.json", metadata)
    # Never scan or delete unrelated files, only the previously published copy.
    previous = existing.get("file")
    if isinstance(previous, str) and re.fullmatch(r"wall-\d{19}\.[a-z0-9]+", previous):
        old = dest / previous
        if old != dest / name and old.suffix in MEDIA and old.is_file() and not old.is_symlink():
            try:
                old.unlink()
            except OSError:
                pass  # A browser may still have a movie open.


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--exe", type=Path, required=True, help="Path to your installed wallpaper32.exe or wallpaper64.exe")
    parser.add_argument("--library", type=Path, required=True, help="Allowed wallpaper root, e.g. steamapps/workshop/content/431960")
    parser.add_argument("--monitor", type=int, help="Optional zero-based monitor index")
    parser.add_argument("--output", type=Path, default=Path.home() / "NebulaTabSync")
    args = parser.parse_args()
    exe = args.exe.resolve()
    if exe.name.lower() not in ("wallpaper32.exe", "wallpaper64.exe") or not exe.is_file():
        parser.error("Choose your installed Wallpaper Engine executable")
    if not args.library.is_dir() or args.output.name != "NebulaTabSync":
        parser.error("Check your library and select a dedicated NebulaTabSync folder")
    if args.output.resolve().is_relative_to(args.library.resolve()):
        parser.error("Output must be outside the workshop library")
    command = [str(exe), "-control", "getWallpaper"]
    if args.monitor is not None:
        command.extend(["-monitor", str(args.monitor)])
    print("Keep Wallpaper Engine running. Select this folder in NebulaTab:", args.output)
    args.output.mkdir(parents=True, exist_ok=True)
    previous, warning = None, ""
    while True:
        try:
            result = subprocess.run(command, cwd=exe.parent, capture_output=True, timeout=10, check=True)
            try:
                output = result.stdout.decode("utf-8-sig")
            except UnicodeDecodeError:
                output = result.stdout.decode("mbcs" if sys.platform == "win32" else "utf-8")
            path = output.strip().strip('"')
            if not path:
                raise ValueError("No active wallpaper")
            source, preview = media_source(Path(path), args.library)
            state = source, source.stat().st_mtime_ns, preview
            if state != previous:
                publish(source, preview, args.output)
                previous = state
                print("Synced", source.name, "(preview)" if preview else "")
            warning = ""
        except (ValueError, OSError, subprocess.SubprocessError) as err:
            if str(err) != warning:
                print("Waiting:", err)
                warning = str(err)
        time.sleep(5)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        pass
