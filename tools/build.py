"""Build the static viewer. An optional standalone copy also opens directly from disk."""
import argparse
import base64
import json
import mimetypes
from pathlib import Path
import re
import shutil
import tempfile

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "src"
DIST = ROOT / "dist"
INCLUDE = re.compile(r"\{\{include:(src/[\w./-]+)\}\}")
SCRIPTS = ("assets.js", "pixel-study.js", "viewer.js")


def render(path):
    def include(match):
        source = (ROOT / match[1]).resolve()
        source.relative_to(SOURCE)
        return render(source)
    return INCLUDE.sub(include, path.read_text(encoding="utf-8"))


def build_site():
    # Construct a fresh directory so removed artwork cannot survive a subsequent build.
    with tempfile.TemporaryDirectory(dir=ROOT) as temporary:
        stage = Path(temporary) / "dist"
        stage.mkdir()
        (stage / "index.html").write_text(render(SOURCE / "viewer.html"), encoding="utf-8")
        for name in (*SCRIPTS, "viewer.css"):
            (stage / name).write_text(render(SOURCE / name), encoding="utf-8")
        shutil.copytree(ROOT / "assets", stage / "assets")
        old = Path(temporary) / "previous"
        if DIST.exists():
            DIST.rename(old)
        try:
            stage.rename(DIST)
        except OSError:
            if old.exists():
                old.rename(DIST)
            raise


def write_standalone(destination):
    page = (DIST / "index.html").read_text()
    # The browser resolves each asset once. Bound the line length in this optional export.
    entries = []
    for file in sorted((DIST / "assets").rglob("*")):
        if not file.is_file() or file.name.startswith("LICENSE"):
            continue
        name = file.relative_to(DIST).as_posix()
        mime = mimetypes.guess_type(file.name)[0] or "application/octet-stream"
        data = base64.b64encode(file.read_bytes()).decode("ascii")
        chunks = [data[i:i + 2048] for i in range(0, len(data), 2048)]
        value = json.dumps("data:" + mime + ";base64,") + "+\n" + "+\n".join(map(json.dumps, chunks))
        entries.append(json.dumps(name) + ":" + value)
    assets = "<script>window.PRIMUS_FILES={\n" + ",\n".join(entries) + "\n};</script>"
    css = (DIST / "viewer.css").read_text()
    page = page.replace('<link rel="stylesheet" href="viewer.css">', "<style>" + css + "</style>")
    for name in SCRIPTS:
        code = (DIST / name).read_text()
        tag = '<script src="' + name + '"></script>'
        if tag not in page:
            raise ValueError("Missing script element for " + name)
        page = page.replace(tag, (assets if name == "assets.js" else "") + "<script>" + code + "</script>")
    license_text = (DIST / "assets/vendor/LICENSE-pako").read_text()
    page = page.replace("</head>", "<!-- pako gzip decoder\n" + license_text + "\n-->\n</head>", 1)
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(page, encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--standalone", type=Path, metavar="HTML")
    args = parser.parse_args()
    build_site()
    if args.standalone:
        write_standalone(args.standalone)
    print(f"Built {sum(p.stat().st_size for p in DIST.rglob('*') if p.is_file()):,} bytes in dist/")
