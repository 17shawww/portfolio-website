"""Check the generated review markup. Runtime behavior still needs a browser."""
from collections import Counter
from html.parser import HTMLParser
from xml.etree import ElementTree as ET

from localize_site import normalize, translated


# Pair each command with its destination. Checking only the set of edges would
# miss a swap between "Back" and "Confirm send" on the same screen.
ACTIONS = {
    'draft': {'Hold with controller': 'hold', 'Request revision': 'edit',
              'Check v1 for sending': 'check'},
    'hold': {'Resume with simulated voice': 'draft', 'Resume on screen': 'draft'},
    'check': {'Request revision': 'edit', 'Back to draft': 'draft'},
    'edit': {'Review recipient and version': 'confirm', 'Hold v2': 'hold2'},
    'hold2': {'Resume with simulated voice': 'edit', 'Resume on screen': 'edit'},
    'confirm': {'Confirm send · Sam · v2': 'pending', 'Back to v2': 'edit',
                'Simulate a recipient change': 'mismatch'},
    'mismatch': {'Restore Sam and recheck': 'edit'},
    'pending': {'View request status': 'done'},
    'done': {'Restart example': 'draft'},
}


class ReviewParser(HTMLParser):
    """Build only the review subtree, preserving HTML boolean attributes."""
    def __init__(self):
        super().__init__()
        self.scripts = []
        self.root = ET.Element('root')
        self.stack = [self.root]

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'script' and (attrs.get('src') or '').partition('?')[0] == '/chakra.js':
            self.scripts.append(attrs)
        if len(self.stack) == 1 and attrs.get('id') != 'review':
            return
        node = ET.SubElement(self.stack[-1], tag, attrs)
        if tag not in ('br', 'hr', 'img', 'input', 'wbr', 'source'):
            self.stack.append(node)

    def handle_endtag(self, tag):
        if len(self.stack) > 1 and self.stack[-1].tag == tag:
            self.stack.pop()

    def handle_data(self, data):
        if len(self.stack) > 1:
            ET.SubElement(self.stack[-1], 'text').text = data


def text(node):
    return normalize(''.join(node.itertext())) if node is not None else ''


def check_review(html, lang):
    parser = ReviewParser()
    parser.feed(html)
    root = parser.root
    errors = []

    def tr(label):
        return translated(label, lang)

    def components(name):
        return [el for el in root.iter() if name in el.get('class', '').split()]

    if len(parser.scripts) != 1 or 'defer' not in parser.scripts[0]:
        errors.append('expected one deferred review script')

    live = components('rosa-live')
    static = components('rosa-static')
    if len(live) != 1 or len(static) != 1:
        return ['expected one interactive review and one static summary']
    live, static = live[0], static[0]
    summary = static.find('ol')
    ancestors = {child: parent for parent in root.iter() for child in parent}

    def hidden(node):
        while node is not None:
            if 'hidden' in node.attrib:
                return True
            node = ancestors.get(node)
        return False

    if 'hidden' not in live.attrib or not text(summary) or hidden(summary):
        errors.append('without JS only the static walkthrough should be visible')

    steps = live.findall('.//*[@data-step]')
    if set(steps) != set(root.findall('.//*[@data-step]')):
        errors.append('review stage outside the interactive region')
    if Counter(s.get('data-step') for s in steps) != Counter(ACTIONS.keys()):
        errors.append('missing, duplicate or unknown review stage')
    controls = set()
    for step in steps:
        key = step.get('data-step')
        heading = step.find('h3')
        if not text(heading) or heading.get('tabindex') != '-1':
            errors.append(f'{key}: missing focusable state heading')
        buttons = step.findall('.//button')
        controls.update(buttons)
        if any('hidden' in b.attrib or 'rosa-actions' not in ancestors[b].get('class', '').split()
               for b in buttons):
            errors.append(f'{key}: button outside the action group or permanently hidden')
        expected = Counter((tr(label), dest) for label, dest in ACTIONS.get(key, {}).items())
        if Counter((text(b), b.get('data-next')) for b in buttons) != expected:
            errors.append(f'{key}: wrong command or transition')
        if any(b.get('type') != 'button' or 'disabled' in b.attrib for b in buttons):
            errors.append(f'{key}: expected usable non-submit controls')

        if key in ('pending', 'done'):
            title = 'Send not yet confirmed' if key == 'pending' else 'Send confirmed'
            rows = [(text(row.find('dt')), text(row.find('dd'))) for row in step.findall('dl/div')]
            if text(heading) != tr(title) or rows != [
                (tr('Request 08'), tr('Received')), (tr('Reply delivery'), tr('Unverified'))
            ]:
                errors.append(f'{key}: inconsistent receipt, send or delivery status')

    if controls != set(root.iter('button')) or controls != set(root.findall('.//*[@data-next]')):
        errors.append('review controls must belong to the hidden interactive steps')
    return errors
