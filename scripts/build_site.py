"""Publish portfolio pages and branding from an explicit allowlist."""
import hashlib
import struct
import shutil
import json
from localize_site import CONTACTS, RESUMES, render, CATALOG, PAGES, route, ORIGIN, ROOT, SOURCE

out = ROOT / "dist"
pages = PAGES
case_images = ["workbench.png", "messages.png", "statistics.png", "management.png",
               "all-business.png", "safety-form.png", "exploration-01.png",
               "exploration-04.png", "foundations.png", "components.png",
               "original-workbench.jpg", "original-safety.jpg", "original-messages.jpg",
               "message-list.png", "message-detail.png", "validation-error.png", "discard-confirm.png", "process-record.png", "hazard-form.png", "notification-settings.png", "statistics-detail.png", "exploration-02.png", "exploration-03.png", "exploration-05.png", "exploration-06.png", "component-status-badge.png", "component-button.png", "component-text-field.png", "component-toggle.png", "prototype-workbench-2026-08-11.png"]
case_demo = ["index.html", "assets/index-ipdpVm6X.js", "assets/index-DQ4IFDZL.css",
             "assets/login-industrial-C9ytOitd.png", "assets/workbench-harbor-Bp7slw5B.png"]
assets = ["404.html", "robots.txt", "sitemap.xml", "styles.css", "site.js", "wmmp-case.css", "wmmp-case.js", "assets/portfolio/yp-monogram.png", "signature-motion.css", "signature-motion.js", "project-transitions.css", "project-transitions.js", "immersive-case.css", "immersive-case.js"]
share_images = ("home", "work", "wuhan", "lexflow", "navigate360", "mindaware")
assets += [f"assets/portfolio/share/{name}-01.jpg" for name in share_images]
assets += ["assets/mindaware/session-ended.png", "assets/mindaware/appointment-report-menu.png"]
assets += ["assets/mindaware/proposals/waiting.png", "assets/mindaware/proposals/ready.png", "assets/mindaware/proposals/calendar.png", "assets/mindaware/proposals/appointment.png", "assets/mindaware/proposals/form.png", "assets/mindaware/proposals/review.png"]
assets += [f"assets/mindaware/details/ma-{key}.webp" for key in ('distribution', 'timeline', 'overview', 'actions', 'week', 'booking')]
assets += [f"assets/mindaware/details/screen-{key}.webp" for key in ('dashboard', 'current-session', 'trends', 'improved-dashboard', 'calendar', 'menus')]
assets += [f"assets/chakra/{name}.png" for name in (
    "approach", "desk", "framework", "hold", "map",
    "proposal", "resume", "revision", "unknown", "verified",
)]
assets += ["chakra.css", "chakra.js", "assets/portfolio/rosa-station.svg"]
assets += ["localization.css", "i18n.js", "coming-soon.js"]
assets += ["assets/portfolio/yp-monogram-display.webp", "assets/portfolio/yp-favicon.png"]
assets += ["ink-character.css", "ink-character.js", "lexflow.css", "lexflow-case.css", "lexflow-editorial.css", "lexflow-case.js"]
assets += ["assets/lexflow/web/" + name + ext for name in ("home", "intake", "recommendation", "clue", "evidence") for ext in (".png", ".webp")]
assets += ["assets/portfolio/ink/" + pose + ".webp" for pose in ("idle", "look", "walk", "jump", "sit", "climb", "surprise", "sleep", "climb-cycle", "walk-cycle")]
assets += ["assets/portfolio/covers/" + name + ".webp" for name in (
    "wmmp-workbench", "wmmp-panel", "wmmp-inbox", "wmmp-task", "wmmp-statistics",
    "lexflow-clue", "lexflow-recommendation", "lexflow-evidence", "navigate360-confirmation",
    "wmmp-exploration", "navigate360-storyboard", "navigate360-mobile",
)]
assets += ["assets/wmmp/" + name for name in case_images]
assets += ["assets/wmmp/r6-" + screen + ".png" for screen in (
    "workbench", "messages", "statistics", "management",
    "message-inbox", "message-task", "safety-registration", "safety-rectification", "production-form",
    "required-state", "discard-state", "notification-settings", "statistics-trend", "statistics-breakdown",
)]
assets += ["assets/wmmp/" + name for name in (
    "editorial.css", "r6-workbench-task-overview.png", "figma-library-overview.png",
)]
assets.extend("assets/wmmp/inline/" + name + ".webp" for name in (
    "original-messages", "original-workbench", "r6-message-inbox", "r6-message-task",
    "r6-messages", "r6-safety-rectification", "r6-workbench-task-overview",
))
assets += ["assets/wmmp/demo/" + name for name in case_demo]
assets += ["assets/about/" + name for name in ("about.css", "portrait.webp", "portrait-small.webp", "model.webp", "footwear-sketch.webp", "sensory-garden-sketch.webp", "climb.webp", "detail.webp", "guitar.webp", "sim.webp", "snow.webp", "cat.webp", "steam-cs2.webp", "steam-apex.webp", "steam-wukong.webp", "steam-elden-ring.webp")]
assets += ['mindaware.css', 'archive.css', 'reader.css', 'reader.js', 'navigate360.css', 'navigate360.js', 'portfolio-polish.css']
assets.extend(RESUMES.values())
assets += ['assets/navigate360/' + name + '.jpg' for name in ('home', 'goal', 'advisor', 'confirm', 'mobile-goal', 'mobile-confirm', 'confirmation-sketch', 'research-affinity', 'ued', 'confirmation-detail', 'success-storyboard')]


