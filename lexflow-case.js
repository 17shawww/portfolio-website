(() => {
  function activatePanels(root, buttonSelector, panelSelector, {initial = 0, select, reset = false} = {}) {
    const buttons = [...root.querySelectorAll(buttonSelector)];
    const panels = [...root.querySelectorAll(panelSelector)];
    const controls = buttons[0].parentElement;
    let active;
    function apply(index) {
      active = index;
      panels.forEach((panel,i) => { panel.hidden = i !== active; });
      buttons.forEach((button,i) => button.setAttribute('aria-pressed',String(i === active)));
      if (select) select(active);
    }
    controls.hidden = false;
    buttons.forEach((button,index) => {
      button.setAttribute('aria-controls', panels[index].id);
      button.addEventListener('click',() => apply(reset && active === index ? -1 : index));
    });
    apply(initial);
  }

  activatePanels(document.querySelector('[data-sequence]'),'[data-step]','[data-panel]');

  // Keep each stage and its explanation together, including without scripts.
  document.querySelectorAll('[data-phase]').forEach(phase=>{
    const heading=phase.querySelector('h3');
    const note=phase.querySelector('[data-map-panel]');
    const button=document.createElement('button');
    button.type='button';
    button.append(...heading.childNodes);
    heading.append(button);
    button.setAttribute('aria-controls',note.id);
    button.setAttribute('aria-expanded','false');
    note.hidden=true;
    button.addEventListener('click',()=>{
      note.hidden=!note.hidden;
      button.setAttribute('aria-expanded',String(!note.hidden));
      phase.toggleAttribute('data-active',!note.hidden);
    });
  });

  const inspector = document.querySelector('[data-inspector]');
  activatePanels(inspector,'[data-focus-step]','[data-focus-panel]', {
    select(index) { inspector.closest('.ui-spread').dataset.focus = index; }
  });

  function syncLinks() {
    document.querySelectorAll('[data-languages] a').forEach(a => {
      a.hash = location.hash;
      if (a.lang === document.documentElement.lang) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    });
    document.querySelectorAll('.chapters a').forEach(a => {
      if (a.hash && a.hash === location.hash) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
  }
  document.querySelectorAll('[data-languages] a').forEach(a => {
    a.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      try { localStorage.setItem('portfolio-language',a.lang === 'zh-Hans' ? 'zh' : 'en'); } catch {}
    });
  });
  addEventListener('hashchange',syncLinks);
  syncLinks();
})();
