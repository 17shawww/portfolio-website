// Each step is also readable without scripting. No microphone, services or storage.
(() => {
  const desk = document.querySelector('.rosa-desk');
  const steps = new Map([...desk.querySelectorAll('[data-step]')].map(el => [el.dataset.step, el]));
  const show = (key, focus) => {
    const active = steps.get(key);
    if (!active) return;
    steps.forEach(step => { step.hidden = step !== active; });
    if (focus) active.querySelector('h3').focus();
  };
  desk.addEventListener('click', event => {
    const button = event.target.closest('button[data-next]');
    if (button) show(button.dataset.next, true);
  });
  show('draft', false);
  desk.querySelectorAll('.rosa-actions').forEach(row => { row.hidden = false; });
})();
