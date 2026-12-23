(() => {
  const steps = document.querySelectorAll('.rail .step');
  if (!steps.length) return;
  const strip = document.getElementById('studies');
  const items = Array.from(strip.children);
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const twoRows = () => items[3].offsetTop !== items[0].offsetTop;
  function move(direction) {
    const end = strip.scrollWidth - strip.clientWidth;
    // The two-row layout snaps to groups of six.
    const distance = twoRows() ? strip.clientWidth : items[1].offsetLeft - items[0].offsetLeft;
    let left = strip.scrollLeft + direction * distance;
    if (direction > 0 && strip.scrollLeft >= end - 1) left = 0;
    if (direction < 0 && strip.scrollLeft <= 1) left = end;
    strip.scrollTo({ left, behavior: reduceMotion.matches ? 'instant' : 'smooth' });
  }
  for (const button of steps) {
    button.hidden = false;
    button.addEventListener('click', () => move(button.classList.contains('next') ? 1 : -1));
  }
  strip.parentElement.classList.add('has-controls');
  strip.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (strip.scrollWidth <= strip.clientWidth || !items.includes(event.target)) return;
    event.preventDefault();
    const direction = event.key === 'ArrowRight' ? 1 : -1;
    const index = (items.indexOf(event.target) + direction + items.length) % items.length;
    items[index].focus({ preventScroll: true });
    items[index].scrollIntoView({ block: 'nearest', inline: twoRows() ? 'center' : 'nearest' });
  });
})();

for (const button of document.querySelectorAll('.list-arrow')) {
  const list = document.getElementById(button.getAttribute('aria-controls'));
  const rows = list.querySelector('.list-rows');
  const visible = Number(list.dataset.visible);
  if (rows.children.length <= visible) continue;

  list.classList.add('scrollable');
  list.tabIndex = 0;
  button.hidden = false;
  const moreLabel = button.getAttribute('aria-label');
  const atEnd = () => list.scrollTop >= list.scrollHeight - list.clientHeight - 1;
  function updateArrow() {
    const end = atEnd();
    button.classList.toggle('return-to-start', end);
    button.setAttribute('aria-label', end ? button.dataset.startLabel : moreLabel);
  }

  // Grid rows share a height, including after titles wrap or math is typeset.
  const rowHeight = () => rows.firstElementChild.getBoundingClientRect().height;
  function fit() {
    list.style.height = rowHeight() * visible + 'px';
    updateArrow();
  }
  fit();
  // WebKit can snap to a later row if all rows fit during the initial measurement.
  list.classList.add('snap-rows');
  new ResizeObserver(fit).observe(rows);
  list.addEventListener('scroll', updateArrow);
  button.addEventListener('click', () => {
    list.scrollTo({ top: atEnd() ? 0 : list.scrollTop + rowHeight() });
  });
}
