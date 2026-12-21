(() => {
  const palettes = document.querySelector('.palette-actions');
  const controls = palettes.querySelectorAll('button[data-ink]');
  const illustrations = document.querySelectorAll('img[data-olive]');
  for (const image of illustrations) image.dataset.blue = image.getAttribute('src');

  function setPalette(ink) {
    document.documentElement.dataset.ink = ink;
    for (const button of controls) button.setAttribute('aria-pressed', button.dataset.ink === ink);
    for (const image of illustrations) {
      const file = image.dataset[ink];
      if (image.getAttribute('src') !== file) image.src = file;
    }
  }

  const preference = 'research-palette';
  try {
    if (localStorage.getItem(preference) === 'olive') setPalette('olive');
  } catch {
    // The default palette also works when storage is disabled.
  }
  for (const button of controls) {
    button.addEventListener('click', () => {
      setPalette(button.dataset.ink);
      try {
        localStorage.setItem(preference, button.dataset.ink);
      } catch {
        // Keep the new palette for the current page.
      }
    });
  }
  palettes.hidden = false;

  const steps = document.querySelectorAll('.rail .step');
  if (!steps.length) return;
  const strip = document.getElementById('studies');
  const items = Array.from(strip.children);
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  function move(direction) {
    const end = strip.scrollWidth - strip.clientWidth;
    const distance = items[1].offsetLeft - items[0].offsetLeft;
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
    items[index].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
})();
