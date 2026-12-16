(() => {
  const root = document.getElementById('willow');
  const launch = root.querySelector('.launcher');
  const welcome = root.querySelector('.welcome');
  const dismiss = root.querySelector('.dismiss');
  const panel = root.querySelector('dialog');
  if (!panel.showModal) return;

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
  panel.querySelector('button').addEventListener('click', () => panel.close());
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
