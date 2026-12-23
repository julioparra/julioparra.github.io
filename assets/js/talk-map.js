(() => {
  const panel = document.querySelector('.talk-map');
  const tools = panel.querySelector('.map-tools');
  const frame = tools.querySelector('.map-frame');
  const world = frame.querySelector('.map-world');
  const markers = frame.querySelector('.map-points');
  const tip = frame.querySelector('.map-tip');
  const total = tools.querySelector('.map-total');
  const period = tools.querySelector('.map-period');
  const reset = tools.querySelector('.map-reset');
  const results = panel.querySelector('.map-results');
  const talks = Array.from(results.querySelectorAll('.talk'), row => ({
    row,
    city: row.dataset.city,
    date: row.dataset.date,
    host: row.querySelector('.map-host strong').textContent,
    online: !!row.querySelector('.talk-online'),
    // The map spans 180°W to 180°E and 90°N to 60°S.
    x: (Number(row.dataset.lon) + 180) / 360,
    y: (90 - Number(row.dataset.lat)) / 150
  }));
  if (!talks.length) return;

  const years = new Set(talks.map(t => t.date.slice(0, 4)));
  for (const year of Array.from(years).sort().reverse()) period.add(new Option(year, year));

  const count = n => n === 1 ? '1 talk' : n + ' talks';
  const cities = items => [...new Set(items.map(t => t.city))].sort();
  const matches = t => {
    if (period.value === 'upcoming') return t.date >= panel.dataset.today;
    if (period.value === 'past') return t.date < panel.dataset.today;
    return t.date.startsWith(period.value);
  };
  let selection = null;
  let items = [];

  // Merge the closest overlapping pair first. Recompute in pixels as the map changes size.
  function groupDots(items, project, diameter) {
    const groups = new Map();
    for (const t of items) {
      if (!groups.has(t.city)) groups.set(t.city, []);
      groups.get(t.city).push(t);
    }
    function dot(events) {
      const points = events.map(project);
      const mean = axis => points.reduce((sum, p) => sum + p[axis], 0) / points.length;
      const size = events.length > 1 ? diameter + 1 : diameter;
      return { x: mean('x'), y: mean('y'), size, events };
    }
    const dots = Array.from(groups.values(), dot);
    while (dots.length > 1) {
      let nearest = Infinity, pair;
      for (let i = 0; i < dots.length; i++) {
        const a = dots[i];
        for (let j = i + 1; j < dots.length; j++) {
          const b = dots[j];
          const distance = Math.hypot(a.x - b.x, a.y - b.y);
          if (distance < nearest && distance < diameter) {
            nearest = distance;
            pair = [i, j];
          }
        }
      }
      if (!pair) break;
      const [i, j] = pair;
      dots[i] = dot(dots[i].events.concat(dots[j].events));
      dots.splice(j, 1);
    }
    return dots.sort((a, b) => a.x - b.x);
  }

  // A location can host repeat visits or several institutions.
  function venues(events) {
    const groups = new Map();
    for (const { host, city, online } of events) {
      const key = host + ' · ' + city;
      if (!groups.has(key)) groups.set(key, { host, city, visits: 0, online: 0 });
      const venue = groups.get(key);
      venue.visits++;
      if (online) venue.online++;
    }
    return [...groups.values()].sort((a, b) => a.city.localeCompare(b.city) || a.host.localeCompare(b.host));
  }

  let active;
  function showTip(dot) {
    if (active === dot) return;
    if (active) active.button.classList.remove('active');
    active = dot;
    tip.hidden = !dot;
    if (!dot) return;
    dot.button.classList.add('active');
    tip.replaceChildren();
    tip.classList.toggle('wide', dot.venues.length > 6);
    for (const venue of dot.venues) {
      const entry = document.createElement('div');
      const heading = document.createElement('strong');
      heading.textContent = venue.host;
      const lines = [venue.city];
      if (venue.visits > 1) lines.push(count(venue.visits));
      if (venue.online) lines.push(venue.online === venue.visits ? 'Online' : venue.online + ' online');
      entry.append(heading, lines.join(' · '));
      tip.append(entry);
    }
    // Keep dense previews inside the map. Selecting a dot always lists every host.
    const { clientWidth: width, clientHeight: height } = frame;
    if (tip.offsetHeight > height - 8) {
      const more = document.createElement('span');
      tip.append(more);
      let hidden = 0;
      while (tip.offsetHeight > height - 8 && more.previousElementSibling) {
        more.previousElementSibling.remove();
        more.textContent = '+ ' + (++hidden) + ' more';
      }
    }
    const gap = dot.size / 2 + 7;
    const above = dot.y - gap - tip.offsetHeight;
    const below = dot.y + gap;
    let left = dot.x - tip.offsetWidth / 2;
    let top = above >= 4 ? above : below;
    if (top + tip.offsetHeight > height - 4) {
      left = dot.x < width / 2 ? dot.x + gap : dot.x - gap - tip.offsetWidth;
      top = dot.y - tip.offsetHeight / 2;
    }
    tip.style.top = Math.max(4, Math.min(top, height - tip.offsetHeight - 4)) + 'px';
    tip.style.left = Math.max(4, Math.min(left, width - tip.offsetWidth - 4)) + 'px';
  }

  function updateList(group) {
    selection = group;
    items = selection || talks.filter(matches);
    const countries = new Set(items.map(t => t.row.dataset.country));
    for (const shape of world.querySelectorAll('path')) {
      shape.classList.toggle('visited', countries.has(shape.dataset.country));
    }
    const names = cities(items);
    total.textContent = names.length === 1 ? names[0] + ' · ' + count(items.length)
      : count(items.length) + ' in ' + names.length + ' cities';
    results.hidden = !selection;
    if (selection) {
      for (const t of talks) t.row.hidden = !items.includes(t);
    }
  }

  // Normalized world coordinates, shared by the SVG and its HTML buttons.
  const plus = tools.querySelector('.map-in');
  const minus = tools.querySelector('.map-out');
  const maxZoom = 64;
  let zoom = 1, dx = 0, dy = 0;
  let dots = [];
  let pending = 0;

  function setView(scale, x, y) {
    zoom = scale;
    dx = Math.min(0, Math.max(1 - zoom, x));
    dy = Math.min(0, Math.max(1 - zoom, y));
    reset.hidden = !selection && zoom === 1;
    plus.disabled = zoom >= maxZoom;
    minus.disabled = zoom <= 1;
    frame.classList.toggle('zoomed', zoom > 1);
    if (!pending) pending = requestAnimationFrame(draw);
  }

  function focusGroup(group) {
    const xs = group.map(t => t.x), ys = group.map(t => t.y);
    const left = Math.min(...xs), right = Math.max(...xs);
    const top = Math.min(...ys), bottom = Math.max(...ys);
    const fit = cities(group).length === 1 ? 5 : Math.min(20, .74 / (right - left), .67 / (bottom - top));
    const scale = Math.max(zoom, fit);
    setView(scale, .5 - scale * (left + right) / 2, .5 - scale * (top + bottom) / 2);
  }

  // Keep the map point under the cursor or the midpoint of a pinch stationary.
  const center = { x: .5, y: .5 };
  function navigate(factor, to = center, from = to) {
    const scale = Math.max(1, Math.min(maxZoom, zoom * factor));
    if (selection) updateList(null);
    setView(scale, to.x + (dx - from.x) * scale / zoom, to.y + (dy - from.y) * scale / zoom);
  }

  // Start button zoom near the talks, then keep the user's chosen centre.
  function zoomIn() {
    if (zoom > 1 || !items.length) return navigate(2);
    const median = axis => items.map(t => t[axis]).sort((a, b) => a - b)[Math.floor(items.length / 2)];
    navigate(2, center, { x: median('x'), y: median('y') });
  }

  function position(event) {
    const rect = frame.getBoundingClientRect();
    return { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height };
  }

  // Hit areas are larger than the dots. Prefer the nearest centre when they overlap.
  function nearest(event) {
    const rect = frame.getBoundingClientRect();
    let best, limit = 14;
    for (const dot of dots) {
      const d = Math.hypot(event.clientX - rect.left - dot.x, event.clientY - rect.top - dot.y);
      if (d < limit) {
        limit = d;
        best = dot;
      }
    }
    return best;
  }

  function draw() {
    pending = 0;
    const { clientWidth: width, clientHeight: height } = frame;
    world.setAttribute('viewBox', [-dx * 18000 / zoom, -dy * 7500 / zoom, 18000 / zoom, 7500 / zoom].join(' '));
    const project = t => ({ x: (dx + t.x * zoom) * width, y: (dy + t.y * zoom) * height });
    const diameter = Math.max(5.5, Math.min(9, width / 100));
    dots = groupDots(items, project, diameter).filter(p => p.x >= 0 && p.x <= width && p.y >= 0 && p.y <= height);
    showTip(null);
    markers.replaceChildren();
    for (const dot of dots) {
      dot.venues = venues(dot.events);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'map-dot';
      button.style.left = dot.x + 'px';
      button.style.top = dot.y + 'px';
      button.style.setProperty('--size', dot.size + 'px');
      const label = dot.venues.map(v => v.host + ', ' + v.city).join('. ');
      button.setAttribute('aria-label', label + '. ' + count(dot.events.length));
      button.setAttribute('aria-controls', 'map-results');
      dot.button = button;
      if (selection && dots.length === 1) button.classList.add('selected');
      button.onfocus = () => showTip(dot);
      button.onblur = () => showTip(null);
      button.onclick = event => {
        if (selection && dots.length === 1) {
          results.focus();
          results.scrollIntoView({ block: 'start' });
          return;
        }
        const target = event.detail ? nearest(event) || dot : dot;
        updateList(items.filter(t => target.events.includes(t)));
        focusGroup(selection);
        if (results.getBoundingClientRect().top + 115 > innerHeight) {
          tools.scrollIntoView({ block: 'start' });
        }
        if (event.detail === 0) reset.focus({ preventScroll: true });
      };
      markers.append(button);
    }
  }

  function showWorld() {
    updateList(null);
    setView(1, 0, 0);
  }
  period.onchange = showWorld;
  reset.onclick = showWorld;
  plus.onclick = zoomIn;
  minus.onclick = () => navigate(.5);
  frame.ondblclick = e => {
    if (!e.target.closest('button')) navigate(2, position(e));
  };
  // Allow normal page scrolling, including when a trackpad passes over the map.
  frame.addEventListener('wheel', e => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    navigate(Math.exp(-e.deltaY * .006), position(e));
  }, { passive: false });

  const pointers = new Map();
  function gesture() {
    const [a, b = a] = pointers.values();
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      distance: Math.hypot((b.x - a.x) * frame.clientWidth, (b.y - a.y) * frame.clientHeight)
    };
  }
  frame.onpointerdown = e => {
    if (e.button !== 0 || pointers.size === 2) return;
    pointers.set(e.pointerId, position(e));
  };
  frame.onpointermove = e => {
    if (!pointers.has(e.pointerId)) {
      if (e.pointerType === 'mouse') showTip(nearest(e));
      return;
    }
    const before = gesture();
    const next = position(e);
    // Keep ordinary taps on the original button until a drag starts.
    if (pointers.size === 1 && !frame.classList.contains('panning')) {
      const distance = Math.hypot((next.x - before.x) * frame.clientWidth, (next.y - before.y) * frame.clientHeight);
      if (zoom === 1 || distance < 4) return;
    }
    for (const id of pointers.keys()) frame.setPointerCapture(id);
    frame.classList.add('panning');
    pointers.set(e.pointerId, next);
    const after = gesture();
    navigate(before.distance ? after.distance / before.distance : 1, after, before);
  };
  function endPointer(e) {
    pointers.delete(e.pointerId);
    if (!pointers.size) frame.classList.remove('panning');
  }
  frame.onpointerup = frame.onpointercancel = endPointer;
  frame.onpointerleave = e => {
    showTip(null);
    endPointer(e);
  };

  panel.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (!tip.hidden) showTip(null);
      else if (selection || zoom > 1) showWorld();
      return;
    }
    if (!frame.contains(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
    const moves = { ArrowRight: [-.2, 0], ArrowLeft: [.2, 0], ArrowDown: [0, -.2], ArrowUp: [0, .2] };
    if (e.key === '+' || e.key === '=') zoomIn();
    else if (e.key === '-') navigate(.5);
    else if (e.key === 'Home') showWorld();
    else if (zoom > 1 && Object.hasOwn(moves, e.key)) {
      const [x, y] = moves[e.key];
      navigate(1, { x: .5 + x, y: .5 + y }, center);
    } else return;
    e.preventDefault();
    frame.focus({ preventScroll: true });
  });
  tools.hidden = false;
  showWorld();
  new ResizeObserver(() => setView(zoom, dx, dy)).observe(frame);
})();
