"""Wrap MyST's static article HTML in Just the Docs layouts.

The intermediate site and publication output are generated under _build.
Use the checked-in table of contents and bilingual route manifest as the source
for navigation. Notebook execution, math, resources and citations stay with MyST.
"""
import argparse
from collections import Counter
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
from urllib.parse import urljoin, urlsplit, urlunsplit

from bs4 import BeautifulSoup, SoupStrainer
import yaml


ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT / '_build'
THEME = ROOT / 'templates' / 'just-the-docs'
SOURCE = BUILD / 'html'
PUBLISH = BUILD / 'pages'
BASE = os.environ.get('BASE_URL', '').rstrip('/')
LANGUAGES = ('en', 'fa')
WORKSHOP = 'unit-cell-workshop'
WORKSHOP_HUBS = {
    'waves-workshop-01': ['chapter02-workshop-1', 'chapter02-workshop-2'],
    'floquet-workshop': ['chapter04-floquet', 'chapter04-optical-array'],
    'synthesis-workshop': ['synthesis-workshop'],
}
WORKSHOP_REDIRECT = 'waves-workshop-02'
FULL_SYNTHESIS_ASSET = 'synthesis-workshop-full'
ATOM_VIEWER = 'meta-atom-3d'
ATOM_GALLERIES = {
    'foundations-section-02': {'meta-atom-gallery': 'foundations'},
    'unit-cell-section-02': {'resonator-geometries': 'resonators', 'rotated-meta-atoms': 'rotation'},
}
DIGITS = str.maketrans('0123456789', '۰۱۲۳۴۵۶۷۸۹')
FIGURE_LABEL = re.compile(r'(?<!\w)(?:Figure|شکل)\s+(\d+)[.٫–-](\d+)([a-z]|\s+(?:الف|ب))?(?!\w)', re.I)
SECTION_LABEL = re.compile(r'^\d+(?:[.٫]\d+)+(?=\s)')
READING_SECTION_PREFIXES = (
    'foundations-section-', 'waves-section-', 'unit-cell-section-',
    'floquet-section-', 'synthesis-section-',
)
COURSE_LINKS = {'learning-path', 'syllabus', 'workshops'}
RESOURCE_GROUPS = {'syllabus': 'orientation', 'index-1': 'computational-investigations'}


def read_json(path):
    return json.loads(path.read_text(encoding='utf-8'))


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding='utf-8', newline='\n')


def title_text(heading):
    return heading.get_text(' ', strip=True)


def workshop_assets(route, lang):
    if route == 'synthesis-workshop' and lang == 'fa':
        return [FULL_SYNTHESIS_ASSET]
    return WORKSHOP_HUBS.get(route, [])


def nav_rows(toc, files):
    """Flatten the authored tree, preserving chapter ownership and hierarchy."""
    rows = []

    def visit(entries, parent=None, chapter=None):
        for entry in entries:
            filename = entry.get('file')
            title = entry.get('title')
            if filename:
                route = files[filename]
                match = re.match(r'chapters/(\d{2})-', filename)
                if parent is None and match:
                    chapter_number = int(match[1])
                else:
                    chapter_number = chapter
                row = dict(route=route, nav_title=title, parent_route=parent,
                           number=chapter_number, chapter_root=bool(match and parent is None),
                           source=filename)
                # MyST must export these pages for existing lab links. The
                # published chapter navigation omits them and their search rows.
                if (chapter_number is not None and filename.endswith('.ipynb')) or route == WORKSHOP_REDIRECT:
                    row['hidden'] = True
                if parent in RESOURCE_GROUPS.values():
                    if parent == 'orientation' and route in COURSE_LINKS:
                        row['parent_route'] = None
                    else:
                        row['nav_exclude'] = True
            else:
                routes = {files[child['file']] for child in entry['children']}
                route, = (group for resource, group in RESOURCE_GROUPS.items() if resource in routes)
                row = dict(route=route, nav_title=title, parent_route=parent, number=None,
                           group=True, nav_exclude=True)
            rows.append(row)
            visit(entry.get('children', []), route, row['number'])

    visit(toc)
    if len({row['route'] for row in rows}) != len(rows):
        raise ValueError('Duplicate navigation route')
    return rows


