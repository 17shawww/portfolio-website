/* Progressive enhancement for this case study only. Native links work without JS. */
(() => {
  // Move by one complete step instead of the browser's small pixel increment.
  const flow = document.querySelector('.message-steps');
  flow?.addEventListener('keydown', event => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const delta = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!delta || flow.scrollWidth <= flow.clientWidth) return;
    const steps = [...flow.querySelectorAll('a[data-enlarge]')];
    const origin = flow.getBoundingClientRect().left + parseFloat(getComputedStyle(flow).paddingLeft);
    const closest = steps.reduce((a, b) =>
      Math.abs(a.getBoundingClientRect().left - origin) < Math.abs(b.getBoundingClientRect().left - origin) ? a : b);
    const current = steps.includes(event.target) ? event.target : closest;
    const target = steps[steps.indexOf(current) + delta];
    event.preventDefault();
    if (!target) return;
    target.focus({ preventScroll: true });
    target.closest('li').scrollIntoView({ block: 'nearest', inline: 'start', behavior: 'instant' });
  });

})();