def source_path(name):
    return (ROOT if name.startswith("assets/") else SOURCE) / name


for name in pages + assets:
    if not source_path(name).is_file():
        raise FileNotFoundError(name)
versions = {name: hashlib.sha256(source_path(name).read_bytes()).hexdigest()[:12]
            for name in [*RESUMES.values(), "mindaware.css", "archive.css", "reader.css", "reader.js", "chakra.css", "chakra.js", "styles.css", "site.js", "wmmp-case.css", "wmmp-case.js", "signature-motion.css", "signature-motion.js", "project-transitions.css", "project-transitions.js", "immersive-case.css", "immersive-case.js", "localization.css", "i18n.js", "coming-soon.js", "ink-character.css", "ink-character.js", "assets/wmmp/editorial.css", "assets/about/about.css", "lexflow.css", "lexflow-case.css", "lexflow-editorial.css", "lexflow-case.js", "navigate360.css", "navigate360.js", "portfolio-polish.css"]}
# Rebuild generated output so an older case study/image cannot survive locally
# or in a restored build cache. Source files outside dist are never removed.
if out.is_symlink():
    raise ValueError("Refusing to replace a symlinked output directory")
if out.exists():
    shutil.rmtree(out)
out.mkdir()
data = "window.portfolioTranslations=" + json.dumps(list(CATALOG.values()), ensure_ascii=False, separators=(",", ":")) + ";\n"
contacts = {lang: dict(provider=provider, email=email, resume=f"/{RESUMES[lang]}?v={versions[RESUMES[lang]]}")
            for lang, (provider, email) in CONTACTS.items()}
data += "window.portfolioContacts=" + json.dumps(contacts) + ";\n"
versions['i18n-data.js'] = hashlib.sha256(data.encode()).hexdigest()[:12]
(out / 'i18n-data.js').write_text(data)
for name in pages:
    for language in ['en', 'zh']:
        destination=out / ('zh' if language=='zh' else '') / name
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_text(render(source_path(name).read_text(), name, language, versions), encoding='utf-8')
for name in assets:
    destination = out / name
    destination.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(source_path(name), destination)
# Browsers request /favicon.ico when opening original images in a new tab.
icon = (out / "assets/portfolio/yp-favicon.png").read_bytes()
width, height = struct.unpack(">II", icon[16:24])
header = struct.pack("<HHHBBBBHHII", 0, 1, 1, width, height, 0, 0, 1, 32, len(icon), 22)
(out / "favicon.ico").write_bytes(header + icon)
print("Portfolio static website ready in", out)

# Generated from the same route definition; historic source sitemap remains preserved.
(out/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join('<url><loc>'+ORIGIN+route(page,lang)+'</loc></url>' for page in pages for lang in ['en','zh'])+'</urlset>\n')