def read_interactive(edition, lang, name):
    source = edition / 'interactives' / f'{name}.html'
    interactive = BeautifulSoup(source.read_bytes(), 'lxml', from_encoding='utf-8').main
    if interactive is None:
        raise ValueError(f'Missing interactive markup for {name}')
    interactive.name = 'div'
    interactive['lang'] = lang
    if lang == 'fa':
        if interactive.has_attr('data-fa-label'):
            interactive['aria-label'] = interactive['data-fa-label']
        for node in interactive.select('[data-fa]'):
            node.string = node['data-fa']
        for node in interactive.select('[data-fa-label]'):
            node['aria-label'] = node['data-fa-label']
    return interactive


def remove_frame(frame):
    placeholder = frame.find_parent('figure') or frame
    placeholder.decompose()


def is_reading_lesson(route, chapter, title):
    number = SECTION_LABEL.match(title)
    return (
        route.startswith(READING_SECTION_PREFIXES)
        and number is not None
        and int(re.split(r'[.٫]', number[0], maxsplit=1)[0]) == chapter
    )


def extract(edition, lang, route, routes, chapter):
    path = edition / route / 'index.html'
    soup = BeautifulSoup(path.read_bytes(), 'lxml', parse_only=SoupStrainer('article'))
    article = soup.select_one('article')
    if article is None or article.h1 is None:
        raise ValueError(f'Missing article or title in {path}')
    title = title_text(article.h1)
    reading_lesson = is_reading_lesson(route, chapter, title)
    for node in article.find_all(recursive=False):
        classes = node.get('class', [])
        if node.get('id') in {'skip-to-frontmatter', 'skip-to-article'} or set(classes) & {
            'hidden', 'lg:col-margin-right', 'myst-footer-links', 'myst-backmatter-parts'
        }:
            node.decompose()
    outline = []
    for heading in article.select('h2[id],h3[id]'):
        for link in heading.find_all('a', recursive=False):
            if link.get('href') == '#' + heading['id']:
                link.decompose()
        if not heading.find_parent(['details', 'aside']):
            outline.append({'id': heading['id'], 'label': title_text(heading)})
        if reading_lesson and (heading_text := heading.select_one('.heading-text')):
            first = next(heading_text.strings, '')
            if number := SECTION_LABEL.match(first):
                label = soup.new_tag('span', attrs={'class': 'section-number'})
                label.string = number[0]
                first.replace_with(label, first[number.end():])
    # The MyST theme normally sizes these decorative SVGs. The links and
    # their accessible labels carry through to Just the Docs on their own.
    for icon in article.select('a > svg.link-icon[aria-hidden="true"]'):
        icon.decompose()
    for link in article.select('a[href]'):
        url = urlsplit(link['href'])
        if not url.netloc and url.path.rstrip('/') in routes:
            link['href'] = urlunsplit(('', '', url.path.rstrip('/') + '/', url.query, url.fragment))
    # Standalone labs remain served at their original URLs. Remove the MyST
    # inline aspect-ratio sizing so the book's own responsive layout can fit them.
    for block in article.select('div.overflow-x-auto > .katex-display'):
        block.parent['class'] = ['book-equation-content']
        block.parent.parent['class'] = ['book-equation']
    for frame in article.select('iframe'):
        frame.attrs.pop('style', None)
        frame.attrs.pop('height', None)
        if frame.parent.name == 'div':
            frame.parent.attrs.pop('style', None)
    classes = ['chapter-body']
    if reading_lesson:
        classes.append('reading-lesson')
    if route == WORKSHOP:
        classes.append('workshop-body')
        frame = article.iframe
        if frame is None:
            raise ValueError('Missing workshop iframe')
        article.clear()
        article.append(frame.extract())
        frame['class'] = ['workshop-frame']
        frame['loading'] = 'eager'
        frame['scrolling'] = 'no'
    article['class'] = classes
    embedded = ''
    if route in WORKSHOP_HUBS:
        assets = workshop_assets(route, lang)
        for frame in article.select('iframe[src]'):
            src = urlsplit(frame['src'])
            name = Path(src.path).stem
            if name not in assets:
                continue
            workshop = read_interactive(edition, lang, name)
            workshop['data-book-workshop'] = ''
            if name == 'synthesis-workshop':
                workshop['data-synthesis'] = src.query.removeprefix('activity=')
            if name == FULL_SYNTHESIS_ASSET:
                outline.extend({'id': heading['id'], 'label': title_text(heading)}
                               for heading in workshop.select('.unit-heading h2[id], .resource-block h3[id]'))
            placeholder = frame.find_parent('figure') or frame
            placeholder.replace_with(workshop)
        # MyST exports headings as direct article children. Keep each complete
        # activity together with its directions and original links.
        section = None
        for node in list(article.children):
            if getattr(node, 'name', None) == 'h2':
                section = soup.new_tag('section', attrs={'class': 'workshop-section'})
                node.insert_before(section)
            if section is not None:
                section.append(node.extract())
    if route in ATOM_GALLERIES:
        for label, gallery in ATOM_GALLERIES[route].items():
            viewer = read_interactive(edition, lang, ATOM_VIEWER)
            viewer['data-gallery'] = gallery
            viewer['role'] = 'region'
            for node in viewer.select('[id]'):
                node['id'] = f'{label}-{node["id"]}'
            canvas = viewer.canvas
            canvas['aria-describedby'] = ' '.join(f'{label}-{ref}' for ref in canvas['aria-describedby'].split())
            figure = article.find('figure', id=label)
            image = figure.find('img', recursive=False)
            details = soup.new_tag('details', attrs={'class': 'atom-static-gallery'})
            summary = soup.new_tag('summary')
            summary.string = 'نمای دوبعدی شکل' if lang == 'fa' else 'Original 2D figure'
            details.append(summary)
            image.insert_before(viewer, details)
            details.append(image.extract())
        for frame in article.select('iframe[src*="meta-atom-3d.html"]'):
            remove_frame(frame)
    return title, outline, article, embedded


