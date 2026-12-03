"""Publish the owner-directed studio's authored briefs and compact board entry."""
import hashlib
import argparse
import html
import json
import re
from pathlib import Path

from narrative import render

BASE = '/stepanoskin/loopforge/design/studio'
PUBLIC = '/loopforge-design/studio'
E = html.escape
COMPANIONS = ['producer-reading', 'producer-playbook']
ROLE_READINGS = {
    'ai-lab-notes': ('ai-architect', 'AI ARCHITECT'),
    'ui-reading': ('ui-designer', 'UI DESIGNER'),
    'ui-first-assignment': ('ui-designer', 'UI DESIGNER'),
    'music-study': ('music-director', 'MUSIC DIRECTOR'),
    'music-production': ('music-director', 'MUSIC DIRECTOR'),
    'days-2-4-dialogue-validation': ('game-systems-designer', 'GAME SYSTEMS DESIGNER'),
    'day-2-conveyor-rules': ('game-systems-designer', 'GAME SYSTEMS DESIGNER'),
    'day-2-conveyor-minigame': ('game-systems-designer', 'GAME SYSTEMS DESIGNER'),
    'day-2-stiletto-reading': ('writer', 'WRITER'),
}


def conveyor_rating(match):
    name, level = match.groups()
    icon = {'Force': '↕', 'Precision': '⊕', 'Timing': '◷'}[name]
    segments = ''.join('<i class="filled"></i>' if n < int(level) else '<i></i>'
                       for n in range(5))
    return (f'<td><span class="conveyor-rating {name.lower()}">'
            f'<span><span class="rating-symbol" aria-hidden="true">{icon}</span> {name} {level}/5</span>'
            f'<span class="rating-bar" aria-hidden="true">{segments}</span></span></td>')


