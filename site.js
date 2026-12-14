document.documentElement.classList.add('js', 'menu-enabled');
const menuButton=document.querySelector('.menu-toggle');
const nav=document.querySelector('#primary-navigation');
function setMenuOpen(open) {
  nav.classList.toggle('is-open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  const chinese = document.documentElement.lang.startsWith('zh');
  menuButton.textContent = chinese ? (open ? '关闭' : '菜单') : (open ? 'Close' : 'Menu');
}
function closeMenu() { setMenuOpen(false); }
menuButton.addEventListener('click', () => setMenuOpen(menuButton.getAttribute('aria-expanded') !== 'true'));

// Let the browser land directly on a deep link before restoring in-page scrolling.
if (location.hash) {
  const root = document.documentElement;
  root.style.scrollBehavior = 'auto';
  // Keep the case identity visible when the first thing a reader sees is a detail.
  const chapter = document.getElementById(location.hash.slice(1));
  const label = chapter?.matches('main section, main article')
    && chapter.querySelector('.narrative-head > .folio, .exhibit-intro > .folio, .section-head > .label, .nv-heading > .nv-kicker');
  const title = document.querySelector('main h1')?.textContent.trim();
  if (label && title) {
    const overview = document.createElement('a');
    overview.className = 'case-origin';
    overview.href = '#main';
    overview.textContent = title + ' ↑';
    overview.setAttribute('aria-label', root.lang.startsWith('zh') ? title + '项目概览' : title + ' overview');
    label.prepend(overview);
  }
  addEventListener('pageshow', () => requestAnimationFrame(() => {
    root.style.removeProperty('scroll-behavior');
    if (performance.getEntriesByType('navigation')[0]?.type !== 'navigate') return;
    const heading = document.querySelector('main :target')?.querySelector('h2,h3');
    if (heading) portfolioMotion.play(heading, [
      { opacity: .78, translate: '0 5px' }, { opacity: 1, translate: '0 0' }
    ], { duration: 240 });
  }), { once: true });
}

// Native links still carry the chapter when opened in a new tab or without translations.
const languageLinks = nav.querySelectorAll('[data-language]');
function syncLanguageAnchors() {
  languageLinks.forEach(link => { link.hash = location.hash; });
}
syncLanguageAnchors();
window.addEventListener('hashchange', syncLanguageAnchors);
if (!window.portfolioI18n) {
  languageLinks.forEach(link => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    try { localStorage.setItem('portfolio-language', link.dataset.language); } catch {}
  }));
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menuButton.getAttribute('aria-expanded')==='true'){closeMenu();menuButton.focus();}});
nav.addEventListener('click',e=>{if(e.target.closest('a:not([data-language])'))closeMenu();});
// A breakpoint change must not leave focus in newly hidden navigation.
const mobileNavigation = matchMedia('(max-width: 680px)');
mobileNavigation.addEventListener('change', ({ matches }) => {
  const focusedLink = nav.contains(document.activeElement);
  const focusedToggle = document.activeElement === menuButton;
  closeMenu();
  if (matches && focusedLink) menuButton.focus({ preventScroll: true });
  else if (!matches && focusedToggle) nav.querySelector('[aria-current="page"]')?.focus({ preventScroll: true });
});



