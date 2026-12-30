(() => {
  const d = JSON.parse(document.getElementById('design-data').textContent);
  const art = JSON.parse(document.getElementById('art-data').textContent);
  const escape = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const p = text => `<p>${escape(text)}</p>`;
  const def = (label,text) => `<div class="definition"><dt>${escape(label)}</dt><dd>${escape(text)}</dd></div>`;
  const picture = (id,alt) => {const vs=art[id].variants;const v=vs[vs.length-1];return `<img src="${v.src}" srcset="${vs.map(x=>`${x.src} ${x.width}w`).join(', ')}" sizes="(max-width:600px) calc(100vw - 38px), (max-width:1100px) 420px, 520px" width="${v.width}" height="${v.height}" alt="${escape(alt)}" decoding="async" loading="lazy">`;};
  const announce = text => {document.getElementById('announcement').textContent=text;};
  function renderStage(id, notify=true){
    const s=d.stages.find(x=>x.id===id)||d.stages[0];
    document.querySelectorAll('[data-stage]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.stage===s.id)));
    document.getElementById('stage-detail').innerHTML=`<div class="phase-detail"><figure>${picture(s.art,s.room+' concept art')}<figcaption>${escape(s.caption)}</figcaption></figure><div class="phase-copy"><span class="status agreed">${escape(s.status)}</span><h3>${escape(s.room)}</h3><p class="arrival">${escape(s.arrivals)}</p>${p(s.visible)}<dl>${def('What the player learns',s.learn)}${def('New decision',s.choice)}${def('Friction to overcome',s.friction)}${def('Mastery evidence to develop',s.gate)}</dl></div></div><div class="subsurface"><div><h4>Developing beneath the surface</h4>${p(s.hidden)}</div><div><h4>Carried into the next stage</h4>${p(s.carry)}</div></div>`;
    if(notify)announce(s.room+' selected');
  }
  function renderRoute(id,notify=true){
    const r=d.trajectories.find(x=>x.id===id)||d.trajectories[0];
    document.querySelectorAll('[data-route]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.route===r.id)));
    document.getElementById('route-detail').innerHTML=`<div class="trajectory-head"><div><span class="status">${escape(r.status)}</span><h3>${escape(r.name)}</h3>${p(r.premise)}</div><figure>${picture(r.art,r.name+' visual reference')}</figure></div><ol class="journey">${r.beats.map((b,i)=>`<li><h4>${String(i+1).padStart(2,'0')} · ${escape(d.stages[i].room)}</h4>${p(b)}</li>`).join('')}</ol><div class="consequence-grid"><div><h4>The accumulated pitfall</h4>${p(r.pitfall)}</div><div><h4>A costly recovery</h4>${p(r.recovery)}</div></div><div class="inheritance"><span class="kicker">Inherited by Act 2</span>${p(r.inheritance)}</div><div class="callout"><strong>Design test.</strong> ${escape(r.test)}</div>`;
    if(notify)announce(r.name+' trajectory selected');
  }
  function renderPerson(id,notify=true){
    const c=d.characters.find(x=>x.id===id)||d.characters[0];
    document.querySelectorAll('[data-person]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.person===c.id)));
    document.getElementById('person-detail').innerHTML=`<div class="person"><figure>${picture(c.art,c.name+' original character sheet')}<figcaption>Original character grounding. Behaviour under replacement pressure is a proposed extension.</figcaption></figure><div><span class="kicker">${escape(c.role)}</span><h3>${escape(c.name)}</h3>${p(c.grounding)}<dl>${def('Where they shine',c.strength)}${def('Where it can go wrong',c.failure)}${def('The flawed adviser',c.advisor)}${def('Relationship pressure',c.relationship)}${def('When replacement feels possible',c.underThreat)}</dl></div></div>`;
    if(notify)announce(c.name+' selected');
  }
  function renderRumor(id,notify=true){
    const c=d.stress.cases.find(x=>x.id===id)||d.stress.cases[0];
    document.querySelectorAll('[data-rumor]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.rumor===c.id)));
    document.getElementById('rumor-detail').innerHTML=`<article class="rumor-case"><span class="status">Conceptual scenario · proposed sequence</span><h3>${escape(c.name)}</h3><div class="two-col"><dl>${def('Physical truth',c.truth)}${def('Who learns what',c.reach)}${def('What they believe',c.interpretation)}</dl><dl>${def('Player response',c.choice)}${def('Consequences',c.aftermath)}${def('THRUM’s role',c.thrum)}</dl></div></article>`;
    if(notify)announce(c.name+' selected');
  }
  function renderBDI(id,notify=true){
    const x=d.bdi.example.cases.find(c=>c.id===id)||d.bdi.example.cases[0];
    document.querySelectorAll('[data-bdi]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.bdi===x.id)));
    document.getElementById('bdi-detail').innerHTML=`<article class="bdi-case"><span class="status">Authored causal example · proposed interpretation</span><h3>${escape(x.name)}</h3><blockquote class="quote">${escape(x.short)}</blockquote><div class="bdi-trace">${[['Belief formed',x.belief],['Concern prioritized',x.desire],['Intention adopted',x.intention],['Next action',x.action],['Later echo',x.echo],['Causal explanation',x.trace]].map(([label,text],i)=>`<div><span class="phase-number">${i+1}</span><h4>${escape(label)}</h4>${p(text)}</div>`).join('')}</div></article>`;
    if(notify)announce(x.name+' selected');
  }
  function renderBeat(id,notify=true){
    const x=d.episodes.beats.find(c=>c.id===id)||d.episodes.beats[0];
    document.querySelectorAll('[data-beat]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.beat===x.id)));
    document.getElementById('episode-detail').innerHTML=`<article class="episode-beat"><span class="status">Conditional story specimen · not a simulated run</span><h3>${escape(x.name)}</h3><div class="episode-scene"><figure>${picture(x.art,x.caption)}<figcaption>${escape(x.caption)}</figcaption></figure><dl>${def('Factory condition',x.condition)}${def('Different interpretations',x.minds)}${def('Action',x.action)}</dl></div><div class="consequence-grid"><div><h4>What changes</h4>${p(x.change)}</div><div><h4>Pressure carried forward</h4>${p(x.next)}</div></div><div class="inheritance"><span class="kicker">Trace to inspect</span>${p(x.trace)}</div></article>`;
    if(notify)announce(x.name+' selected');
  }
  function renderHorizon(id,notify=true){
    const s=d.loops.scales.find(x=>x.id===id)||d.loops.scales[0];
    document.querySelectorAll('[data-horizon]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.horizon===s.id)));
    document.querySelectorAll('[data-horizon-detail]').forEach(detail=>{detail.hidden=detail.dataset.horizonDetail!==s.id;});
    if(notify)announce(s.time+' horizon selected');
  }
  function renderMechanic(id,notify=true){
    const m=d.uiDesign.mechanics.find(x=>x.id===id)||d.uiDesign.mechanics[0];
    document.querySelectorAll('[data-mechanic]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mechanic===m.id)));
    document.getElementById('mechanic-detail').innerHTML=`<article class="mechanic-detail"><span class="status">${escape(m.stage)}</span><h3>${escape(m.name)}</h3><div class="two-col"><div><span class="kicker">Interface</span><dl>${def('Player perceives',m.see)}${def('Player can influence',m.do)}</dl></div><div><span class="kicker">Simulation</span><dl>${def('Engine resolves',m.engine)}${def('History carried forward',m.carry)}</dl></div></div><div class="inheritance"><span class="kicker">Interface demand</span>${p(m.uiCost)}</div></article>`;
    if(notify)announce(m.name+' contract selected');
  }
  function renderScreen(id,notify=true){
    const sc=d.uiStructure.screens.find(x=>x.id===id)||d.uiStructure.screens[0];
    document.querySelectorAll('[data-screen]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.screen===sc.id)));
    document.querySelectorAll('[data-screen-detail]').forEach(el=>el.hidden=el.dataset.screenDetail!==sc.id);
    if(notify)announce(sc.name+' screen structure selected');
  }
  function renderAdviser(id,notify=true){
    const c=d.advisedPlanning.cases.find(x=>x.id===id)||d.advisedPlanning.cases[0];
    document.querySelectorAll('[data-adviser]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.adviser===c.id)));
    document.querySelectorAll('[data-adviser-case]').forEach(el=>el.hidden=el.dataset.adviserCase!==c.id);
    if(notify)announce(c.name+' staffing proposal selected');
  }
  const atlasFrame = document.getElementById('supervisor-atlas-frame');
  if (atlasFrame) {
    const artDialog = document.getElementById('supervisor-art-dialog');
    const image = artDialog.querySelector('img');
    let opener;
    let observer;
    atlasFrame.addEventListener('supervisor:inspect', event => {
      const {title, src, alt} = event.detail;
      opener = atlasFrame.contentDocument.activeElement;
      artDialog.querySelector('h3').textContent = title;
      artDialog.querySelector('p').textContent = alt;
      image.src = src;
      image.alt = alt;
      artDialog.showModal();
      event.preventDefault();
    });
    artDialog.querySelector('button').addEventListener('click', () => artDialog.close());
    artDialog.addEventListener('click', event => { if (event.target === artDialog) artDialog.close(); });
    artDialog.addEventListener('close', () => { image.removeAttribute('src'); opener?.focus({preventScroll:true}); });
    atlasFrame.addEventListener('load', () => {
      const doc = atlasFrame.contentDocument;
      const root = doc?.getElementById('supervisor-atlas-root');
      if (!root) return;
      observer?.disconnect();
      observer = new ResizeObserver(() => {
        const height = Math.ceil(root.getBoundingClientRect().height);
        if (height) atlasFrame.style.height = height + 'px';
      });
      observer.observe(root);
      doc.addEventListener('click', event => {
        const link = event.target.closest('a[href^="#"]');
        const target = link && doc.getElementById(link.hash.slice(1));
        if (!target) return;
        event.preventDefault();
        requestAnimationFrame(() => {
          target.focus({preventScroll:true});
          target.scrollIntoView({block:'start'});
        });
      });
    });
  }
  const floorViewer = document.getElementById('floor-viewer');
  const floorViews = [...document.querySelectorAll('.floor-views a')];
  const standalone = document.getElementById('floor-standalone');
  let floorObserver;

  function closeFloorView() {
    floorObserver?.disconnect();
    floorViewer.replaceChildren();
  }

  function showFloorView(link) {
    if (floorViewer.firstElementChild?.src === link.href) return;
    closeFloorView();
    for (const view of floorViews) view.setAttribute('aria-current', String(view === link));
    standalone.href = link.href;
    standalone.textContent = link.id === 'proposed-layout' ? 'Open layout full screen ↗' : 'Open rehearsal full screen ↗';

    const frame = document.createElement('iframe');
    frame.title = link.textContent;
    // The embedded viewer is viewport-relative; without a real initial height the
    // ResizeObserver feedback loop collapses the frame to its toolbar.
    frame.style.height = '720px';
    frame.addEventListener('load', () => {
      const doc = frame.contentDocument;
      const main = doc?.querySelector('main');
      if (!main || frame !== floorViewer.firstElementChild) return;
      // Delegate instead of mutating anchors: pre-hydration DOM edits break React hydration.
      doc.addEventListener('click', event => {
        const anchor = event.target.closest?.('a[href]');
        if (!anchor || anchor.target || anchor.getAttribute('href').startsWith('#')) return;
        event.preventDefault();
        window.top.location.href = anchor.href;
      });
      const fit = () => {
        const height = Math.ceil(main.getBoundingClientRect().height);
        // Fit the viewport so the board never needs page scroll; overflow scrolls inside.
        const avail = Math.max(480, window.innerHeight - frame.getBoundingClientRect().top - 12);
        // Fill the available viewport exactly; the stage flexes inside, so no page scroll.
        frame.style.height = avail + 'px';
      };
      floorObserver = new ResizeObserver(fit);
      floorObserver.observe(main);
      window.addEventListener('resize', fit);
      fit();
    });
    frame.src = link.href;
    floorViewer.append(frame);
  }

  for (const link of floorViews) link.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showFloorView(link);
    history.replaceState(null, '', '#' + link.id);
  });

  // Register the production handoff after the playable shifts in the existing tab system.
  const shiftsTab = document.querySelector('.nav [data-panel="2d-shifts"]');
  const shiftsPanel = document.getElementById('2d-shifts');
  if (shiftsTab && shiftsPanel && !document.getElementById('sprite-briefs')) {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.dataset.panel = 'sprite-briefs';
    tab.textContent = '2D asset briefs';
    tab.setAttribute('aria-current', 'false');
    shiftsTab.after(tab);

    const section = document.createElement('section');
    section.id = 'sprite-briefs';
    section.className = 'panel';
    section.hidden = true;
    section.setAttribute('aria-label', tab.textContent);
    section.innerHTML = `<header class="section-head"><h2>2D asset briefs</h2>
      <a href="/loopforge-design/sprite-briefs.html">Open the artist and ENGINE handoff separately ↗</a></header>
      <iframe id="sprite-briefs-frame" title="2D artist briefs and ENGINE handoff"
        style="display:block;width:100%;min-width:0;height:1000px;border:0"
        data-src="/loopforge-design/sprite-briefs.html"></iframe>`;
    shiftsPanel.after(section);
  }
  const spriteFrame = document.getElementById('sprite-briefs-frame');
  let spriteObserver;
  spriteFrame?.addEventListener('load', () => {
    const root = spriteFrame.contentDocument?.querySelector('.sb-page');
    if (!root) return;
    spriteObserver?.disconnect();
    spriteObserver = new ResizeObserver(() => {
      const height = Math.ceil(root.getBoundingClientRect().height);
      if (height) spriteFrame.style.height = height + 'px';
    });
    spriteObserver.observe(root);
  });

  const shiftsFrame = document.getElementById('shifts-player');
  shiftsFrame?.addEventListener('load', () => {
    const doc = shiftsFrame.contentDocument;
    if (doc) doc.querySelectorAll('a[href]').forEach(link => { link.target = '_top'; });
  });

  const aiLabFrame = document.getElementById('ai-lab-frame');
  let aiLabObserver;
  function observeAiLab() {
    aiLabObserver?.disconnect();
    const body = aiLabFrame?.contentDocument?.body;
    if (!body || document.getElementById('ai-lab').hidden) return;
    aiLabObserver = new ResizeObserver(() => {
      const height = Math.ceil(body.getBoundingClientRect().height);
      if (height) aiLabFrame.style.height = height + 'px';
    });
    aiLabObserver.observe(body);
  }
  aiLabFrame?.addEventListener('load', () => {
    // Keep the proposal's internal view switches local; other links leave the board.
    aiLabFrame.contentDocument?.querySelectorAll('a[href]').forEach(link => {
      if (!link.getAttribute('href').startsWith('#')) link.target = '_top';
    });
    observeAiLab();
  });

  const levelDesignFrame = document.getElementById('level-design-frame');
  let levelDesignObserver;
  levelDesignFrame?.addEventListener('load', () => {
    const main = levelDesignFrame.contentDocument?.querySelector('main');
    if (!main) return;
    levelDesignObserver?.disconnect();
    levelDesignObserver = new ResizeObserver(() => {
      const height = Math.ceil(main.getBoundingClientRect().height);
      if (height) levelDesignFrame.style.height = height + 'px';
    });
    levelDesignObserver.observe(main);
  });

  function openPanel(id,updateHash=true){
    const panel=document.getElementById(id);if(!panel||!panel.classList.contains('panel'))return;
    document.querySelectorAll('.panel').forEach(el=>el.hidden=el.id!==id);
    if (id === 'ai-lab' && aiLabFrame) {
      if (!aiLabFrame.hasAttribute('src')) aiLabFrame.src = aiLabFrame.dataset.src;
      else observeAiLab();
    } else {
      aiLabObserver?.disconnect();
    }
    if (id === '2d-shifts' && shiftsFrame) {
      if (!shiftsFrame.hasAttribute('src')) shiftsFrame.src = shiftsFrame.dataset.src;
    } else if (shiftsFrame?.hasAttribute('src')) {
      // Keep the current checkpoint while the player reads another board tab.
      const playButton = shiftsFrame.contentDocument?.getElementById('play');
      if (playButton?.textContent === 'Pause') playButton.click();
    }
    if (id === 'level-design-studio' && levelDesignFrame) {
      if (!levelDesignFrame.hasAttribute('src')) levelDesignFrame.src = levelDesignFrame.dataset.src;
    } else if (levelDesignFrame?.hasAttribute('src')) {
      levelDesignFrame.contentWindow.postMessage('level-design:pause', location.origin);
    }
    if (id === 'floor-layout') {
      const selected = floorViews.find(view => !updateHash && '#' + view.id === location.hash);
      showFloorView(selected || floorViews[0]);
    } else if (floorViewer.childElementCount) {
      closeFloorView();
    }
    if (id === 'sprite-briefs' && spriteFrame && !spriteFrame.hasAttribute('src')) {
      spriteFrame.src = spriteFrame.dataset.src;
    }
    if (id === 'supervisor-rooms' && atlasFrame && !atlasFrame.hasAttribute('src')) {
      const src = new URL(atlasFrame.dataset.src, location.origin);
      const room = new URLSearchParams(location.search).get('atlasRoom');
      if (room) src.searchParams.set('room', room);
      atlasFrame.src = src.href;
    }
    document.dispatchEvent(new Event('design:panelchange'));
    document.querySelectorAll('[data-panel]').forEach(el=>el.setAttribute('aria-current',String(el.dataset.panel===id)));
    if(updateHash)history.replaceState(null,'','#'+id);
    announce(panel.querySelector('h2').textContent);
  }
  document.addEventListener('click',event=>{
    const b=event.target.closest('button');if(!b)return;
    if(b.dataset.panel){openPanel(b.dataset.panel);document.getElementById(b.dataset.panel).scrollIntoView({block:'start'});}
    if(b.dataset.stage)renderStage(b.dataset.stage);
    if(b.dataset.route)renderRoute(b.dataset.route);
    if(b.dataset.person)renderPerson(b.dataset.person);
    if(b.dataset.rumor)renderRumor(b.dataset.rumor);
    if(b.dataset.bdi)renderBDI(b.dataset.bdi);
    if(b.dataset.beat)renderBeat(b.dataset.beat);
    if(b.dataset.horizon)renderHorizon(b.dataset.horizon);
    if(b.dataset.mechanic)renderMechanic(b.dataset.mechanic);
    if(b.dataset.screen)renderScreen(b.dataset.screen);
    if(b.dataset.adviser)renderAdviser(b.dataset.adviser);
  });
  function openFromHash() {
    const target = document.getElementById(location.hash.slice(1) || 'ai-lab');
    const panel = target?.closest('.panel');
    if (!panel) return;
    const revealTarget = panel.hidden && target !== panel;
    openPanel(panel.id, false);
    if (revealTarget || ['#level-design-studio', '#floor-layout', '#loops', '#loop-study'].includes(location.hash)) {
      target.scrollIntoView({block: 'start'});
    }
  }
  window.addEventListener('hashchange',openFromHash);
  renderStage('line',false);renderRoute('order',false);renderPerson('limen',false);renderRumor('accident',false);renderBDI('blame',false);renderBeat('mandate',false);renderMechanic('flow',false);renderScreen('factory',false);renderAdviser('limen',false);
  openFromHash();
})();
