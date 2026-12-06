/* Lost Nations Bureau - map helpers (d3 + world-atlas, Natural Earth 1:110m, public domain).
   Shapes of vanished states are APPROXIMATE (see cases.json "shapeNote"). */
(function () {
  'use strict';
  var WORLD_URL = 'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json';
  var topo = null, countries = [], byId = {}, byName = {}, loading = null;
  var NS = 'http://www.w3.org/2000/svg';

  function hasD3() { return typeof window.d3 !== 'undefined' && typeof window.topojson !== 'undefined'; }

  function load() {
    if (loading) return loading;
    if (!hasD3()) { loading = Promise.resolve(false); return loading; }
    loading = fetch(WORLD_URL).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (t) {
      topo = t;
      countries = topojson.feature(t, t.objects.countries).features;
      countries.forEach(function (f) {
        if (f.id !== undefined) byId[String(f.id)] = f;
        if (f.properties && f.properties.name) byName[f.properties.name] = f;
      });
      return true;
    }).catch(function (e) {
      console.warn('World map unavailable, using offline fallbacks:', e.message);
      return false;
    });
    return loading;
  }

  function lookup(code) {
    if (code.indexOf('name:') === 0) return byName[code.slice(5)];
    return byId[code];
  }
  function geomsFor(codes) {
    var g = topo.objects.countries.geometries;
    return g.filter(function (x) {
      return codes.some(function (c) {
        return c.indexOf('name:') === 0 ? (x.properties && x.properties.name === c.slice(5)) : String(x.id) === c;
      });
    });
  }
  // d3 uses spherical winding: make sure every ring is "small" (area < hemisphere)
  function fixWinding(feature) {
    if (d3.geoArea(feature) > 2 * Math.PI) {
      var g = feature.geometry;
      if (g.type === 'Polygon') g.coordinates.forEach(function (r) { r.reverse(); });
      else g.coordinates.forEach(function (p) { p.forEach(function (r) { r.reverse(); }); });
    }
    return feature;
  }
  var shapeCache = {};
  function shape(c) {
    if (shapeCache[c.id]) return shapeCache[c.id];
    var f = null;
    if (c.shape.poly) {
      var rings = c.shape.poly;
      var multi = rings.length > 1;
      f = { type: 'Feature', properties: {}, geometry: multi ? { type: 'MultiPolygon', coordinates: rings.map(function (r) { return [r.slice()]; }) } : { type: 'Polygon', coordinates: [rings[0].slice()] } };
      // fix each polygon separately
      if (multi) {
        f.geometry.coordinates = f.geometry.coordinates.map(function (p) {
          var pf = fixWinding({ type: 'Feature', geometry: { type: 'Polygon', coordinates: p } });
          return pf.geometry.coordinates;
        });
      } else fixWinding(f);
    } else if (topo) {
      var gs = geomsFor(c.shape.iso);
      if (gs.length !== c.shape.iso.length) console.warn('Shape for', c.id, 'matched', gs.length, 'of', c.shape.iso.length);
      f = { type: 'Feature', properties: {}, geometry: topojson.merge(topo, gs) };
    }
    if (f) shapeCache[c.id] = f;
    return f;
  }

  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  // Projection centred on a feature, padded so tiny states keep some context
  function projectionFor(feature, w, h, pad, minSpan) {
    var b = d3.geoBounds(feature);
    var lon0 = b[0][0], lon1 = b[1][0];
    if (lon1 < lon0) lon1 += 360; // crosses antimeridian
    var cx = (lon0 + lon1) / 2, cy = (b[0][1] + b[1][1]) / 2;
    var proj = d3.geoAzimuthalEqualArea().rotate([-cx, -cy]);
    var span = minSpan || 0;
    var target = feature;
    if (span && (lon1 - lon0 < span) && (b[1][1] - b[0][1] < span)) {
      target = { type: 'MultiPoint', coordinates: [[cx - span / 2, cy - span / 3], [cx + span / 2, cy + span / 3]] };
    }
    proj.fitExtent([[pad, pad], [w - pad, h - pad]], target);
    return proj;
  }

  // A point guaranteed to lie inside the shape (centroids of crescent shapes, e.g. Croatia, fall outside)
  function innerPoint(f, path, proj) {
    var c = path.centroid(f);
    var inv = proj.invert(c);
    if (inv && d3.geoContains(f, inv)) return c;
    var b = path.bounds(f), best = c, bestD = Infinity, N = 24;
    for (var i = 1; i < N; i++) for (var j = 1; j < N; j++) {
      var x = b[0][0] + (b[1][0] - b[0][0]) * i / N, y = b[0][1] + (b[1][1] - b[0][1]) * j / N;
      var ll = proj.invert([x, y]);
      if (!ll || !d3.geoContains(f, ll)) continue;
      // prefer points deep inside: distance to centroid minus a bonus for neighbours also inside
      var depth = 0, s = (b[1][0] - b[0][0]) / N;
      [[s, 0], [-s, 0], [0, s], [0, -s]].forEach(function (o) { var q = proj.invert([x + o[0], y + o[1]]); if (q && d3.geoContains(f, q)) depth++; });
      var d = Math.hypot(x - c[0], y - c[1]) - depth * s * 2;
      if (d < bestD) { bestD = d; best = [x, y]; }
    }
    return best;
  }

  /* Draw a case map into an <svg>. opts: {context:true, silhouette:false, targets:[iso], minSpan} */
  function drawCase(svg, c, opts) {
    opts = opts || {};
    var w = opts.w || 600, h = opts.h || 400;
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var f = shape(c);
    if (!f || !hasD3()) {
      var t = el('text', { x: w / 2, y: h / 2, 'text-anchor': 'middle', class: 'map-offline' }, svg);
      t.textContent = 'MAP ARCHIVE OFFLINE';
      return null;
    }
    var proj = projectionFor(f, w, h, opts.pad || 30, opts.minSpan === undefined ? 14 : opts.minSpan);
    var path = d3.geoPath(proj);
    el('path', { d: path(d3.geoGraticule10()), class: 'graticule' }, svg);
    if (opts.context !== false && countries.length) {
      var g = el('g', { class: 'context' }, svg);
      countries.forEach(function (cf) {
        var d = path(cf);
        if (d) el('path', { d: d, class: 'land', 'data-name': cf.properties.name }, g);
      });
    }
    var out = { proj: proj, path: path, feature: f };
    if (opts.targets) {
      var tg = el('g', { class: 'targets' }, svg);
      out.targets = {};
      opts.targets.forEach(function (iso) {
        var cf = lookup(iso);
        if (!cf) return;
        var p = el('path', { d: path(cf), class: 'target', 'data-iso': iso }, tg);
        var ct = innerPoint(cf, path, proj);
        out.targets[iso] = { path: p, centroid: ct };
      });
    } else {
      el('path', { d: path(f), class: opts.silhouette ? 'silhouette' : 'lost-shape' }, svg);
    }
    return out;
  }

  /* World map with pins */
  function drawWorld(svg, w, h) {
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    if (!hasD3()) return null;
    var proj = d3.geoNaturalEarth1().fitExtent([[8, 8], [w - 8, h - 8]], { type: 'Sphere' });
    var path = d3.geoPath(proj);
    el('path', { d: path({ type: 'Sphere' }), class: 'sphere' }, svg);
    el('path', { d: path(d3.geoGraticule10()), class: 'graticule' }, svg);
    if (countries.length) {
      var g = el('g', { class: 'context' }, svg);
      countries.forEach(function (cf) { var d = path(cf); if (d) el('path', { d: d, class: 'land' }, g); });
    }
    return { proj: proj, path: path };
  }

  window.LNMap = {
    load: load, shape: shape, drawCase: drawCase, drawWorld: drawWorld, lookup: lookup,
    ready: function () { return !!topo; }, el: el
  };
})();