// Shared Phase 1 motion policy. Cursor ink has its own approved, unchanged guard.
const portfolioMotion = (() => {
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const tokens = getComputedStyle(document.documentElement);
  const animations = new Map();
  const subscribers = new Set();
  const entrances = new WeakSet();
  const navigation = performance.getEntriesByType('navigation')[0];
  const skipEntrance = Boolean(location.hash) || navigation?.type === 'back_forward' || document.documentElement.hasAttribute('data-project-transition');
  const duration = Number.parseFloat(tokens.getPropertyValue('--motion-enter')) || 340;
  const easing = tokens.getPropertyValue('--motion-ease').trim() || 'cubic-bezier(.2,.65,.3,1)';
  const distance = Number.parseFloat(tokens.getPropertyValue('--motion-distance')) || 8;

  function cancelAll() {
    animations.forEach(animation => animation.cancel());
    animations.clear();
  }
  function cancelFocused(event) {
    animations.forEach((animation, element) => {
      if (!element.contains(event.target)) return;
      animation.cancel();
      animations.delete(element);
    });
  }
  function play(element, keyframes, options = {}) {
    if (preference.matches || document.hidden || !element.animate || element.contains(document.activeElement)) return;
    animations.get(element)?.cancel();
    const animation = element.animate(keyframes, { duration, easing, ...options });
    animations.set(element, animation);
    const release = () => {
      if (animations.get(element) === animation) animations.delete(element);
    };
    animation.finished.then(release, release);
  }
  preference.addEventListener('change', () => {
    if (preference.matches) cancelAll();
    subscribers.forEach(callback => callback(preference.matches));
  });
  document.addEventListener('focusin', cancelFocused);
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancelAll(); });
  addEventListener('pagehide', cancelAll);

  function reveal(root = document) {
    const targets = [...root.querySelectorAll('[data-entrance]')].filter(target => !entrances.has(target));
    if (!targets.length || preference.matches || skipEntrance || !('IntersectionObserver' in window)) return;
    let remaining = targets.length;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        const delay = Math.min(100, Math.max(0, Number(entry.target.dataset.entranceDelay) || 0));
        play(entry.target, [
          { opacity: .55, transform: `translateY(${distance}px)` },
          { opacity: 1, transform: 'translateY(0)' },
        ], { delay });
        if (--remaining === 0) stop();
      });
    }, { threshold: .12, rootMargin: '0px 0px -24px 0px' });
    targets.forEach(target => { entrances.add(target); observer.observe(target); });
    const stop = () => {
      observer.disconnect();
      subscribers.delete(onPreference);
      removeEventListener('pagehide', stop);
    };
    const onPreference = reduced => { if (reduced) stop(); };
    subscribers.add(onPreference);
    addEventListener('pagehide', stop, { once: true });
  }
  return { play, reveal, skipEntrance, distance };
})();

// The existing Home entrance uses the same timings as Work/About.
(() => {
  const title = document.querySelector('#home-title');
  if (!title || portfolioMotion.skipEntrance || title.hasAttribute('data-signature-type')) return;
  portfolioMotion.play(title, [
    { opacity: .82, transform: `translateY(${portfolioMotion.distance}px)` },
    { opacity: 1, transform: 'translateY(0)' },
  ]);
})();

portfolioMotion.reveal();

// Show the same title cue on touch without intercepting taps or vertical swipes.
document.querySelectorAll('a.plate, a.case-related-card').forEach(card => {
  const release = () => card.removeAttribute('data-pressed');
  card.addEventListener('pointerdown', event => {
    if (event.isPrimary && event.pointerType === 'touch') card.setAttribute('data-pressed', '');
  }, { passive: true });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave']) {
    card.addEventListener(type, release, { passive: true });
  }
  window.addEventListener('pagehide', release);
});

(() => {
  const menu = document.querySelector('.chapter-nav');
  if (!menu) return;
  const links = [...menu.querySelectorAll('.chapter-links a[href^="#"]')];
  const chapters = links.map(link => document.getElementById(link.hash.slice(1)));
  if (!chapters.length || chapters.some(chapter => !chapter)) return;
  const track = menu.querySelector('.chapter-track');
  let active = -1;
  let frame = 0;
  let destination = chapters.findIndex(chapter => '#' + chapter.id === location.hash);

  function update() {
    frame = 0;
    const line = menu.offsetHeight + 40;
    const tops = chapters.map(chapter => chapter.getBoundingClientRect().top);
    const bottom = chapters.at(-1).getBoundingClientRect().bottom;
    const atEnd = document.documentElement.scrollHeight - innerHeight - scrollY <= 3;
    let index = atEnd ? chapters.length - 1 : Math.max(0, tops.findLastIndex(top => top <= line));
    // A short final chapter may not reach the usual reading line. Preserve a
    // native anchor choice while it is visible, until the visitor scrolls again.
    if (destination >= 0 && tops[destination] < innerHeight * .6 && tops[destination] >= -40) {
      index = destination;
    }
    if (index !== active) {
      links[active]?.removeAttribute('aria-current');
      chapters[active]?.classList.remove('chapter-active');
      links[index].setAttribute('aria-current', 'location');
      chapters[index].classList.add('chapter-active');
      active = index;
    }
    const distance = Math.max(1, bottom - tops[0]);
    const progress = atEnd ? 1 : Math.max(0, Math.min(1, (line - tops[0]) / distance));
    track.style.setProperty('--progress', progress);
    track.dispatchEvent(new Event('portfolio:chapterprogress'));
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  function measure() {
    document.documentElement.style.setProperty('--chapter-offset', menu.offsetHeight + 28 + 'px');
    schedule();
  }
  menu.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || !menu.contains(link)) return;
    destination = links.indexOf(link);
    schedule();
  });
  addEventListener('hashchange', () => {
    destination = chapters.findIndex(chapter => '#' + chapter.id === location.hash);
    schedule();
  });
  function resumeReading() {
    destination = -1;
    schedule();
  }
  addEventListener('wheel', resumeReading, { passive: true });
  addEventListener('touchmove', resumeReading, { passive: true });
  addEventListener('keydown', event => {
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key)) resumeReading();
  });
  new ResizeObserver(measure).observe(menu);
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', measure);
  addEventListener('pageshow', measure);
  measure();
})();

