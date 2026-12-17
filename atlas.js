/* global atlasData */
'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const data = atlasData;
  const teal = '#006b66',
    orange = '#af4318',
    purple = '#5950a0',
    blue = '#145ca4',
    gray = '#687d85';
  const ink = '#172e33';
  const palette = [teal, orange, purple, blue, '#926315'];
  const families = ['L-BFGS', 'BFGS / SR1', 'Newton / TN', 'CG', 'Gradient descent'];
  const familyTitles = [
    'L-BFGS',
    'BFGS / SR1',
    'Newton / TN',
    'Conjugate gradient',
    'Gradient descent'
  ];
  const updates = {
    FR: 'Fletcher–Reeves',
    CD: 'Conjugate descent',
    DY: 'Dai–Yuan',
    HS: 'Hestenes–Stiefel',
    'HS+': 'Hestenes–Stiefel with nonnegative coefficient',
    PR: 'Polak–Ribière',
    'PR+': 'Polak–Ribière with restart',
    LS: 'Liu–Storey',
    HZ: 'Hager–Zhang',
    'HZ+': 'Hager–Zhang with lower bound',
    HZ2013: 'Hager–Zhang (2013) full space',
    PRFR: 'Gilbert–Nocedal modified PR–FR'
  };
  function describe(k) {
    let [method, search = 'Moré–Thuente'] = k.split(' / ');
    if (method.startsWith('CG ')) {
      const [, update, line] = k.split(' ');
      method =
        'Conjugate gradient, ' +
        updates[update] +
        (k.includes(' + ') ? ', L-BFGS preconditioner' : '');
      search = line === 'MT' ? 'Moré–Thuente' : 'Hager–Zhang';
    } else if (method.startsWith('L-BFGS')) {
      method =
        'Limited-memory Broyden–Fletcher–Goldfarb–Shanno, ' +
        method.split(' ')[1] +
        (method.split(' ')[1] === '1' ? ' pair' : ' pairs') +
        (method.endsWith(' HZ') ? ', Hager–Zhang trial lengths' : '');
    } else if (method.startsWith('BB')) {
      return (
        'Barzilai–Borwein ' +
        (method.includes('alt') ? 'alternating' : method[2]) +
        ' · Backtracking' +
        (method.includes('GLL') ? ', nonmonotone window of 10' : '')
      );
    } else if (method === 'AdGD') return 'Adaptive gradient descent · Initial step 10⁻⁶';
    else
      method = method
        .replace(/^BFGS/, 'Broyden–Fletcher–Goldfarb–Shanno')
        .replace('SD', 'Steepest descent')
        .replace('TN', 'Truncated Newton')
        .replace(' + L-BFGS', ', L-BFGS preconditioner')
        .replace(' previous', ', previous start')
        .replace(' strong', ', strong exit')
        .replace('SR1', 'Symmetric rank one');
    return (
      method + ' · ' + search.replace('More-', 'Moré–').replace('Hager-', 'Hager–') + ' search'
    );
  }
  const slug = (k) =>
    k
      .toLowerCase()
      .replaceAll(' + ', ' pre ')
      .replaceAll('+', ' plus ')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/-$/, '');
  const methods = data.methods.map((k, i) => ({
    id: slug(k),
    name: k,
    full: describe(k),
    family: families.indexOf(data.families[i]),
    xy: data.m[i],
    i
  }));
  const problems = data.problems.map(({ name, title, n_default: n }, i) => ({
    id: name,
    name: title
      .replace('Linear Function - Rank 1 with Zero Columns and Rows', 'Rank one with zeros')
      .replace(/ Function$/, '')
      .replace(' Function I', ' I')
      .replace('Linear Function - ', 'Linear · '),
    full: title + ' · ' + n + ' variables',
    xy: data.p[i],
    i
  }));
  ['Metric MDS', 'Planted t-SNE'].forEach((name, j) =>
    problems.push({
      name,
      full:
        (j ? 'Planted t-SNE' : 'Metric multidimensional scaling, s-stress') + ' · 36 points in 2D',
      xy: data.p[47 + j],
      id: j ? 'tsne' : 'mds',
      i: j + 47
    })
  );
  const problemRefs = problems.slice(0, 47);
  const run = (m, p) => (p < 47 ? data.runs[m * 47 + p] : data.recovery[p - 47][m]);
  const hit = (r) => r[2] !== null;
  const recovered = (r) => r[14] <= 0.01;
  const sum = (arr) => arr.reduce((x, y) => x + Number(y), 0);
  const pct = (x) => (100 * x).toFixed(2) + '%';
  const esc = (t) =>
    String(t)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  const norm = (t) =>
    t
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9+]+/g, ' ')
      .trim();
  const budgets = [10, 50, 200];
  const limits = ['10⁻²', '10⁻⁴', '10⁻⁶'];
  function checks(r) {
    return r.slice(0, limits.length).flatMap((t) => budgets.map((n) => t !== null && t <= n));
  }
  for (const m of methods) {
    m.rows = problemRefs.map((p) => run(m.i, p.i));
    m.weight = 1 / methods.filter((x) => x.family === m.family).length;
  }
  for (const p of problems) p.rows = methods.map((m) => run(m.i, p.i));
  for (const item of [...methods, ...problems]) {
    item.hits = sum(item.rows.map(hit));
    item.checks = item.rows.map(checks);
    item.search = norm(item.name + ' ' + item.full + ' ' + item.id);
  }
  function gap(a, b) {
    let count = 0;
    const balanced = a.rows.length === 106;
    for (let i = 0; i < a.checks.length; i++) {
      let different = 0;
      for (let j = 0; j < 9; j++) if (a.checks[i][j] !== b.checks[i][j]) different++;
      count += different * (balanced ? methods[i].weight : 1);
    }
    return count / (balanced ? 45 : 423);
  }
  const views = {
    optimizers: {
      type: 'method',
      title: 'Which optimizers behave alike?',
      start: ['newton', 'l-bfgs-5', 'wood']
    },
    problems: {
      type: 'problem',
      title: 'Which problems behave alike?',
      start: ['rosen', 'ex_rosen', 'newton']
    },
    restart: { type: 'problem', title: 'The restart bug', start: ['freud_roth'] },
    momentum: { type: 'problem', title: 'What does the midpoint add?', start: ['sinquad'] },
    recovery: { type: 'method', title: 'Two hits, one misplaced point', start: ['newton'] }
  };
  let mode,
    items,
    anchors,
    other,
    pair,
    isMethod,
    a,
    b,
    row,
    active = 0,
    projection,
    filter = -1;
  let points = [],
    positions = [],
    cursor = null,
    zoom = 1,
    pan = [0, 0],
    animation = 0,
    drag = null;
  const chart = $('chart'),
    tip = $('tooltip');
  const current = () => (active === 0 ? a : b);
  const selected = (x) => x === a || x === b;
  const byId = (list, id) => list.find((x) => x.id === id);
  function openView(view, ids = [], proj = 'pca') {
    mode = view;
    const def = views[mode];
    isMethod = def.type === 'method';
    pair = def.start.length === 3;
    anchors = isMethod ? methods : problemRefs;
    items = mode === 'problems' ? problems : anchors;
    other = isMethod ? problemRefs : methods;
    a = byId(items, ids[0]) || byId(items, def.start[0]);
    b = pair ? byId(items, ids[1]) || byId(items, def.start[1]) : null;
    if (a === b) b = items.find((x) => x !== a);
    row = pair ? byId(other, ids[2]) || byId(other, def.start[2]) : null;
    active = 0;
    projection = proj;
    filter = -1;
    clearSearch();
    reset();
    $('viewTitle').textContent = def.title;
    document
      .querySelectorAll('[data-view]')
      .forEach((el) => el.setAttribute('aria-pressed', el.dataset.view === mode));
    $('search').placeholder = isMethod ? 'Find an optimizer' : 'Find a problem';
    $('filter').innerHTML =
      '<option value="-1">' +
      (isMethod ? 'All optimizers' : 'All problems') +
      '</option>' +
      legend()
        .map((l, i) => '<option value="' + i + '">' + esc(l) + '</option>')
        .join('');
    render(true);
  }
  function fragment() {
    return (
      '#' +
      [mode, a.id, b?.id, row?.id].filter(Boolean).join('/') +
      (projection === 'umap' ? '?map=umap' : '')
    );
  }
  function save() {
    const hash = fragment();
    if (location.hash !== hash) history.replaceState(null, '', hash);
  }
  function placeDots(refs, list, map, w, h, pad, scale = 1, offset = [0, 0]) {
    const coords = (item) => orderOf(item, map);
    const xy = refs.map(coords);
    const xs = xy.map((p) => p[0]),
      ys = xy.map((p) => p[1]);
    const minX = Math.min(...xs),
      maxX = Math.max(...xs),
      minY = Math.min(...ys),
      maxY = Math.max(...ys);
    const unit = Math.min((w - 2 * pad) / (maxX - minX), (h - 2 * pad) / (maxY - minY)) * scale;
    return list.map((item) => {
      const [u, v] = coords(item);
      return [
        w / 2 + offset[0] + unit * (u - (minX + maxX) / 2),
        h / 2 + offset[1] - unit * (v - (minY + maxY) / 2)
      ];
    });
  }
  // PCA scores are centered. Each binary input column contributes
  // hits * (1 - hits / n) to total centered scatter, before family weighting.
  function varianceShown(list) {
    const projected = sum(list.map(({ xy: [x, y] }) => x * x + y * y));
    let total = 0;
    list[0].checks.forEach((row, i) => {
      const weight = list === methods ? 1 : methods[i].weight;
      row.forEach((_, j) => {
        const hits = sum(list.map((item) => item.checks[i][j]));
        total += weight * hits * (1 - hits / list.length);
      });
    });
    return ((100 * projected) / total).toFixed(1) + '%';
  }
  // Both scales cover the same fractions, with a different count at the dark end.
  const shades = [
    [39, 162, 137],
    [23, 101, 155],
    [27, 16, 69]
  ];
  const rgb = (channels) => 'rgb(' + channels.join(',') + ')';
  function hitColor(item) {
    const t = (item.hits / item.rows.length) * (shades.length - 1);
    const i = Math.min(Math.floor(t), shades.length - 2);
    return rgb(shades[i].map((c, j) => Math.round(c + (shades[i + 1][j] - c) * (t - i))));
  }
  // Labels use the open space around the fixed Edition 1 PCA coordinates.
  function overviewMap(svg, list, labels) {
    const figure = svg.parentElement;
    const optimizers = list === methods;
    const xy = placeDots(list, list, 'pca', 560, 362, 30);
    figure.querySelector('.scale i').style.background =
      'linear-gradient(to right, ' + shades.map(rgb).join(',') + ')';
    if (optimizers) {
      figure.querySelector('.map-key').innerHTML = familyTitles
        .map((label, k) => keyItem(label, k, 'currentColor'))
        .join('');
    }
    figure.querySelector('.variance').textContent =
      '2D PCA · ' + varianceShown(list) + ' of variance';

    const named = new Map(labels.map(([id, ...label]) => [id, label]));
    const dots = [],
      names = [];
    for (const item of list) {
      const [cx, cy] = xy[item.i];
      const k = optimizers ? item.family : 0;
      const fill = hitColor(item);
      const label = named.get(item.id);
      const marker = `<g class="marker" data-i="${item.i}" transform="translate(${cx} ${cy})"
        fill="${fill}">${symbol(k, label ? 7.5 : 6)}</g>`;
      if (!label) {
        dots.push(marker);
        continue;
      }
      const [name, x, y, anchor] = label;
      const end = anchor === 'start' ? x - 8 : anchor === 'end' ? x + 8 : x;
      const base = anchor === 'middle' ? y + (y < cy ? 15 : -15) : y;
      names.push(`<g data-label="${item.i}">
        <path d="M${cx} ${cy} L${end} ${base}" stroke="${fill}" stroke-width="1.3"/>
        ${marker}<text x="${x}" y="${y}" text-anchor="${anchor}">${esc(name)}</text></g>`);
    }
    svg.innerHTML = dots.join('') + names.join('');
    mapTooltips(svg, list, xy);
  }

  let dismissTip;
  function mapTooltips(svg, list, xy) {
    const figure = svg.parentElement;
    const popup = figure.querySelector('.map-tip');
    const { width, height } = svg.viewBox.baseVal;
    const ring = document.createElementNS(svg.namespaceURI, 'circle');
    ring.setAttribute('class', 'point-focus');
    ring.setAttribute('r', 11);
    let focused = null,
      lastClick = null;
    function hide() {
      popup.hidden = true;
      ring.remove();
      focused = null;
      lastClick = null;
      dismissTip = null;
      $('mapNote').textContent = '';
    }
    function show(item, keyboard = false) {
      if (item === focused && !keyboard) return;
      dismissTip?.();
      if (!item) return;
      dismissTip = hide;
      focused = item;
      const optimizer = list === methods;
      const title = optimizer ? item.name : data.problems[item.i].title;
      const detail = optimizer ? item.full : data.problems[item.i].n_default + ' variables';
      const count = item.hits + ' of ' + item.rows.length;
      const result = optimizer
        ? 'Target reached on ' + count + ' problems'
        : 'Target reached by ' + count + ' optimizers';
      popup.innerHTML = `<b>${esc(title)}</b>${esc(detail)}
        <span>${result}</span>All gradient components within 10⁻⁶ of zero by attempt 200.`;
      popup.hidden = false;
      if (keyboard) $('mapNote').textContent = popup.innerText;
      const [x, y] = xy[item.i];
      ring.setAttribute('cx', x);
      ring.setAttribute('cy', y);
      svg.append(ring);
      const box = svg.getBoundingClientRect();
      const bounds = figure.getBoundingClientRect();
      const u = box.left - bounds.left + (x * box.width) / width;
      const v = box.top + (y * box.height) / height;
      const left = Math.min(u - popup.offsetWidth / 2, bounds.width - popup.offsetWidth);
      popup.style.left = Math.max(0, left) + 'px';
      popup.style.top =
        v - bounds.top + (v > popup.offsetHeight + 20 ? -popup.offsetHeight - 15 : 15) + 'px';
    }
    function point(event, click = false) {
      const label = event.target.closest('[data-label]');
      if (label && !event.target.closest('.marker')) return show(list[label.dataset.label]);
      const box = svg.getBoundingClientRect();
      const x = event.clientX - box.left,
        y = event.clientY - box.top;
      const near = xy
        .map(([u, v], i) => ({
          item: list[i],
          d: Math.hypot(x - (u * box.width) / width, y - (v * box.height) / height)
        }))
        .sort((a, b) => a.d - b.d);
      const first = near[0];
      if (first.d > (event.pointerType === 'touch' ? 17 : 10)) return show(null);
      // Repeated taps can reach markers less than one pixel apart without moving them.
      const stack = near.filter(({ d }) => d <= first.d + 5).map(({ item }) => item);
      const next =
        click && lastClick === first.item ? (stack.indexOf(focused) + 1) % stack.length : 0;
      show(stack[next]);
      if (click) lastClick = first.item;
    }
    svg.onpointermove = (e) => {
      if (e.pointerType !== 'touch') point(e);
    };
    svg.onpointerleave = (e) => {
      if (e.pointerType !== 'touch' && focused) hide();
    };
    svg.onclick = (e) => point(e, true);
    svg.onfocus = () => {
      if (svg.matches(':focus-visible')) show(list[0], true);
    };
    svg.onblur = () => {
      if (focused) hide();
    };
    svg.onkeydown = (e) => {
      if (!e.key.startsWith('Arrow')) return;
      e.preventDefault();
      const step = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
      const i = focused ? focused.i + step : 0;
      show(list[(i + list.length) % list.length], true);
    };
  }

  function drawOverview() {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') dismissTip?.();
    });
    document.addEventListener('pointerdown', (e) => {
      if (!e.target.closest('.overview-map')) dismissTip?.();
    });
    window.addEventListener('resize', () => dismissTip?.());
    overviewMap($('methodMap'), methods, [
      ['l-bfgs-5', 'L-BFGS 5', 108, 91, 'end'],
      ['newton', 'Newton', 199, 221, 'start'],
      ['cg-hz-mt', 'Conjugate gradient', 314, 27, 'start'],
      ['sd', 'Steepest descent', 449, 79, 'middle'],
      ['bb1', 'Barzilai–Borwein', 427, 284, 'middle']
    ]);
    overviewMap($('problemMap'), problemRefs, [
      ['meyer', 'Meyer', 93, 33, 'start'],
      ['chebyquad', 'Chebyquad', 221, 67, 'start'],
      ['gauss', 'Gaussian', 456, 29, 'middle'],
      ['wood', 'Wood', 108, 269, 'end'],
      ['rosen', 'Rosenbrock', 259, 347, 'middle'],
      ['beale', 'Beale', 454, 274, 'start']
    ]);
  }
  function switchPage(overview) {
    dismissTip?.();
    document.body.classList.toggle('reading-maps', overview);
    $('opening').hidden = !overview;
    $('explore').hidden = $('reading').hidden = overview;
    $('skip').href = overview ? '#opening' : '#explore';
    $('skip').textContent = overview ? 'Skip to the maps' : 'Skip to the map';
    $('status').textContent = '';
  }
  // Older links to individual stories still open the corresponding runs in Explore.
  const cases = {
    jenn_samp: 'optimizers/l-bfgs-5-hz/l-bfgs-20-hz/jenn_samp',
    osborne_2: 'optimizers/l-bfgs-5-hz/l-bfgs-20-hz/osborne_2',
    recovery: 'recovery/newton',
    more: 'optimizers'
  };
  function readLink(event) {
    const [route, q] = location.hash.slice(1).split('?');
    const [page, chapter] = route.split('/');
    const savedCase = page === 'story' && Object.hasOwn(cases, chapter);
    const [view, ...ids] = (savedCase ? cases[chapter] : route).split('/');
    const section = ['explore', 'reading', 'evidence'].includes(view);
    const overview = !section && !Object.hasOwn(views, view);
    const fromMaps = !$('opening').hidden;
    switchPage(overview);
    if (overview) {
      if (!$('methodMap').hasChildNodes()) drawOverview();
      window.scrollTo(0, 0);
      if (view === 'how') jump('how');
      else if (event) $('home').focus({ preventScroll: true });
    } else {
      openView(
        section ? 'optimizers' : view,
        ids,
        new URLSearchParams(q).get('map') === 'umap' ? 'umap' : 'pca'
      );
      if (section) jump(view);
      else if (savedCase && ids.length) jump('evidence');
      else if (fromMaps) jump('explore');
    }
  }
  function navigate(view, ids = [], proj = projection) {
    const prev = location.hash;
    openView(view, ids, proj);
    if (prev !== location.hash) {
      const to = location.hash;
      history.replaceState(null, '', prev || '#optimizers');
      history.pushState(null, '', to);
    }
  }
  function choose(x, index = active) {
    if (!x) return;
    cursor = null;
    if (pair && selected(x) && x !== [a, b][index]) [a, b] = [b, a];
    else if (index === 0) a = x;
    else b = x;
    clearSearch();
    tip.hidden = true;
    if (filter !== -1 && category(x) !== filter) {
      filter = -1;
      $('filter').value = '-1';
    }
    const p = positions[x.i];
    const resized =
      mode === 'problems' && points.length !== 47 + [a, b].filter((v) => v.i >= 47).length;
    if (!p || resized) reset();
    else if (
      p[0] < 20 ||
      p[0] > chart.clientWidth - 20 ||
      p[1] < 20 ||
      p[1] > chart.clientHeight - 20
    ) {
      pan[0] += chart.clientWidth / 2 - p[0];
      pan[1] += chart.clientHeight / 2 - p[1];
    }
    render(resized);
    $('announcement').textContent = x.name + '. ' + x.full + '. ' + pointInfo(x);
  }
  function legend() {
    switch (mode) {
      case 'optimizers':
        return familyTitles;
      case 'problems':
        return ['75–106 hits', '35–74 hits', '0–34 hits', 'Planted examples'];
      case 'restart':
        return ['Gained a hit', 'Hit both times', 'Missed both times'];
      case 'momentum':
        return ['Midpoint only', 'Endpoint only', 'Midpoint + endpoint', 'All missed'];
      default:
        return ['MDS alone recovered', 'Both recovered', 'Neither recovered'];
    }
  }
  function category(x) {
    const i = x.i;
    switch (mode) {
      case 'optimizers':
        return x.family;
      case 'problems':
        return i >= 47 ? 3 : x.hits >= 75 ? 0 : x.hits >= 35 ? 1 : 2;
      case 'restart':
        return hit(data.restart[0][i]) ? 1 : hit(data.restart[1][i]) ? 0 : 2;
      case 'momentum': {
        const [h, m, n] = data.momentum.map((v) => hit(v[i]));
        return m ? (h || n ? 2 : 0) : h || n ? 1 : 3;
      }
      default:
        return recovered(data.recovery[1][i]) ? 1 : recovered(data.recovery[0][i]) ? 0 : 2;
    }
  }
  function color(k) {
    return (
      mode === 'optimizers'
        ? palette
        : mode === 'problems'
          ? [teal, blue, orange, purple]
          : mode === 'momentum'
            ? [teal, orange, blue, gray]
            : mode === 'restart'
              ? [teal, blue, gray]
              : [orange, teal, gray]
    )[k];
  }
  function pointInfo(x) {
    const n = x.hits + ' of ' + x.rows.length + ' hits';
    if (pair) return n;
    const values = data[mode].map((series) => series[x.i]);
    if (mode === 'recovery')
      return (
        legend()[category(x)] +
        ' · Distance error ' +
        values.map((r) => percentError(r[14])).join(' vs ')
      );
    const attempts = values.map((r) => r[2] ?? 'miss');
    return (
      legend()[category(x)] +
      ' · ' +
      (mode === 'restart' ? 'Before → after, ' : 'Heavy ball / midpoint / Nesterov, ') +
      attempts.join(mode === 'restart' ? ' → ' : ' / ')
    );
  }
  function symbol(k, size = 6) {
    const d = size;
    const p = (s) => s * d;
    if (k === 0) return '<circle r="' + d + '"/>';
    if (k === 1)
      return (
        '<rect x="' +
        p(-0.86) +
        '" y="' +
        p(-0.86) +
        '" width="' +
        p(1.72) +
        '" height="' +
        p(1.72) +
        '" rx="1.5"/>'
      );
    if (k === 2)
      return '<path d="M0 ' + p(-1.2) + ' L' + p(1.2) + ' 0 0 ' + p(1.2) + ' ' + p(-1.2) + ' 0Z"/>';
    if (k === 3)
      return (
        '<path d="M0 ' +
        p(-1.2) +
        ' L' +
        p(1.13) +
        ' ' +
        p(0.9) +
        ' ' +
        p(-1.13) +
        ' ' +
        p(0.9) +
        'Z"/>'
      );
    return '<path d="M-6 -2H-2V-6H2V-2H6V2H2V6H-2V2H-6Z"/>';
  }
  function keyItem(label, k, fill) {
    return `<span class="key"><svg aria-hidden="true" width="16" height="16"
      viewBox="-8 -8 16 16" fill="${fill}">${symbol(k, 5)}</svg>${label}</span>`;
  }
  function drawLegend() {
    $('legend').innerHTML = legend()
      .map((label, k) => {
        const n = points.filter((x) => category(x) === k).length;
        return n ? keyItem(label + ' · ' + n, k, color(k)) : '';
      })
      .join('');
  }
  function options(list, x) {
    return list
      .map(
        (v) =>
          '<option title="' +
          esc(v.full) +
          '" value="' +
          v.id +
          '"' +
          (v === x ? ' selected' : '') +
          '>' +
          esc(v.name) +
          '</option>'
      )
      .join('');
  }
  function picker(x, i) {
    const t = i === 0 ? 'A' : 'B';
    return (
      '<div class="choice">' +
      (pair
        ? '<button type="button" data-active="' +
          i +
          '" style="--tag:' +
          (i === 0 ? teal : orange) +
          '" aria-pressed="' +
          (active === i) +
          '" aria-label="Use map to change ' +
          t +
          '">' +
          t +
          '</button>'
        : '') +
      '<select title="' +
      esc(x.full) +
      '" aria-label="' +
      (isMethod ? 'Optimizer' : 'Problem') +
      (pair ? ' ' + t : '') +
      '" id="pick' +
      i +
      '">' +
      options(items, x) +
      '</select></div>'
    );
  }
  function itemButton(x, tag = 'pick', text = x.name) {
    return (
      '<button type="button" class="link" data-' +
      tag +
      '="' +
      x.id +
      '">' +
      esc(text) +
      '</button>'
    );
  }
  const orderOf = (x, map = projection) => (map === 'umap' ? x.xy.slice(2) : x.xy.slice(0, 2));
  function nearest(x, full) {
    const [u, v] = orderOf(x);
    const dist = (y) => {
      const [j, k] = orderOf(y);
      return full ? gap(x, y) : Math.hypot(j - u, k - v);
    };
    const list = anchors.filter((y) => y !== x);
    const min = Math.min(...list.map(dist));
    return list.filter((y) => dist(y) < min + 1e-10);
  }
  function pairedPanel() {
    const title = views[mode].title;
    $('blurb').innerHTML =
      '<h2 id="question">' +
      title +
      '</h2><p>' +
      (isMethod
        ? 'Each dot is one configuration. Neighbors tend to hit the same gradient targets on the same problems.'
        : 'Each dot is a problem. Neighbors tend to challenge the same optimizers.') +
      '</p>';
    $('pickers').innerHTML =
      picker(a, 0) +
      picker(b, 1) +
      '<p class="small">Select A or B, then pick a point on the map.</p>';
    const both = sum(a.rows.map((r, i) => hit(r) && hit(b.rows[i])));
    const n = a.rows.length,
      counts = [a.hits - both, both, b.hits - both, n - a.hits - b.hits + both];
    const names = ['A only', 'Both', 'B only', 'Neither'];
    const x = current();
    const near = (isFull) => {
      const list = nearest(x, isFull);
      return (
        '<div class="near"><span>' +
        (isFull ? 'Full profile' : 'On this map') +
        '</span><div>' +
        list.map((v) => itemButton(v, 'compare')).join(', ') +
        '</div></div>'
      );
    };
    $('insight').innerHTML =
      '<div class="compare"><b>Strict hits</b><strong style="--tag:' +
      teal +
      '">A &nbsp;' +
      a.hits +
      '/' +
      n +
      '</strong><strong style="--tag:' +
      orange +
      '">B &nbsp;' +
      b.hits +
      '/' +
      n +
      '</strong></div>' +
      '<p class="small">Gradient at most 10⁻⁶ by attempt 200</p><div class="strip" aria-hidden="true">' +
      counts
        .map(
          (c, i) =>
            '<span style="--tag:' +
            [teal, '#779d98', orange, '#d5dfdc'][i] +
            ';width:' +
            (c * 100) / n +
            '%"></span>'
        )
        .join('') +
      '</div>' +
      '<div class="pairkey">' +
      counts.map((c, i) => '<span>' + names[i] + ' <b>' + c + '</b></span>').join('') +
      '</div>' +
      '<p style="margin-top:12px"><b>' +
      pct(gap(a, b)) +
      '</b> of all ' +
      (isMethod ? '423' : '954 weighted') +
      ' checks differ.</p>' +
      '<div class="eyebrow" style="margin-top:16px">' +
      (isMethod ? 'Closest to ' : 'Closest original problem to ') +
      (active ? 'B' : 'A') +
      '</div>' +
      near(true) +
      near(false) +
      '<p class="small" style="margin-top:8px">' +
      (points.length > anchors.length
        ? 'The 47 originals exclude metric MDS and planted t‑SNE. '
        : '') +
      'Choose a neighbor to compare it with ' +
      (active ? 'B' : 'A') +
      '.</p>' +
      '<a class="next" href="#evidence">Inspect the runs ↓</a>';
  }
  const stories = {
    restart: {
      intro:
        'Heavy ball hit the gradient target on <b>3 of 47</b> problems. Changing how the first search after a restart begins raised that to <b>18</b>. The circles show the 15 gains.',
      text: 'When the objective rose, the solver rolled back. Its quadratic step estimate then used two identical objective values. The next search began at machine epsilon, about 2.22 × 10⁻¹⁶. The fix reuses the first-step rule after a rollback.',
      note: 'Momentum 0.9 · Moré–Thuente search · Objective restart, wait 1',
      links: ['freud_roth', 'beale', 'rosen'],
      next: 'momentum',
      action: 'What does the midpoint add?'
    },
    momentum: {
      intro:
        'Heavy ball and Nesterov together hit the gradient target on <b>22 of 47</b> problems. A fixed blend brings that to <b>25</b>. Select a green circle to inspect one of the three gains.',
      text: 'Unified momentum has heavy ball at λ = 0 and Nesterov at λ = 1. The midpoint (λ = ½) hits 24 problems on its own. It still misses Box Three-Dimensional, which heavy ball reaches.',
      note: 'Momentum 0.9 · Hager–Zhang search · Objective restart, wait 1',
      links: ['brown_al', 'penalty_1', 'sinquad', 'box_3d'],
      next: 'recovery',
      action: 'Does a hit mean recovery?'
    },
    recovery: {
      intro:
        'Give two losses the same 36 points and the same start. Metric MDS and planted t-SNE differ on just <b>4.42%</b> of weighted gradient checks. Yet MDS recovers the target in <b>99</b> runs and t-SNE in <b>64</b>.',
      text: 'Each dot is an optimizer. In orange, only MDS recovered the distances. We count recovery when the relative error in the vector of pair distances is at most 1% at the last point.',
      note: '106 configurations · RMS 1 · Seed 606',
      links: ['newton', 'bfgs-unscaled-schmidt'],
      next: 'optimizers',
      action: 'Explore all optimizers'
    }
  };
  function guidedPanel() {
    const guide = stories[mode];
    const num = ['restart', 'momentum', 'recovery'].indexOf(mode) + 1;
    $('blurb').innerHTML =
      '<div class="eyebrow">Discovery 0' +
      num +
      ' / 03</div><h2 id="question">' +
      views[mode].title +
      '</h2><p>' +
      guide.intro +
      '</p><p>' +
      guide.text +
      '</p>';
    $('pickers').innerHTML =
      '<div class="chips">' +
      guide.links
        .map((id) => {
          const x = byId(items, id);
          return (
            '<button type="button" data-pick="' +
            id +
            '" aria-pressed="' +
            (a === x) +
            '">' +
            esc(x.name) +
            '</button>'
          );
        })
        .join('') +
      '</div>' +
      picker(a, 0);
    $('insight').innerHTML =
      '<b>' +
      esc(a.name) +
      '</b> · ' +
      legend()[category(a)] +
      '<p class="small">' +
      guide.note +
      '</p>' +
      '<a href="#evidence" class="next">' +
      (mode === 'recovery' ? 'See the layouts' : 'Inspect this problem') +
      ' ↓</a>' +
      (mode === 'recovery'
        ? '<p><button type="button" class="link" data-plant>Compare the two losses on the problem map</button></p>'
        : '');
  }
  function fmt(n) {
    if (n === 0) return '0';
    if (n === null) return '—';
    return (
      Math.abs(n) < 0.001 || Math.abs(n) >= 1e5 ? n.toExponential(2) : String(+n.toPrecision(5))
    )
      .replaceAll('-', '−')
      .replace('e+', 'e');
  }
  function percentError(n) {
    return fmt(100 * n) + '%';
  }
  function table(names, rr) {
    const hess = rr.some((r) => r[6] || r[7]);
    const plant = rr.some((r) => r.length > 14);
    function line(title, fn, major = false) {
      return (
        '<tr' +
        (major ? ' class="major"' : '') +
        '><th scope="row">' +
        title +
        '</th>' +
        rr
          .map(
            (r) =>
              '<td' +
              (major && (title === 'Returned attempt' ? r[12] <= 1e-6 : hit(r))
                ? ' class="hit"'
                : '') +
              '>' +
              fn(r) +
              '</td>'
          )
          .join('') +
        '</tr>'
      );
    }
    return (
      '<table aria-label="Run details"><thead><tr><th scope="col">Measure</th>' +
      names.map((k) => '<th scope="col">' + esc(k) + '</th>').join('') +
      '</tr></thead><tbody>' +
      line('First hit · 10⁻²', (r) => r[0] ?? 'Miss') +
      line('First hit · 10⁻⁴', (r) => r[1] ?? 'Miss') +
      line('First hit · 10⁻⁶', (r) => r[2] ?? 'Miss', true) +
      line('Stopped at', (r) => r[3]) +
      line('Reason', (r) => ['', 'Gradient', 'Limit', 'Search failed'][r[13]]) +
      line('Function calls', (r) => r[4]) +
      line('Gradient calls', (r) => r[5]) +
      line('Function + gradient', (r) => r[4] + r[5]) +
      (hess ? line('Hessians', (r) => r[6]) + line('Hessian–vector products', (r) => r[7]) : '') +
      line('Last objective', (r) => fmt(r[9])) +
      line('Last gradient', (r) => fmt(r[10])) +
      (plant
        ? line('Last distance error', (r) => (r.length > 14 ? percentError(r[14]) : 'n/a'))
        : '') +
      line('Returned attempt', (r) => r[8], true) +
      line('Returned objective', (r) => fmt(r[11])) +
      line('Returned gradient', (r) => fmt(r[12])) +
      (plant
        ? line('Returned distance error', (r) => (r.length > 14 ? percentError(r[15]) : 'n/a'))
        : '') +
      '</tbody></table><p class="small" style="margin-top:10px">First hits are attempt numbers. Gradients are maximum absolute components. Work counts cover the entire run. Displayed values are rounded.</p>'
    );
  }
  function geometry(method) {
    const shape = data.points[method.i];
    const newton = method.id === 'newton';
    const results = data.recovery.map((series) => percentError(series[method.i][14]));
    const label =
      esc(method.name) +
      ' distance error. Metric MDS ' +
      results[0] +
      ', planted t-SNE ' +
      results[1] +
      '.' +
      (newton ? ' In t-SNE point 13 crosses from the bottom to the top of the left branch.' : '');
    const panel = (name, off, offset) => {
      let lines = '',
        marks = '',
        em = '';
      for (const [i, v] of shape.entries()) {
        const x = v[0] / 10,
          y = v[1] / 10;
        const u = v[off] / 10,
          t = v[off + 1] / 10;
        const hot = newton && i === 12,
          col = hot ? orange : teal;
        const segment =
          '<line x1="' +
          x +
          '" y1="' +
          y +
          '" x2="' +
          u +
          '" y2="' +
          t +
          '" stroke="' +
          (hot ? orange : '#849693') +
          '" stroke-width="' +
          (hot ? 1.8 : 1) +
          '" stroke-dasharray="' +
          (hot ? '3 2' : 'none') +
          '"/>';
        const dots =
          '<circle cx="' +
          x +
          '" cy="' +
          y +
          '" r="3.4" stroke="' +
          (hot ? orange : ink) +
          '" fill="white" stroke-width="1.2"/><circle cx="' +
          u +
          '" cy="' +
          t +
          '" r="2.45" fill="' +
          col +
          '"/>';
        if (hot)
          em =
            segment +
            dots +
            '<text x="' +
            (u + 6) +
            '" y="' +
            (off === 2 ? t + 12 : t - 4) +
            '" font-size="11" font-weight="bold" fill="' +
            orange +
            '">13</text>';
        else {
          lines += segment;
          marks += dots;
        }
      }
      return (
        '<g transform="translate(' +
        offset +
        ' 8)"><text x="84" y="9" text-anchor="middle" font-weight="600" font-size="12" fill="' +
        ink +
        '">' +
        name +
        '</text>' +
        lines +
        marks +
        em +
        '</g>'
      );
    };
    return (
      '<figure><svg role="img" aria-label="' +
      label +
      '" viewBox="0 0 346 178">' +
      panel('Metric MDS', 2, 0) +
      panel('Planted t-SNE', 4, 178) +
      '</svg><figcaption>Final layouts for ' +
      esc(method.name) +
      '. Rings mark the target. Dots show the fit. Each pair shares a scale and allows rotation and reflection.</figcaption></figure>'
    );
  }
  function pairedEvidence() {
    const diff = other.filter((x) => hit(a.rows[x.i]) !== hit(b.rows[x.i]));
    const gaps = other
      .map((x) => ({ x, n: sum(a.checks[x.i].map((v, j) => v !== b.checks[x.i][j])) }))
      .filter((t) => t.n)
      .sort((u, v) => v.n - u.n);
    const leader = gaps.length
      ? '<div class="gaps"><h4>Where do they differ most?</h4><p class="small">Disagreements out of nine checks per ' +
        (isMethod ? 'problem' : 'configuration') +
        '.</p>' +
        gaps
          .slice(0, 4)
          .map(
            ({ x, n }) =>
              '<button type="button" data-row="' +
              x.id +
              '" aria-pressed="' +
              (x === row) +
              '"><span>' +
              esc(x.name) +
              '</span><span class="meter" aria-hidden="true">' +
              Array.from(
                { length: 9 },
                (_, i) => '<i class="' + (i < n ? 'yes' : '') + '"></i>'
              ).join('') +
              '</span>' +
              n +
              '/9</button>'
          )
          .join('') +
        '</div>'
      : '';
    const pick = $('rowPick');
    pick.innerHTML =
      '<div class="rowSelect"><label for="cross">' +
      (isMethod ? 'Problem' : 'Optimizer') +
      '</label><button type="button" data-step="-1" aria-label="Previous run pair">‹</button><select id="cross">' +
      options(other, row) +
      '</select><button type="button" data-step="1" aria-label="Next run pair">›</button></div>';
    const name = (x) =>
      '<p><span class="token" style="--tag:' +
      (x === a ? teal : orange) +
      '">' +
      (x === a ? 'A' : 'B') +
      '</span> <b>' +
      esc(x.name) +
      '</b><br>' +
      esc(x.full) +
      '</p>';
    const example = !isMethod && (a.i >= 47 || b.i >= 47);
    return [
      '<h3>' +
        esc(row.name) +
        '</h3><p class="small">' +
        esc(row.full) +
        '</p>' +
        name(a) +
        name(b) +
        (example
          ? '<p class="small">The two planted problems are projections onto the fixed 47. Distance error is relative to a known layout. Objectives on different problems have different scales.</p>'
          : !isMethod
            ? '<p class="small">Objective values have different scales across problems.</p>'
            : '') +
        leader +
        (diff.length
          ? '<details><summary>Strict hits differ in ' +
            diff.length +
            ' ' +
            (diff.length === 1 ? 'pair' : 'pairs') +
            '</summary><div class="chips">' +
            diff
              .map(
                (x) =>
                  '<button type="button" data-row="' +
                  x.id +
                  '" aria-pressed="' +
                  (x === row) +
                  '">' +
                  (hit(a.rows[x.i]) ? 'A' : 'B') +
                  ' · ' +
                  esc(x.name) +
                  '</button>'
              )
              .join('') +
            '</div></details>'
          : '<p>Both agree on every strict hit.</p>') +
        (example
          ? '<p><button type="button" data-view="recovery" class="link">Inspect these layouts in Recovery</button></p>'
          : ''),
      table(['A', 'B'], [a.rows[row.i], b.rows[row.i]])
    ];
  }
  function guidedEvidence() {
    $('rowPick').innerHTML = '';
    const r = data[mode].map((series) => series[a.i]);
    let title, body, columns;
    if (mode === 'restart') {
      columns = ['Before', 'After'];
      title = 'The first search after rollback';
      body =
        '<p>On ' +
        itemButton(problems[1]) +
        ', attempt 2 returned to the end of attempt 1. Up to that point the runs were identical. On attempt 3 the initial step went from 2.22 × 10⁻¹⁶ to 0.000631. The search used <b>40 evaluations before the fix and 2 after</b>.</p>' +
        '<p>The earlier run stopped at 18 after a failed search. The corrected run kept going to 145 and returned a hit. It spent more overall, 866 evaluations against 239.</p>' +
        '<p class="small">Across all 47 problems, failed searches at termination fell from 27 to 5. Runs without restart and runs with Hager–Zhang search matched their controls.</p>';
    } else if (mode === 'momentum') {
      columns = ['Heavy ball', 'Midpoint', 'Nesterov'];
      title = 'Three additions, one trade-off';
      const grid = data.coverage[a.i];
      body =
        '<p>At these settings, the midpoint was the only one to hit ' +
        itemButton(problems[22]) +
        ', ' +
        itemButton(problems[26]) +
        ' and ' +
        itemButton(problems[45]) +
        '. On SINQUAD the gradient-ranked return was attempt 123. Ranking by objective returned 122 and missed the target, even though both runs visited 123 and spent 724 evaluations.</p>' +
        '<p class="small">The computed objective rose by about 5 × 10⁻¹² on step 123. At higher precision it fell by 7.41 × 10⁻¹³.</p>' +
        '<details><summary>What if we tune the endpoints?</summary><p>Allow each weight 42 combinations of schedule, search and restart per problem. In hindsight the endpoints cover 32 problems together. Adding the three interior weights raises that to 33. Only ' +
        itemButton(problems[2]) +
        ' is new.</p><p>On <b>' +
        esc(a.name) +
        '</b> ' +
        (grid.some(Boolean)
          ? 'at least one setting works for ' + columns.filter((_, i) => grid[i]).join(', ')
          : 'none of these three choices reaches the target') +
        '. This comparison ignores the cost of finding a winning setting.</p></details>';
    } else {
      columns = ['Metric MDS', 'Planted t-SNE'];
      title = a.id === 'newton' ? 'What happened to point 13?' : 'How close are the final layouts?';
      body =
        geometry(a) +
        '<p class="lead">Distance error &nbsp;·&nbsp; ' +
        percentError(r[0][14]) +
        ' vs ' +
        percentError(r[1][14]) +
        '</p><p>Both gradients passed for ' +
        itemButton(methods[3]) +
        '. Pairs involving point 13 account for <b>73.8%</b> of the squared distance error in t-SNE.</p>' +
        '<p>Of 95 t-SNE hits, 32 missed the geometry. ' +
        itemButton(byId(methods, 'bfgs-unscaled-schmidt')) +
        ' recovered it despite missing the gradient target.</p>' +
        '<p class="small">MDS fits squared distances. Here t-SNE fits probabilities generated from the same target. The recovery checks disagree on 39.26% of configurations after balancing the families.</p>';
    }
    const guide = stories[mode];
    return [
      '<h3>' +
        title +
        '</h3>' +
        body +
        '<p><button type="button" class="link" data-view="' +
        guide.next +
        '">' +
        guide.action +
        ' →</button></p>',
      '<h3>' +
        esc(a.name) +
        '</h3><p class="small" style="margin-bottom:10px">' +
        esc(a.full) +
        '</p>' +
        table(columns, r)
    ];
  }
  function showRuns() {
    $('evTitle').textContent = pair ? 'Compare runs' : 'Follow the evidence';
    const parts = pair ? pairedEvidence() : guidedEvidence();
    $('evidenceBody').innerHTML =
      '<div class="ledger"><div>' + parts[0] + '</div><div>' + parts[1] + '</div></div>';
  }
  function render(reframe = false) {
    const oldH = $('stage').clientHeight;
    points = items.filter((x) => isMethod || x.i < 47 || selected(x) || filter === 3);
    if (pair) pairedPanel();
    else guidedPanel();
    showRuns();
    drawLegend();
    for (const el of document.querySelectorAll('[data-map]'))
      el.setAttribute('aria-pressed', el.dataset.map === projection);
    chart.setAttribute(
      'aria-label',
      (isMethod ? 'Optimizer' : 'Problem') +
        ' map, ' +
        projection.toUpperCase() +
        '. ' +
        points.length +
        ' points. Selected ' +
        a.name +
        (b ? ' and ' + b.name : '')
    );
    if (reframe || oldH !== $('stage').clientHeight || !positions.length) layout();
    else draw();
    save();
  }
  function reset() {
    cancelAnimationFrame(animation);
    zoom = 1;
    pan = [0, 0];
    cursor = null;
    positions = [];
    tip.hidden = true;
  }
  function layout(animate = false) {
    cancelAnimationFrame(animation);
    const w = chart.clientWidth,
      h = chart.clientHeight;
    if (!w || !h) return;
    const pad = w < 420 ? 24 : 38;
    const target = placeDots(anchors, items, projection, w, h, pad, zoom, pan);
    if (
      animate &&
      positions.length === target.length &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      const from = positions,
        start = performance.now();
      function frame(now) {
        const t = Math.max(0, Math.min((now - start) / 540, 1)),
          f = t * t * (3 - 2 * t);
        positions = target.map((p, i) => p.map((v, j) => from[i][j] + f * (v - from[i][j])));
        draw();
        if (t < 1) animation = requestAnimationFrame(frame);
      }
      animation = requestAnimationFrame(frame);
    } else {
      positions = target;
      draw();
    }
  }
  const measure = document.createElement('canvas').getContext('2d');
  function draw() {
    const w = chart.clientWidth,
      h = chart.clientHeight;
    if (!w || !h || !positions.length) return;
    const shown = points.filter((x) => filter === -1 || category(x) === filter);
    const tiny = w < 420;
    const live = (x) => shown.includes(x) || selected(x);
    const visible = (x) => {
      const [u, v] = positions[x.i];
      return u >= 0 && v >= 0 && u <= w && v <= h;
    };
    const nPinned = points.filter((x) => selected(x) && !shown.includes(x)).length;
    $('count').textContent =
      (filter === -1 && points.length > 47 && !isMethod
        ? '47 original + ' + (points.length - 47) + ' projected'
        : (filter === -1 ? points.length : shown.length + ' of ' + points.length) +
          (isMethod ? ' optimizers' : ' problems')) + (nPinned ? ' + ' + nPinned + ' pinned' : '');
    let line = '',
      dots = '',
      names = '';
    const blocks = [[w - 122, h - 50, w, h]];
    const main = points.filter(live);
    const ordered = main.slice().sort((x, y) => Number(selected(x)) - Number(selected(y)));
    if (pair) {
      const [x, y] = positions[a.i],
        [u, v] = positions[b.i];
      line =
        '<line x1="' +
        x +
        '" y1="' +
        y +
        '" x2="' +
        u +
        '" y2="' +
        v +
        '" stroke="#667a78" stroke-width="1.4" stroke-dasharray="4 4"/>';
    }
    for (const x of ordered) {
      if (!visible(x)) continue;
      const [u, v] = positions[x.i],
        k = category(x);
      const chosen = selected(x);
      const r = chosen ? 7 : tiny ? 4.7 : 5.9;
      const col = pair ? (x === a ? teal : orange) : ink;
      blocks.push([u - r - 1, v - r - 1, u + r + 1, v + r + 1]);
      dots +=
        '<g transform="translate(' +
        u +
        ' ' +
        v +
        ')">' +
        (chosen ? '<circle r="11" stroke="' + col + '" stroke-width="2.3" fill="white"/>' : '') +
        (cursor === x
          ? '<circle r="14" stroke="' +
            blue +
            '" stroke-width="2" stroke-dasharray="3 2" fill="none"/>'
          : '') +
        '<g fill="' +
        color(k) +
        '" stroke="white" stroke-width="1" opacity="' +
        (chosen ? 1 : 0.92) +
        '">' +
        symbol(k, r) +
        '</g></g>';
    }
    // Labels never move the dots. Give the selected points first choice of space.
    const priorities = isMethod
      ? [3, 0, 1, 6, 21, 4, 7, 15, 35, 60, 2]
      : [0, 13, 45, 26, 22, 25, 11, 2, 19, 8, 7, 40];
    const focus = pair ? [a, b] : [a, ...stories[mode].links.map((id) => byId(items, id))];
    let left = (tiny ? 5 : 9) + Math.floor(Math.log2(zoom) * 2);
    for (const x of new Set([...focus, ...priorities.map((i) => items[i]), ...main])) {
      if (!left || !live(x) || !visible(x)) continue;
      const chosen = selected(x),
        [u, v] = positions[x.i];
      const label = (chosen && pair ? (x === a ? 'A · ' : 'B · ') : '') + x.name;
      measure.font =
        (chosen ? '720 ' : '550 ') +
        (tiny ? (chosen ? 12 : 11) : chosen ? 14 : 12.5) +
        'px system-ui';
      const width = measure.measureText(label).width + 6;
      const gapPx = chosen ? 16 : 9;
      const places = [
        [gapPx, -1],
        [-gapPx - width, -1],
        [-width / 2, -gapPx - 7],
        [-width / 2, gapPx + 7],
        [gapPx, -19],
        [-gapPx - width, 19],
        [gapPx, 19],
        [-gapPx - width, -19]
      ];
      if (chosen)
        for (const d of [35, 54, 74])
          for (const dy of [-d, d])
            places.push([gapPx, dy], [-gapPx - width, dy], [-width / 2, dy]);
      for (const [dx, dy] of places) {
        const l = u + dx,
          r = l + width,
          t = v + dy - 9,
          bt = v + dy + 9;
        if (
          l < 3 ||
          r > w - 3 ||
          t < 3 ||
          bt > h - 3 ||
          blocks.some(([x0, y0, x1, y1]) => l < x1 && r > x0 && t < y1 && bt > y0)
        )
          continue;
        blocks.push([l - 3, t - 2, r + 3, bt + 2]);
        if (Math.abs(dy) > 16)
          line +=
            '<line x1="' +
            u +
            '" y1="' +
            v +
            '" x2="' +
            Math.max(l + 4, Math.min(r - 4, u)) +
            '" y2="' +
            (v + dy) +
            '" stroke="#748884"/>';
        names +=
          '<text class="' +
          (chosen ? 'chosen' : '') +
          '" x="' +
          (l + 3) +
          '" y="' +
          (v + dy + 4) +
          '" ' +
          (chosen && pair ? 'style="fill:' + (x === a ? teal : orange) + '"' : '') +
          '>' +
          esc(label) +
          '</text>';
        left--;
        break;
      }
    }
    chart.innerHTML = line + dots + names;
  }
  function local(e) {
    const rect = chart.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top];
  }
  function closest(p) {
    let best = null,
      dist = 16;
    for (const x of points) {
      if (filter !== -1 && category(x) !== filter && !selected(x)) continue;
      const q = positions[x.i];
      const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (d < dist) {
        best = x;
        dist = d;
      }
    }
    return best;
  }
  function showTip(x, p) {
    if (!x) {
      tip.hidden = true;
      return;
    }
    tip.innerHTML =
      '<b>' + esc(x.name) + '</b>' + esc(x.full) + '<span>' + esc(pointInfo(x)) + '</span>';
    tip.hidden = false;
    const w = chart.clientWidth,
      h = chart.clientHeight;
    const left = Math.max(4, Math.min(p[0] - tip.offsetWidth / 2, w - tip.offsetWidth - 4));
    const top = p[1] > tip.offsetHeight + 18 ? p[1] - tip.offsetHeight - 15 : p[1] + 17;
    tip.style.left = left + 'px';
    tip.style.top = Math.max(4, Math.min(top, h - tip.offsetHeight - 4)) + 'px';
  }
  function zoomAt(factor, p = [chart.clientWidth / 2, chart.clientHeight / 2]) {
    const next = Math.max(1, Math.min(24, zoom * factor));
    pan = pan.map((d, j) => {
      const off = p[j] - (j ? chart.clientHeight : chart.clientWidth) / 2;
      return next === 1 ? 0 : off - ((off - d) * next) / zoom;
    });
    zoom = next;
    tip.hidden = true;
    layout();
  }
  chart.addEventListener(
    'wheel',
    (e) => {
      if (!e.deltaY || e.metaKey) return;
      e.preventDefault();
      const factor = e.deltaMode === 1 ? 15 : e.deltaMode === 2 ? chart.clientHeight : 1;
      zoomAt(
        Math.exp(
          Math.max(-0.65, Math.min(0.65, -e.deltaY * factor * (e.ctrlKey ? 0.012 : 0.0023)))
        ),
        local(e)
      );
    },
    { passive: false }
  );
  $('plus').onclick = () => zoomAt(1.6);
  $('minus').onclick = () => zoomAt(1 / 1.6);
  $('reset').onclick = () => {
    reset();
    layout();
  };
  chart.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    chart.setPointerCapture(e.pointerId);
    drag = { start: local(e), pan, moved: false };
    cursor = null;
    tip.hidden = true;
  };
  chart.onpointermove = (e) => {
    const p = local(e);
    if (!e.isPrimary) return;
    if (!drag) {
      const x = closest(p);
      chart.style.cursor = x ? 'pointer' : 'grab';
      if (e.pointerType !== 'touch') showTip(x, p);
      return;
    }
    const [u, v] = p.map((t, j) => t - drag.start[j]);
    if (Math.hypot(u, v) > 4) drag.moved = true;
    if (drag.moved) {
      pan = [u + drag.pan[0], v + drag.pan[1]];
      chart.style.cursor = 'grabbing';
      layout();
    }
  };
  chart.onpointerup = (e) => {
    if (!drag || !e.isPrimary) return;
    const p = local(e),
      moved = drag.moved;
    drag = null;
    chart.style.cursor = 'grab';
    if (!moved) {
      const x = closest(p);
      if (x) choose(x);
      if (e.pointerType === 'touch') showTip(x, p);
    }
  };
  chart.onpointercancel = () => {
    drag = null;
  };
  chart.onpointerleave = (e) => {
    if (e.pointerType !== 'touch') tip.hidden = true;
  };
  chart.onblur = () => {
    tip.hidden = true;
    if (cursor) {
      cursor = null;
      draw();
    }
  };
  chart.onkeydown = (e) => {
    const list = points.filter((x) => filter === -1 || category(x) === filter);
    const key = e.key;
    if (key.startsWith('Arrow') && list.length) {
      const d = key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1;
      const i = list.indexOf(cursor || current());
      cursor = list[(i < 0 ? 0 : i + d + list.length) % list.length];
      const p = positions[cursor.i];
      if (
        p[0] < 10 ||
        p[1] < 10 ||
        p[0] > chart.clientWidth - 10 ||
        p[1] > chart.clientHeight - 10
      ) {
        pan[0] += chart.clientWidth / 2 - p[0];
        pan[1] += chart.clientHeight / 2 - p[1];
        layout();
      } else draw();
      showTip(cursor, positions[cursor.i]);
      $('announcement').textContent = tip.innerText;
    } else if (key === 'Enter' || key === ' ') {
      if (cursor) choose(cursor);
    } else if (key === '+' || key === '=') zoomAt(1.5);
    else if (key === '-') zoomAt(1 / 1.5);
    else if (key === '0') $('reset').click();
    else if (key === 'Escape') {
      tip.hidden = true;
      cursor = null;
      draw();
    } else return;
    e.preventDefault();
  };
  const search = $('search'),
    results = $('results');
  function clearSearch() {
    search.value = '';
    results.hidden = true;
  }
  function showMatches() {
    const q = norm(search.value);
    if (!q) {
      results.hidden = true;
      return;
    }
    const matches = items.filter((x) => q.split(' ').every((part) => x.search.includes(part)));
    matches.sort((x, y) => Number(norm(y.name) === q) - Number(norm(x.name) === q));
    results.innerHTML =
      matches
        .map(
          (x) =>
            '<button type="button" data-pick="' +
            x.id +
            '"><b>' +
            esc(x.name) +
            '</b>' +
            esc(x.full) +
            '</button>'
        )
        .join('') || '<p>No matches</p>';
    results.hidden = false;
    results.scrollTop = 0;
  }
  search.oninput = search.onfocus = showMatches;
  search.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      const first = results.querySelector('button');
      if (!results.hidden && first) {
        e.preventDefault();
        if (e.key === 'Enter') first.click();
        else first.focus();
      }
    }
  };
  results.onkeydown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next =
        e.key === 'ArrowDown'
          ? e.target.nextElementSibling
          : e.target.previousElementSibling || search;
      next?.focus();
    }
  };
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      tip.hidden = true;
      if (!results.hidden) {
        clearSearch();
        search.focus();
      }
    }
  });
  document.addEventListener('focusin', (e) => {
    if (!e.target.closest('.find')) results.hidden = true;
  });
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.find')) results.hidden = true;
    if (e.target !== chart) tip.hidden = true;
  });
  $('filter').onchange = (e) => {
    filter = Number(e.target.value);
    clearSearch();
    reset();
    render(true);
  };
  function changeRow(x) {
    row = x;
    showRuns();
    save();
    $('announcement').textContent = 'Comparing runs for ' + row.full;
  }
  document.addEventListener('change', (e) => {
    const id = e.target.id;
    if (id === 'pick0' || id === 'pick1') {
      choose(byId(items, e.target.value), Number(id.at(-1)));
      $(id).focus({ preventScroll: true });
    }
    if (id === 'cross') {
      changeRow(byId(other, e.target.value));
      $('cross').focus({ preventScroll: true });
    }
  });
  function jump(id) {
    const section = $(id);
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
    section.scrollIntoView({ block: 'start' });
  }
  document.addEventListener('click', (e) => {
    const el = e.target.closest('button,a');
    if (!el) return;
    const d = el.dataset;
    if (
      el.hash &&
      ['#opening', '#how', '#reading', '#evidence', '#explore'].includes(el.hash) &&
      el.id !== 'home'
    ) {
      e.preventDefault();
      jump(el.hash.slice(1));
      return;
    }
    if (d.view) {
      const bottom = !el.closest('#views');
      navigate(d.view, d.view === 'recovery' && mode === 'problems' ? [row.id] : []);
      if (bottom) jump('explore');
    } else if (d.map) {
      if (d.map === projection) return;
      projection = d.map;
      zoom = 1;
      pan = [0, 0];
      cursor = null;
      layout(true);
      render();
    } else if (d.active) {
      active = Number(d.active);
      pairedPanel();
      draw();
      document.querySelector('[data-active="' + active + '"]').focus({ preventScroll: true });
    } else if (d.pick || d.compare) {
      const find = el.closest('#results'),
        fromEvidence = el.closest('#evidence');
      choose(byId(items, d.pick || d.compare), d.compare ? 1 - active : active);
      if (find) search.focus({ preventScroll: true });
      else if (fromEvidence) jump('evidence');
      else
        (document.querySelector('#pickers [data-pick="' + a.id + '"]') || $('pick' + active)).focus(
          { preventScroll: true }
        );
    } else if (d.row) {
      const gapButton = el.closest('.gaps');
      changeRow(byId(other, d.row));
      if (gapButton)
        document.querySelector('.gaps [aria-pressed=true]').focus({ preventScroll: true });
      else $('cross').focus({ preventScroll: true });
    } else if (d.step) {
      changeRow(other[(row.i + Number(d.step) + other.length) % other.length]);
      document.querySelector('[data-step="' + d.step + '"]').focus({ preventScroll: true });
    } else if ('plant' in d) {
      navigate('problems', ['mds', 'tsne', a.id]);
      jump('explore');
    }
  });
  const localFile = location.protocol === 'file:';
  if (localFile) $('home').href = 'https://jlmelville.github.io/#more-experiments';
  let statusTimer;
  $('copy').onclick = async () => {
    const path = (localFile ? '/optimizer-atlas/' : location.origin + location.pathname) + fragment();
    clearTimeout(statusTimer);
    try {
      await navigator.clipboard.writeText(path);
      $('status').textContent = localFile ? 'Copied the site-relative path.' : 'Link copied.';
      statusTimer = setTimeout(() => {
        $('status').textContent = '';
      }, 2800);
    } catch {
      $('status').textContent = 'Copy this link · ' + path;
    }
  };
  readLink();
  window.addEventListener('hashchange', readLink);
  new ResizeObserver(() => {
    if (mode) layout();
  }).observe(chart);
})();
