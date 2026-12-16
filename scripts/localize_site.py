"""Reviewed shared strings -> indexable localized static pages (no dependencies)."""
from html.parser import HTMLParser
from html import escape
from pathlib import Path
import json, re
ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT
ORIGIN='https://yixiaopeng.com'
PAGES=['index.html','work.html','about.html','wuhan-marine-machinery.html','lexflow.html','navigate360.html','chakra.html','mindaware.html']
CATALOG=json.loads((SOURCE/'locales/catalog.json').read_text())
TRANSLATIONS={v['en']:v['zh'] for v in CATALOG.values()}
# A Chinese label can correspond to several English originals. Preserve the
# reviewed wording only where the runtime reverse lookup would lose it.
SOURCE_INDEX={entry['en']:str(i) for i,entry in enumerate(CATALOG.values())}
REVERSE={zh:en for en,zh in TRANSLATIONS.items() if en!=zh}
def needs_source(value):
    key=normalize(value)
    return key in TRANSLATIONS and REVERSE.get(TRANSLATIONS[key],key)!=key

def normalize(s):return re.sub(r'\s+',' ',s).strip()
def translated(s,lang):
    key=normalize(s)
    if not key or not re.search('[A-Za-z]',key):return s
    if key not in TRANSLATIONS:raise ValueError('Missing reviewed translation: '+key)
    return s if lang=='en' else s[:len(s)-len(s.lstrip())]+TRANSLATIONS[key]+s[len(s.rstrip()):]
def route(page,lang):return ('/zh/' if lang=='zh' else '/')+('' if page=='index.html' and lang=='en' else page)
CONTACTS = {
    'en': ('gmail', 'pengyixiaoshaw@gmail.com'),
    'zh': ('qq', '1277113023@qq.com'),
}
RESUMES = {'en': 'assets/about/yixiao-peng-resume.pdf', 'zh': 'assets/about/yixiao-peng-resume-zh.pdf'}

def contact_emails_markup(language):
    provider, address = CONTACTS[language]
    return (f'<div class="contact-email" data-email="{provider}"><a class="email" href="mailto:{address}">'
            f'{address} <span aria-hidden="true">↗</span></a></div>')

def companion_markup():
    return ('<div class="ink-companion" aria-hidden="true" hidden>'
            '<img src="/assets/portfolio/ink/idle.webp" width="296" height="760" alt="" aria-hidden="true" '
            'draggable="false" decoding="async"></div>')
class LocalizedPage(HTMLParser):
    def __init__(self,source,page,lang,versions):
        super().__init__(convert_charrefs=True);self.parts=[];self.skip=0;self.navs=[];self.page=page;self.lang=lang;self.versions=versions;self.feed(source)
    def handle_decl(self,d):self.parts.append('<!'+d+'>')
    def handle_comment(self,d):
        if d.strip() == 'portfolio-contact-emails':
            self.parts.append(contact_emails_markup(self.lang))
        else:
            self.parts.append('<!--'+d+'-->')
    def handle_startendtag(self,t,a):self.handle_starttag(t,a)
    def handle_starttag(self,t,attrs):
        a=dict(attrs)
        if t=='nav':self.navs.append(a.get('id')=='primary-navigation')
        if t=='html':a['lang']='zh-Hans' if self.lang=='zh' else 'en'
        if t in ('script','style'):self.skip+=1
        for key in ('alt','title','aria-label','data-in','data-out'):
            if a.get(key):a[key]=translated(a[key],self.lang)
        if t=='meta' and (a.get('name')=='description' or a.get('property') in ('og:title','og:description','og:image:alt')):a['content']=translated(a['content'],self.lang)
        if (t=='link' and a.get('rel')=='canonical') or (t=='meta' and a.get('property')=='og:url'):
            a['href' if t=='link' else 'content']=ORIGIN+route(self.page,self.lang)
        if a.get('href') == RESUMES['en']:
            a['href'] = RESUMES[self.lang]
        for key in ('href','src'):
            value=a.get(key,'')
            if not value or value.startswith(('#','/','http:','https:','mailto:','data:')):continue
            path,sep,fragment=value.partition('#')
            if path in PAGES:a[key]=route(path,self.lang)+(sep+fragment if sep else '')
            else:a[key]='/'+value
            if value in self.versions:a[key]+='?v='+self.versions[value]
        if t=='head':
            self.parts.append('<head>');return
        if t=='script' and a.get('src','').startswith('/site.js'):
            # Collapse the mobile menu before first paint, with links as the load-failure fallback.
            self.parts.append('<script>document.documentElement.classList.add("menu-enabled");</script>')
            a['onerror']="document.documentElement.classList.remove('menu-enabled')"
            self.parts.append('<script src="/i18n-data.js?v='+self.versions['i18n-data.js']+'" defer></script><script src="/i18n.js?v='+self.versions['i18n.js']+'" defer></script>')
        self.parts.append('<'+t+''.join(' '+k+('="'+escape(v,quote=True)+'"' if v is not None else '') for k,v in a.items())+'>')
    def handle_endtag(self,t):
        if t in ('script','style'):self.skip-=1
        if t=='body' and self.page in ('index.html', 'about.html'):
            self.parts.append(companion_markup())
        if t=='head':
            self.parts.append(f'<link rel="stylesheet" href="/portfolio-polish.css?v={self.versions["portfolio-polish.css"]}">')
            if self.page in ('index.html', 'about.html'):
                self.parts.append(f'<link rel="stylesheet" href="/ink-character.css?v={self.versions["ink-character.css"]}">')
                self.parts.append(f'<script src="/ink-character.js?v={self.versions["ink-character.js"]}" defer></script>')
            for lang in ('en','zh'):
                self.parts.append('<link rel="alternate" hreflang="'+('zh-Hans' if lang=='zh' else 'en')+'" href="'+ORIGIN+route(self.page,lang)+'">')
            self.parts.append('<link rel="alternate" hreflang="x-default" href="'+ORIGIN+route(self.page,'en')+'"><meta property="og:locale" content="'+('zh_CN' if self.lang=='zh' else 'en_US')+'"><link rel="stylesheet" href="/localization.css?v='+self.versions['localization.css']+'">')
            self.parts.append(f'<link rel="stylesheet" href="/archive.css?v={self.versions["archive.css"]}">')
            if self.page in ('lexflow.html', 'wuhan-marine-machinery.html', 'navigate360.html', 'chakra.html', 'about.html', 'mindaware.html'):
                self.parts.append(f'<link rel="stylesheet" href="/reader.css?v={self.versions["reader.css"]}"><script defer src="/reader.js?v={self.versions["reader.js"]}"></script>')
            if self.page == 'work.html':
                self.parts.append(f'<script src="/coming-soon.js?v={self.versions["coming-soon.js"]}" defer></script>')
        if t=='nav' and self.navs.pop():
            self.parts.append('<span class="language-switch" role="group" aria-label="'+('语言' if self.lang=='zh' else 'Language')+'">'+''.join('<a data-language="'+l+'" href="'+route(self.page,l)+'" lang="'+('zh-Hans' if l=='zh' else 'en')+'"'+(' aria-current="true"' if l==self.lang else '')+'>'+label+'</a>' for l,label in [('en','EN'),('zh','中文')])+'</span>')
        self.parts.append('</'+t+'>')
    def handle_data(self,d):
        if not self.skip and self.lang=='zh' and needs_source(d):
            # An adjacent comment survives nested inline markup without adding a layout box.
            self.parts.append('<!--source:'+SOURCE_INDEX[normalize(d)]+'-->')
        self.parts.append(d if self.skip else escape(translated(d,self.lang),quote=False))