def figure_key(match):
    chapter, number, suffix = match.groups()
    suffix = (suffix or '').strip().lower()
    return int(chapter), int(number), {'الف': 'a', 'ب': 'b'}.get(suffix, suffix)


def link_figures(content, rows, base, lang):
    """Keep authored figure numbers and give unnumbered figures chapter labels."""
    tags = BeautifulSoup('', 'lxml')
    figures = []
    reserved = set()
    for row in rows:
        chapter = row['number']
        article = content[row['route']][2]
        if chapter is None or article is None:
            continue
        for caption in article.select('figure.fig-figure > figcaption:first-of-type'):
            figure_href = f'#{caption.parent.get("id")}'
            text = next((node for node in caption.strings
                         if node.strip() and not node.find_parent('a', href=figure_href)), '')
            match = FIGURE_LABEL.match(text)
            key = figure_key(match) if match else None
            if key:
                reserved.add(key[:2])
            figures.append((row['route'], chapter, caption, text, match, key))

    next_number = Counter()
    targets = {}
    figure_links = {}
    for route, chapter, caption, text, match, key in figures:
        if key is None:
            next_number[chapter] += 1
            while (chapter, next_number[chapter]) in reserved:
                next_number[chapter] += 1
            key = (chapter, next_number[chapter], '')
            number = f'{chapter}.{key[1]}'
            label = f'شکل {number.translate(DIGITS)}' if lang == 'fa' else f'Figure {number}'
        else:
            label = match[0]
        anchor = f'figure-{key[0]}-{key[1]}{key[2]}'
        link = tags.new_tag('a', href=f'#{anchor}')
        link['class'] = 'figure-number'
        link.string = label
        marker = tags.new_tag('span', id=anchor)
        marker['class'] = 'figure-anchor'
        caption.parent.insert(0, marker)
        existing_number = caption.find('a', href=f'#{caption.parent.get("id")}')
        if match:
            if existing_number:
                existing_number.decompose()
            text.insert_before(link)
            text.replace_with(text[match.end():])
        elif existing_number:
            existing_number.replace_with(link, ' · ')
        else:
            text_parent = text.parent if text else caption
            text_parent.insert(0, ' · ')
            text_parent.insert(0, link)
        if match:
            targets.setdefault(key, []).append(f'{base}{route_href(route)}#{anchor}')
        if figure_id := caption.parent.get('id'):
            figure_links[f'{base}{route_href(route)}#{figure_id}'] = label

    for route, (_, _, article, _) in content.items():
        if article is None:
            continue
        if 'reading-lesson' in article['class']:
            # Authors can use a stable figure label. Display the number assigned
            # to that figure in this edition, including after figures move.
            origin = f'{base}{route_href(route)}'
            for link in article.select('p a[href], li a[href], dd a[href]'):
                if link.find_parent('figcaption'):
                    continue
                label = figure_links.get(urljoin(origin, link['href']))
                text = link.get_text(strip=True)
                if label and (text in {'Figure', 'شکل'} or FIGURE_LABEL.fullmatch(text)):
                    link.string = label
                    link['class'] = link.get('class', []) + ['figure-reference']
        for text in article.find_all(string=FIGURE_LABEL):
            if text.find_parent(['a', 'figcaption', 'code', 'pre', 'math', 'style', 'script']):
                continue
            if not text.find_parent(['p', 'li', 'dd']):
                continue
            position = 0
            for match in FIGURE_LABEL.finditer(text):
                references = targets.get(figure_key(match), [])
                if len(references) != 1:
                    continue
                link = tags.new_tag('a', href=references[0])
                link['class'] = 'figure-reference'
                link.string = match[0]
                text.insert_before(text[position:match.start()])
                text.insert_before(link)
                position = match.end()
            if position:
                text.replace_with(text[position:])


