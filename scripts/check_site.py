from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import json
from localize_site import CONTACTS, PAGES, ORIGIN, LISTING_ORDER
from check_chakra import check_review
ROOT=Path(__file__).resolve().parents[1]/'dist'
class Page(HTMLParser):
    def __init__(self,text):
        super().__init__();self.social={};self.named_links=[];self.cards=[];self.ids=[];self.refs=[];self.h1=0;self.image_alt_errors=[];self.feed(text)
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag == 'meta' and a.get('property', '').startswith('og:'):
            self.social[a['property']] = a.get('content')
        if 'id' in a:self.ids.append(a['id'])
        if tag == 'a' and a.get('name'):
            self.named_links.append((a['name'], a.get('id'), a.get('href')))
        if tag=='a' and {'plate', 'rosa-card'}.intersection(a.get('class','').split()):
            self.cards.append(a.get('href'))
        if tag=='h1':self.h1+=1
        if tag=='img' and not a.get('alt') and not ('alt' in a and a.get('aria-hidden')=='true'):self.image_alt_errors.append(a.get('src'))
        for key in ['href','src']:
            if a.get(key):self.refs.append(a[key])
pages={p.relative_to(ROOT).as_posix():Page(p.read_text()) for p in ROOT.rglob('*.html')}
demo_entry = 'assets/wmmp/demo/index.html'
if demo_entry in pages and '<meta name="robots" content="noindex, nofollow"' not in (ROOT/demo_entry).read_text():
    raise ValueError('The r6 demo must stay out of search indexing')
site_pages = {name: page for name, page in pages.items() if name not in (demo_entry, '404.html')}
# The standalone error document is checked for links but is never a sitemap entry.
recovery = (ROOT/'404.html').read_text()
if '<meta name="robots" content="noindex, follow">' not in recovery or '<script' in recovery:
    raise ValueError('Keep recovery noindex and script-free')
for target in ('/work.html', '/about.html', '/zh/work.html', '/assets/about/yixiao-peng-resume.pdf'):
    if target not in pages['404.html'].refs:
        raise ValueError(f'Missing recovery link: {target}')
if any(not ref.startswith('/') or ref.startswith('//') for ref in pages['404.html'].refs):
    raise ValueError('404 links must work from arbitrary nested paths')
errors=[];checked=0
for prefix, lang in (('', 'en'), ('zh/', 'zh')):
    resume = '/assets/about/yixiao-peng-resume' + ('-zh' if lang == 'zh' else '') + '.pdf'
    if [urlsplit(r).path for r in pages[prefix + 'about.html'].refs if '.pdf' in r] != [resume]:
        errors.append(f'{prefix}about.html: incorrect resume for {lang}')
    for page in PAGES:
        refs = pages[prefix + page].refs
        emails = [r for r in refs if r.startswith('mailto:')]
        if (emails or 'contact' in pages[prefix + page].ids) and emails != ['mailto:' + CONTACTS[lang][1]]:
            errors.append(f'{prefix}{page}: incorrect contact for {lang}')
    case = prefix + 'chakra.html'
    if case not in pages:
        errors.append(f'{case}: missing review page')
    else:
        problems = check_review((ROOT / case).read_text(), lang)
        errors.extend(f'{case}: {error}' for error in problems)

    projects = ('wuhan-marine-machinery', 'lexflow', 'navigate360', 'chakra', 'mindaware')
    ordered = [f'/{prefix}{projects[i]}.html' for i in LISTING_ORDER[lang]]
    for listing in ('index.html', 'work.html'):
        if pages[prefix + listing].cards != ordered:
            errors.append(f'{prefix}{listing}: unexpected project links or order')

    # The archived Module 10 home page linked directly to work.html#lexflow.
    work = pages[prefix + 'work.html']
    legacy = [link for link in work.named_links if link[0] == 'lexflow']
    if 'lexflow' in work.ids or legacy != [('lexflow', 'lexflow-overview', '/' + prefix + 'lexflow.html')]:
        errors.append(f'{prefix}work.html: broken legacy LexFlow bookmark')
