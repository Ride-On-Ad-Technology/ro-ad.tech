#!/usr/bin/env python3
"""Check this static site with Python's standard library. No server required."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import re
import sys

ROOT = Path(__file__).resolve().parent.parent

class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.path = path
        self.ids = set()
        self.links = []
        self.title = ''
        self.in_title = False
        self.description = ''
        self.h1 = 0
        self.current = False
        self.feed(path.read_text())
    def handle_starttag(self, tag, pairs):
        attrs = dict(pairs)
        if 'id' in attrs:
            if attrs['id'] in self.ids:
                errors.append(f'{self.path.name}: duplicate id {attrs["id"]}')
            self.ids.add(attrs['id'])
        if tag == 'title':
            self.in_title = True
        if tag == 'h1':
            self.h1 += 1
        if tag == 'meta' and attrs.get('name') == 'description':
            self.description = attrs.get('content', '').strip()
        if attrs.get('aria-current') == 'page':
            self.current = True
        for key in ('href', 'src', 'poster'):
            if key in attrs:
                self.links.append(attrs[key])
    def handle_endtag(self, tag):
        if tag == 'title':
            self.in_title = False
    def handle_data(self, data):
        if self.in_title:
            self.title += data

def shared(text, kind):
    if kind == 'nav':
        match = re.search(r'<nav class="nav".*?</nav>', text, re.S)
    else:
        match = re.search(r'<footer\b.*?</footer>', text, re.S)
    if not match:
        return None
    return re.sub(r'\saria-current="[^"]+"', '', match.group())

errors = []
pages = {path.resolve(): Page(path) for path in sorted(ROOT.glob('*.html'))}
reference = (ROOT / 'index.html').read_text()
titles = set()
descriptions = set()
for path, page in pages.items():
    text = path.read_text()
    for kind in ('nav', 'footer'):
        actual = shared(text, kind)
        if not actual or actual != shared(reference, kind):
            errors.append(f'{path.name}: missing or differing {kind}')
    if not page.title.strip():
        errors.append(f'{path.name}: missing title')
    elif page.title in titles:
        errors.append(f'{path.name}: duplicate title')
    titles.add(page.title)
    if not page.description:
        errors.append(f'{path.name}: missing description')
    elif page.description in descriptions:
        errors.append(f'{path.name}: duplicate description')
    descriptions.add(page.description)
    if page.h1 != 1:
        errors.append(f'{path.name}: expected one h1, got {page.h1}')
    if path.name != '404.html' and not page.current:
        errors.append(f'{path.name}: missing current-page mark')
    for link in page.links:
        if link == '#':
            errors.append(f'{path.name}: href="#"')
            continue
        target = urlsplit(link)
        if target.scheme or target.netloc:
            continue
        if target.path.startswith('/'):
            errors.append(f'{path.name}: root-relative link {link}')
            continue
        dest = (path.parent / unquote(target.path)).resolve() if target.path else path
        if not dest.is_relative_to(ROOT):
            errors.append(f'{path.name}: local link leaves site: {link}')
        elif not dest.is_file():
            errors.append(f'{path.name}: broken local link {link}')
        elif target.fragment and (dest not in pages or unquote(target.fragment) not in pages[dest].ids):
            errors.append(f'{path.name}: broken anchor {link}')

old_email = 'hello@' + 'road.example'
for path in ROOT.iterdir():
    if path.suffix in ('.html', '.js', '.css', '.md') and old_email in path.read_text():
        errors.append(f'{path.name}: old email')
if errors:
    print('\n'.join(errors), file=sys.stderr)
    sys.exit(1)
print(f'Checked {len(pages)} pages: links, anchors, shared navigation/footer, metadata, h1s and email passed.')
