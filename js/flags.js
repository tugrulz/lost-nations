/* Lost Nations Bureau - simplified flag drawings (original SVG, 60x40 viewBox).
   Emblems and coats of arms are deliberately simplified; see flagNote in cases.json. */
(function () {
  'use strict';

  function star(cx, cy, r, fill, rot, extra) {
    rot = rot || 0;
    var pts = [];
    for (var i = 0; i < 10; i++) {
      var rad = i % 2 === 0 ? r : r * 0.382;
      var a = (Math.PI / 5) * i - Math.PI / 2 + (rot * Math.PI) / 180;
      pts.push((cx + rad * Math.cos(a)).toFixed(2) + ',' + (cy + rad * Math.sin(a)).toFixed(2));
    }
    return '<polygon points="' + pts.join(' ') + '" fill="' + fill + '"' + (extra || '') + '/>';
  }
  function rect(x, y, w, h, fill) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '"/>';
  }
  function hstripes(colors) {
    var h = 40 / colors.length, s = '';
    colors.forEach(function (c, i) { s += rect(0, (i * h).toFixed(3), 60, (h + 0.05).toFixed(3), c); });
    return s;
  }
  function vstripes(colors) {
    var w = 60 / colors.length, s = '';
    colors.forEach(function (c, i) { s += rect((i * w).toFixed(3), 0, (w + 0.05).toFixed(3), 40, c); });
    return s;
  }
  // Simplified Union Flag in a box (used by Newfoundland and Hawaii)
  function union(x, y, w, h) {
    return '<svg x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" viewBox="0 0 60 30" preserveAspectRatio="none">' +
      rect(0, 0, 60, 30, '#012169') +
      '<path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" stroke-width="6"/>' +
      '<path d="M0,0 L60,30 M60,0 L0,30" stroke="#C8102E" stroke-width="2"/>' +
      '<path d="M30,0 V30 M0,15 H60" stroke="#fff" stroke-width="10"/>' +
      '<path d="M30,0 V30 M0,15 H60" stroke="#C8102E" stroke-width="6"/></svg>';
  }

  var F = {
    yugoslavia: function () {
      return hstripes(['#003893', '#ffffff', '#DE0000']) +
        star(30, 20.5, 11.5, '#FCD116') + star(30, 20.8, 9.6, '#DE0000');
    },
    ussr: function () {
      return rect(0, 0, 60, 40, '#CC0000') +
        star(10, 5.5, 2.6, 'none', 0, ' stroke="#FFD700" stroke-width="0.6"') +
        '<path d="M6.5,10.5 a5,5 0 1 0 8,5.5 a4,4 0 1 1 -8,-5.5z" fill="#FFD700"/>' +
        '<path d="M8,16.5 L13.5,11" stroke="#FFD700" stroke-width="1.3"/>' +
        '<rect x="11.6" y="9" width="4.2" height="1.6" fill="#FFD700" transform="rotate(-45 13.7 9.8)"/>';
    },
    czechoslovakia: function () {
      return rect(0, 0, 60, 20, '#ffffff') + rect(0, 20, 60, 20, '#D7141A') +
        '<polygon points="0,0 30,20 0,40" fill="#11457E"/>';
    },
    gdr: function () {
      return hstripes(['#000000', '#DD0000', '#FFCE00']) +
        '<circle cx="30" cy="20" r="8.5" fill="#DD0000" stroke="#FFCE00" stroke-width="1.6" stroke-dasharray="1.6 0.8"/>' +
        '<path d="M26.5,23.5 L33,15.5 M33.5,23.5 L27,15.5" stroke="#FFCE00" stroke-width="1.3"/>' +
        '<circle cx="30" cy="19.5" r="3.2" fill="none" stroke="#FFCE00" stroke-width="0.9"/>';
    },
    ottoman: function () {
      return rect(0, 0, 60, 40, '#E30A17') +
        '<circle cx="25" cy="20" r="10" fill="#fff"/><circle cx="27.6" cy="20" r="8" fill="#E30A17"/>' +
        star(35.5, 20, 4.2, '#fff', -18);
    },
    'austria-hungary': function () {
      return '<svg x="0" y="0" width="30" height="40" viewBox="0 0 60 40" preserveAspectRatio="none">' + hstripes(['#C8102E', '#ffffff', '#C8102E']) + '</svg>' +
        '<svg x="30" y="0" width="30" height="40" viewBox="0 0 60 40" preserveAspectRatio="none">' + hstripes(['#CE2939', '#ffffff', '#477050']) + '</svg>';
    },
    prussia: function () { return hstripes(['#111111', '#ffffff']); },
    rhodesia: function () {
      return vstripes(['#006F3E', '#ffffff', '#006F3E']) +
        '<path d="M26,13 h8 v8 q0,6 -4,8 q-4,-2 -4,-8z" fill="#8C6A3A" stroke="#333" stroke-width="0.5"/>' +
        '<path d="M26,17 h8" stroke="#2a6db0" stroke-width="2"/>';
    },
    zaire: function () {
      return rect(0, 0, 60, 40, '#00A651') + '<circle cx="30" cy="20" r="11.5" fill="#FCD116"/>' +
        '<path d="M24,30 L27.5,23 L30.5,24 L28,31z" fill="#6B3E1E"/>' +
        '<path d="M28.2,23.6 L33.2,13.5" stroke="#6B3E1E" stroke-width="1.8"/>' +
        '<path d="M33.5,14 q-3,-3 0,-6.5 q0.5,2.5 2,3 q1,2 -2,3.5z" fill="#CE1021"/>';
    },
    'south-vietnam': function () {
      var h = 40 / 15;
      return rect(0, 0, 60, 40, '#FFDE00') + rect(0, 5 * h, 60, h, '#DA251D') + rect(0, 7 * h, 60, h, '#DA251D') + rect(0, 9 * h, 60, h, '#DA251D');
    },
    tibet: function () {
      var s = rect(0, 0, 60, 40, '#D21F1B'), cx = 30, cy = 18;
      for (var i = 0; i < 12; i++) {
        var a1 = (Math.PI * 2 / 12) * i, a2 = a1 + Math.PI * 2 / 24;
        s += '<path d="M' + cx + ',' + cy + ' L' + (cx + 80 * Math.cos(a1)).toFixed(1) + ',' + (cy + 80 * Math.sin(a1)).toFixed(1) +
          ' L' + (cx + 80 * Math.cos(a2)).toFixed(1) + ',' + (cy + 80 * Math.sin(a2)).toFixed(1) + 'z" fill="#1F3E9A"/>';
      }
      s += '<polygon points="8,40 30,20 52,40" fill="#fff"/>' +
        '<circle cx="30" cy="16" r="5" fill="#FCD116"/>' +
        '<path d="M22,34 q3,-6 8,-5 q5,-1 8,5" fill="#fff" stroke="#3a9a46" stroke-width="1.4"/>' +
        '<path d="M0,0 H60 M0,0 V40 M0,40 H60" stroke="#FCD116" stroke-width="3" fill="none"/>';
      return s;
    },
    texas: function () {
      return rect(0, 0, 60, 20, '#ffffff') + rect(0, 20, 60, 20, '#BF0A30') + rect(0, 0, 20, 40, '#002868') + star(10, 20.5, 6.5, '#ffffff');
    },
    newfoundland: function () {
      return rect(0, 0, 60, 40, '#C8102E') + union(0, 0, 30, 20) +
        '<circle cx="45" cy="20" r="5" fill="#fff" stroke="#e7c55c" stroke-width="0.8"/>';
    },
    uar: function () {
      return hstripes(['#CE1126', '#ffffff', '#000000']) + star(23, 20.2, 4.2, '#007A3D') + star(37, 20.2, 4.2, '#007A3D');
    },
    'gran-colombia': function () { return hstripes(['#FCD116', '#003893', '#CE1126']); },
    hawaii: function () {
      var cols = ['#ffffff', '#C8102E', '#012169'], s = '', h = 5;
      for (var i = 0; i < 8; i++) s += rect(0, i * h, 60, h + 0.05, cols[i % 3]);
      return s + union(0, 0, 30, 20);
    },
    danzig: function () {
      function cross(cx, cy) {
        return '<path d="M' + cx + ',' + (cy - 4.5) + ' V' + (cy + 4.5) + ' M' + (cx - 4.5) + ',' + cy + ' H' + (cx + 4.5) + '" stroke="#fff" stroke-width="2.6"/>';
      }
      return rect(0, 0, 60, 40, '#D21034') +
        '<path d="M10,11 L10,6 L12.5,8.5 L15,5 L17.5,8.5 L20,6 L20,11z" fill="#FCD116"/>' +
        cross(15, 19.5) + cross(15, 31);
    },
    'serbia-montenegro': function () { return hstripes(['#0C4076', '#ffffff', '#C6363C']); },
    tanganyika: function () {
      return rect(0, 0, 60, 40, '#1EB53A') + rect(0, 14, 60, 12, '#FCD116') + rect(0, 15.5, 60, 9, '#000000');
    },
    'mali-federation': function () {
      return vstripes(['#14B53A', '#FCD116', '#CE1126']) +
        '<g stroke="#000" stroke-width="1.4" fill="none"><path d="M30,12 V30 M25,16 H35 M25,26 H35 M25,16 V13 M35,16 V13 M25,26 V29 M35,26 V29"/></g>' +
        '<circle cx="30" cy="10" r="1.6" fill="#000"/>';
    }
  };

  window.Flags = {
    has: function (id) { return !!(id && F[id]); },
    inner: function (id) { return F[id] ? F[id]() : ''; },
    svg: function (id, cls) {
      if (!F[id]) {
        return '<svg class="' + (cls || 'flag') + '" viewBox="0 0 60 40" role="img" aria-label="No flag on file">' +
          '<rect width="60" height="40" fill="#e9dfc6"/><path d="M0,0 L60,40 M60,0 L0,40" stroke="#b9a77f" stroke-width="0.6"/>' +
          '<text x="30" y="23" text-anchor="middle" font-size="5.5" font-family="Special Elite, monospace" fill="#7a6644">NO FLAG ON FILE</text></svg>';
      }
      return '<svg class="' + (cls || 'flag') + '" viewBox="0 0 60 40" role="img" aria-label="Flag (simplified)">' + F[id]() + '</svg>';
    },
    // a piece of the flag, viewBox window into the full drawing
    piece: function (id, col, row, cols, rows) {
      var w = 60 / cols, h = 40 / rows;
      return '<svg viewBox="' + (col * w) + ' ' + (row * h) + ' ' + w + ' ' + h + '" preserveAspectRatio="none">' + F[id]() + '</svg>';
    },
    star: star
  };
})();
