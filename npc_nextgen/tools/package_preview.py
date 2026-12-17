from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import base64
import gzip
import hashlib
import json
import os
import re
import shutil
import struct
import subprocess
import sys

root = Path(__file__).resolve().parents[2]
os.chdir(root)
bestiary = Path("bosses_nextgen")
npc = Path("npc_nextgen")
config = json.loads((npc / "current.json").read_text(encoding="utf-8"))
stem = config["stem"]
name = config["creature"]
tag = config["tag"]
assert re.fullmatch(r"npc-[a-z0-9-]+-v[0-9.]+", tag)
assert re.fullmatch(r"NPC-[0-9]{2}-[A-Za-z]+", stem)
runtime = Path(os.environ.get("GREENTD_RUNTIME", "electron-x64"))
app = runtime / "resources" / "app"
models = npc / "models"
assets = {
    "N0": ("npc-goblin-full", models / f"{stem}.glb"),
    "N0LOD": ("npc-goblin-lod", models / f"{stem}-LOD.glb"),
    "N0Original": ("npc-goblin-original", models / f"{stem}-Original.glb"),
}
mandatory = {"idle", "walk", "run", "attack", "hit", "death"}
views = ("Hero", "Front", "Side", "Rear", "Game", "Comparison")

def unpack_glb(file):
    raw = file.read_bytes()
    magic, version, total, count, chunk = struct.unpack_from("<4sIII4s", raw)
    assert (magic, version, total, chunk) == (b"glTF", 2, len(raw), b"JSON")
    g = json.loads(raw[20:20+count])
    triangles = sum(g["accessors"][p["indices"]]["count"] // 3
                    for m in g["meshes"] for p in m["primitives"])
    assert all("bufferView" in i for i in g.get("images", ())), "GLB must be self-contained"
    return g, triangles

def check_inputs():
    detail = []
    for module in ("N0", "N0LOD", "N0Original"):
        g, triangles = unpack_glb(assets[module][1])
        clips = {x["name"] for x in g.get("animations", [])}
        if module != "N0Original":
            assert mandatory <= clips, clips
            assert all("NORMAL" in p["attributes"] and "TEXCOORD_0" in p["attributes"]
                       for m in g["meshes"] for p in m["primitives"]), module
            assert g.get("skins"), "Demo must retain a real bone rig"
        detail.append(triangles)
        print(module, triangles, "triangles", sorted(clips))
    assert (0 < detail[1] < detail[0] <= 12000), detail
    assert (npc / "sources" / f"{stem}.blend").stat().st_size > 10000
    for angle in views:
        assert (npc / "renders" / name / f"{angle}.png").read_bytes()[:8] == b"\x89PNG\r\n\x1a\n"

def stage():
    check_inputs()
    overlay = npc / "preview" / "catalog"
    old = bestiary / "preview" / "gallery"
    assert not app.exists()
    shutil.copytree(overlay, app)
    for idx, original in ((4,"B4"),(6,"Veyron"),(7,"Aurex")):
        source = old / f"B{idx}.js"
        data = gzip.decompress(base64.b64decode(source.read_text(encoding="utf-8").split('"')[1]))
        assert data == (bestiary / "glb" / f"{original}.glb").read_bytes()
        shutil.copy2(source, app)
    for module, (ident, path) in assets.items():
        encoded = base64.b64encode(gzip.compress(path.read_bytes(), mtime=0)).decode("ascii")
        (app / f"{module}.js").write_text(f'window.releaseBoss("{ident}", "{encoded}");\n', encoding="utf-8")
        assert gzip.decompress(base64.b64decode((app / f"{module}.js").read_text().split('"')[3])) == path.read_bytes()
    shutil.copy2(bestiary / "preview" / "THREE-LICENSE.txt", app)
    (runtime / "electron.exe").rename(runtime / "GreenTD-NPC-Bestiary.exe")
    assert (runtime / "GreenTD-NPC-Bestiary.exe").stat().st_size > 100_000_000
    forbidden = ("main.cjs", "game.mjs", "authority.mjs", "Vale.exe")
    assert not any(p.name in forbidden for p in app.rglob("*"))
    (runtime / "README.txt").write_text(
        "GreenTD | Тестовый бестиарий NPC\n\n"
        "Распакуйте архив полностью. Запустите GreenTD-NPC-Bestiary.exe.\n"
        "Мышь вращает модель, колесо меняет масштаб, Пробел ставит анимацию на паузу.\n"
        "В каталоге есть исходный Гоблин, новая модель и облегчённая версия.\n"
        "Это отдельный просмотрщик. Он не заменяет игру или игровой профиль.\n", encoding="utf-8-sig")