def workshop_outline(edition, lang):
    path = edition / 'interactives/metasurface-chapter-3.html'
    soup = BeautifulSoup(path.read_bytes(), 'html.parser')
    items = []
    for i, link in enumerate(soup.select('#rail nav a[href^="#"]')[1:], 1):
        number = f'3.7.{i}'
        if lang == 'fa':
            number = number.translate(DIGITS)
        items.append([link['href'], f'{number} {title_text(link.select_one("span:last-child"))}'])
    if not items:
        raise ValueError('Workshop navigation is empty')
    return items


def route_href(route):
    return f'/{route}/' if route else '/'


def prepare(edition, lang, rows, all_routes, legacy, shared_anchors, stage):
    base = BASE + ('/fa' if lang == 'fa' else '')
    content = {}
    for row in rows:
        route = row['route']
        if row.get('group'):
            content[route] = (row['nav_title'], [], None, '')
        else:
            content[route] = extract(edition, lang, route, all_routes, row['number'])
    link_figures(content, rows, base, lang)
    labels = {row['route']: row['nav_title'] or content[row['route']][0] for row in rows}

    shutil.copytree(THEME, stage, dirs_exist_ok=True, ignore=shutil.ignore_patterns('rollout.yml'))
    config = {
        'title': 'Metasurface.ir', 'theme': 'just-the-docs', 'lang': lang,
        'baseurl': base, 'book_base': BASE, 'search_enabled': True,
        'heading_anchors': False, 'color_scheme': 'light',
        'compress_html': {'ignore': {'envs': 'all'}},
        'search': {'focus_shortcut_key': 'k'},
        'favicon_ico': '/assets/brand/metasurface-mark.ico',
    }
    write(stage / '_config.yml', yaml.safe_dump(config, allow_unicode=True))
    write(stage / 'assets' / 'workshop-outline.json', json.dumps(workshop_outline(edition, lang), ensure_ascii=False))

    real_rows = [row for row in rows if not (row.get('nav_exclude') or row.get('hidden'))]
    positions = {row['route']: i for i, row in enumerate(real_rows)}
    by_route = {row['route']: row for row in rows}
    for order, row in enumerate(rows, 1):
        route = row['route']
        title, outline, article, embedded = content[route]
        chapter = row['number']
        attrs = {
            'title': labels[route], 'heading': title, 'layout': 'chapter',
            'route': route, 'permalink': f'/{route}/' if route else '/',
            'nav_order': order, 'has_toc': bool(row.get('group')),
            'render_with_liquid': False, 'outline': outline, 'workshop': route == WORKSHOP,
            'chapter_home': row.get('chapter_root', False),
            'interactives': [ATOM_VIEWER] if route in ATOM_GALLERIES else workshop_assets(route, lang),
            'workshop_hub': route in WORKSHOP_HUBS,
            'legacy': legacy.get(route, {}), 'shared_anchors': shared_anchors.get(route, []),
        }
        if route == WORKSHOP_REDIRECT:
            attrs['redirect_to'] = base + '/waves-workshop-01/#interface'
        if route in WORKSHOP_HUBS:
            paragraph = article.find('p', recursive=False)
            if paragraph is not None:
                attrs['workshop_intro'] = title_text(paragraph)
                paragraph.decompose()
        reading_lesson = article is not None and 'reading-lesson' in article['class']
        if (lang == 'en' or reading_lesson) and (number := SECTION_LABEL.match(title)):
            attrs['section_number'] = number[0]
            attrs['heading'] = title[number.end():].lstrip()
        parent = row['parent_route']
        if row.get('hidden'):
            attrs.update(nav_exclude=True, search_exclude=True)
        elif row.get('nav_exclude'):
            attrs['nav_exclude'] = True
            if row.get('group'):
                target = 'learning-path' if route == 'orientation' else 'index-1'
                attrs.update(search_exclude=True, redirect_to=base + route_href(target))
        elif parent is not None:
            attrs['parent'] = labels[parent]
            grandparent = by_route[parent]['parent_route']
            if grandparent is not None:
                attrs['grand_parent'] = labels[grandparent]
        if row.get('chapter_root'):
            children = [item for item in real_rows if item['parent_route'] == route]
            actions = []
            if children:
                actions.append((children[0]['route'], 'شروع مطالعه' if lang == 'fa' else 'Start reading'))
            if chapter == 2:
                actions.append(('waves-workshop-01', 'کارگاه فراسطوح فصل ۲' if lang == 'fa' else 'Chapter 2 workshop'))
            elif chapter == 3:
                actions.append((WORKSHOP, 'کارگاه فراسطوح فصل ۳' if lang == 'fa' else 'Chapter 3 workshop'))
            elif chapter == 4:
                actions.append(('floquet-workshop', 'کارگاه فراسطوح فصل ۴' if lang == 'fa' else 'Chapter 4 workshop'))
            elif chapter == 5:
                actions.append(('synthesis-workshop', 'کارگاه فراسطوح فصل ۵' if lang == 'fa' else 'Chapter 5 workshop'))
            lab = next((item for item in children if item['source'].startswith('labs/')), None)
            if lab:
                actions.append((lab['route'], 'آزمایشگاه محاسباتی' if lang == 'fa' else 'Computational lab'))
            attrs['actions'] = [{'href': route_href(target), 'label': label} for target, label in actions]
        if route in positions:
            i = positions[route]
            for key, offset in [('previous', -1), ('next', 1)]:
                if 0 <= i + offset < len(real_rows):
                    neighbor = real_rows[i + offset]['route']
                    attrs[key] = {'href': route_href(neighbor), 'title': labels[neighbor]}
        filename = (route or 'index') + '.html'
        body = embedded + (str(article) if article is not None else '')
        write(stage / filename, '---\n' + yaml.safe_dump(attrs, allow_unicode=True, width=180) + '---\n' + body)