def kickoff(role):
    if role['id'] == 'security':
        return ("You are SECURITY for Loopforge. Read the shared instructions at https://www.fruitfulab.net/stepanoskin/loopforge/design/studio and your public role brief at https://www.fruitfulab.net/stepanoskin/loopforge/design/studio/security. "
                "Confirm which machine your tools control. Resume from the current handoff and the owner's private evidence. Ask one question at a time when a decision is needed and present changes for owner approval before implementation. "
                "Use the verified PR #202 documentation delivery as the supervised baseline. Carry forward the desktop and guest checks. For new work, verify the approved SHA across immutable branch delivery, the App-authored draft and the READY Vercel preview. Report pending builds and check changed content at the deployment-specific URL. Re-read GitHub’s current PR state and full head before reporting. For delivery failures, give the service maintainer the branch, full SHA and failed operation and continue authorized local review. Cold guest startup and unattended tests still need separate evidence. Publish standard security practices or facts trivially observable to an unauthenticated outsider. Keep access-granting material and private operational evidence in the private record. Maintain the public milestone and next check with PRODUCER. The owner controls production merges, releases and spending."
                "\n\nMy task for this chat: [replace this line with the specific outcome and acceptance criteria].")
    architect = ("Begin with an interview, one question at a time with suggested answers and a recommendation. "
                 "Ask what the owner most wants to improve over current Codex work. "
                 "Cover both studio AI architecture and local AI applications for dialogue and BDI; "
                 "use the approved machine specification in your brief and verify actual capacity before choosing models. "
                 "Subscription Codex is primary; alternatives require explicit owner selection. "
                 "Assess Langfuse and evaluations without assuming subscription clients expose API-level telemetry. "
                 "Preserve KVP-0001, Rust-native simulation direction, typed proposal admission and recorded-input replay; "
                 "ENGINE owns runtime implementation. Use SECURITY's public role brief for acceptance criteria. Keep the operational handoff private. "
                 "Present the architecture for owner approval and private security review before installation or integration. ") if role['id'] == 'ai-architect' else ''
    producer = ("Read the source reader at https://www.fruitfulab.net" + BASE + "/producer-reading and coordination playbook at https://www.fruitfulab.net" + BASE + "/producer-playbook. "
                "The owner opens top-level specialist chats and can authorize supervised subagents to commission and review work. First identify the owning role. Give it the owner’s goal, approved scope, role brief, current handoff and existing artifacts. For gameplay, the owner selects the feature with GAME SYSTEMS DESIGNER, who gives ENGINE MASTER a behavior specification and acceptance cases. For PRODUCER-owned documentation, write the order and perform the technical review yourself. "
                "The previous Studio docs commission verified repository delivery through a clean candidate and a matching local preview. That delivery is in owner review, with publication and merge pending. The gameplay build profile awaits its own demonstration. The owning specialist reads its required references and current source, checks current master and specifies the approved repository, isolated worktree, exact base, editable paths and acceptance checks. Codex receives the order and directs execution inside the guest. PRODUCER can relay the order and collect the candidate. Match the review evidence and stable local preview to the exact head. The specialist requests revisions or accepts the head with recorded gaps. See the SECURITY boundary at https://www.fruitfulab.net" + BASE + "/security#where-the-work-runs and the source reader for the audit coverage and limits. "
                "Independently check the delivery, give the owner the stable local link and revision for review, and route feedback through the owning role. Wait for the owner's ‘open the PR’ for the clean, reviewed SHA. A new head needs fresh approval. Use the scoped publisher for immutable branch delivery and App-authored draft creation. Report a building preview as pending. At READY, match its source SHA and try the changed content at the deployment-specific URL. Independently re-read GitHub’s current state and full head before reporting the links and deployment evidence. The owner merges. If publication fails, give the service maintainer the branch, full SHA and failed operation and continue authorized local work. ") if role['id'] == 'producer' else ''
    ui = ("Read the UI source reader at https://www.fruitfulab.net" + BASE + "/ui-reading and first assignment at https://www.fruitfulab.net" + BASE + "/ui-first-assignment. Begin with an annotated audit and static visual studies; ENGINE implements the approved Day 2 design in the live campaign. Carry forward the owner's settled direction and design desktop and phone equally. ") if role['id'] == 'ui-designer' else ''
    music = ("Read the Day Two listening desk at https://www.fruitfulab.net/loopforge-design/music-audition/day-two/index.html "
             "and its ENGINE cue map. Take B, Main menu 06 and Options 02 are approved. The owner reassigned original Conveyor 01 to Security. "
             "The owner accepted the Conveyor opening. Audition the two-worker, four-worker and fully staffed arrangements, then transitions and speech, "
             "one question at a time. Preserve the 164/82 grid and original recording IDs. This local pass cost US$0. "
             "ElevenLabs requires a separate approved spending proposal. ") if role['id'] == 'music-director' else ''
    return (f"You are {role['name']} for Loopforge. Read the shared studio instructions at "
            f"https://www.fruitfulab.net{BASE} and your maintained brief at "
            f"https://www.fruitfulab.net{BASE}/{role['id']}. "
            + architect + producer + ui + music +
            ("Own the Rust-native Loopforge kernel and guard KVP-0001 as the normative contract. Implement every intro, tutorial, custom event and generic loop through the same engine. Ground each character intention in BDI and verify each delivery against native Rust and the browser WebAssembly build. For Day 2 use the approved walkthrough at https://www.fruitfulab.net/loopforge-design/day-two-ui/index.html, its paired board and the E1 placement handoff in your brief. Render verified campaign frames on desktop and phone. The captured TypeScript runs are historical review references. For campaign audio, follow the Music-to-ENGINE handoff in your current brief. Check the actual focused room, delivered speech, staffing, holds, seek and bell through the ordinary controls. Keep the recording map under MUSIC DIRECTOR and game consequences under Rust. Maintain the ENGINE onboarding page, its current handoff, starting prompt and dated evidence. "
             if role['id'] == 'engine-master' else '') +
            "Use the Current handoff and linked design pages to establish the latest approved baseline; verify it against current source and delivered artifacts. "
            "Read the applicable repository instructions. Preserve other specialists' work in an isolated branch/worktree. "
            "Follow Onboard (study and pre-synthesize) → Interview (one question at a time, with suggested answers) → Plan → Build → owner Review for new design; carry out already approved bounded corrections without reopening settled decisions. "
            "Read relevant parts of Tynan Sylvester's Designing Games and cite verified chapter/pages for every concept you apply. "
            "Maintain your role brief, current design handoff and dated dev-blog evidence as part of delivery. " +
            ("The owner performs the merge. PRODUCER opens the draft PR and reports its current state and verified preview."
             if role['id'] == 'producer' else "Do not merge without owner authorization.") + "\n\n"
            "My task for this chat: [replace this line with the specific outcome and acceptance criteria].")


