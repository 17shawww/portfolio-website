// This local simulation never sends a message or uses a microphone.
(() => {
  const desk = document.querySelector('.rosa-live');
  const steps = new Map([...desk.querySelectorAll('[data-step]')].map(el => [el.dataset.step, el]));
  const original = desk.querySelector('.rosa-meta');
  const changed = desk.querySelector('#other-target');
  let active = steps.get('draft');

  function render() {
    steps.forEach(step => { step.hidden = step !== active; });
    original.hidden = active === steps.get('mismatch');
    changed.hidden = !original.hidden;
    desk.querySelector('.rosa-record').hidden = original.hidden;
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
