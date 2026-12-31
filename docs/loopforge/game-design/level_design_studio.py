"""Refresh the Level design studio and its entry without rebuilding other board pages."""
import hashlib
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT.parents[2] / "apps/lab/public/loopforge-design"
STUDIO = "level-design-studio"
URL = f"/loopforge-design/{STUDIO}/index.html?mode=day-one"
SHIFT = "/stepanoskin/loopforge/design/playback?view=overhead&enter=1&mode=playthrough"


def marked(name, html):
    return f"<!-- {STUDIO}:{name} -->{html}<!-- /{STUDIO}:{name} -->"


def add_entry(page):
    """Use the board's existing panel and navigation conventions."""
    page = re.sub(r"<!-- level-design-studio:(nav|panel) -->.*?<!-- /level-design-studio:\1 -->",
                  "", page, flags=re.S)
    nav = '<button data-panel="level-design-studio" aria-current="false">Level design studio</button>'
    panel = (
        '<section class="panel" id="level-design-studio" aria-label="Level design studio" hidden>'
        '<header class="section-head"><h2>Level design studio</h2>'
        '<p>Play the Day 1 systems rehearsal from the staff march to the yard exit. The studio also has the truck-call blocking, Conveyor study and floor editor.</p></header>'
        f'<p><a class="link-button" href="{SHIFT}">Play Day 1 shift ↗</a> '
        f'<a class="link-button" href="{URL}">Open the studio full screen ↗</a></p>'
        f'<iframe id="level-design-frame" title="Level design studio editor" data-src="{URL}" '
        'style="width:100%;height:780px;border:0;display:block"></iframe></section>'
    )
    anchors = (
        (r'<button data-panel="floor-layout"[^>]*>[^<]+</button>', "nav", nav),
        (r'<section class="panel" id="floor-layout"[^>]*>', "panel", panel),
    )
    for pattern, name, fragment in anchors:
        page, count = re.subn(pattern, lambda match: marked(name, fragment) + match[0], page,
                              count=1, flags=re.S)
        if count != 1:
            raise ValueError(f"Missing floor-layout {name} anchor")
    # Normalize both the previous generated board and the full generator's markup.
    for key, label in (("floor-rehearsal", "Day 1 shift"), ("floor-standalone", "Open rehearsal full screen ↗")):
        page, count = re.subn(rf'<a id="({key})" href="[^"]*">([^<]*)</a>',
                              lambda m: f'<a id="{m[1]}" href="{SHIFT}">{label}</a>', page, count=1)
        if count != 1:
            raise ValueError(f"Missing {key} link")
    page = re.sub(r"<!-- level-design-studio:checkpoints -->.*?<!-- /level-design-studio:checkpoints -->",
                  "", page, flags=re.S)
    page = page.replace('<div id="floor-viewer">', marked("checkpoints",
        f'<div class="floor-tools"><a href="/stepanoskin/loopforge/design/playback?view=conveyor">Conveyor study ↗</a>'
        f'<a href="/stepanoskin/loopforge/design/playback?view=overhead&amp;mode=rehearsal">Bell lead-in ↗</a></div>') +
        '<div id="floor-viewer">', 1)
    return page


def root_board_links(page):
    """Resolve local assets the same way on the static and rewritten board URLs."""
    return re.sub(r'(\s(?:href|src)=")(?![a-z]+:|[/#?])([^"]+)"',
                  r'\1/loopforge-design/\2"', page, flags=re.I)


def studio_files():
    """The exact published byte set, derived from docs + ENGINE authoring + canonical geometry."""
    files = {}
    for name in ("index.html", "studio.css", "model.mjs", "drawing.mjs", "studio.mjs", "plan.json",
                 "legacy-plan.mjs", "truck-run-view.mjs", "intercoms.json", "intercom-view.mjs"):
        files[name] = (ROOT / STUDIO / name).read_bytes()
    # Authoring sim lives in ENGINE; publish served copies with the shared model helper local.
    authoring = ROOT.parents[2] / "apps/lab/engine/tools/authoring"
    for name in ("truck-run.mjs", "run-geometry.mjs", "run-tuning.mjs", "intercom-layout.mjs",
                 "intercom-rehearsal.mjs", "day-one-shift.mjs", "day-one-score.mjs"):
        text = (authoring / name).read_text()
        text = text.replace("../../../../../docs/loopforge/game-design/level-design-studio/model.mjs", "./model.mjs")
        files[name] = text.encode()
    files["approved-factory.svg"] = (ROOT.parent / "maps/factory-floor-plan.svg").read_bytes()
    files["approved-factory.json"] = (ROOT.parents[2] / "apps/lab/lib/loopforge/spatial/approved-factory.json").read_bytes()
    # The derived render geometry is the single ground source shared by the shift and the rehearsal.
    files["day-one-geometry.json"] = (ROOT / "day-one-geometry.json").read_bytes()
    return files


def publish_studio(out):
    destination = out / STUDIO
    destination.mkdir(parents=True, exist_ok=True)
    for name, data in studio_files().items():
        (destination / name).write_bytes(data)


def check_studio(out):
    """Publish-freshness guard: served copies must equal the derived byte set."""
    destination = out / STUDIO
    for name, data in studio_files().items():
        target = destination / name
        if not target.exists() or target.read_bytes() != data:
            raise ValueError(f"stale published studio file: {name}; run make loopforge-design")
    if (out / "board.js").read_bytes() != (ROOT / "board.js").read_bytes():
        raise ValueError("stale published board.js; run make loopforge-design")
    page = (out / "index.html").read_text()
    if add_entry(page) != page:
        raise ValueError("stale published board entry; run make loopforge-design")


def main():
    page_path = OUT / "index.html"
    page = add_entry(page_path.read_text())
    # Match the full generator's script references while keeping the scoped write set.
    for name, asset in (("board.js", ROOT / "board.js"), ("sound-library.js", OUT / "sound-library.js")):
        fingerprint = hashlib.sha256(asset.read_bytes()).hexdigest()[:12]
        page, count = re.subn(rf'src="((?:/loopforge-design/)?{re.escape(name)})(?:\?v=[a-f0-9]+)?"',
                              lambda match: f'src="{match[1]}?v={fingerprint}"', page, count=1)
        if count != 1:
            raise ValueError(f"Missing {name} entry")
    publish_studio(OUT)
    shutil.copyfile(ROOT / "board.js", OUT / "board.js")
    page_path.write_text(page)


if __name__ == "__main__":
    import sys
    if "--check" in sys.argv:
        check_studio(OUT)
        print("Published studio copies match docs + ENGINE authoring + canonical geometry.")
    else:
        main()
