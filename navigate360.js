(() => {
  const steps = document.querySelector('.nv-steps');
  const buttons = [...steps.querySelectorAll('[data-nv-step]')];
  const panels = buttons.map(button => document.getElementById('nv-step-' + button.dataset.nvStep));

  function selectStep(active) {
    buttons.forEach((button, index) => {
      button.setAttribute('aria-pressed', String(index === active));
      panels[index].hidden = index !== active;
    });
  }

  buttons.forEach((button, index) => {
    button.setAttribute('aria-controls', panels[index].id);
    button.addEventListener('click', () => selectStep(index));
  });
  selectStep(0);
  steps.hidden = false;

})();

// Keep the numbered list intact for print, wide screens and script-free reading.
(() => {
  const controls = document.querySelector('.nv-markers');
  const notes = [...document.querySelectorAll('.nv-callouts li')];
  const pins = [...document.querySelectorAll('.nv-annotated .nv-pin')];
  if (!controls || !notes.length || notes.length !== pins.length) return;
  const compact = matchMedia('(max-width: 900px)');
  let active = 0;
  const markers = notes.map((note, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = String(index + 1);
    const heading = note.querySelector('h3');
    heading.id = 'nv-note-' + index;
    button.id = 'nv-marker-' + index;
    button.setAttribute('aria-labelledby', button.id + ' ' + heading.id);
    button.addEventListener('click', () => select(index));
    controls.append(button);
    return button;
  });
  function select(index) {
    active = index;
    markers.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === active));
      notes[i].hidden = compact.matches && i !== active;
      pins[i].classList.toggle('nv-quiet', compact.matches && i !== active);
    });
  }
  controls.addEventListener('keydown', event => {
    const offset = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!offset) return;
    event.preventDefault();
    select((markers.indexOf(event.target) + offset + markers.length) % markers.length);
    markers[active].focus({ preventScroll: true });
  });
  function layout() {
    const moveFocus = !compact.matches && controls.contains(document.activeElement);
    controls.hidden = !compact.matches;
    select(active);
    if (moveFocus) document.querySelector('.nv-annotated a').focus({ preventScroll: true });
  }
  compact.addEventListener('change', layout);
  layout();
})();
