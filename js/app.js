/* The Lost Nations Bureau - main app: routing, saves, sound, views. */
(function () {
  'use strict';

  var SAVE_KEY = 'lostNationsBureau.v1';
  var CASES = [], BY_ID = {};
  var save = { closed: {}, sound: false, briefed: false };
  var view = document.getElementById('view');
  var onResize = null;

  // ---------- storage (always guarded) ----------
  function loadSave() {
    try {
      var raw = window.localStorage.getItem(SAVE_KEY);
      if (raw) {
        var s = JSON.parse(raw);
        if (s && typeof s === 'object') {
          save.closed = s.closed && typeof s.closed === 'object' ? s.closed : {};
          save.sound = !!s.sound; save.briefed = !!s.briefed;
        }
      }
    } catch (e) { /* private mode or blocked storage: play without saving */ }
  }
  function persist() {
    try { window.localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
  }

  // ---------- WebAudio sound effects (generated, no files) ----------
  var Sfx = {
    ctx: null,
    ensure: function () {
      if (!this.ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    },
    noise: function (ctx, dur, gain, freq, t0) {
      var len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
      var src = ctx.createBufferSource(); src.buffer = buf;
      var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
      var g = ctx.createGain(); g.gain.value = gain;
      src.connect(f); f.connect(g); g.connect(ctx.destination); src.start(t0);
    },
    tone: function (ctx, type, f0, f1, dur, gain, t0) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
      g.gain.setValueAtTime(gain, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(ctx.destination); o.start(t0); o.stop(t0 + dur + 0.02);
    },
    play: function (name) {
      if (!save.sound) return;
      try {
        var ctx = this.ensure(); if (!ctx) return;
        var t = ctx.currentTime;
        if (name === 'click') this.noise(ctx, 0.03, 0.25, 2500, t);
        else if (name === 'paper') this.noise(ctx, 0.12, 0.18, 1400, t);
        else if (name === 'stamp') { this.tone(ctx, 'sine', 140, 45, 0.22, 0.5, t); this.noise(ctx, 0.08, 0.35, 600, t); }
        else if (name === 'ok') { this.tone(ctx, 'triangle', 660, 660, 0.12, 0.12, t); this.tone(ctx, 'triangle', 990, 990, 0.2, 0.1, t + 0.09); }
        else if (name === 'err') this.tone(ctx, 'square', 150, 110, 0.16, 0.05, t);
        else if (name === 'win') { [523, 659, 784, 1046].forEach(function (f, i) { Sfx.tone(ctx, 'triangle', f, f, 0.25, 0.1, t + i * 0.1); }); }
      } catch (e) { /* audio unavailable */ }
    }
  };

  // ---------- small helpers ----------
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fileNo(c) { return 'FILE ' + String(CASES.indexOf(c) + 1).padStart(3, '0'); }
  function yrs(c) { return (c.id === 'ottoman' ? 'c.' : '') + c.years[0] + '–' + c.years[1]; }
  function century(y) {
    var n = Math.floor((y - 1) / 100) + 1;
    var suf = (n % 100 >= 11 && n % 100 <= 13) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th');
    return n + suf;
  }
  function closedCount() { return CASES.filter(function (c) { return save.closed[c.id]; }).length; }
  function rank(n) {
    var r = [[22, 'Director of Lost Nations'], [18, 'Chief Curator'], [12, 'Senior Cartographer'], [7, 'Field Investigator'], [3, 'Junior Archivist'], [0, 'Filing Clerk']];
    for (var i = 0; i < r.length; i++) if (n >= r[i][0]) return r[i][1];
  }
  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
  }
  function stars(n) { return '<span class="stars" aria-label="' + n + ' of 3 seals">' + [1, 2, 3].map(function (i) { return '<i class="' + (i <= n ? 'on' : '') + '"></i>'; }).join('') + '</span>'; }

  function updateMeter() {
    var n = closedCount(), N = CASES.length;
    document.getElementById('meter-fill').style.width = (100 * n / N) + '%';
    document.getElementById('meter-text').textContent = n + ' / ' + N + ' cases closed';
    document.getElementById('rank').textContent = rank(n);
    var b = document.getElementById('sound-btn');
    b.setAttribute('aria-pressed', save.sound ? 'true' : 'false');
    b.querySelector('span').textContent = save.sound ? 'Sound on' : 'Sound off';
  }
  function setNav(name) {
    document.querySelectorAll('.nav a').forEach(function (a) { a.classList.toggle('active', a.getAttribute('data-nav') === name); });
  }
  // draw any map placeholders inside a fragment once the atlas is ready
  function hydrateMaps(root) {
    var nodes = root.querySelectorAll('svg[data-map-case]');
    if (!nodes.length) return;
    LNMap.load().then(function () {
      nodes.forEach(function (svg) {
        var c = BY_ID[svg.getAttribute('data-map-case')];
        var mode = svg.getAttribute('data-map-mode');
        LNMap.drawCase(svg, c, { w: 300, h: 220, pad: 16, silhouette: mode === 'silhouette', context: mode !== 'silhouette', minSpan: mode === 'silhouette' ? 0 : 14 });
      });
    });
  }

  // ---------- exhibit card ----------
  function exhibitHTML(c, rec) {
    var succ = c.successors.map(function (s) { return esc(s.name); }).join(', ');
    return '<article class="exhibit paper">' +
      '<div class="ex-stamp stamp red">DISSOLVED ' + c.years[1] + '</div>' +
      '<header><div class="ex-flag">' + Flags.svg(c.flag, 'flag') + (c.flagNote ? '<small>' + esc(c.flagNote) + '</small>' : '') + '</div>' +
      '<div><p class="ex-file">' + fileNo(c) + ' &middot; MUSEUM EXHIBIT</p><h2>' + esc(c.name) + '</h2><p class="ex-official">' + esc(c.official) + '</p>' +
      (rec ? stars(rec.stars) : '') + '</div></header>' +
      '<dl class="ex-facts">' +
      '<div><dt>Existed</dt><dd>' + yrs(c) + '</dd></div>' +
      '<div><dt>Capital</dt><dd>' + esc(c.capital) + '</dd></div>' +
      '<div><dt>Currency</dt><dd>' + esc(c.currency) + '</dd></div>' +
      '<div><dt>Region</dt><dd>' + esc(c.region) + '</dd></div>' +
      '</dl>' +
      '<div class="ex-cols"><div>' +
      '<h3>How it ended</h3><p>' + esc(c.ended) + '</p>' +
      '<h3>Successor states</h3><p><b>' + succ + '</b><br>' + esc(c.successorsNote) + '</p>' +
      '<h3>Curator\'s note</h3><p class="ex-fact">' + esc(c.fact) + '</p>' +
      '</div><figure class="ex-map"><svg data-map-case="' + c.id + '" data-map-mode="context" viewBox="0 0 300 220"></svg><figcaption>' + esc(c.shapeNote) + '</figcaption></figure></div>' +
      '<p class="ex-source">Source: <a href="' + esc(c.source) + '" target="_blank" rel="noopener">' + esc(c.source.replace('https://en.wikipedia.org/wiki/', 'Wikipedia: ').replace(/_/g, ' ')) + '</a></p>' +
      '</article>';
  }
  function openModal(html) {
    var m = document.getElementById('modal');
    m.querySelector('.modal-body').innerHTML = html;
    m.hidden = false;
    hydrateMaps(m);
    m.querySelector('.modal-close').focus();
    Sfx.play('paper');
  }
  function closeModal() { document.getElementById('modal').hidden = true; }

  // ---------- VIEW: case files (home) ----------
  function renderFiles() {
    setNav('files');
    var n = closedCount();
    var html = '<section class="files">';
    html += '<details class="memo paper"' + (save.briefed ? '' : ' open') + '>' +
      '<summary class="memo-head"><span class="seal-mini" aria-hidden="true"></span><div><b>MEMORANDUM</b><br>To: Agent on duty &middot; From: The Registrar</div></summary>' +
      '<p>Welcome to the <b>Lost Nations Bureau</b>, Department of Dissolved States. Each folder on your desk holds an unidentified nation that no longer exists. ' +
      'Study the evidence on the cork board, request clues if you must (fewer clues earn more seals), name the nation, then complete the field work to <b>close the case</b>. ' +
      'Every closed case adds an exhibit to the Museum Hall.</p>' +
      '<p class="memo-foot">Maps are approximate. Facts summarised from Wikipedia; sources on every exhibit.</p></details>';
    html += '<div class="folder-grid">';
    CASES.forEach(function (c) {
      var rec = save.closed[c.id];
      html += '<a class="folder' + (rec ? ' closed' : '') + '" href="#/case/' + c.id + '">' +
        '<span class="folder-tab">' + fileNo(c) + '</span>' +
        '<span class="folder-body">' +
        (rec ? '<span class="clip"></span><span class="mini-flag">' + Flags.svg(c.flag, 'flag') + '</span><span class="f-name">' + esc(c.name) + '</span><span class="f-meta">' + yrs(c) + '</span>' + stars(rec.stars) +
          '<span class="stamp green f-stamp">CASE CLOSED</span>'
          : '<span class="f-name unknown">Unidentified nation</span><span class="f-meta">Region: ' + esc(c.region) + '</span><span class="f-meta">Era: ' + (century(c.years[0]) === century(c.years[1]) ? century(c.years[1]) + ' century' : century(c.years[0]) + '–' + century(c.years[1]) + ' c.') + '</span><span class="f-status">STATUS: OPEN</span>') +
        '</span></a>';
    });
    html += '</div>';
    html += '<div class="files-foot"><button type="button" class="btn small ghost" id="reset-btn">Shred all progress</button></div>';
    html += '</section>';
    view.innerHTML = html;
    if (!save.briefed) { save.briefed = true; persist(); }
    document.getElementById('reset-btn').addEventListener('click', function () {
      if (window.confirm('Shred all closed cases and start over? This cannot be undone.')) {
        save.closed = {}; persist(); updateMeter(); renderFiles(); Sfx.play('paper');
      }
    });
    if (n === CASES.length) toast('Every case closed. The Bureau salutes you, Director.');
  }

  // ---------- VIEW: a case ----------
  function buildClues(c) {
    var L = [];
    var n = c.successors.length;
    L.push({ kind: 'card', title: 'Period of existence', html: '<div class="big">' + (c.id === 'ottoman' ? 'c.' : '') + c.years[0] + ' &ndash; ' + c.years[1] + '</div><small>Dates the nation existed in this form</small>' });
    L.push({ kind: 'telegram', title: 'Telegram', html: 'TELEGRAM &middot; BUREAU WIRE<br><span class="tele">' + esc(c.succClue || (n === 1 ? 'TERRITORY PASSED TO ONE SUCCESSOR STATE STOP' : 'SPLIT INTO ' + n + ' SUCCESSOR STATES STOP')) + '</span>' });
    L.push({ kind: 'polaroid', title: 'Border silhouette', html: '<svg class="sil" data-map-case="' + c.id + '" data-map-mode="silhouette" viewBox="0 0 300 220"></svg><small>approximate outline</small>' });
    if (Flags.has(c.flag)) {
      L.push({ kind: 'polaroid', title: 'Flag fragment', html: '<svg class="frag" viewBox="0 0 60 40"><defs><clipPath id="tear-' + c.id + '"><polygon points="0,0 33,0 29,7 35,14 27,22 33,30 28,40 0,40"/></clipPath></defs><g clip-path="url(#tear-' + c.id + ')">' + Flags.inner(c.flag) + '</g><polyline points="33,0 29,7 35,14 27,22 33,30 28,40" fill="none" stroke="#fffaf0" stroke-width="1.2"/></svg><small>recovered scrap</small>' });
    }
    L.push({ kind: 'note', title: 'Seized currency', html: '<div class="banknote-ic"></div><span>' + esc(c.currency) + '</span>' });
    L.push({ kind: 'card', title: 'Seat of government', html: '<div class="big2">' + esc(c.capital) + '</div>' });
    L.push({ kind: 'note', title: 'Informant\'s tip', html: '<span class="hand">' + esc(c.hint) + '</span>' });
    return L;
  }

  function renderCase(id) {
    setNav('files');
    var c = BY_ID[id];
    if (!c) { location.hash = '#/files'; return; }
    var rec = save.closed[c.id];
    if (rec) { renderClosed(c, rec, false); return; }
    startCase(c);
  }

  function startCase(c) {
    var clues = buildClues(c);
    var st = { revealed: 2, wrong: 0, step: 0 };
    var steps = ['Evidence'].concat(c.puzzles.map(function (p) { return Puzzles[p].title; })).concat(['Closed']);
    var others = Puzzles.shuffle(CASES.filter(function (x) { return x.id !== c.id; })).slice(0, 3);
    var suspects = Puzzles.shuffle(others.concat([c]));

    function track() {
      return '<ol class="track">' + steps.map(function (s, i) {
        return '<li class="' + (i < st.step ? 'done' : i === st.step ? 'now' : '') + '">' + esc(s) + '</li>';
      }).join('') + '</ol>';
    }
    function head() {
      return '<div class="case-head"><a href="#/files" class="back">&larr; Desk</a><div><span class="case-no">' + fileNo(c) + '</span> <span class="case-reg">' + esc(c.region) + '</span></div>' + track() + '</div>';
    }

    function evidence() {
      var html = head() + '<div class="case-body">' +
        '<div class="corkboard"><svg class="strings" aria-hidden="true"></svg><div class="cork-grid">' +
        '<div class="clue center-card" data-pin><span class="pin"></span><div class="q">?</div><p>UNIDENTIFIED<br>NATION</p></div>';
      clues.forEach(function (cl, i) {
        var shown = i < st.revealed;
        html += '<div class="clue ' + cl.kind + (shown ? ' shown' : ' hiddenclue') + '" data-pin style="--tilt:' + ((i * 47) % 9 - 4) + 'deg">' +
          '<span class="pin"></span>' +
          (shown ? '<h4>' + esc(cl.title) + '</h4><div class="clue-body' + (i === st.fresh ? ' typed' : '') + '">' + cl.html + '</div>' : '<div class="sealed">SEALED<br><small>evidence #' + (i + 1) + '</small></div>') +
          '</div>';
      });
      html += '</div></div>' +
        '<aside class="dossier paper"><h3>Suspect nations</h3><p class="small-print">Which vanished nation does the evidence describe?</p><ul class="suspects">' +
        suspects.map(function (s) { return '<li><button type="button" class="suspect" data-id="' + s.id + '"><span class="box"></span>' + esc(s.name) + '</button></li>'; }).join('') +
        '</ul><button type="button" class="btn" id="clue-btn"' + (st.revealed >= clues.length ? ' disabled' : '') + '>Request next clue (' + (clues.length - st.revealed) + ' left)</button>' +
        '<p class="small-print">Seals: 3 for at most 3 clues, 2 for at most 5; each wrong accusation costs one.</p></aside></div>';
      view.innerHTML = '<section class="case">' + html + '</section>';
      hydrateMaps(view);
      drawStrings();
      onResize = drawStrings;
      document.getElementById('clue-btn').addEventListener('click', function () {
        if (st.revealed < clues.length) { st.fresh = st.revealed; st.revealed++; Sfx.play('paper'); evidence(); }
      });
      view.querySelectorAll('.suspect').forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.disabled) return;
          if (b.getAttribute('data-id') === c.id) {
            Sfx.play('stamp');
            b.classList.add('right');
            var s = document.createElement('div'); s.className = 'stamp red big-stamp'; s.textContent = 'IDENTIFIED';
            view.querySelector('.dossier').appendChild(s);
            view.querySelectorAll('.suspect').forEach(function (x) { x.disabled = true; });
            setTimeout(function () { st.step = 1; puzzle(0); }, 1300);
          } else {
            st.wrong++; Sfx.play('err');
            b.classList.add('wrong'); b.disabled = true;
            toast('No match. The file is still open.');
          }
        });
      });
    }

    function drawStrings() {
      var board = view.querySelector('.corkboard'); if (!board) return;
      var svg = board.querySelector('.strings');
      var br = board.getBoundingClientRect();
      svg.setAttribute('viewBox', '0 0 ' + br.width + ' ' + br.height);
      svg.innerHTML = '';
      var center = board.querySelector('.center-card .pin');
      if (!center) return;
      var cr = center.getBoundingClientRect();
      var cx = cr.left + cr.width / 2 - br.left, cy = cr.top + cr.height / 2 - br.top;
      board.querySelectorAll('.clue.shown .pin').forEach(function (p) {
        var r = p.getBoundingClientRect();
        var x = r.left + r.width / 2 - br.left, y = r.top + r.height / 2 - br.top;
        var mx = (x + cx) / 2, my = (y + cy) / 2 + 18;
        LNMap.el('path', { d: 'M' + cx + ',' + cy + ' Q' + mx + ',' + my + ' ' + x + ',' + y, class: 'string' }, svg);
      });
    }

    function puzzle(k) {
      onResize = null;
      var key = c.puzzles[k], P = Puzzles[key];
      view.innerHTML = '<section class="case">' + head() + '<div class="sheet paper"><p class="sheet-no">Field work ' + (k + 1) + ' of ' + c.puzzles.length + '</p><h2>' + esc(P.title) + '</h2><div class="puzzle-host"></div></div></section>';
      var host = view.querySelector('.puzzle-host');
      var go = function () {
        P.run(host, c, {
          sfx: function (n) { Sfx.play(n); },
          toast: toast,
          solved: function () {
            Sfx.play('ok');
            var s = document.createElement('div'); s.className = 'stamp green big-stamp'; s.textContent = 'VERIFIED';
            view.querySelector('.sheet').appendChild(s);
            Sfx.play('stamp');
            setTimeout(function () {
              st.step = k + 2;
              if (k + 1 < c.puzzles.length) puzzle(k + 1); else finish();
            }, 1200);
          }
        });
      };
      // map-based puzzles need the atlas (they fall back gracefully if it fails)
      if (key === 'successors' || key === 'diff') { host.innerHTML = '<p class="loading">Retrieving maps from the archive&hellip;</p>'; LNMap.load().then(go); }
      else go();
      window.scrollTo(0, 0);
    }

    function finish() {
      var seals = st.revealed <= 3 ? 3 : st.revealed <= 5 ? 2 : 1;
      seals = Math.max(1, seals - st.wrong);
      var rec = { stars: seals, clues: st.revealed, at: new Date().toISOString().slice(0, 10) };
      save.closed[c.id] = rec; persist(); updateMeter();
      renderClosed(c, rec, true);
    }
    evidence();
  }

  function renderClosed(c, rec, fresh) {
    onResize = null;
    var next = CASES.filter(function (x) { return !save.closed[x.id]; })[0];
    view.innerHTML = '<section class="case closed-case">' +
      '<div class="case-head"><a href="#/files" class="back">&larr; Desk</a><div><span class="case-no">' + fileNo(c) + '</span> <span class="case-reg">' + esc(c.region) + '</span></div></div>' +
      (fresh ? '<div class="closing-stamp stamp red" aria-live="polite">CASE CLOSED</div>' : '') +
      exhibitHTML(c, rec) +
      '<div class="closed-actions">' +
      (next ? '<a class="btn" href="#/case/' + next.id + '">Open next file (' + fileNo(next) + ')</a>' : '<a class="btn" href="#/museum">All cases closed: visit the Museum</a>') +
      '<a class="btn ghost" href="#/museum">Museum Hall</a>' +
      '<button type="button" class="btn ghost" id="replay-btn">Re-open this case</button></div></section>';
    hydrateMaps(view);
    if (fresh) { Sfx.play('stamp'); setTimeout(function () { Sfx.play('win'); }, 350); }
    document.getElementById('replay-btn').addEventListener('click', function () { startCase(c); });
    window.scrollTo(0, 0);
  }

  // ---------- VIEW: museum hall ----------
  function renderMuseum() {
    setNav('museum'); onResize = null;
    var html = '<section class="museum"><div class="hall-sign"><h2>Hall of Lost Nations</h2><p>' + closedCount() + ' of ' + CASES.length + ' exhibits on display</p></div><div class="hall">';
    CASES.forEach(function (c) {
      var rec = save.closed[c.id];
      if (rec) {
        html += '<button type="button" class="frame" data-id="' + c.id + '"><span class="canvas">' + Flags.svg(c.flag, 'flag') + '</span><span class="plaque"><b>' + esc(c.name) + '</b><br>' + yrs(c) + '</span></button>';
      } else {
        html += '<a class="frame empty" href="#/case/' + c.id + '"><span class="canvas"><span class="cover">?</span></span><span class="plaque">' + fileNo(c) + '<br>awaiting case</span></a>';
      }
    });
    html += '</div></section>';
    view.innerHTML = html;
    view.querySelectorAll('.frame[data-id]').forEach(function (b) {
      b.addEventListener('click', function () { var c = BY_ID[b.getAttribute('data-id')]; openModal(exhibitHTML(c, save.closed[c.id])); });
    });
  }

  // ---------- VIEW: timeline ----------
  // piecewise scale: 1290-1800 squeezed into the first 25%, 1800-2010 across the rest
  function tx(y) { return y < 1800 ? (y - 1290) / 510 * 25 : 25 + (y - 1800) / 210 * 75; }
  function renderTimeline() {
    setNav('timeline'); onResize = null;
    var ticks = [1300, 1550, 1800, 1850, 1900, 1950, 2000];
    var html = '<section class="timeline paper"><h2>Chronology of Dissolved States</h2><p class="small-print">Scale is compressed before 1800 (dashed). Classified files show only their lifespan.</p>' +
      '<div class="tl-axis">' + ticks.map(function (t) { return '<span style="left:' + tx(t) + '%">' + t + '</span>'; }).join('') + '<i class="tl-break" style="left:25%"></i></div><div class="tl-rows">';
    CASES.slice().sort(function (a, b) { return a.years[0] - b.years[0]; }).forEach(function (c) {
      var rec = save.closed[c.id];
      var l = tx(c.years[0]), w = Math.max(0.9, tx(c.years[1]) - l);
      html += '<a class="tl-row' + (rec ? ' open' : '') + '" href="#/case/' + c.id + '">' +
        '<span class="tl-label">' + (rec ? esc(c.name) : fileNo(c) + ' &middot; CLASSIFIED') + ' <small>' + yrs(c) + '</small></span>' +
        '<span class="tl-track"><span class="tl-bar" style="left:' + l + '%;width:' + w + '%"></span></span></a>';
    });
    html += '</div></section>';
    view.innerHTML = html;
  }

  // ---------- VIEW: world map ----------
  function renderMap() {
    setNav('map'); onResize = null;
    view.innerHTML = '<section class="worldmap paper"><h2>Situation Map</h2><p class="small-print">Pins mark each file\'s seat of government. Red: open. Green: closed. Present-day borders shown.</p>' +
      '<div class="map-frame"><svg class="world" role="img" aria-label="World map with case pins"></svg></div><ul class="pin-legend"></ul></section>';
    var svg = view.querySelector('.world');
    LNMap.load().then(function () {
      var W = 960, H = 500;
      var m = LNMap.drawWorld(svg, W, H);
      var legend = view.querySelector('.pin-legend');
      if (!m) { svg.outerHTML = '<p class="map-offline">Map archive offline. Use the case files instead.</p>'; }
      var pts = [];
      CASES.forEach(function (c) {
        var p = m ? m.proj(c.pin) : null;
        if (p) {
          // nudge pins that land on top of each other
          pts.forEach(function (q) { if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 9) { p = [p[0] + 9, p[1] - 6]; } });
          pts.push(p);
          var rec = save.closed[c.id];
          var a = LNMap.el('a', { href: '#/case/' + c.id, class: 'map-pin' + (rec ? ' closed' : '') }, svg);
          var g = LNMap.el('g', { transform: 'translate(' + p[0].toFixed(1) + ',' + p[1].toFixed(1) + ')' }, a);
          LNMap.el('line', { x1: 0, y1: 0, x2: 0, y2: -12, class: 'pin-needle' }, g);
          LNMap.el('circle', { cy: -14, r: 6, class: 'pin-head' }, g);
          var t = LNMap.el('title', {}, a); t.textContent = rec ? c.name : fileNo(c) + ' (open)';
        }
        var li = document.createElement('li');
        li.innerHTML = '<a href="#/case/' + c.id + '" class="' + (save.closed[c.id] ? 'closed' : '') + '">' + (save.closed[c.id] ? esc(c.name) : fileNo(c)) + '</a>';
        legend.appendChild(li);
      });
    });
  }

  // ---------- router ----------
  function route() {
    closeModal();
    var hsh = location.hash.replace(/^#\/?/, '');
    var parts = hsh.split('/');
    if (parts[0] === 'case' && parts[1]) renderCase(parts[1]);
    else if (parts[0] === 'museum') renderMuseum();
    else if (parts[0] === 'timeline') renderTimeline();
    else if (parts[0] === 'map') renderMap();
    else { onResize = null; renderFiles(); }
    view.focus({ preventScroll: true });
  }

  function init() {
    loadSave();
    document.getElementById('sound-btn').addEventListener('click', function () {
      save.sound = !save.sound; persist(); updateMeter();
      if (save.sound) Sfx.play('stamp');
    });
    document.getElementById('modal').addEventListener('click', function (e) {
      if (e.target.id === 'modal' || e.target.closest('.modal-close')) closeModal();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
    document.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a.btn, .nav a, .folder')) Sfx.play('click');
    });
    var rt;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { if (onResize) onResize(); }, 120); });
    window.addEventListener('hashchange', route);
    fetch('data/cases.json').then(function (r) { return r.json(); }).then(function (d) {
      CASES = d.cases; CASES.forEach(function (c) { BY_ID[c.id] = c; });
      updateMeter();
      route();
      LNMap.load(); // warm the atlas
    }).catch(function (e) {
      view.innerHTML = '<div class="paper memo"><b>Archive unavailable.</b> Could not read data/cases.json (' + esc(e.message) + '). Serve this folder over HTTP, e.g. <code>python -m http.server</code>.</div>';
    });
  }
  init();
})();