// A short-lived ink accent follows fine mouse input without intercepting the page.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 300;
  if (document.body.matches(".wm-case,.v2,.nv-page,.rosa-page")) return;
  const extent = 64;
  let canvas;
  let context;
  let samples = [];
  let frame = 0;
  let lastMove = 0;
  let trailLength = 10;

  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    samples = [];
    if (canvas) canvas.hidden = true;
  }

  function allowed() {
    // Some embedded browsers report no hover even when receiving real mouse input.
    return !reduced.matches && navigator.maxTouchPoints === 0;
  }

  function createCanvas() {
    canvas = document.createElement('canvas');
    canvas.className = 'cursor-ink';
    canvas.setAttribute('aria-hidden', 'true');
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = canvas.height = extent * ratio;
    context = canvas.getContext('2d');
    if (!context) {
      canvas = null;
      return false;
    }
    context.scale(ratio, ratio);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    document.body.append(canvas);
    return true;
  }

  function draw(now) {
    frame = 0;
    const age = now - lastMove;
    if (age >= duration || !allowed()) {
      clear();
      return;
    }
    context.clearRect(0, 0, extent, extent);
    const tip = samples[0];
    const path = [{ x: 32, y: 32 }];
    let distance = 0;
    for (let i = 1; i < samples.length; i++) {
      const before = samples[i - 1];
      const point = samples[i];
      const length = Math.hypot(point.x - before.x, point.y - before.y);
      if (!length) continue;
      const fraction = Math.min(1, (trailLength - distance) / length);
      // Short sections keep a tapered brush tip even between sparse mouse events.
      const sections = Math.max(1, Math.ceil(length * fraction / 2));
      for (let section = 1; section <= sections; section++) {
        const along = fraction * section / sections;
        path.push({
          x: before.x + (point.x - before.x) * along - tip.x + 32,
          y: before.y + (point.y - before.y) * along - tip.y + 32,
        });
      }
      distance += length * fraction;
      if (distance >= trailLength) break;
    }

    if (path.length > 1) {
      path.reverse();
      context.strokeStyle = '#233c2c';
      // Smooth the existing short path. Tiny width and opacity changes soften its tail.
      for (let i = 1; i < path.length; i++) {
        const previous = path[i - 1];
        const point = path[i];
        const next = path[Math.min(i + 1, path.length - 1)];
        context.lineWidth = 0.35 + 3.85 * Math.pow(i / (path.length - 1), 0.9);
        context.globalAlpha = 0.40 * Math.pow(1 - age / duration, 1.5) * (0.4 + 0.6 * i / (path.length - 1));
        context.beginPath();
        const start = i === 1 ? previous : {
          x: (previous.x + point.x) / 2,
          y: (previous.y + point.y) / 2,
        };
        context.moveTo(start.x, start.y);
        context.quadraticCurveTo(point.x, point.y, (point.x + next.x) / 2, (point.y + next.y) / 2);
        context.stroke();
      }
    }
    frame = requestAnimationFrame(draw);
  }

  document.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !allowed()) return;
    if (!canvas && !createCanvas()) return;
    const now = performance.now();
    const previous = samples[0];
    if (previous && now - lastMove < duration) {
      const distance = Math.hypot(event.clientX - previous.x, event.clientY - previous.y);
      if (distance < 0.6) return;
      trailLength = Math.min(23, 10 + distance / Math.max(1, now - lastMove) * 7);
    } else samples = [];
    samples.unshift({ x: event.clientX, y: event.clientY });
    samples.length = Math.min(samples.length, 20);
    lastMove = now;
    canvas.style.transform = `translate(${event.clientX - 32}px, ${event.clientY - 32}px)`;
    canvas.hidden = false;
    if (!frame) frame = requestAnimationFrame(draw);
  }, { passive: true });

  document.addEventListener('pointerout', event => { if (!event.relatedTarget) clear(); });
  addEventListener('blur', clear);
  addEventListener('scroll', clear, { passive: true });
  document.addEventListener('visibilitychange', clear);
  reduced.addEventListener('change', clear);
})();

