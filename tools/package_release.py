"""Build offline pages and three separate, local-only release archives."""
from html import escape
import json
from pathlib import Path
import re
import struct
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "app"
STORE = ROOT / "store"
DIST = ROOT / "dist"


def read(path):
    return path.read_text(encoding="utf-8").strip()


def page(template, target, **values):
    source = read(ROOT / "tools" / template)
    rendered = re.sub(r"{{(\w+)}}", lambda m: values[m[1]], source)
    target.write_text(rendered + "\n", encoding="utf-8", newline="\n")


def markdown(text):
    """Small, escaped subset for our headings, links, paragraphs and lists."""
    output = []
    listing = False
    for line in text.splitlines():
        bullet = line.startswith("- ")
        if listing != bullet:
            output.append("<ul>" if bullet else "</ul>")
            listing = bullet
        if not line:
            continue
        tag = "li" if bullet else "h2" if line.startswith("## ") else "h1" if line.startswith("# ") else "p"
        value = escape(re.sub(r"^(?:##?|-) ", "", line))
        value = re.sub(r"\[([^]]+)]\((https://[^\s)]+)\)", r'<a href="\2" rel="noreferrer">\1</a>', value)
        output.append(f"<{tag}>{value}</{tag}>")
    if listing:
        output.append("</ul>")
    return "\n".join(output)


def check_png(path, width, height):
    with path.open("rb") as file:
        header = file.read(24)
    if not header.startswith(b"\x89PNG\r\n\x1a\n") or struct.unpack(">II", header[16:]) != (width, height):
        raise ValueError(f"Bad PNG dimensions for {path}")


def build_pages(version):
    policy = read(ROOT / "PRIVACY.md")
    zh, en = policy.split("\n# NebulaTab Privacy Policy")
    page("privacy.html", APP / "privacy.html", zh=markdown(zh), en=markdown("# NebulaTab Privacy Policy"+en))
    (STORE / "privacy.html").write_bytes((APP / "privacy.html").read_bytes())
    short = {}
    for folder, language in [("zh_CN", "zh"), ("en", "en")]:
        data = json.loads(read(APP / "_locales" / folder / "messages.json"))
        short[language] = data["extensionDescription"]["message"]
        for width, height in [(440, 280), (1400, 560)]:
            check_png(STORE / f"promo-{language}-{width}.png", width, height)
    check_png(STORE / "logo-300.png", 300, 300)
    screenshots = sorted(STORE.glob("[0-9][0-9]-*.png"))
    captions = ["星环湖畔", "外观编辑", "工作台", "专注时长", "远山晨雾", "环境动效"]
    shots = []
    for image, title in zip(screenshots, captions, strict=True):
        check_png(image, 1280, 800)
        shots.append(f'<figure><a href="{image.name}"><img src="{image.name}" alt="{title}"></a>'
                     f'<figcaption>{title}</figcaption></figure>')
    zh_copy, en_copy = read(STORE / "zh-CN.txt"), read(STORE / "en.txt")
    if not all(250 <= len(copy) <= 10000 for copy in (zh_copy, en_copy)):
        raise ValueError("Check store listing lengths")
    page("preview.html", STORE / "index.html", version=version, shots="\n".join(shots),
         zh=escape(zh_copy), en=escape(en_copy), notes=markdown(read(STORE / "submission.md")),
         short=json.dumps(short).replace("<", r"\u003c"))


def archive(version, name, files):
    dest = DIST / f"NebulaTab-{version}-{name}.zip"
    with ZipFile(dest, "w", ZIP_DEFLATED, compresslevel=9) as bundle:
        for entry, file in sorted(files.items()):
            if not file.resolve().is_relative_to(ROOT) or file.is_symlink():
                raise ValueError(file)
            bundle.write(file, entry)
    with ZipFile(dest) as bundle:
        if bundle.testzip() or set(bundle.namelist()) != set(files):
            raise ValueError(dest)
        for entry, file in files.items():
            if bundle.read(entry) != file.read_bytes():
                raise ValueError(entry)
    print(f"{dest.name}   {len(files)} files   {dest.stat().st_size:,} bytes")


def main():
    manifest = json.loads(read(APP / "manifest.json"))
    version = manifest["version"]
    if version != json.loads(read(ROOT / "package.json"))["version"] or not re.fullmatch(r"\d+\.\d+\.\d+", version):
        raise ValueError("Version mismatch")
    for size, asset in manifest["icons"].items():
        check_png(APP / asset, int(size), int(size))
    build_pages(version)
    DIST.mkdir(exist_ok=True)
    app_files = {p.relative_to(APP).as_posix(): p for p in APP.rglob("*") if p.is_file()
                 and p.suffix.lower() in {".js", ".css", ".html", ".json", ".png", ".svg", ".txt", ".ttf"}
                 and not any(part.startswith(".") for part in p.relative_to(APP).parts)}
    store_files = {p.name: p for p in STORE.iterdir() if p.is_file() and p.name != "promo.html"
                   and p.suffix in {".png", ".txt", ".md", ".html"}}
    store_files["PRIVACY.md"] = ROOT / "PRIVACY.md"
    source = {name: ROOT / name for name in ("README.md", "PRIVACY.md", "LICENSE", "package.json", ".gitignore")}
    source.update({"app/"+name: path for name, path in app_files.items()})
    for folder, suffixes in [("tools", {".cjs", ".html", ".py"}), ("tests", {".cjs", ".py", ".js"}),
                             ("docs", {".png", ".svg"}), ("store", {".png", ".md", ".html", ".txt"}),
                             (".github/workflows", {".yml", ".yaml"})]:
        for path in (ROOT / folder).iterdir():
            if path.is_file() and path.suffix in suffixes:
                source[path.relative_to(ROOT).as_posix()] = path
    archive(version, "edge", app_files)
    archive(version, "store-kit", store_files)
    archive(version, "source", source)


if __name__ == "__main__":
    main()
