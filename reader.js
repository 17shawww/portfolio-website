// One inspection surface. Links still lead straight to the originals without JS.
(() => {
  if (!window.HTMLDialogElement?.prototype.showModal) return;
  const selector = 'a[data-art], a[data-view], a[data-enlarge], a[data-nv-image], .rosa figure a[href$=".png"]';
  const setSelector = '.about-process-gallery, [data-gallery], .card-spread, .ui-spread, .nv-journey, .nv-phones, .nv-cover, .nv-compare, .v4-grid';
  const words = (en, zh) => document.documentElement.lang.startsWith('zh') ? zh : en;
  // Editorial labels are separate from the descriptive alt text in each case.
  const labels = {
    "screen-dashboard.webp": ["Dashboard · Team concept", "工作台 · 团队设计稿"],
    "screen-current-session.webp": ["Report for one session", "单次咨询报告"],
    "screen-trends.webp": ["Session trends · Future concept", "多次咨询趋势 · 后续设想"],
    "screen-improved-dashboard.webp": ["A second dashboard concept", "工作台的另一版设计"],
    "screen-calendar.webp": ["Weekly schedule · Full view", "完整周日历"],
    "screen-menus.webp": ["Add, schedule and edit", "添加资料、新建和修改预约"],
    "ma-distribution.webp": ["Single session", "单次咨询"],
    "ma-timeline.webp": ["Across sessions", "多次咨询"],
    "ma-overview.webp": ["Daily overview", "当天安排"],
    "ma-actions.webp": ["Appointment actions", "预约操作"],
    "ma-week.webp": ["Week view", "一周安排"],
    "ma-booking.webp": ["New appointment", "新建预约"],
    "waiting.png": ["Preparing the report", "报告生成中"],
    "ready.png": ["Report ready", "报告已生成"],
    "calendar.png": ["Weekly calendar", "周日历"],
    "appointment.png": ["Appointment details", "预约详情"],
    "form.png": ["Scheduling form", "预约表单"],
    "review.png": ["Review before booking", "提交前核对"],

    'footwear-sketch.webp': ['Outdoor footwear','户外鞋草图'],
    'sensory-garden-sketch.webp': ['Sensory garden','感官花园平面草图'],
    'clue.png': ['Missing footage','缺失的录像','CLUE · 08:30 – 09:00','线索卡 · 08:30 – 09:00'],
    'evidence.png': ['Two timestamps','两个时间点','EVIDENCE · 19:30 / 20:15','证据卡 · 19:30 / 20:15'],
    'home.png': ['LawPath','LawPath'],
    'intake.png': ['The case brief','案情摘要'],
    'recommendation.png': ['Why this match?','为什么推荐这位律师？','LawPath · Consultation','LawPath · 法律咨询'],
    'r6-workbench-task-overview.png': ['Task overview','任务概览','Workbench · Mock data','工作台 · 模拟数据'],
    'r6-message-task.png': ['Deadline & status','期限与状态','Task detail · Mock data','任务详情 · 模拟数据'],
    'original-workbench.jpg': ['Original Workbench','原版工作台'],
    'original-messages.jpg': ['Original messages','原版消息中心'],
    'exploration-04.png': ['Early exploration','早期探索'],
    'r6-messages.png': ['Business groups','业务分组'],
    'r6-message-inbox.png': ['Pending tasks','待办任务'],
    'r6-safety-rectification.png': ['Hazard rectification','隐患整改'],
    'figma-library-overview.png': ['Design library','设计组件库'],
    'research-affinity.jpg': ['Affinity notes','亲和图笔记'],
    'ued.jpg': ['Screen decisions','每一页的设计思路'],
    'success-storyboard.jpg': ['Booking storyboard','预约成功故事板'],
    'confirmation-detail.jpg': ['Next steps','预约后的安排'],
    'home.jpg': ['Start booking','开始预约'],
    'goal.jpg': ['Advising goals','咨询目标'],
    'advisor.jpg': ['Advisor & time','顾问与时间'],
    'confirm.jpg': ['Booking confirmed','预约成功'],
    'mobile-goal.jpg': ['Mobile goals','手机端咨询目标'],
    'mobile-confirm.jpg': ['Mobile confirmation','手机端预约确认页'],
    'desk.png': ['V4 workstation','V4 工作站'],
    'approach.png': ['Team process','团队工作流程'],
    'map.png': ['Concept map','概念图'],
    'framework.png': ['Interaction framework','交互框架'],
    'hold.png': ['Hold the proposal','暂停审核'],
    'resume.png': ['Resume v1','继续审核 v1'],
    'proposal.png': ['The original proposal','最初的建议'],
    'revision.png': ['The revised note','修订后的备注'],
    'unknown.png': ['Outcome unknown','结果待确认'],
    'verified.png': ['Note added','备注已添加']
  };
  const dialog = document.createElement('dialog');
  dialog.dataset.reader = '';
  dialog.setAttribute('aria-labelledby','reader-title');
  dialog.innerHTML = `
    <button class="rd-close" autofocus><span aria-hidden="true">×</span></button>
    <div class="rd-copy">
      <div class="rd-info" role="status" aria-atomic="true">
        <div class="rd-project"></div>
        <h2 id="reader-title"></h2>
        <div class="rd-note"></div>
        <div class="rd-count"></div><span class="rd-position"></span>
      </div>
      <div class="rd-tools">
        <button class="rd-prev">←</button><button class="rd-next">→</button>
        <button class="rd-zoom">+</button><a class="rd-original" target="_blank" rel="noopener noreferrer">↗</a>
      </div>
    </div>
    <div class="rd-stage" tabindex="0" role="region"><img alt=""><span role="alert"></span></div>`;
  document.body.append(dialog);
  const get = s => dialog.querySelector(s);
  const close = get('.rd-close'), prev = get('.rd-prev'), next = get('.rd-next');
  const stage = get('.rd-stage'), zoom = get('.rd-zoom'), original = get('a');
  const title = get('h2'), notice = get('[role=alert]');
  const label = (el, en, zh) => {
    el.title = words(en,zh);
    el.setAttribute('aria-label', el.title);
  };
  let links, index, trigger, y, photo, enlarged, tracked;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  function scale(active, event) {
    const box = photo.getBoundingClientRect();
    const x = event ? (event.clientX-box.x)/box.width : photo.classList.contains('rd-diagram') ? 0 : .5;
    const top = event ? (event.clientY-box.y)/box.height : 0;
    enlarged = active;
    zoom.textContent = active ? '−' : '+';
    label(zoom, ...(active ? ['Fit image','适应窗口'] : ['Zoom in','放大']));
    stage.classList.toggle('rd-large', active);
    photo.style.width = active ? Math.max(box.width*2,Math.min(photo.naturalWidth,stage.clientWidth))+'px' : '';
    if (!active) return;
    const updated = photo.getBoundingClientRect();
    const card = /\/(clue|evidence)\.png$/.test(photo.src);
    stage.scrollTo({left:x*updated.width-stage.clientWidth/2,
      top:event ? top*updated.height-stage.clientHeight/2 : card ? updated.height : 0,behavior:'instant'});
    stage.focus({preventScroll:true});
  }
  function show(n) {
    index = (n+links.length)%links.length;
    const link = links[index], file = link.pathname.split('/').pop();
    const [en,zh,sub,cn]=labels[file];
    // One history entry per visit. The opener remains the return focus target.
    if (dialog.open && tracked) {
      try {
        history.replaceState({...history.state, portfolioSlide:index}, '');
      } catch { /* Allow paging even when history updates are throttled. */ }
    }
    title.textContent = words(en,zh);
    get('.rd-note').textContent = words(sub,cn)||'';
    get('.rd-count').textContent = links.length>1 ? String(index+1).padStart(2,'0')+' / '+String(links.length).padStart(2,'0') : '';
    get('.rd-count').setAttribute('aria-hidden','true');
    get('.rd-position').textContent = links.length>1 ? words(
      'Image '+(index+1)+' of '+links.length, '第 '+(index+1)+' 张，共 '+links.length+' 张') : '';
    next.hidden = prev.hidden = links.length<2;
    original.href = link.href;
    notice.textContent = '';
    const image = new Image();
    if (file==='framework.png' || file==='approach.png') image.className='rd-diagram';
    image.alt = link.querySelector('img')?.alt || title.textContent;
    get('img').replaceWith(image);
    photo = image;
    scale(false);
    zoom.disabled = true;
    image.onload = () => {
      if (image!==photo) return;
      zoom.disabled = false;
      if (!motion.matches) image.animate([{opacity:.3,transform:'scale(.975)'},{opacity:1,transform:'none'}],{duration:190,easing:'ease-out'});
    };
    image.onerror = () => {
      if (image!==photo) return;
      image.hidden = true;
      notice.textContent = words('Image unavailable. Use ↗ to open the original.','图片加载失败。点「↗」试试打开原图。');
    };
    image.src = link.href;
  }
  const sources = [...document.querySelectorAll(selector)].filter(link => labels[link.pathname.split('/').pop()]);
  function enter(link, slide) {
    trigger=link;
    y=scrollY;
    const group=link.closest(setSelector);
    links=link.matches('.cover-card') ? [...document.querySelectorAll('.cover-card')] :
      group ? [...group.querySelectorAll(selector)] : [link];
    get('.rd-project').textContent=link.hasAttribute('data-art') ? words('Sketchbook','手绘作品') : document.querySelector('main h1').textContent.trim();
    label(close,'Close image','关闭图片');
    label(prev,'Previous image','上一张');
    label(next,'Next image','下一张');
    label(original,'Open original in new tab','在新标签页查看原图');
    label(stage,'Image detail','图片细节');
    show(links[slide] ? slide : links.indexOf(link));
    dialog.showModal();
  }
  sources.forEach((link, id) => {
    const preview = link.querySelector('[data-preview-label]');
    if (preview) {
      link.removeAttribute('aria-label');
      link.querySelector('[data-original-label]').hidden=true;
      preview.hidden=false;
      link.setAttribute('aria-haspopup','dialog');
    }
    link.addEventListener('click',e=>{
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.button) return;
      e.preventDefault();
      enter(link);
      tracked=false;
      try {
        history.pushState({...history.state, portfolioDetail:id+1, portfolioSlide:index},'');
        tracked=true;
      } catch { /* The close button works even if history is unavailable. */ }
    });
  });
  function leave() {
    if (!dialog.open) return;
    dialog.close();
    if (tracked && history.state?.portfolioDetail) history.back();
    tracked=false;
  }
  window.addEventListener('popstate',event=>{
    const source = sources[event.state?.portfolioDetail - 1];
    tracked = Boolean(source);
    if (dialog.open) dialog.close();
    if (source && source.getClientRects().length) enter(source, event.state.portfolioSlide);
    else if (document.body.classList.contains('ma-page') && trigger && !source) {
      const opener=trigger, top=y;
      trigger=null;
      requestAnimationFrame(()=>{
        if (dialog.open || !opener.isConnected) return;
        opener.focus({preventScroll:true});
        window.scrollTo({top,behavior:'instant'});
      });
    }
  });
  dialog.addEventListener('cancel',e=>{e.preventDefault();leave()});
  dialog.addEventListener('close',()=>{
    if(dialog.open) return;
    photo=null;
    get('img').replaceWith(new Image());
    trigger?.focus({preventScroll:true});
    window.scrollTo({top:y,behavior:'instant'});
  });
  close.onclick=leave;
  prev.onclick=()=>show(index-1);
  next.onclick=()=>show(index+1);
  zoom.onclick=()=>scale(!enlarged);
  dialog.addEventListener('keydown',e=>{
    if(enlarged || links.length<2 || e.metaKey || e.altKey || e.ctrlKey) return;
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();
      show(index+(e.key==='ArrowRight'?1:-1));
    }
  });
  let start, dragged;
  stage.addEventListener('pointerdown',e=>{
    dragged=false;
    start=e.isPrimary && !enlarged && e.button===0 ? e : null;
  });
  stage.addEventListener('pointerup',e=>{
    const from=start;
    start=null;
    if (!from || from.pointerId!==e.pointerId || enlarged) return;
    const dx=e.clientX-from.clientX, dy=e.clientY-from.clientY;
    dragged=Math.hypot(dx,dy)>12;
    if (links.length>1 && Math.abs(dx)>=56 && Math.abs(dx)>1.4*Math.abs(dy)) {
      show(index+(dx<0 ? 1 : -1));
    }
  });
  stage.addEventListener('pointercancel',()=>{start=null});
  dialog.addEventListener('click',e=>{
    if(dragged && stage.contains(e.target)){dragged=false;return}
    if(e.target===photo && !zoom.disabled)scale(!enlarged,e);
    else if(e.target===dialog || e.target===stage)leave();
  });
})();
