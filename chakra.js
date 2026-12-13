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

  // Language changes replace the URL in place, so the browser won't follow the fragment.
  document.addEventListener('click', event => {
    if (!event.target.closest('[data-language]') || !event.defaultPrevented || !location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    if (!target?.matches('main section[id], #v4-hold, #v4-compare, #v4-outcome')) return;
    document.querySelector('.menu-toggle[aria-expanded="true"]')?.click();
    const disclosure = target.closest('details');
    if (disclosure) disclosure.open = true;
    target.focus({preventScroll: true});
    target.scrollIntoView({behavior: 'instant', block: 'start'});
  });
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

// Enhance the poster only when the inline player can run.
(() => {
  const scene = document.getElementById('v4-player');
  const viewport = scene.querySelector('.v4-viewport');
  const tools = scene.querySelector('.v4-tools');
  const close = scene.querySelector('#v4-close');
  const loading = viewport.querySelector('[role=status]');
  const link = scene.querySelector('#v4-open');
  const launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.id = link.id;
  launcher.append(link.querySelector('span'));
  launcher.querySelector('i').remove();
  link.replaceWith(launcher);
  let returnY;

  launcher.addEventListener('click', () => {
    const start = viewport.getBoundingClientRect();
    returnY = window.scrollY;
    launcher.hidden = true;
    tools.hidden = loading.hidden = false;
    scene.classList.add('is-open');
    // Align to the actual viewport, without the site's chapter scroll padding.
    window.scrollTo({top: window.scrollY + scene.getBoundingClientRect().top, behavior: 'instant'});
    close.focus({preventScroll: true});

    if (viewport.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const end = viewport.getBoundingClientRect();
      // Animate bounds so the poster keeps its aspect ratio on tall phones.
      const from = {
        transform: `translate(${start.left - end.left}px,${start.top - end.top}px)`,
        width: `${start.width}px`, height: `${start.height}px`
      };
      viewport.animate([from, {transform: 'none', width: `${end.width}px`, height: `${end.height}px`}],
        {duration: 360, easing: 'cubic-bezier(.22,.72,.23,1)'});
    }

    const frame = document.createElement('iframe');
    frame.title = document.getElementById('v4-player-title').textContent;
    frame.referrerPolicy = 'no-referrer';
    // The typed command uses a submit handler in the original workstation.
    frame.sandbox = 'allow-scripts allow-forms';
    frame.allow = "camera 'none'; microphone 'none'; geolocation 'none'";
    frame.addEventListener('load', () => {
      if (!frame.isConnected) return;
      loading.hidden = true;
      frame.classList.add('ready');
    }, {once: true});
    frame.src = 'https://chakra-workstation-v4-demo.vercel.app/';
    viewport.append(frame);
  });

  function collapse(restore) {
    viewport.querySelector('iframe')?.remove();
    scene.classList.remove('is-open');
    tools.hidden = loading.hidden = true;
    launcher.hidden = false;
    if (restore) {
      window.scrollTo({top: returnY, behavior: 'instant'});
      launcher.focus({preventScroll: true});
    }
  }
  close.addEventListener('click', () => collapse(true));
  tools.querySelector('[href="#guide"]').addEventListener('click', () => collapse(false));
  scene.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !tools.hidden) collapse(true);
  });
})();
