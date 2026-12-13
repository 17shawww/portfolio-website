// Link to the visible summary so each section also works without JavaScript.
(() => {
  function reveal(hash) {
    if (hash !== '#v4-hold' && hash !== '#v4-outcome') return;
    const summary = document.getElementById(hash.slice(1));
    summary.parentElement.open = true;
    summary.focus({preventScroll: true});
  }

  window.addEventListener('hashchange', () => reveal(location.hash));
  document.querySelector('.v4-trace').addEventListener('click', event => {
    const link = event.target.closest('a');
    if (link && link.hash === location.hash && !event.defaultPrevented &&
        !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      reveal(link.hash);
    }
  });
  reveal(location.hash);
})();

// This local simulation never sends a message or uses a microphone.
(() => {
  const desk = document.querySelector('.rosa-live');
  const steps = new Map([...desk.querySelectorAll('[data-step]')].map(el => [el.dataset.step, el]));
  const original = desk.querySelector('.rosa-meta');
  const changed = desk.querySelector('#other-target');
  const context = desk.querySelector('#send-context');
  const record = desk.querySelector('.rosa-record');
  let active = steps.get('draft');

  function render() {
    steps.forEach(step => { step.hidden = step !== active; });
    const mismatch = active === steps.get('mismatch');
    const submitted = active === steps.get('pending') || active === steps.get('done');
    original.hidden = mismatch || submitted;
    changed.hidden = !mismatch;
    context.hidden = !submitted;
    record.hidden = original.hidden;
  }

  desk.addEventListener('click', event => {
    const button = event.target.closest('button[data-next]');
    // Ignore a queued click on a previous version or recipient.
    if (!button || !active.contains(button)) return;
    const next = steps.get(button.dataset.next);
    if (!next) return;
    active = next;
    render();
    active.querySelector('h3').focus();
  });
  render();
  desk.querySelectorAll('.rosa-actions').forEach(row => { row.hidden = false; });
  document.querySelector('.rosa-static').hidden = true;
  desk.hidden = false;
})();

// Leave the original link intact when modal dialogs are unavailable.
(() => {
  const dialog = document.getElementById('v4-player');
  if (!dialog || typeof dialog.showModal !== 'function') return;

  const link = document.getElementById('v4-open');
  const launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.id = link.id;
  launcher.textContent = link.firstChild.textContent.trim();
  launcher.setAttribute('aria-haspopup', 'dialog');
  launcher.setAttribute('aria-controls', dialog.id);
  const viewport = dialog.querySelector('.v4-viewport');
  const loading = viewport.querySelector('[role=status]');
  const close = dialog.querySelector('button');
  const steps = dialog.querySelector('a[href="#guide"]');

  launcher.addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.title = document.getElementById('v4-player-title').textContent;
    frame.referrerPolicy = 'no-referrer';
    // The typed command uses a submit handler in the original workstation.
    frame.sandbox = 'allow-scripts allow-forms';
    frame.allow = "camera 'none'; microphone 'none'; geolocation 'none'";
    loading.hidden = false;
    frame.addEventListener('load', () => {
      if (frame.isConnected) loading.hidden = true;
    }, {once: true});
    frame.src = 'https://chakra-workstation-v4-demo.vercel.app/';
    dialog.showModal();
    viewport.append(frame);
  });

  close.addEventListener('click', () => dialog.close());
  steps.addEventListener('click', () => dialog.close('steps'));
  dialog.addEventListener('close', () => {
    viewport.querySelector('iframe')?.remove();
    if (dialog.returnValue !== 'steps') launcher.focus({preventScroll: true});
    dialog.returnValue = '';
  });
  link.replaceWith(launcher);
})();