def archive(title, folder, paths):
    matches = {str(p.relative_to(folder).as_posix()): p for p in paths if p.is_file()}
    assert matches
    out = Path("artifacts", title + ".zip")
    out.parent.mkdir(exist_ok=True)
    with ZipFile(out, "x", ZIP_DEFLATED, compresslevel=5) as z:
        for name, path in sorted(matches.items()):
            z.write(path, f"{title}/{name}")
    with ZipFile(out) as z:
        assert len(z.namelist()) == len(matches) and z.testzip() is None
        for name, path in matches.items():
            with z.open(f"{title}/{name}") as left, path.open("rb") as right:
                while chunk := left.read(1024 * 1024):
                    assert chunk == right.read(len(chunk)), name
                assert right.read(1) == b""
    print(out, out.stat().st_size)

def pack():
    check_inputs()
    archive(config["viewer"], runtime, runtime.rglob("*"))
    files = [
        *(models / f"{stem}{s}.glb" for s in ("", "-LOD", "-Original")),
        npc / "sources" / f"{stem}.blend",
        *(npc / "textures" / name).rglob("*"),
        *(npc / "renders" / name).rglob("*"),
        npc / "PREVIEW.md",
    ]
    archive(config["art"], npc, files)

def publish():
    assert os.environ["GITHUB_REF"] == "refs/heads/npc-nextgen-demo"
    repo = os.environ["GITHUB_REPOSITORY"]
    sha = os.environ["GITHUB_SHA"]
    def api(path, method="GET", **data):
        args = ["gh","api",f"repos/{repo}/{path}","-X",method]
        if data:args += ["--input","-"]
        return json.loads(subprocess.check_output(args, input=json.dumps(data).encode() if data else None))
    tags = api("git/matching-refs/tags/" + tag)
    if any(t.get("ref") == "refs/tags/" + tag for t in tags):
        assert api("commits/" + tag)["sha"] == sha, "Tag points to a different commit"
    else:
        api("git/refs", "POST", ref="refs/tags/" + tag, sha=sha)
    found = next((r for r in api("releases?per_page=100") if r["tag_name"] == tag), None)
    if found and not found["draft"]:
        raise RuntimeError("Published pre-release preserved")
    body = (npc / "PREVIEW.md").read_text(encoding="utf-8")
    release = found or api("releases", "POST", tag_name=tag, target_commitish=sha,
                          name=config["title"], draft=True, prerelease=True, body=body)
    assert release["draft"] and release["prerelease"]
    ep = "releases/" + str(release["id"])
    for key in ("viewer", "art"):
        file = Path("artifacts", config[key] + ".zip")
        if not any(a["name"] == file.name for a in api(ep)["assets"]):
            subprocess.run(["gh", "release", "upload", tag, str(file), "--repo", repo], check=True)
        asset = next(a for a in api(ep)["assets"] if a["name"] == file.name)
        with file.open("rb") as stream:
            digest = hashlib.file_digest(stream, "sha256").hexdigest()
        assert (asset["state"],asset["size"],asset["digest"]) == ("uploaded",file.stat().st_size,"sha256:"+digest)
        body += f"\n\nSHA-256 **{file.name}**: `{digest}`"
    public = api(ep, "PATCH", draft=False, prerelease=True, make_latest="false", body=body)
    assert public["prerelease"] and not public["draft"]
    print(public["html_url"])
    for a in public["assets"]:print(a["browser_download_url"], a["digest"])

if __name__ == "__main__":
    {"stage":stage,"zip":pack,"publish":publish,"validate":check_inputs}[sys.argv[1]]()
