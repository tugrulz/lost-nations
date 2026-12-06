/* Lost Nations Bureau - mini-puzzles. Each puzzle: render(host, caseData, api) where
   api = { solved(), sfx(name), toast(msg) }. All artwork is original, drawn in SVG. */
(function () {
  'use strict';

  // ---------- helpers ----------
  function seeded(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () {
      h += 0x6D2B79F5; var t = h;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rnd) {
    rnd = rnd || Math.random;
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function h(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function svgPoint(svg, evt) {
    var pt = svg.createSVGPoint(); pt.x = evt.clientX; pt.y = evt.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }

  // ---------- 1. Successor states onto the map ----------
  function successors(host, c, api) {
    host.innerHTML = '';
    host.appendChild(h('p', 'brief', 'Field report: the territory was divided. <b>Drag</b> each successor state onto its place on the map, or <b>tap a tag, then tap the map</b>.'));
    var wrap = h('div', 'succ-wrap');
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'succ-map');
    wrap.appendChild(svg);
    var tray = h('div', 'tag-tray');
    host.appendChild(wrap); host.appendChild(tray);

    var list = c.successors;
    var m = LNMap.drawCase(svg, c, { targets: list.map(function (s) { return s.iso; }), w: 600, h: 420, minSpan: 0, pad: 24 });
    var fallback = !m || !m.targets;
    var placed = 0, selected = null;
    var slots = {};

    if (fallback) {
      // offline: plain filing slots in alphabetical-by-capital order
      svg.style.display = 'none';
      var grid = h('div', 'slot-grid');
      list.forEach(function (s, i) {
        var d = h('div', 'slot', 'Drawer ' + (i + 1) + '<small>' + esc(s.name.charAt(0)) + '...</small>');
        d.setAttribute('data-iso', s.iso);
        grid.appendChild(d); slots[s.iso] = d;
      });
      wrap.appendChild(grid);
    } else {
      // numbered hit markers so tiny states stay tappable
      var mg = LNMap.el('g', { class: 'markers' }, svg);
      list.forEach(function (s, i) {
        var t = m.targets[s.iso]; if (!t) return;
        var g = LNMap.el('g', { class: 'marker', 'data-iso': s.iso, transform: 'translate(' + t.centroid[0].toFixed(1) + ',' + t.centroid[1].toFixed(1) + ')' }, mg);
        LNMap.el('circle', { r: 17 }, g);
        var tx = LNMap.el('text', { y: 6, 'text-anchor': 'middle' }, g); tx.textContent = '?';
        slots[s.iso] = g;
      });
    }

    shuffle(list).forEach(function (s) {
      var tag = h('button', 'tag', '<span class="hole"></span>' + esc(s.name));
      tag.type = 'button';
      tag.setAttribute('data-iso', s.iso);
      tray.appendChild(tag);
      attachDrag(tag, s);
    });

    function tryPlace(tag, iso) {
      var want = tag.getAttribute('data-iso');
      if (iso === want) {
        api.sfx('stamp');
        placed++;
        tag.classList.add('placed'); tag.disabled = true;
        if (selected === tag) selected = null;
        var s = list.filter(function (x) { return x.iso === iso; })[0];
        if (fallback) {
          slots[iso].classList.add('filled'); slots[iso].innerHTML = esc(s.name);
        } else {
          m.targets[iso].path.classList.add('done');
          var g = slots[iso]; g.classList.add('done');
          g.querySelector('text').textContent = '✓';
          var lbl = LNMap.el('text', { class: 'succ-label', x: m.targets[iso].centroid[0], y: m.targets[iso].centroid[1] + 36, 'text-anchor': 'middle' }, svg);
          lbl.textContent = s.name;
        }
        if (placed === list.length) setTimeout(api.solved, 500);
      } else {
        api.sfx('err');
        tag.classList.remove('shake'); void tag.offsetWidth; tag.classList.add('shake');
        var bad = fallback ? slots[iso] : m.targets[iso] && m.targets[iso].path;
        if (bad) { bad.classList.add('wrong'); setTimeout(function () { bad.classList.remove('wrong'); }, 600); }
      }
    }
    function isoAt(x, y) {
      var e = document.elementFromPoint(x, y);
      while (e && e !== document.body) {
        if (e.getAttribute && e.getAttribute('data-iso') && !e.classList.contains('tag')) return e.getAttribute('data-iso');
        e = e.parentNode;
      }
      return null;
    }
    // tap-then-tap
    function onMapTap(evt) {
      if (!selected) { api.toast('Pick a name tag first.'); return; }
      var iso = isoAt(evt.clientX, evt.clientY);
      if (iso) tryPlace(selected, iso);
    }
    (fallback ? wrap : svg).addEventListener('click', onMapTap);

    function attachDrag(tag) {
      var start = null, ghost = null;
      tag.addEventListener('pointerdown', function (e) {
        if (tag.disabled) return;
        tag.__dragged = false;
        start = { x: e.clientX, y: e.clientY };
        tag.setPointerCapture(e.pointerId);
      });
      tag.addEventListener('pointermove', function (e) {
        if (!start) return;
        if (!ghost && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) {
          ghost = tag.cloneNode(true); ghost.className = 'tag ghost'; document.body.appendChild(ghost);
        }
        if (ghost) { ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px'; }
      });
      tag.addEventListener('pointerup', function (e) {
        if (!start) return;
        start = null;
        if (ghost) {
          ghost.remove(); ghost = null;
          var iso = isoAt(e.clientX, e.clientY);
          if (iso) tryPlace(tag, iso);
          tag.__dragged = true;
        }
      });
      tag.addEventListener('pointercancel', function () { start = null; if (ghost) { ghost.remove(); ghost = null; } });
      tag.addEventListener('click', function () {
        if (tag.__dragged) { tag.__dragged = false; return; }
        api.sfx('click');
        if (selected) selected.classList.remove('selected');
        selected = selected === tag ? null : tag;
        if (selected) selected.classList.add('selected');
      });
    }
  }

  // ---------- 2. Torn flag jigsaw (tap two pieces to swap) ----------
  function flag(host, c, api) {
    host.innerHTML = '';
    host.appendChild(h('p', 'brief', 'Evidence bag 4B: a flag torn into nine pieces. <b>Tap two pieces to swap them</b> until the flag is whole.'));
    var COLS = 3, ROWS = 3, n = COLS * ROWS;
    var order = [];
    for (var i = 0; i < n; i++) order.push(i);
    var rnd = Math.random;
    do { order = shuffle(order, rnd); } while (order.every(function (v, i) { return v === i; }) || order.filter(function (v, i) { return v === i; }).length > 2);
    var board = h('div', 'jigsaw');
    host.appendChild(board);
    var sel = null, done = false;
    function draw() {
      board.innerHTML = '';
      order.forEach(function (p, slot) {
        var b = h('button', 'piece' + (p === slot ? ' ok' : ''));
        b.type = 'button';
        b.setAttribute('aria-label', 'Flag piece ' + (slot + 1));
        b.innerHTML = Flags.piece(c.flag, p % COLS, Math.floor(p / COLS), COLS, ROWS);
        b.style.setProperty('--r', ((p * 37 + slot * 11) % 7 - 3) + 'deg');
        if (sel === slot) b.classList.add('selected');
        b.addEventListener('click', function () {
          if (done) return;
          if (sel === null) { sel = slot; api.sfx('click'); draw(); return; }
          if (sel === slot) { sel = null; draw(); return; }
          var t = order[sel]; order[sel] = order[slot]; order[slot] = t;
          sel = null; api.sfx('paper');
          draw();
          if (order.every(function (v, i) { return v === i; })) {
            done = true; board.classList.add('whole'); setTimeout(api.solved, 700);
          }
        });
        board.appendChild(b);
      });
    }
    draw();
  }

  // ---------- 3. Order the timeline ----------
  function timeline(host, c, api) {
    host.innerHTML = '';
    host.appendChild(h('p', 'brief', 'The archive clerk dropped the chronology. Put the events in order, <b>earliest at the top</b>, then file it.'));
    var items = c.timeline.map(function (e, i) { return { e: e, i: i }; });
    do { items = shuffle(items); } while (items.every(function (x, k) { return x.i === k; }));
    var ol = h('ol', 'tl-list');
    var btn = h('button', 'btn stamp-btn', 'File chronology');
    btn.type = 'button';
    var status = h('p', 'tl-status');
    host.appendChild(ol); host.appendChild(btn); host.appendChild(status);
    var locked = false;
    function draw(mark) {
      ol.innerHTML = '';
      items.forEach(function (x, k) {
        var li = h('li', 'tl-item' + (mark ? (x.i === k ? ' right' : ' wrongpos') : ''));
        li.innerHTML = '<span class="tl-year">' + (locked ? esc(x.e.y) : '????') + '</span><span class="tl-text">' + esc(x.e.t) + '</span>';
        var up = h('button', 'mv', '▲'); up.type = 'button'; up.setAttribute('aria-label', 'Move up'); up.disabled = locked || k === 0;
        var dn = h('button', 'mv', '▼'); dn.type = 'button'; dn.setAttribute('aria-label', 'Move down'); dn.disabled = locked || k === items.length - 1;
        up.addEventListener('click', function () { move(k, -1); });
        dn.addEventListener('click', function () { move(k, 1); });
        var ctr = h('span', 'mv-wrap'); ctr.appendChild(up); ctr.appendChild(dn);
        li.appendChild(ctr);
        ol.appendChild(li);
      });
    }
    function move(k, d) {
      var j = k + d; if (j < 0 || j >= items.length) return;
      var t = items[k]; items[k] = items[j]; items[j] = t;
      api.sfx('paper'); status.textContent = ''; draw();
    }
    btn.addEventListener('click', function () {
      if (locked) return;
      var right = items.filter(function (x, k) { return x.i === k; }).length;
      if (right === items.length) {
        locked = true; draw(true); btn.disabled = true;
        status.textContent = 'Chronology verified.'; setTimeout(api.solved, 900);
      } else {
        api.sfx('err'); draw(true);
        status.textContent = right + ' of ' + items.length + ' entries are in the right place.';
      }
    });
    draw();
  }

  // ---------- decor + object art ----------
  var INK = '#3b2f22';
  function decorSVG(kind, color) {
    switch (kind) {
      case 'pin': return '<line x1="0" y1="0" x2="0" y2="14" stroke="#555" stroke-width="2"/><circle r="7" fill="' + color + '"/>';
      case 'star': return Flags.star(0, 0, 10, color);
      case 'compass': return '<circle r="16" fill="none" stroke="' + color + '" stroke-width="1.5"/><path d="M0,-20 L4,0 L0,20 L-4,0z" fill="' + color + '"/><path d="M-20,0 L0,-3 L20,0 L0,3z" fill="' + color + '" opacity=".6"/>';
      case 'ship': return '<path d="M-16,4 H16 L10,12 H-10z" fill="' + color + '"/><path d="M0,4 V-16 L12,0z" fill="' + color + '" opacity=".75"/>';
      case 'mountain': return '<path d="M-18,10 L-6,-10 L2,2 L8,-6 L18,10z" fill="' + color + '"/>';
      case 'tree': return '<path d="M0,-14 L10,6 H-10z" fill="' + color + '"/><rect x="-2" y="6" width="4" height="6" fill="#6b4a2b"/>';
      case 'anchor': return '<path d="M0,-14 V12 M-10,4 Q0,18 10,4 M-6,-8 H6" stroke="' + color + '" stroke-width="3" fill="none"/><circle cy="-16" r="3" fill="none" stroke="' + color + '" stroke-width="2"/>';
      case 'x': return '<path d="M-9,-9 L9,9 M9,-9 L-9,9" stroke="' + color + '" stroke-width="4"/>';
      case 'blot': return '<path d="M-10,-4 Q-12,-12 -2,-10 Q6,-16 9,-6 Q16,0 8,8 Q2,14 -6,9 Q-14,6 -10,-4z" fill="' + color + '"/>';
      case 'ring': return '<circle r="16" fill="none" stroke="' + color + '" stroke-width="4" opacity=".45"/>';
      case 'pennant': return '<line x1="0" y1="-14" x2="0" y2="14" stroke="#444" stroke-width="2"/><path d="M0,-14 L16,-8 L0,-2z" fill="' + color + '"/>';
      case 'fish': return '<path d="M-12,0 Q0,-10 10,0 Q0,10 -12,0z M10,0 L18,-6 V6z" fill="' + color + '"/>';
      case 'route': return '<path d="M-24,8 Q-8,-14 8,0 T26,-6" stroke="' + color + '" stroke-width="2.5" fill="none" stroke-dasharray="5 4"/>';
      case 'lighthouse': return '<path d="M-5,14 L-3,-10 H3 L5,14z" fill="' + color + '"/><rect x="-5" y="-15" width="10" height="5" fill="#d9a400"/>';
      default: return '<circle r="8" fill="' + color + '"/>';
    }
  }

  function objectSVG(kind) {
    // ~70x70 drawings centred on 0,0; muted desk palette
    switch (kind) {
      case 'coin': return '<circle r="20" fill="#c9a227" stroke="#8a6d12" stroke-width="3"/><circle r="13" fill="none" stroke="#8a6d12" stroke-width="1.5"/><text y="5" text-anchor="middle" font-size="14" fill="#6d5410" font-family="serif">1</text>';
      case 'banknote': return '<rect x="-32" y="-16" width="64" height="32" rx="2" fill="#a9c49a" stroke="#4f6b45" stroke-width="2"/><circle cx="14" r="9" fill="none" stroke="#4f6b45" stroke-width="2"/><path d="M-26,-8 h22 M-26,0 h18 M-26,8 h22" stroke="#4f6b45" stroke-width="2"/>';
      case 'stamp': return '<rect x="-17" y="-21" width="34" height="42" fill="#fff8e8" stroke="#a33" stroke-width="2" stroke-dasharray="3 2"/><rect x="-11" y="-15" width="22" height="22" fill="#d9644a"/><text y="17" text-anchor="middle" font-size="8" fill="#a33" font-family="monospace">POST</text>';
      case 'passport': return '<rect x="-17" y="-24" width="34" height="48" rx="3" fill="#7a1f1f" stroke="#3d0d0d" stroke-width="2"/><circle cy="-4" r="8" fill="none" stroke="#e1c16e" stroke-width="2"/><path d="M-9,12 h18" stroke="#e1c16e" stroke-width="2"/>';
      case 'medal': return '<path d="M-8,-26 L-2,-6 M8,-26 L2,-6" stroke="#2a4f8a" stroke-width="6"/><path d="M0,-6 L5,4 L16,5 L8,12 L10,23 L0,17 L-10,23 L-8,12 L-16,5 L-5,4z" fill="#555" stroke="#222" stroke-width="2"/>';
      case 'radio': return '<rect x="-30" y="-18" width="60" height="36" rx="5" fill="#8b5a2b" stroke="#4a2f14" stroke-width="2"/><circle cx="-12" r="11" fill="#d8c59a" stroke="#4a2f14"/><path d="M-20,-4 h16 M-20,2 h16 M-20,8 h16" stroke="#4a2f14"/><circle cx="16" cy="-4" r="5" fill="#d8c59a"/><circle cx="16" cy="9" r="3" fill="#d8c59a"/><path d="M20,-18 L30,-32" stroke="#333" stroke-width="2"/>';
      case 'telegram': return '<rect x="-28" y="-19" width="56" height="38" fill="#f1e3b6" stroke="#8d7a46" stroke-width="2"/><rect x="-28" y="-19" width="56" height="8" fill="#c8b06a"/><path d="M-22,-2 h40 M-22,5 h34 M-22,12 h38" stroke="#5d5130" stroke-width="2"/>';
      case 'key': return '<circle cx="-16" r="9" fill="none" stroke="#9a7b2b" stroke-width="5"/><path d="M-7,0 H24 M16,0 V8 M22,0 V7" stroke="#9a7b2b" stroke-width="5"/>';
      case 'ticket': return '<path d="M-28,-13 H28 V-5 A5,5 0 0 0 28,5 V13 H-28 V5 A5,5 0 0 0 -28,-5z" fill="#e8b84f" stroke="#8d6a1e" stroke-width="2"/><path d="M10,-13 V13" stroke="#8d6a1e" stroke-dasharray="3 2"/><path d="M-20,-3 h22 M-20,4 h16" stroke="#6b4f14" stroke-width="2"/>';
      case 'badge': return '<path d="M0,-24 L20,-14 V4 Q20,18 0,24 Q-20,18 -20,4 V-14z" fill="#2f5d8a" stroke="#14304d" stroke-width="2"/><circle r="8" fill="none" stroke="#e8e0c8" stroke-width="2"/><path d="M-8,0 h16 M0,-8 v16" stroke="#e8e0c8" stroke-width="1.2"/>';
      case 'camera': return '<rect x="-28" y="-16" width="56" height="34" rx="4" fill="#2b2b2b"/><rect x="-18" y="-22" width="14" height="7" fill="#2b2b2b"/><circle cy="1" r="12" fill="#555" stroke="#bbb" stroke-width="2"/><circle cy="1" r="5" fill="#8fb3c9"/>';
      case 'hat': return '<ellipse cy="12" rx="32" ry="8" fill="#5b4636"/><path d="M-18,12 Q-18,-20 0,-20 Q18,-20 18,12z" fill="#6d5643"/><path d="M-18,6 H18" stroke="#2c1f14" stroke-width="4"/>';
      case 'compass': return '<circle r="21" fill="#b98b3e" stroke="#6b4c1a" stroke-width="3"/><circle r="16" fill="#f3e8cc"/><path d="M0,-14 L4,0 L0,14 L-4,0z" fill="#b33"/><circle r="2" fill="#333"/>';
      case 'cup': return '<path d="M-16,-14 H16 L12,16 H-12z" fill="#e9e4da" stroke="#7c6f5a" stroke-width="2"/><path d="M16,-6 Q28,-4 14,8" fill="none" stroke="#7c6f5a" stroke-width="3"/><ellipse cy="-14" rx="16" ry="4" fill="#a57a4a"/>';
      case 'map': return '<path d="M-30,-18 L-10,-22 L10,-18 L30,-22 V18 L10,22 L-10,18 L-30,22z" fill="#e6d4a4" stroke="#8b7340" stroke-width="2"/><path d="M-10,-22 V18 M10,-18 V22" stroke="#8b7340"/><path d="M-22,6 Q-8,-12 4,0 T24,-8" stroke="#b33" stroke-width="2" fill="none" stroke-dasharray="3 2"/>';
      case 'book': return '<rect x="-20" y="-25" width="40" height="50" rx="2" fill="#6a2f49" stroke="#331522" stroke-width="2"/><rect x="-14" y="-16" width="28" height="10" fill="#d8b75a"/><path d="M-20,-25 v50" stroke="#e9dfc7" stroke-width="4"/>';
      case 'glasses': return '<circle cx="-13" r="10" fill="#cfe0e8" fill-opacity=".5" stroke="#222" stroke-width="3"/><circle cx="13" r="10" fill="#cfe0e8" fill-opacity=".5" stroke="#222" stroke-width="3"/><path d="M-3,0 Q0,-4 3,0" stroke="#222" stroke-width="3" fill="none"/>';
      case 'pen': return '<path d="M-30,6 L22,-6 L30,-4 L23,0 L-29,10z" fill="#1d3a5f" stroke="#0d1d30"/><path d="M22,-6 L30,-4 L23,0z" fill="#c9a227"/>';
      case 'pipe': return '<path d="M-28,-4 H4" stroke="#3b2a1a" stroke-width="5"/><path d="M4,-10 H22 V8 Q22,18 13,18 Q4,18 4,8z" fill="#7a4b26" stroke="#3b2a1a" stroke-width="2"/>';
      case 'matchbox': return '<rect x="-20" y="-13" width="40" height="26" fill="#c33" stroke="#611" stroke-width="2"/><rect x="-12" y="-7" width="24" height="14" fill="#f2d16b"/>';
      case 'scissors': return '<circle cx="-18" cy="-8" r="7" fill="none" stroke="#333" stroke-width="3"/><circle cx="-18" cy="10" r="7" fill="none" stroke="#333" stroke-width="3"/><path d="M-12,-5 L26,8 M-12,7 L26,-6" stroke="#999" stroke-width="4"/>';
      case 'candle': return '<rect x="-7" y="-10" width="14" height="32" fill="#efe6c8" stroke="#a89a6c"/><path d="M0,-12 Q6,-20 0,-28 Q-6,-20 0,-12z" fill="#f0a020"/>';
      case 'inkwell': return '<path d="M-16,20 V0 Q-16,-8 -8,-10 H8 Q16,-8 16,0 V20z" fill="#253042" stroke="#0e141c" stroke-width="2"/><rect x="-6" y="-17" width="12" height="7" fill="#444"/><path d="M4,-17 L22,-38" stroke="#ddd" stroke-width="2"/>';
      case 'envelope': return '<rect x="-28" y="-18" width="56" height="36" fill="#efe2c2" stroke="#8d7a56" stroke-width="2"/><path d="M-28,-18 L0,4 L28,-18" stroke="#8d7a56" stroke-width="2" fill="none"/><circle cy="4" r="5" fill="#a22"/>';
      case 'clock': return '<circle r="21" fill="#f5efe0" stroke="#6d5a3a" stroke-width="4"/><path d="M0,0 V-13 M0,0 L9,5" stroke="#222" stroke-width="2.5"/><path d="M-14,-26 L-8,-19 M14,-26 L8,-19" stroke="#6d5a3a" stroke-width="4"/>';
      case 'spoon': return '<ellipse cx="-18" rx="11" ry="7" fill="#bfc3c7" stroke="#6b6f73" stroke-width="2"/><path d="M-7,0 H30" stroke="#9fa3a7" stroke-width="4"/>';
      default: return '<circle r="16" fill="#888"/>';
    }
  }
  var ALL_KINDS = ['coin', 'banknote', 'stamp', 'passport', 'medal', 'radio', 'telegram', 'key', 'ticket', 'badge', 'camera', 'hat', 'compass', 'cup', 'map', 'book', 'glasses', 'pen', 'pipe', 'matchbox', 'scissors', 'candle', 'inkwell', 'envelope', 'clock', 'spoon'];

  // ---------- 4. Hidden-object scene ----------
  function hidden(host, c, api) {
    host.innerHTML = '';
    host.appendChild(h('p', 'brief', 'The suspect\'s desk drawer was seized. <b>Find the five era artefacts</b> listed on the evidence tag.'));
    var targets = c.hidden;
    var tkinds = targets.map(function (t) { return t.kind; });
    var clutter = shuffle(ALL_KINDS.filter(function (k) { return tkinds.indexOf(k) < 0; })).slice(0, 13);
    var all = shuffle(targets.map(function (t) { return { kind: t.kind, label: t.label, target: true }; })
      .concat(clutter.map(function (k) { return { kind: k, target: false }; })));
    var W = 800, H = 500, cols = 6, rows = 3;
    var cells = shuffle(Array.from({ length: cols * rows }, function (_, i) { return i; }));
    var svgs = '<svg class="ho-scene" viewBox="0 0 ' + W + ' ' + H + '">' +
      '<defs><pattern id="ho-wood" width="40" height="500" patternUnits="userSpaceOnUse"><rect width="40" height="500" fill="#7a5233"/><path d="M8,0 Q12,250 6,500 M26,0 Q22,250 30,500" stroke="#6a4529" stroke-width="3" fill="none"/></pattern></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#ho-wood)"/>' +
      '<rect x="40" y="30" width="300" height="200" fill="#efe3c4" transform="rotate(-6 190 130)"/>' +
      '<rect x="420" y="250" width="320" height="220" fill="#e6d7b0" transform="rotate(5 580 360)"/>' +
      '<g transform="rotate(4 560 110)"><rect x="440" y="30" width="250" height="160" fill="#d7c59a"/><path d="M460,70 h200 M460,100 h170 M460,130 h190" stroke="#9a8556" stroke-width="3"/></g>' +
      '<circle cx="230" cy="380" r="60" fill="none" stroke="#5a3a20" stroke-width="10" opacity=".35"/>';
    var placedItems = [];
    all.forEach(function (it, i) {
      var cell = cells[i % cells.length];
      var cx = (cell % cols + 0.5) * (W / cols) + (Math.random() - 0.5) * 50;
      var cy = (Math.floor(cell / cols) + 0.5) * (H / rows) + (Math.random() - 0.5) * 40;
      var rot = Math.round((Math.random() - 0.5) * 70), sc = (0.85 + Math.random() * 0.35).toFixed(2);
      it.x = cx; it.y = cy;
      placedItems.push(it);
      svgs += '<g class="ho-item" data-i="' + i + '" transform="translate(' + cx.toFixed(0) + ',' + cy.toFixed(0) + ') rotate(' + rot + ') scale(' + sc + ')">' +
        '<circle r="38" fill="transparent"/>' + objectSVG(it.kind) + '</g>';
    });
    // a few loose papers on top to partially cover things (hidden-object feel)
    svgs += '<path d="M120,250 l90,-14 l8,46 l-92,12z" fill="#f4ecd6" opacity=".92" pointer-events="none"/>' +
      '<path d="M600,160 l70,10 l-8,40 l-70,-8z" fill="#efe3c4" opacity=".9" pointer-events="none"/>' +
      '<g class="ho-marks"></g></svg>';
    var scene = h('div', 'ho-wrap', svgs);
    host.appendChild(scene);
    var tag = h('ul', 'ho-list');
    targets.forEach(function (t, i) {
      var li = h('li', '', esc(t.label)); li.setAttribute('data-kind', t.kind); tag.appendChild(li);
    });
    host.appendChild(tag);
    var hintBtn = h('button', 'btn small', 'Use magnifier hint'); hintBtn.type = 'button';
    host.appendChild(hintBtn);
    var svg = scene.querySelector('svg'), marks = svg.querySelector('.ho-marks');
    var found = 0;
    svg.addEventListener('click', function (e) {
      var g = e.target.closest ? e.target.closest('.ho-item') : null;
      var p = svgPoint(svg, e);
      if (!g) return;
      var it = all[+g.getAttribute('data-i')];
      if (it.target && !it.found) {
        it.found = true; found++;
        g.classList.add('found');
        api.sfx('ok');
        LNMap.el('circle', { cx: it.x, cy: it.y, r: 44, class: 'ho-circle' }, marks);
        var li = tag.querySelector('[data-kind="' + it.kind + '"]'); if (li) li.classList.add('struck');
        if (found === targets.length) setTimeout(api.solved, 700);
      } else if (!it.target) {
        api.sfx('err');
        var x = LNMap.el('text', { x: p.x, y: p.y, class: 'ho-miss', 'text-anchor': 'middle' }, marks);
        x.textContent = '✗';
        setTimeout(function () { x.remove(); }, 700);
      }
    });
    hintBtn.addEventListener('click', function () {
      var left = all.filter(function (x) { return x.target && !x.found; });
      if (!left.length) return;
      var it = left[0];
      var r = LNMap.el('circle', { cx: it.x, cy: it.y, r: 60, class: 'ho-hint' }, marks);
      api.sfx('click');
      setTimeout(function () { r.remove(); }, 1600);
    });
  }

  // ---------- 5. Spot the difference between two archive maps ----------
  function diff(host, c, api) {
    host.innerHTML = '';
    host.appendChild(h('p', 'brief', 'Two copies of the same archive map, but one is a forgery. <b>Spot the 5 differences</b> by tapping either map.'));
    var rnd = seeded(c.id + ':diff');
    var W = 400, H = 300;
    var kinds = ['pin', 'star', 'compass', 'ship', 'mountain', 'tree', 'anchor', 'x', 'blot', 'ring', 'pennant', 'fish', 'route', 'lighthouse'];
    var colors = ['#a8322d', '#2f5d8a', '#3f6b3a', '#7a5a2a', '#5b3d6e', '#222222'];
    var items = [];
    for (var i = 0; i < 14; i++) {
      var tries = 0, x, y;
      do {
        x = 30 + rnd() * (W - 60); y = 30 + rnd() * (H - 60); tries++;
      } while (tries < 40 && items.some(function (o) { return Math.hypot(o.x - x, o.y - y) < 52; }));
      items.push({ kind: kinds[i % kinds.length], x: x, y: y, color: colors[Math.floor(rnd() * colors.length)], rot: Math.round((rnd() - 0.5) * 40), s: 1 });
    }
    var picks = shuffle(items.map(function (_, i) { return i; }), rnd).slice(0, 5);
    var mods = ['remove', 'color', 'move', 'flip', 'scale'];
    var right = items.map(function (o) { return Object.assign({}, o); });
    var diffs = picks.map(function (idx, k) {
      var o = right[idx], mod = mods[k];
      if (mod === 'remove') o.hidden = true;
      if (mod === 'color') o.color = o.color === '#a8322d' ? '#2f5d8a' : '#a8322d';
      if (mod === 'move') { o.y = o.y + (o.y > H / 2 ? -26 : 26); }
      if (mod === 'flip') o.rot = o.rot + 180;
      if (mod === 'scale') o.s = 1.7;
      return { x: (items[idx].x + o.x) / 2, y: (items[idx].y + o.y) / 2, found: false };
    });
    var row = h('div', 'diff-row');
    host.appendChild(row);
    var panels = [items, right].map(function (set, pi) {
      var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('class', 'diff-map');
      var fig = h('figure', 'diff-fig');
      fig.appendChild(svg);
      fig.appendChild(h('figcaption', '', pi === 0 ? 'Archive copy A' : 'Archive copy B'));
      row.appendChild(fig);
      LNMap.drawCase(svg, c, { w: W, h: H, pad: 40, minSpan: 14 });
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var g = LNMap.el('g', { class: 'decor' }, svg);
      set.forEach(function (o) {
        if (o.hidden) return;
        var d = LNMap.el('g', { transform: 'translate(' + o.x.toFixed(1) + ',' + o.y.toFixed(1) + ') rotate(' + o.rot + ') scale(' + o.s + ')' }, g);
        d.innerHTML = decorSVG(o.kind, o.color);
      });
      LNMap.el('g', { class: 'diff-marks' }, svg);
      return svg;
    });
    var counter = h('p', 'diff-count', 'Differences found: 0 / 5');
    var hintBtn = h('button', 'btn small', 'Use magnifier hint'); hintBtn.type = 'button';
    host.appendChild(counter); host.appendChild(hintBtn);
    var found = 0;
    panels.forEach(function (svg) {
      svg.addEventListener('click', function (e) {
        var p = svgPoint(svg, e);
        var hit = null;
        diffs.forEach(function (d) { if (!d.found && Math.hypot(d.x - p.x, d.y - p.y) < 30) hit = d; });
        if (hit) {
          hit.found = true; found++;
          api.sfx('ok');
          panels.forEach(function (s) { LNMap.el('circle', { cx: hit.x, cy: hit.y, r: 26, class: 'diff-circle' }, s.querySelector('.diff-marks')); });
          counter.textContent = 'Differences found: ' + found + ' / 5';
          if (found === diffs.length) setTimeout(api.solved, 700);
        } else {
          api.sfx('err');
          var x = LNMap.el('text', { x: p.x, y: p.y + 5, class: 'ho-miss', 'text-anchor': 'middle' }, svg.querySelector('.diff-marks'));
          x.textContent = '✗';
          setTimeout(function () { x.remove(); }, 600);
        }
      });
    });
    hintBtn.addEventListener('click', function () {
      var d = diffs.filter(function (x) { return !x.found; })[0];
      if (!d) return;
      api.sfx('click');
      panels.forEach(function (s) {
        var r = LNMap.el('circle', { cx: d.x, cy: d.y, r: 40, class: 'ho-hint' }, s.querySelector('.diff-marks'));
        setTimeout(function () { r.remove(); }, 1500);
      });
    });
  }

  window.Puzzles = {
    successors: { title: 'Successor States', icon: 'map', run: successors },
    flag: { title: 'The Torn Flag', icon: 'flag', run: flag },
    timeline: { title: 'Chronology', icon: 'clock', run: timeline },
    hidden: { title: 'Evidence Drawer', icon: 'search', run: hidden },
    diff: { title: 'The Forged Map', icon: 'eye', run: diff },
    objectSVG: objectSVG, shuffle: shuffle, seeded: seeded
  };
})();