for name,page in pages.items():
    if name != demo_entry and page.h1!=1:errors.append(f'{name}: expected one h1')
    if len(page.ids)!=len(set(page.ids)):errors.append(f'{name}: duplicate IDs')
    if page.image_alt_errors:errors.append(f'{name}: missing image alternatives')
    for ref in page.refs:
        url=urlsplit(ref)
        if url.scheme or url.netloc:continue
        target=unquote(url.path)
        if target.startswith('/'):
            target=target.lstrip('/')
        elif target:
            target=(Path(name).parent/target).as_posix()
        else:target=name
        if not target or target.endswith('/') :target+='index.html'
        if not (ROOT/target).is_file():errors.append(f'{name}: missing {ref}')
        if url.fragment and target in pages and unquote(url.fragment) not in pages[target].ids:
            errors.append(f'{name}: missing fragment {ref}')
        checked+=1
expected={'404.html','robots.txt','sitemap.xml','styles.css','site.js',
          'wmmp-case.css','wmmp-case.js','assets/portfolio/yp-monogram.png','signature-motion.css','signature-motion.js','project-transitions.css','project-transitions.js','immersive-case.css','immersive-case.js'}
share_pages = {
    "index.html": "home", "work.html": "work", "wuhan-marine-machinery.html": "wuhan",
    "lexflow.html": "lexflow", "navigate360.html": "navigate360", "mindaware.html": "mindaware",
}
expected.update(f"assets/portfolio/share/{name}-01.jpg" for name in share_pages.values())
expected.update({'assets/portfolio/yp-monogram-display.webp', 'assets/portfolio/yp-favicon.png'})
case_images={'workbench.png','messages.png','statistics.png','management.png','all-business.png',
             'safety-form.png','exploration-01.png','exploration-04.png','foundations.png','components.png',
             'original-workbench.jpg','original-safety.jpg','original-messages.jpg',
             'message-list.png','message-detail.png','validation-error.png','discard-confirm.png','process-record.png','hazard-form.png','notification-settings.png','statistics-detail.png','exploration-02.png','exploration-03.png','exploration-05.png','exploration-06.png','component-status-badge.png','component-button.png','component-text-field.png','component-toggle.png','prototype-workbench-2026-08-11.png'}
