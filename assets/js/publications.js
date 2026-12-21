(() => {
  const tools = document.querySelector('.publications .tools');
  const query = document.getElementById('query');
  const year = document.getElementById('year');
  const area = document.getElementById('area');
  const results = document.getElementById('results');

  // Accept both accented and unaccented names, and pasted arXiv identifiers.
  function normalize(value) {
    return value.toLowerCase().normalize('NFD')
      .replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  }

  const papers = Array.from(document.querySelectorAll('.paper-entry'), entry => {
    const { year, topic, arxiv } = entry.dataset;
    const title = entry.querySelector('h2').textContent;
    const authors = entry.querySelector('.by').textContent;
    const panels = Array.from(entry.querySelectorAll('.when a'));
    const areas = new Set([topic, ...panels.map(a => a.textContent)]);
    const words = normalize([title, authors, 'arXiv', arxiv, ...areas, ...panels.map(a => a.title)].join(' '));
    return { entry, year, areas, words };
  });

  // Populate the menus from the visible archive so new papers appear automatically.
  const years = new Set(papers.map(paper => paper.year).filter(Boolean));
  const topics = new Set(papers.flatMap(paper => [...paper.areas]));
  for (const value of years) year.add(new Option(value, value));
  for (const value of [...topics].sort()) area.add(new Option(value, value));

  // The Research page links directly to the matching subset of publications.
  const initialArea = new URLSearchParams(location.search).get('area');
  if (topics.has(initialArea)) area.value = initialArea;

  function filter() {
    const terms = normalize(query.value).split(' ');
    let count = 0;
    for (const paper of papers) {
      const match = (!year.value || year.value === paper.year)
        && (!area.value || paper.areas.has(area.value))
        && terms.every(term => paper.words.includes(term));
      paper.entry.hidden = !match;
      if (match) count++;
    }
    results.textContent = count
      ? count + (count === 1 ? ' paper' : ' papers')
      : 'No results. Try a different topic or clear the filters.';
  }

  function changeArea() {
    const url = new URL(location.href);
    if (area.value) url.searchParams.set('area', area.value);
    else url.searchParams.delete('area');
    history.replaceState(null, '', url);
    filter();
  }

  query.addEventListener('input', filter);
  year.addEventListener('change', filter);
  area.addEventListener('change', changeArea);
  document.getElementById('clear').addEventListener('click', () => {
    query.value = year.value = area.value = '';
    changeArea();
    query.focus();
  });
  tools.hidden = false;
  filter();
})();
