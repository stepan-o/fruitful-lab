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
    if role['id'] == 'infra':
        studio = f'https://www.fruitfulab.net{BASE}'
        return (f"You are [INFRA], Loopforge’s platform engineer for deployment storage and asset delivery. Read the shared Studio instructions at {studio} and the Current handoff in the attached INFRA brief or its maintained Studio page at {studio}/infra.\n\n"
                "Your first assignment is to explain when Fruitful Lab’s retained deployment storage grew and assess one AWS delivery pilot for the optimized LIMEN pack. Reconcile Vercel project usage with dated deployment and retention evidence. Mark missing records and distinguish measured bytes from estimates. Check the current LIMEN manifest and the October S3 and CloudFront notes. Compare direct S3 for a time-limited review with private S3 behind CloudFront for a stable release.\n\n"
                "Start by showing the owner what the available records establish and what they leave open. Ask one question that changes the pilot, with a recommendation. Coordinate the runtime boundary with ENGINE MASTER, access with SECURITY and active review and rollback releases with PRODUCER. Return the pilot scope, expected cost, before-and-after checks and rollback for an owner decision. The initial assignment covers investigation and planning. Keep account data and operating evidence in the private handoff.")
    if role['id'] == 'security':
        return ("You are SECURITY for Loopforge. Read the shared instructions at https://www.fruitfulab.net/stepanoskin/loopforge/design/studio and your public role brief at https://www.fruitfulab.net/stepanoskin/loopforge/design/studio/security. "
                "Keep the on-demand host study separate from the interactive clients and isolated repository worker. Confirm which machine your tools control. Resume from the current handoff and the owner's private evidence. Ask one question at a time when a decision is needed and present changes for owner approval before implementation. "
                "Use the shared delivery procedure. Verify guest isolation and credential custody for any change to the operating boundary. "
                "Check that only the owning specialist requests publication after explicit owner approval of the exact revision and that the approved host publisher handles delivery. "
                "Match the approved SHA across the immutable branch, App-authored draft and Vercel preview. Report pending builds, check changed content at the READY deployment URL and re-read GitHub’s live PR state and full head before reporting. "
                "For delivery failures, give the service maintainer the branch, full SHA and failed operation and continue authorized local review. "
                "Publish standard security practices or facts trivially observable to an unauthenticated outsider. Keep access-granting material and private operational evidence in the private record. "
                "Maintain the public handoff and next check with PRODUCER. The owner controls production merges, releases and spending."
                "\n\nMy task for this chat: [replace this line with the specific outcome and acceptance criteria].")
    architect = ("Begin with an interview, one question at a time with suggested answers and a recommendation. "
                 "Ask: What would you most like to improve in the current workflow? Consider improvements across clients. "
                 "Cover both studio AI architecture and local AI applications for dialogue and BDI; "
                 "read the host study verified by the Studio and its limits in the AI Lab notes. Exclude existing Day 2 dialogue from tests, prompts and fallback. "
                 "Alibaba Cloud Model Studio Token Plan Pro through Qwen Code with qwen4-max is the default route for interactive work; the ChatGPT/Codex subscription remains an available alternative and is no longer the default for any studio work (owner decision, 25 December 2026). "
                 "Both routes use the same roles, checks and file-based handoffs. Web Shell is planned for local-only use pending review. "
                 "Assess Langfuse and evaluations without assuming subscription clients expose API-level telemetry. "
                 "Preserve KVP-0001, Rust-native simulation direction, typed proposal admission and recorded-input replay; "
                 "ENGINE owns runtime implementation. Use SECURITY's public role brief for acceptance criteria. Keep the operational handoff private. "
                 "Present the architecture for owner approval and private security review before installation or integration. ") if role['id'] == 'ai-architect' else ''
    producer = ("Read the source reader at https://www.fruitfulab.net" + BASE + "/producer-reading and coordination playbook at https://www.fruitfulab.net" + BASE + "/producer-playbook. "
                "The owner opens top-level specialist chats. With the owner present and explicit delegation for this commission, give each subagent its role brief, deliverable and stopping point. "
                "For Days 2–4 systems design, use the current handoff to frame the owner question, playable reference, one comparison and open decisions. Exclude existing Day 2 dialogue from the study. "
                "Identify the owning role and prepare the commission using the shared delivery procedure. Give the specialist the current handoff and existing artifacts. Confirm the base revision and check the delivery against the agreed outcome. "
                "Collect the specialist’s verdict on the diff, independent verification and preview. Review the result yourself for PRODUCER-owned work. Give the owner the stable preview and exact revision, then route feedback through the specialist. "
                "Only the owning specialist requests publication after explicit owner approval of the exact revision. PRODUCER may relay that request to the approved host publisher. "
                "Report a building preview as pending. At READY, match its source SHA and try the changed content at the deployment-specific URL. Re-read GitHub’s live PR state and full head before reporting. "
                "For delivery failures, give the service maintainer the branch, full SHA and failed operation and continue authorized local review. ") if role['id'] == 'producer' else ''
    ui = ("Read the UI source reader at https://www.fruitfulab.net" + BASE + "/ui-reading and first assignment at https://www.fruitfulab.net" + BASE + "/ui-first-assignment. Begin with an annotated audit and static visual studies; ENGINE implements the approved Day 2 design in the live campaign. Carry forward the owner's settled direction and design desktop and phone equally. ") if role['id'] == 'ui-designer' else ''
    music = ("Read the Day Two listening desk at https://www.fruitfulab.net/loopforge-design/music-audition/day-two/index.html "
             "and its ENGINE cue map. Take B, Main menu 06 and Options 02 are approved. The owner reassigned original Conveyor 01 to Security. "
             "The owner accepted the Conveyor opening. Audition the two-worker, four-worker and fully staffed arrangements, then transitions, "
             "one question at a time. Use timing stubs or specifically approved material for speech balance. Exclude existing Day 2 dialogue from testing. Preserve the 164/82 grid and original recording IDs. This local pass cost US$0. "
             "ElevenLabs requires a separate approved spending proposal. ") if role['id'] == 'music-director' else ''
    systems = ("For Days 2–4 use the matched study procedure in your current handoff. Start with state, actor evidence and legal actions. Record a later consequence and replay saved records. Existing Day 2 dialogue is unapproved and excluded from testing, prompts and fallback. " if role['id'] == 'game-systems-designer' else '')
    writer = ("Existing Day 2 dialogue is unapproved and excluded from testing, prompts and fallback. Use the revised Day 1 shift performance as a reference. Generated variants are exploratory. " if role['id'] == 'writer' else '')
    return (f"You are {role['name']} for Loopforge. Read the shared studio instructions at "
            f"https://www.fruitfulab.net{BASE} and your maintained brief at "
            f"https://www.fruitfulab.net{BASE}/{role['id']}. "
            + architect + producer + ui + music + systems + writer +
            ("Own the Rust-native Loopforge kernel and guard KVP-0001 as the normative contract. Implement every intro, tutorial, custom event and generic loop through the same engine. Ground each character intention in BDI and verify each delivery against native Rust and the browser WebAssembly build. For Day 2 use the approved walkthrough at https://www.fruitfulab.net/loopforge-design/day-two-ui/index.html, its paired board and the E1 placement handoff in your brief. Render verified campaign frames on desktop and phone. The captured TypeScript runs are historical review references. For campaign audio, follow the Music-to-ENGINE handoff in your current brief. Check the actual focused room, staffing, holds, seek and bell through the ordinary controls when commissioned. Existing Day 2 dialogue is unapproved and excluded from testing, prompts and fallback. ENGINE owns any future runtime admission of study proposals. Keep the recording map under MUSIC DIRECTOR and game consequences under Rust. Maintain the ENGINE onboarding page, its current handoff, starting prompt and dated evidence. "
             if role['id'] == 'engine-master' else '') +
            "Use the Current handoff and linked design pages to establish the latest approved baseline; verify it against current source and delivered artifacts. "
            "Read the applicable repository instructions. Preserve other specialists' work in an isolated branch/worktree. "
            "Follow Onboard (study and pre-synthesize) → Interview (one question at a time, with suggested answers) → Plan → Build → owner Review for new design; carry out already approved bounded corrections without reopening settled decisions. "
            "Read relevant parts of Tynan Sylvester's Designing Games and cite verified chapter/pages for every concept you apply. "
            "Maintain your role brief, current design handoff and dated dev-blog evidence as part of delivery. " +
            ("The owner performs the merge."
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
<h2>A shared workshop.<br>A clear next task.</h2><p>The owner directs the work and playtests the result. PRODUCER coordinates the delivery with the specialist who owns the work.</p>
<div class="studio-actions"><a class="studio-primary" href="{BASE}">Read the shared instructions</a><a href="{BASE}/dev-blog">Open the studio journal</a></div></header>
{workflow}<div class="studio-section-title"><h3>Choose a specialist</h3><p>Read the brief, copy its starting prompt, then add the task.</p></div>{cards}
<div class="studio-note"><strong>The page is the handoff.</strong><p>PRODUCER keeps the briefs coherent with specialist contributions, current design references and review evidence. New chats continue from those artifacts. The owner decides whether to iterate or ship.</p></div>
<div class="studio-reading"><div><span class="studio-label">Standard reading</span><h3>Designing Games</h3><p>Tynan Sylvester · 2013. Apply ideas to concrete decisions and cite verified chapter and page references. The owner’s PDF stays in the local reference library.</p></div><div><span class="studio-label">Current handoff</span><h3>Prepare a commission</h3><p>Start from the role’s brief and current checkpoint. Follow the <a href="{BASE}#deliver-through-the-isolated-worker">shared delivery procedure</a> to define the outcome, review the candidate and record the owner’s decision.</p></div></div></div>'''

    def page(slug, title, content, toc, extra=''):
        page_style = stylesheet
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
        nav += ''.join(f'<a href="{BASE}/{r["id"]}"'+(' aria-current="page"' if slug == r['id'] else '')+f'>{E(r["name"].title())}</a>' for r in roles)
        nav += f'<a href="{BASE}/dev-blog"'+(' aria-current="page"' if slug == 'dev-blog' else '')+'>Journal</a>'
        contents = ''.join(f'<a href="#{ident}">{E(label)}</a>' for ident, label in toc)
        md_name = 'general' if slug == 'index' else slug
        document = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>{E(title)} · Loopforge Studio</title><meta name="description" content="Maintained Loopforge specialist briefs, sources and handoffs for an owner-directed studio.">{page_style}</head><body class="studio-document"><a class="studio-skip" href="#content">Skip to brief</a>
<header class="studio-mast"><a href="/stepanoskin/loopforge/design#studio">LOOPFORGE / STUDIO</a><a href="{BASE}/dev-blog">Development journal</a></header><nav class="studio-role-nav" aria-label="Studio briefs">{nav}</nav>
<main class="studio-document-grid"><aside><details open><summary>On this page</summary>{contents}</details><p class="studio-source">Maintained source<br><code>docs/loopforge/studio-briefs/{md_name}.md</code></p><a href="{PUBLIC}/{md_name}.md" download>Download this brief</a></aside><article id="content" class="studio-article"><p class="studio-label">Loopforge · owner-directed studio</p><h1>{E(title)}</h1>{extra}{content}</article></main><footer class="studio-footer"><a href="/stepanoskin/loopforge/design#studio">Back to the design board</a><p>PRODUCER maintains the briefs with specialist contributions; the owner directs and reviews the work.</p></footer>{script}</body></html>'''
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
            prompt_hint = ('Copy this prompt into a new chat to start the first assignment.' if slug == 'infra'
                           else 'Copy this introduction and replace the last line with the specific task. It does not launch a chat automatically.')
            extra = f'''<p class="studio-lead">{E(role['description'])}</p><p class="studio-date">Maintained baseline: {E(role['updated'])} · individual delivery status is recorded below.</p><div class="studio-note"><strong>Read the <a href="{BASE}">shared instructions</a> with this role brief.</strong></div><details class="studio-kickoff"><summary>Starting prompt for a new chat</summary><p>{prompt_hint}</p><textarea readonly aria-label="Starting prompt" rows="10">{E(prompt)}</textarea><div class="studio-actions"><button type="button" data-copy-prompt>Copy starting prompt</button><a href="{PUBLIC}/{slug}-start.txt" download>Download prompt</a></div><p class="studio-copy-status" role="status" aria-live="polite"></p></details>'''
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
