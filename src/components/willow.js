(() => {
  const root = document.getElementById('willow');
  const launch = root.querySelector('.launcher');
  const welcome = root.querySelector('.welcome');
  const dismiss = root.querySelector('.dismiss');
  const panel = root.querySelector('dialog');
  if (!panel.showModal) return;

  // Search only the catalog embedded in this page. Never put visitor input in the DOM or URL.
  const topics = JSON.parse(panel.querySelector('#willow-topics').content.textContent);
  const search = indexTopics(topics);
  const input = panel.querySelector('input');
  const ask = panel.querySelector('.ask');
  const reset = panel.querySelector('.reset');
  const result = panel.querySelector('.result');
  const section = result.querySelector('.section');
  const heading = result.querySelector('h3');
  const answer = result.querySelector('.answer');
  const choices = result.querySelectorAll('.choices button');
  const popular = ['trial', 'price', 'features'].map(id => topics.find(topic => topic.id === id));

  function show(label, list, topic) {
    input.value = '';
    ask.disabled = true;
    section.textContent = label;
    heading.hidden = answer.hidden = !topic;
    heading.textContent = topic?.title ?? '';
    answer.textContent = topic?.answer ?? '';
    result.querySelectorAll('[data-topic]').forEach(link => {
      link.hidden = !topic || !link.dataset.topic.split(' ').includes(topic.id);
    });
    choices.forEach((button, i) => {
      button.hidden = !list[i];
      button.textContent = list[i]?.title ?? '';
      button.onclick = list[i] ? () => read(list[i]) : null;
    });
    reset.hidden = list === popular;
    if (panel.open && list !== popular) result.focus({ preventScroll: true });
    panel.scrollTop = 0;
  }

  function read(topic) {
    show(topic.section, [], topic);
  }

  function submit() {
    if (!input.value.trim()) return;
    const { confident, results } = search(input.value);
    if (confident) read(results[0]);
    else if (results.length) show('Which topic did you mean?', results);
    else read({
      id: 'unknown', section: 'Along the Way help', title: 'I couldn’t find a match.',
      answer: 'Try a few words like “add a child” or “log hours”. For a question about your account, our support team can help.',
    });
  }

  input.addEventListener('input', () => { ask.disabled = !input.value.trim(); });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      submit();
    }
  });
  ask.addEventListener('click', submit);
  reset.addEventListener('click', () => {
    show('Popular questions', popular);
    input.focus();
  });
  panel.addEventListener('close', () => show('Popular questions', popular));
  show('Popular questions', popular);

  function collapse() {
    welcome.hidden = dismiss.hidden = true;
    launch.removeAttribute('aria-describedby');
  }

  launch.setAttribute('aria-haspopup', 'dialog');
  launch.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    collapse();
    panel.showModal();
  });
  dismiss.addEventListener('click', () => {
    collapse();
    launch.focus({ preventScroll: true });
  });
  panel.querySelector('.intro button').addEventListener('click', () => panel.close());
  panel.addEventListener('click', event => {
    if (event.target === panel || event.target.closest('a')) panel.close();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.open) collapse();
  });

  // A single local flag across the public pages. No identifier or visitor history.
  const key = 'atw.willow.welcomed';
  try {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, '1');
  } catch {
    // With storage blocked keep the portrait, without a repeating greeting.
    return;
  }
  welcome.hidden = dismiss.hidden = false;
  launch.setAttribute('aria-describedby', welcome.id);
  window.addEventListener('scroll', () => {
    if (getComputedStyle(root).position === 'fixed') collapse();
  }, { once: true, passive: true });
  window.addEventListener('pagehide', collapse, { once: true });
})();