def build_studio(docs: Path, out: Path):
    source = docs / 'studio-briefs'
    target = out / 'studio'
    target.mkdir(exist_ok=True)
    (target / 'fedora-setup.py').write_bytes((docs / 'security' / 'fedora-setup.py').read_bytes())
    roles = json.loads((source / 'roles.json').read_text())
    for name in ('studio.css', 'studio.js'):
        (target / name).write_bytes((Path(__file__).parent / name).read_bytes())
    css_hash = hashlib.sha256((target / 'studio.css').read_bytes()).hexdigest()[:12]
    js_hash = hashlib.sha256((target / 'studio.js').read_bytes()).hexdigest()[:12]
    stylesheet = f'<link rel="stylesheet" href="{PUBLIC}/studio.css?v={css_hash}">'
    script = f'<script src="{PUBLIC}/studio.js?v={js_hash}" defer></script>'
    cards = '<div class="studio-role-grid">' + ''.join(
        f'<a class="studio-role-card" href="{BASE}/{E(r["id"])}"><span class="studio-label">{E(r["name"])}</span>'
        f'<h3>{E(r["focus"])}</h3><p>{E(r["description"])}</p><span class="studio-card-foot">{E(r["handoff"])}</span></a>'
        for r in roles) + '</div>'
    workflow = '<ol class="studio-flow" aria-label="Studio workflow">' + ''.join(
        f'<li><strong>{name}</strong><span>{detail}</span></li>' for name, detail in [
            ('Onboard', 'Study, inspect, reconcile.'), ('Interview', 'One question at a time.'),
            ('Plan', 'Approve a concrete scope.'), ('Build', 'Make it work and verify.'),
            ('Review', 'The owner tries the result.')]) + '</ol>'
    overview = f'''<div class="studio-surface"><header class="studio-intro"><span class="studio-label">Owner-directed studio · maintained briefs</span>
<h2>A shared workshop.<br>A clear next task.</h2><p>The owner directs the work and playtests the result. PRODUCER identifies the owning specialist, who defines the acceptance cases, directs Codex inside the isolated guest and reviews the candidate. PRODUCER owns that work for its own documentation, coordinates owner review and verifies the approved commit through its draft PR and hosted preview.</p>
<div class="studio-actions"><a class="studio-primary" href="{BASE}">Read the shared instructions</a><a href="{BASE}/dev-blog">Open the studio journal</a></div></header>
{workflow}<div class="studio-section-title"><h3>Choose a specialist</h3><p>Read the brief, copy its starting prompt, then add the task.</p></div>{cards}
<div class="studio-note"><strong>The page is the handoff.</strong><p>PRODUCER keeps the briefs coherent with specialist contributions, current design references and review evidence. New chats continue from those artifacts. The owner decides whether to iterate or ship.</p></div>
<div class="studio-reading"><div><span class="studio-label">Standard reading</span><h3>Designing Games</h3><p>Tynan Sylvester · 2013. Apply ideas to concrete decisions and cite verified chapter and page references. The owner’s PDF stays in the local reference library.</p></div><div><span class="studio-label">Earlier studio</span><h3>Keep the history honest</h3><p>The former autonomous studio is closed. Its <a href="/loopforge-dev-blog/index.html">dev blog</a> and <a href="/loopforge-dev-blog/retrospectives/2026-10-25-second-retrospective/index.html">second retrospective</a> remain dated evidence, separate from today’s instructions.</p></div></div></div>'''

    def page(slug, title, content, toc, extra=''):
        page_style = stylesheet
        producer_companion = slug in COMPANIONS
        if producer_companion:
            # Match the Studio tab styling for a current section link.
            page_style += ('<style>.studio-role-nav a[aria-current=true]'
                           '{color:#142219;background:var(--studio-gold);border-color:var(--studio-gold)}</style>')
        diagram_headings = {'producer': 'from-commission-to-merge', 'security': 'publishing-permissions'}
        if slug in diagram_headings:
            heading = diagram_headings[slug]
            pattern = rf'(<h2 id="{heading}">[^<]+</h2>)<p>(.*?)</p>(<(?:ol|ul)>.*?</(?:ol|ul)>)'
            diagram = rf'\1<figure class="publishing-diagram" aria-labelledby="{heading}"><figcaption>\2</figcaption>\3</figure>'
            content, count = re.subn(pattern, diagram, content, count=1, flags=re.S)
            if count != 1:
                raise ValueError(f'Expected a caption and list under {heading}')
            css = (Path(__file__).parent / 'publishing-diagrams.css').read_bytes()
            (target / 'publishing-diagrams.css').write_bytes(css)
            digest = hashlib.sha256(css).hexdigest()[:12]
            page_style += f'<link rel="stylesheet" href="{PUBLIC}/publishing-diagrams.css?v={digest}">'
        if slug == 'day-2-conveyor-rules':
            source_css = (Path(__file__).parent / 'conveyor-ratings.css').read_bytes()
            digest = hashlib.sha256(source_css).hexdigest()[:12]
            (target / 'conveyor-ratings.css').write_bytes(source_css)
            page_style += f'<link rel="stylesheet" href="{PUBLIC}/conveyor-ratings.css?v={digest}">'
            content = re.sub(r'<td>(Force|Precision|Timing) ([0-5])/5</td>', conveyor_rating, content)
        nav = f'<a href="{BASE}"'+(' aria-current="page"' if slug == 'index' else '')+'>Start here</a>'
        current_role = 'producer' if producer_companion else slug
        role_state = 'true' if producer_companion else 'page'
        nav += ''.join(
            f'<a href="{BASE}/{r["id"]}"' + (f' aria-current="{role_state}"' if current_role == r['id'] else '')
            + f'>{E(r["name"].title())}</a>'
            for r in roles)
        nav += f'<a href="{BASE}/dev-blog"'+(' aria-current="page"' if slug == 'dev-blog' else '')+'>Journal</a>'
        contents = ''.join(f'<a href="#{ident}">{E(label)}</a>' for ident, label in toc)
        md_name = 'general' if slug == 'index' else slug
        document = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>{E(title)} · Loopforge Studio</title><meta name="description" content="Maintained Loopforge specialist briefs, sources and handoffs for an owner-directed Codex studio.">{page_style}</head><body class="studio-document"><a class="studio-skip" href="#content">Skip to brief</a>
