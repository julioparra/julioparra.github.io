(() => {
  const topic = document.getElementById('recording-topic');
  const results = document.getElementById('recording-count');
  const recordings = Array.from(document.querySelectorAll('.talk[data-panels]'));

  function filter() {
    const id = topic.value;
    const matches = !id ? recordings : recordings.filter(talk => talk.dataset.panels.split(' ').includes(id));
    // Keep background material separate from talks on the topic itself.
    const related = id && !matches.length;
    const visible = related
      ? recordings.filter(talk => talk.dataset.related.split(' ').includes(id))
      : matches;
    const selected = new Set(visible);
    for (const talk of recordings) talk.hidden = !selected.has(talk);
    const count = visible.length;
    results.textContent = count
      ? count + (related ? ' related' : '') + (count === 1 ? ' recording' : ' recordings')
      : 'No recordings on this topic yet.';
  }

  function loadTopic() {
    topic.value = new URLSearchParams(location.search).get('topic') || '';
    if (topic.selectedIndex === -1) topic.value = '';
    filter();
  }

  topic.addEventListener('change', () => {
    const url = new URL(location.href);
    if (topic.value) url.searchParams.set('topic', topic.value);
    else url.searchParams.delete('topic');
    history.replaceState(null, '', url);
    filter();
  });
  loadTopic();
  topic.parentElement.hidden = false;
  window.addEventListener('pageshow', loadTopic);
})();