def build_theme():
    manifest = read_json(ROOT / 'translations' / 'languages.json')
    files = {row['source']: row['route'] for row in manifest['pages']}
    translations = {
        str(Path(row['translation']).relative_to(Path('translations/fa'))).replace('\\', '/'): row['route']
        for row in manifest['pages']
    }
    all_routes = {
        BASE + prefix + '/' + row['route'] for row in manifest['pages'] for prefix in ('', '/fa')
    }
    legacy = {
        chapter['parent_route']: {anchor: section['route'] for section in chapter['sections'] for anchor in section['anchors']}
        for chapter in read_json(ROOT / 'translations' / 'chapter-sections.json')
    }
    anchor_pattern = re.compile(r'^\(([a-z0-9-]+)\)=$', re.M)
    anchors = {}
    for row in manifest['pages']:
        if row['source'].endswith('.md'):
            anchors[row['route']] = sorted(
                set(anchor_pattern.findall((ROOT / row['source']).read_text(encoding='utf-8'))) &
                set(anchor_pattern.findall((ROOT / row['translation']).read_text(encoding='utf-8')))
            )
            if row['route'] == 'synthesis-workshop':
                full = BeautifulSoup((ROOT / 'interactives' / f'{FULL_SYNTHESIS_ASSET}.html').read_bytes(),
                                     'lxml', from_encoding='utf-8')
                anchors[row['route']] = sorted(
                    set(anchor_pattern.findall((ROOT / row['source']).read_text(encoding='utf-8'))) &
                    {heading['id'] for heading in full.select('h2[id]')}
                )

    for lang, book_map in [('en', files), ('fa', translations)]:
        edition = SOURCE / ('fa' if lang == 'fa' else '')
        toc = yaml.safe_load((ROOT / ('translations/fa' if lang == 'fa' else '') / 'myst.yml').read_text(encoding='utf-8'))['project']['toc']
        rows = nav_rows(toc, book_map)
        count = Counter(row['number'] for row in rows if not row.get('group'))
        if set(book_map.values()) != {row['route'] for row in rows if not row.get('group')}:
            raise ValueError(f'{lang} navigation does not match the bilingual manifest')
        stage = BUILD / f'just-the-docs-source-{lang}'
        if stage.exists():
            shutil.rmtree(stage)
        prepare(edition, lang, rows, all_routes, legacy, anchors, stage)
        dest = BUILD / f'just-the-docs-{lang}'
        # Invoked through Bundler on CI. Calling the Ruby executable also
        # supports Windows RubyInstaller without requiring a shell command.
        subprocess.run(['ruby', '-rbundler/setup', '-e', 'load Gem.bin_path("jekyll", "jekyll")',
                        '--', 'build', '--source', str(stage), '--destination', str(dest)], check=True, cwd=ROOT)
        write(dest / 'book-routes.json', json.dumps(rows, ensure_ascii=False))
        print(f'{lang}: {sum(count.values())} rendered book pages', flush=True)