# The source templates list Wuhan, LexFlow, Navigate360, the V4 feature and MindAware.
# Use one order for the directory, project numbers and keyboard reading order.
LISTING_ORDER = {'en': (3, 0, 2, 1, 4), 'zh': (0, 3, 1, 2, 4)}


def project_listing(source, page, lang):
    order = LISTING_ORDER[lang]
    home = page == 'index.html'
    start = '<nav id="case-guide"' if home else '<nav class="work-project-index"'
    prefix, nav = source.split(start)
    nav, rest = nav.split('</nav>', 1)
    items = re.findall(r'<div>.*?</div>' if home else r'<a .*?</a>', nav, re.S)
    if len(items) != len(order):
        raise ValueError(f'Unexpected project index in {page}')
    ordered = [items[i] for i in order]
    if home:
        ordered = [re.sub(r'>0[1-9]</span>', f'>{n:02}</span>', item)
                   for n, item in enumerate(ordered, 1)]
    nav = nav[:nav.index(items[0])] + '\n    '.join(ordered) + '\n'

    wrapper, cards = rest.split('<div class="folio-grid">')
    feature_tag = '<a class="rosa-card"' if home else '<article class="rosa-entry"'
    end_tag = '</a>' if home else '</article>'
    grid, feature = cards.split(feature_tag, 1)
    feature, tail = feature.split(end_tag, 1)
    if lang == 'zh':
        feature = feature.replace('id="rosa-title">Chakra Solutions<',
                                  'id="rosa-title">Chakra Solutions | AI product strategy and UX design externship<')
    else:
        feature = feature.replace('loading="lazy"', 'fetchpriority="high"')
    grid, closing = grid.rsplit('</div>', 1)
    wuhan, lexflow, navigate, mindaware = re.split(r'(?=  <a class="plate (?:lexflow|navigate360|mindaware)")', grid)
    if lang == 'en':
        wuhan = wuhan.replace('loading="eager"', 'loading="lazy"')
    cards = [wuhan, lexflow, navigate, feature_tag + feature + end_tag + '\n', mindaware]
    ordered_cards = [re.sub(r'>0[1-9]</span>', f'>{n:02}</span>', cards[i], count=1)
                     for n, i in enumerate(order, 1)]
    # Only the English feature precedes the grid. In Chinese it spans row two.
    lead = ordered_cards.pop(0) if order[0] == 3 else ''
    return (prefix + start + nav + '</nav>' + wrapper + lead +
            '<div class="folio-grid">' + ''.join(ordered_cards) + '</div>' + closing + tail)


def render(source, page, lang, versions):
    if page in ('index.html', 'work.html'):
        source = project_listing(source, page, lang)
    return ''.join(LocalizedPage(source,page,lang,versions).parts)