// Store the guide on this history entry only, so Back returns to the same shortcuts.
const guide = document.getElementById('case-guide');
if (guide) {
  const toggle = document.querySelector('.guide-toggle');
  const setExpanded = expanded => {
    guide.hidden = !expanded;
    toggle.setAttribute('aria-expanded', String(expanded));
  };
  toggle.hidden = false;
  if (performance.getEntriesByType('navigation')[0]?.type === 'back_forward') {
    setExpanded(Boolean(history.state?.caseGuide));
  }
  guide.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    try { history.replaceState({ ...history.state, guideLink: link.href }, ''); } catch {}
  });
  addEventListener('pageshow', event => {
    if (!event.persisted && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') return;
    if (guide.hidden || document.activeElement !== document.body) return;
    const previous = [...guide.querySelectorAll('a')].find(link => link.href === history.state?.guideLink);
    previous?.focus({ preventScroll: true });
  });
  toggle.addEventListener('click', () => {
    setExpanded(guide.hidden);
    if (!guide.hidden) {
      [...guide.children].forEach((group, index) => portfolioMotion.play(group, [
        { opacity: .65, translate: '0 5px' }, { opacity: 1, translate: '0 0' }
      ], { duration: 180, delay: index * 35, fill: 'backwards' }));
    }
    try { history.replaceState({ ...history.state, caseGuide: !guide.hidden, guideLink: null }, ''); } catch {}
  });
  guide.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    toggle.click();
    toggle.focus();
  });
}

// Keep the printed Work index aligned with the project in the reading area.
(() => {
  const entries = Array.from(document.querySelectorAll('.work-project-index a[href^="#"]'),
    link => [link, document.getElementById(link.hash.slice(1))]).filter(([, section]) => section);
  if (!entries.length) return;
  let current, pending;
  function update() {
    pending = false;
    const [next] = entries.filter(([, section]) => section.getBoundingClientRect().top <= innerHeight * .42).pop() || [];
    if (next === current) return;
    current?.removeAttribute('aria-current');
    next?.setAttribute('aria-current', 'location');
    current = next;
  }
  function schedule() {
    if (!pending) requestAnimationFrame(update);
    pending = true;
  }
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule);
  update();
})();

