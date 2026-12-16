(() => {
  const root = document.getElementById('willow');
  const launch = root.querySelector('.launcher');
  const welcome = root.querySelector('.welcome');
  const dismiss = root.querySelector('.dismiss');
  const panel = root.querySelector('dialog');
  if (!panel.showModal) return;

  // Search only the catalog embedded in this page. Keep queries in memory until reset or close.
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

  const answers = panel.querySelector('.answers');
  const contact = panel.querySelector('.contact');
  const support = panel.querySelector('.support');
  const form = panel.querySelector('#willow-contact');
  const fields = form.elements;
  const review = support.querySelector('.review');
  const receipt = support.querySelector('.receipt');
  const send = review.querySelector('.send');
  const edit = review.querySelector('.edit');
  const issue = review.querySelector('.issue');
  let question = '';
  let draft;
  let sending = false;

  function view(current) {
    answers.hidden = current !== answers;
    support.hidden = !answers.hidden;
    for (const pane of [form, review, receipt]) pane.hidden = pane !== current;
    panel.scrollTop = 0;
    if (panel.open) current.querySelector('h3[tabindex], input')?.focus({ preventScroll: true });
  }

  function clearSupport() {
    form.reset();
    fields.message.setCustomValidity('');
    draft = null;
    review.querySelectorAll('.preview > *').forEach(el => { el.textContent = ''; });
    issue.hidden = true;
  }

  contact.addEventListener('click', () => {
    fields.message.value = question;
    view(form);
  });
  form.querySelector('.back').addEventListener('click', () => {
    clearSupport();
    view(answers);
    contact.focus();
  });
  fields.message.addEventListener('input', () => fields.message.setCustomValidity(''));
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!panel.open || form.hidden || sending) return;
    const message = fields.message.value.trim();
    if (message.length < 5) {
      fields.message.setCustomValidity('Please enter at least five characters.');
      fields.message.reportValidity();
      return;
    }
    draft = { name: fields.namedItem('name').value.trim(), email: fields.email.value.trim(),
      message, website: fields.website.value };
    review.querySelector('.preview strong').textContent = draft.name;
    review.querySelector('.preview span').textContent = draft.email;
    review.querySelector('.preview p').textContent = draft.message;
    issue.hidden = true;
    view(review);
  });
  edit.addEventListener('click', () => view(form));
  receipt.querySelector('.done').addEventListener('click', () => {
    view(answers);
    show('Popular questions', popular);
  });

  send.addEventListener('click', async () => {
    if (sending || !panel.open || review.hidden || !draft) return;
    const approved = draft;
    sending = contact.disabled = send.disabled = edit.disabled = true;
    send.textContent = 'Sending…';
    issue.hidden = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch('https://api.alongtheway.cc/willow/website', {
        method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
        headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
        body: JSON.stringify({ ...approved, confirmed: true }),
      });
      if (response.status === 202 && (await response.json()).saved === true) {
        if (draft !== approved) return;
        clearSupport();
        question = '';
        view(receipt);
        return;
      }
      if (draft !== approved) return;
      issue.textContent = response.status === 429 ? 'You’ve reached the message limit. Please try again tomorrow.'
        : response.status === 422 ? 'Please edit your message and check your name and email.'
        : 'Support is temporarily unavailable. Please try again later.';
      issue.hidden = false;
    } catch {
      if (draft !== approved) return;
      issue.textContent = 'I couldn’t confirm delivery. Check your connection and retry the same message.';
      issue.hidden = false;
    } finally {
      clearTimeout(timeout);
      sending = contact.disabled = send.disabled = edit.disabled = false;
      send.textContent = 'Send to support';
    }
  });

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
    reset.hidden = contact.hidden = list === popular;
    if (contact.hidden) question = '';
    contact.classList.toggle('primary', ['unknown', 'support', 'payment'].includes(topic?.id));
    if (panel.open && list !== popular) result.focus({ preventScroll: true });
    panel.scrollTop = 0;
  }

  function read(topic) {
    show(topic.section, [], topic);
  }

  function submit() {
    if (!input.value.trim()) return;
    question = input.value.trim();
    const { confident, results } = search(question);
    if (confident) read(results[0]);
    else if (results.length) show('Which topic did you mean?', results);
    else read({
      id: 'unknown', section: 'Along the Way help', title: 'I couldn’t find a match.',
      answer: 'Would you like to send your question to our support team? You can edit it before sending.',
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
  panel.addEventListener('close', () => {
    clearSupport();
    view(answers);
    show('Popular questions', popular);
  });
  window.addEventListener('pagehide', () => {
    if (panel.open) panel.close();
    clearSupport();
    question = input.value = '';
  });
  show('Popular questions', popular);

  // One preference across the public pages. Never persist questions or personal details.
  const key = 'atw.willow.welcomed';
  function remember(value) {
    try { localStorage.setItem(key, value); } catch { /* Still works on this page. */ }
  }

  function setMinimized(minimized) {
    root.classList.toggle('minimized', minimized);
    dismiss.hidden = minimized;
  }

  function collapse() {
    welcome.hidden = true;
    launch.removeAttribute('aria-describedby');
  }

  launch.setAttribute('aria-haspopup', 'dialog');
  launch.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    collapse();
    if (root.classList.contains('minimized')) {
      setMinimized(false);
      remember('1');
    }
    panel.showModal();
  });
  dismiss.addEventListener('click', () => {
    collapse();
    setMinimized(true);
    remember('minimized');
    launch.focus({ preventScroll: true });
  });
  panel.querySelector('.intro button').addEventListener('click', () => panel.close());
  panel.addEventListener('click', event => {
    if (event.target === panel || event.target.closest('a')) panel.close();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.open) collapse();
  });

  function restore(firstVisit) {
    let saved;
    try { saved = localStorage.getItem(key); }
    catch { saved = '1'; }
    setMinimized(saved === 'minimized');
    if (saved || !firstVisit) return;
    remember('1');
    welcome.hidden = false;
  }
  restore(true);
  window.addEventListener('pageshow', event => {
    if (event.persisted) restore(false);
  });
  if (welcome.hidden) return;
  launch.setAttribute('aria-describedby', welcome.id);
  // The mobile greeting starts in the page flow. Collapse only once it scrolls
  // away, keeping the reading position when the shorter launcher becomes fixed.
  function onScroll() {
    if (welcome.hidden || getComputedStyle(root).position === 'fixed' || root.getBoundingClientRect().bottom <= 0) {
      window.removeEventListener('scroll', onScroll);
      collapse();
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('pagehide', collapse, { once: true });
})();
