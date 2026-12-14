/* Progressive enhancement for this case study only. Native links work without JS. */
(() => {
  const navigation = document.querySelector('.wm-nav');
  const sections = [...document.querySelectorAll('.wm-section')];
  if (!navigation || !sections.length) return;
  const links = [...navigation.querySelectorAll('a')];
  // A sliver of a chapter link can count as visible to native Tab scrolling.
  // Reveal the entire focused label without moving the article vertically.
  navigation.addEventListener('focusin', ({ target }) => {
    if (!target.matches('a:focus-visible')) return;
    const strip = navigation.getBoundingClientRect();
    const link = target.getBoundingClientRect();
    if (link.left < strip.left) navigation.scrollLeft += link.left - strip.left;
    else if (link.right > strip.right) navigation.scrollLeft += link.right - strip.right;
  });
  let frame = 0;
  function update() {
    frame = 0;
    const menu = navigation.getBoundingClientRect();
    const line = menu.height + 36;
    const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    const index = atEnd ? sections.length - 1 : Math.max(0, sections.findLastIndex(section => section.getBoundingClientRect().top <= line));
    const changed = links[index].getAttribute('aria-current') !== 'location';
    if (!changed) return;
    if (menu.top <= 1 && navigation.scrollWidth > navigation.clientWidth && !navigation.querySelector('a:focus-visible')) {
      const target = links[index];
      navigation.scrollTo({ left: target.offsetLeft - navigation.clientWidth / 2 + target.offsetWidth / 2, behavior: 'instant' });
    }
    links.forEach((link, i) => {
      if (i === index) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(update); }
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  addEventListener('pageshow', schedule);
  update();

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