// One native fragment strip for each case. Only follow chapters, never a
// percentage of the page, which changes when a reader opens a disclosure.
(() => {
  const strip = document.querySelector('.case-track');
  if (!strip) return;
  strip.dataset.enhanced = '';
  const links = [...strip.querySelectorAll('a')];
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  // Keep the links native. Edge buttons move only the horizontal viewport.
  const rail = document.createElement('div');
  rail.className = 'chapter-rail';
  rail.id = 'chapter-rail';
  rail.append(...links);
  let pages = [];
  function cue(label, direction) {
    const button = document.createElement('button');
    button.type = 'button';
    button.hidden = true;
    button.setAttribute('aria-label', window.portfolioI18n?.t(label) || label);
    button.setAttribute('aria-controls',rail.id);
    button.addEventListener('click',()=>{
      if (button.getAttribute('aria-disabled')==='true') return;
      const page = Math.round(rail.scrollLeft / rail.clientWidth);
      rail.scrollLeft = (page + direction) * rail.clientWidth;
      syncEdges();
    });
    return button;
  }
  const earlier = cue('Show earlier chapters',-1);
  const later = cue('Show later chapters',1);
  strip.replaceChildren(earlier,rail,later);
  function syncEdges() {
    earlier.setAttribute('aria-disabled',String(rail.scrollLeft<=1));
    later.setAttribute('aria-disabled',String(rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-1));
  }
  rail.addEventListener('scroll',syncEdges,{passive:true});
  let current, pending = false;
  function reveal(link) {
    const page = pages.findIndex(group => group.includes(link));
    if (page >= 0) rail.scrollLeft = page * rail.clientWidth;
    syncEdges();
  }
  function update() {
    pending = false;
    const line = strip.offsetHeight + 18;
    const bottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    const index = bottom ? links.length - 1 : sections.findLastIndex(section => section.getBoundingClientRect().top <= line);
    const next = links[index];
    if (next === current) return;
    current?.removeAttribute('aria-current');
    current = next;
    current?.setAttribute('aria-current','location');
    if (!strip.querySelector(':focus-visible')) reveal(current || links[0]);
  }
  function schedule() {
    if (!pending) requestAnimationFrame(update);
    pending = true;
  }
  function resize() {
    // Size pages using translated label widths, not a fixed link count.
    // Padding fills each page so a swipe never settles on a partial word.
    links.forEach(link => {
      link.style.removeProperty('padding-inline');
      link.removeAttribute('data-page-start');
    });
    const style = getComputedStyle(strip);
    const available = strip.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const gap = parseFloat(getComputedStyle(rail).getPropertyValue('--chapter-gap'));
    const widths = links.map(link=>link.getBoundingClientRect().width);
    const needed = widths.reduce((sum,width)=>sum+width, gap*(links.length-1));
    earlier.hidden = later.hidden = needed <= available;
    pages = [];
    if (!later.hidden) {
      const width = rail.clientWidth;
      let used = 0;
      links.forEach((link,i)=>{
        if (!i || used + gap + widths[i] > width) {
          pages.push([]);
          used = 0;
          link.dataset.pageStart = '';
        }
        pages.at(-1).push(link);
        used += (used ? gap : 0) + widths[i];
      });
      for (const group of pages) {
        const spare = width - group.reduce((sum,link)=>sum+widths[links.indexOf(link)],0);
        const inset = Math.max(0,spare / group.length / 2);
        group.forEach(link=>link.style.paddingInline=inset+'px');
      }
    }
    reveal(rail.querySelector(':focus') || current || links[0]);
    document.documentElement.style.setProperty('--chapter-clearance', (strip.offsetHeight + 10)+'px');
    schedule();
  }
  strip.addEventListener('focusin', event => {
    if (event.target.matches('a:focus-visible')) reveal(event.target);
  });
  // Localized pages keep the same fragment. Re-align after translating and
  // closing the mobile menu, including a target inside a closed disclosure.
  document.addEventListener('click',event=>{
    if (!event.target.closest('[data-language]') || !event.defaultPrevented) return;
    closeMenu();
    const target=document.getElementById(location.hash.slice(1));
    if (!target?.matches('main section[id],main article[id],.legacy-anchor,#guide [id^="v4-"],#reflection')) return;
    const disclosure=target.closest('details');
    if (disclosure) disclosure.open=true;
    resize();
    target.focus({preventScroll:true});
    target.scrollIntoView({behavior:'instant',block:'start'});
  });
  strip.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const section = sections[links.indexOf(link)];
    if (event.detail === 0) {
      section.dataset.chapterFocus = '';
      section.addEventListener('blur',()=>delete section.dataset.chapterFocus,{once:true});
    }
    section.focus({preventScroll:true});
  });
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('pageshow',schedule);
  addEventListener('hashchange',schedule);
  addEventListener('resize',resize);
  document.addEventListener('portfolio:languagechange',resize);
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(resize);
    observer.observe(strip);
    observer.observe(document.querySelector('main'));
  }
  resize();
})();