def assemble(full=False):
    rollout = yaml.safe_load((THEME / 'rollout.yml').read_text(encoding='utf-8'))
    full = full or rollout['chapters'] == 'all'
    selected = set() if full else set(rollout['chapters'])
    if rollout.get('shared'):
        selected.add(None)
    if PUBLISH.exists():
        shutil.rmtree(PUBLISH)
    shutil.copytree(SOURCE, PUBLISH)
    for lang in LANGUAGES:
        rendered = BUILD / f'just-the-docs-{lang}'
        edition = PUBLISH / ('fa' if lang == 'fa' else '')
        rows = read_json(rendered / 'book-routes.json')
        shutil.copytree(rendered / 'assets', edition / 'assets', dirs_exist_ok=True)
        for row in rows:
            if full or row['number'] in selected:
                target = edition / row['route'] / 'index.html'
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(rendered / row['route'] / 'index.html', target)
        notebook_source = ROOT if lang == 'en' else BUILD / 'persian-source'
        for row in rows:
            filename = row.get('source', '')
            if filename.endswith('.ipynb'):
                target = edition / filename
                target.parent.mkdir(exist_ok=True)
                shutil.copyfile(notebook_source / filename, target)
        info = read_json(edition / 'build-info.json')
        info['theme'] = 'just-the-docs'
        info['themed_chapters'] = sorted({row['number'] for row in rows
                                          if row['number'] is not None and (full or row['number'] in selected)})
        write(edition / 'build-info.json', json.dumps(info, indent=2) + '\n')
    print(f'Publication files: {PUBLISH}', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--assemble-only', action='store_true', help='Reuse the generated Jekyll files')
    parser.add_argument('--full', action='store_true', help='Verify all routes regardless of branch rollout stage')
    args = parser.parse_args()
    if not args.assemble_only:
        build_theme()
    assemble(full=args.full)