<header class="studio-mast"><a href="/stepanoskin/loopforge/design#studio">LOOPFORGE / STUDIO</a><a href="{BASE}/dev-blog">Development journal</a></header><nav class="studio-role-nav" aria-label="Studio briefs">{nav}</nav>
<main class="studio-document-grid"><aside><details open><summary>On this page</summary>{contents}</details><p class="studio-source">Maintained source<br><code>docs/loopforge/studio-briefs/{md_name}.md</code></p><a href="{PUBLIC}/{md_name}.md" download>Download this brief</a></aside><article id="content" class="studio-article"><p class="studio-label">Loopforge · owner-directed Codex studio</p><h1>{E(title)}</h1>{extra}{content}</article></main><footer class="studio-footer"><a href="/stepanoskin/loopforge/design#studio">Back to the design board</a><p>Current instructions and historical evidence stay separate. PRODUCER maintains the briefs with specialist contributions; the owner directs and reviews the work.</p></footer>{script}</body></html>'''
        (target / f'{slug}.html').write_text(document)

    for slug in ['general', 'dev-blog', *ROLE_READINGS] + [r['id'] for r in roles] + COMPANIONS:
        text = (source / f'{slug}.md').read_text()
        (target / f'{slug}.md').write_text(text)
        title, content, toc = render(text, {})
        extra = ''
        if slug == 'general':
            extra = workflow + '<div class="studio-section-title"><h2>Dedicated specialists</h2></div>' + cards
        elif slug in ROLE_READINGS:
            role_id, role_label = ROLE_READINGS[slug]
            extra = f'<p><a href="{BASE}/{role_id}">{role_label} handoff</a></p>'
        elif slug not in ['dev-blog'] + COMPANIONS:
            role = next(r for r in roles if r['id'] == slug)
            prompt = kickoff(role)
            (target / f'{slug}-start.txt').write_text(prompt + '\n')
            extra = f'''<p class="studio-lead">{E(role['description'])}</p><p class="studio-date">Maintained baseline: {E(role['updated'])} · individual delivery status is recorded below.</p><div class="studio-note"><strong>Read the <a href="{BASE}">shared instructions</a> with this role brief.</strong></div><details class="studio-kickoff"><summary>Starting prompt for a new chat</summary><p>Copy this introduction and replace the last line with the specific task. It does not launch a chat automatically.</p><textarea readonly aria-label="Starting prompt" rows="10">{E(prompt)}</textarea><div class="studio-actions"><button type="button" data-copy-prompt>Copy starting prompt</button><a href="{PUBLIC}/{slug}-start.txt" download>Download prompt</a></div><p class="studio-copy-status" role="status" aria-live="polite"></p></details>'''
        if slug == 'producer' or slug in COMPANIONS:
            extra += '<nav class="studio-package" aria-label="Producer onboarding package">' + ''.join(
                f'<a href="{BASE}/{ident}"' + (' aria-current="page"' if slug == ident else '') + f'>{label}</a>'
                for ident, label in [('producer', 'Role brief'), ('producer-reading', 'Source reader'), ('producer-playbook', 'Coordination playbook')]) + '</nav>'
        page('index' if slug == 'general' else slug, title, content, toc, extra)
    return overview, stylesheet


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--refresh-board', action='store_true',
                        help='Refresh only the existing Studio panel; preserve every other board section.')
    args = parser.parse_args()
    root = Path(__file__).resolve().parent
    out = root.parents[2] / 'apps/lab/public/loopforge-design'
    overview, _ = build_studio(root.parent, out)
    if args.refresh_board:
        board = out / 'index.html'
        text = board.read_text()
        pattern = r'(<section class="panel" id="studio"[^>]*>).*?(</section>)'
        updated, count = re.subn(pattern, lambda m: m[1] + overview + m[2], text, flags=re.S)
        if count != 1:
            raise ValueError('Expected one existing Studio panel; run the full board generator instead.')
        board.write_text(updated)
