"""Build the overhead review player from the canonical geometry and the engine's Day One flow.

The overhead rehearsal is an alternative rendering of the same canonical Day One the shift/engine
play: it consumes the compiled engine score (days-one-score.json) projected onto the canonical
factory layout, not a separate baked choreography.
"""
import json

from factory_rooms import render_proposal


def build_rehearsal(root, out, script, intro_html):
    floor = json.loads((root/'day-one-geometry.json').read_text())
    engine = json.loads((root.parents[2]/'apps/lab/engine/content/days-one-score.json').read_text())
    data = json.dumps(dict(floor=floor, engine=engine), ensure_ascii=False).replace('<', chr(92) + 'u003c')
    page = (root/'day-one-rehearsal.html').read_text()
    score_src = (root/'day-one-sequence.mjs').read_text() + '\n' + \
        (root/'level-design-studio/day-one-flow-score.mjs').read_text()
    for tag, source in [
        ('/*REHEARSAL_STYLE*/', (root/'day-one-rehearsal.css').read_text()),
        ('<!--FLOOR_PLATE-->', (root.parent/'maps/factory-floor-plan.svg').read_text()),
        ('REHEARSAL_DATA', data),
        ('/*REHEARSAL_SCORE*/', score_src),
        ('/*BUILD_MARKERS*/', (root/'day-one-build-markers.mjs').read_text()),
        ('/*REHEARSAL_PLAYER*/', (root/'day-one-player.mjs').read_text()),
    ]:
        page = page.replace(tag, source)
    (out/'day-one-rehearsal.html').write_text(page)

    render_proposal(root, out, intro_html)