expected.update('assets/wmmp/'+name for name in case_images)
expected.update('assets/wmmp/r6-'+screen+'.png' for screen in (
    'workbench', 'messages', 'statistics', 'management',
    'message-inbox', 'message-task', 'safety-registration', 'safety-rectification', 'production-form',
    'required-state', 'discard-state', 'notification-settings', 'statistics-trend', 'statistics-breakdown',
))
expected.update('assets/wmmp/'+name for name in (
    'editorial.css', 'r6-workbench-task-overview.png', 'figma-library-overview.png',
))
expected.update("assets/wmmp/inline/" + name + ".webp" for name in (
    "original-messages", "original-workbench", "r6-message-inbox", "r6-message-task",
    "r6-messages", "r6-safety-rectification", "r6-workbench-task-overview",
))
expected.update('assets/wmmp/demo/'+name for name in (
    'index.html', 'assets/index-ipdpVm6X.js', 'assets/index-DQ4IFDZL.css',
    'assets/login-industrial-C9ytOitd.png', 'assets/workbench-harbor-Bp7slw5B.png',
))
expected.update({'assets/about/yixiao-peng-resume.pdf', 'assets/about/yixiao-peng-resume-zh.pdf'})
expected.update('assets/about/'+name for name in (
    'about.css', 'portrait.webp', 'portrait-small.webp', 'model.webp', 'footwear-sketch.webp', 'sensory-garden-sketch.webp',
    'climb.webp', 'detail.webp', 'guitar.webp', 'sim.webp', 'snow.webp', 'cat.webp', 'steam-cs2.webp', 'steam-apex.webp', 'steam-wukong.webp', 'steam-elden-ring.webp',
))
expected.update(name for page in PAGES for name in (page, 'zh/'+page))
expected.add('favicon.ico')
expected.update(f"assets/chakra/{name}.png" for name in (
    "approach", "desk", "framework", "hold", "map",
    "proposal", "resume", "revision", "unknown", "verified",
))
expected.update({'chakra.css','chakra.js','assets/portfolio/rosa-station.svg'})
expected.update({'mindaware.css', 'archive.css', 'reader.css', 'reader.js', 'navigate360.css', 'navigate360.js', 'portfolio-polish.css'})
expected.update({"assets/mindaware/session-ended.png", "assets/mindaware/appointment-report-menu.png"})
expected.update(["assets/mindaware/proposals/waiting.png", "assets/mindaware/proposals/ready.png", "assets/mindaware/proposals/calendar.png", "assets/mindaware/proposals/appointment.png", "assets/mindaware/proposals/form.png", "assets/mindaware/proposals/review.png"])
expected.update([f"assets/mindaware/details/ma-{key}.webp" for key in ('distribution', 'timeline', 'overview', 'actions', 'week', 'booking')])
expected.update([f"assets/mindaware/details/screen-{key}.webp" for key in ('dashboard', 'current-session', 'trends', 'improved-dashboard', 'calendar', 'menus')])
expected.update('assets/navigate360/' + name + '.jpg' for name in ('home', 'goal', 'advisor', 'confirm', 'mobile-goal', 'mobile-confirm', 'confirmation-sketch', 'research-affinity', 'ued', 'confirmation-detail', 'success-storyboard'))
expected.update({'lexflow.css','lexflow-case.css','lexflow-editorial.css','lexflow-case.js'})
expected.update('assets/lexflow/web/'+name+ext for name in ('home', 'intake', 'recommendation', 'clue', 'evidence') for ext in (".png", ".webp"))
expected.update({'localization.css','i18n.js','i18n-data.js','coming-soon.js'})
expected.update({'ink-character.css','ink-character.js'})
expected.update('assets/portfolio/ink/'+pose+'.webp' for pose in ('idle','look','walk','jump','sit','climb','surprise','sleep','climb-cycle','walk-cycle'))
expected.update('assets/portfolio/covers/'+name+'.webp' for name in (
    'wmmp-workbench', 'wmmp-panel', 'wmmp-inbox', 'wmmp-task', 'wmmp-statistics',
    'lexflow-clue', 'lexflow-recommendation', 'lexflow-evidence', 'navigate360-confirmation',
    'wmmp-exploration', 'navigate360-storyboard', 'navigate360-mobile',
))
actual={p.relative_to(ROOT).as_posix() for p in ROOT.rglob('*') if p.is_file()}
if actual!=expected:errors.append(f'Deployment allowlist mismatch: extra={sorted(actual-expected)}, missing={sorted(expected-actual)}')
for name in ['index.html','work.html','about.html']:
    if 'wuhan-marine-machinery.html' not in (ROOT/name).read_text():
        errors.append(f'{name}: missing existing Wuhan case-study entry')
if 'Coming soon.' in (ROOT/'index.html').read_text():
    errors.append('Home: stale Selected Work placeholder')
# Production metadata and sitemap must resolve to the approved public origin.
import xml.etree.ElementTree as ET
origin=ORIGIN+'/'
for name in site_pages:
    html=(ROOT/name).read_text()
    canonical=origin+('' if name=='index.html' else name)
    if f'<link rel="canonical" href="{canonical}">' not in html:
        errors.append(f'{name}: missing or incorrect canonical')
    share = share_pages.get(name.removeprefix('zh/'))
    if share:
        meta = pages[name].social
        for key, value in {'og:image': f'{origin}assets/portfolio/share/{share}-01.jpg',
                           'og:image:width': '1200', 'og:image:height': '630',
                           'og:image:type': 'image/jpeg', 'og:url': canonical}.items():
            if meta.get(key) != value:
                errors.append(f'{name}: incorrect {key}')
    for prop in ['og:title','og:description','og:url','og:image','og:image:alt']:
        if f'property="{prop}"' not in html:errors.append(f'{name}: missing {prop}')
try:
    locations={node.text for node in ET.parse(ROOT/'sitemap.xml').iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')}
    if locations!={origin+('' if name=='index.html' else name) for name in site_pages}:
        errors.append('Sitemap must contain exactly the localized canonical pages')
except (ET.ParseError,OSError) as exc:errors.append(f'Sitemap invalid: {exc}')
if f'Sitemap: {origin}sitemap.xml' not in (ROOT/'robots.txt').read_text():
    errors.append('robots.txt: missing production sitemap')
result={'pages':len(site_pages),'demo_pages':len(pages)-len(site_pages),'local_references_checked':checked,'errors':errors}
print(json.dumps(result,ensure_ascii=False,indent=2))
if errors:raise SystemExit(1)
