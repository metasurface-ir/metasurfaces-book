"""Build both editions from one checkout; shared numerical sources are never forked.

Run with the book environment's Python after installing requirements.txt.
BASE_URL may be empty or a project path such as /metasurfaces-book.
"""
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from urllib.parse import urljoin, urlparse
from localize_chapter02 import export
from render_numerical_explorer import render
from render_design_studies import render as render_design
from render_tunable_explorer import render as render_tunable
from render_communications_explorer import render as render_communications
from render_measurement_explorer import render as render_measurement
from localize_chapter03_workshop import WORKSHOP_ASSET, WORKSHOP_ROUTE, localize_workshop

ROOT = Path(__file__).resolve().parents[1]
BASE = os.environ.get('BASE_URL', '').rstrip('/')
STAGE = ROOT / '_build' / 'persian-source'


def run_book(directory, base):
    env = dict(os.environ, BASE_URL=base)
    subprocess.run([sys.executable, '-m', 'jupyter_book', 'build', '--html', '--strict', '--ci'],
                   cwd=directory, env=env, check=True)


def copy_tree(source, target):
    shutil.copytree(source, target, dirs_exist_ok=True)


def prepare_persian():
    # Delete only our generated staging directory inside this checkout's _build.
    if STAGE.resolve().parent != (ROOT / '_build').resolve():
        raise RuntimeError('Unsafe staging path')
    if STAGE.exists():
        shutil.rmtree(STAGE)
    STAGE.mkdir(parents=True)
    for name in ('assets', 'data', 'simulations', 'styles', 'downloads', 'interactives'):
        copy_tree(ROOT / name, STAGE / name)
    for name in ('references.bib', 'requirements-labs.txt'):
        shutil.copy2(ROOT / name, STAGE / name)
    copy_tree(ROOT / 'translations' / 'fa', STAGE)
    # Reuse the already downloaded theme; the two editions use the same version.
    theme = ROOT / '_build/templates'
    if theme.is_dir():
        copy_tree(theme, STAGE / '_build/templates')
    # Numerical cells and saved numerical outputs always come from the English source.
    # Students edit only the Persian Markdown-cell sources in the translation notebook.
    manifest = json.loads((ROOT / 'translations/languages.json').read_text(encoding='utf-8'))
    for row in manifest['pages'] + manifest.get('download_notebooks', []):
        if not row['source'].endswith('.ipynb'):
            continue
        original = json.loads((ROOT / row['source']).read_text(encoding='utf-8'))
        translated = json.loads((ROOT / row['translation']).read_text(encoding='utf-8'))
        assert len(original['cells']) == len(translated['cells'])
        for i, cell in enumerate(original['cells']):
            assert cell['cell_type'] == translated['cells'][i]['cell_type']
            if cell['cell_type'] == 'code':
                original['cells'][i] = cell
            else:
                original['cells'][i]['source'] = translated['cells'][i]['source']
        # This annotation explains shared English plot/table labels in the Persian edition.
        (STAGE / row['source']).write_text(json.dumps(original, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    export(STAGE)
    render(STAGE / 'interactives/numerical-explorer.html', language='fa')
    render_design(STAGE / 'interactives/design-studies.html', language='fa')
    render_tunable(STAGE / 'interactives/tunable-explorer.html', language='fa')
    render_communications(STAGE / 'interactives/communications-explorer.html', language='fa')
    render_measurement(STAGE / 'interactives/measurement-explorer.html', language='fa')
    # Model drawings share one implementation, with Persian labels selected by lang.
    for name in ('unit-cell-explorer.html', 'synthesis-explorer.html', 'foundations-explorer.html', 'floquet-explorer.html'):
        path = STAGE / 'interactives' / name
        value = path.read_text(encoding='utf-8').replace('<html lang="en">', '<html lang="fa">', 1)
        path.write_text(value, encoding='utf-8', newline='\n')
    # Localized bundles preserve their original shared code/data and filenames.
    # Replace only notebook narratives with the assembled executable notebooks.
    import zipfile
    for name in ('chapter-01-foundations.zip', 'chapter-03-unit-cell.zip', 'chapter-05-synthesis.zip', 'chapter-06-numerical.zip', 'chapter-07-tunable.zip', 'chapter-08-communications.zip', 'chapter-09-measurement.zip', 'design-studies.zip'):
        with zipfile.ZipFile(ROOT / 'downloads' / name) as original:
            with zipfile.ZipFile(STAGE / 'downloads' / name, 'w', compression=zipfile.ZIP_DEFLATED) as translated_zip:
                for item in original.infolist():
                    path = STAGE / item.filename
                    contents = path.read_bytes() if path.is_file() and (item.filename.startswith(('notebooks/', 'assets/')) or item.filename in ('downloads/chapter-01-report-template.md', 'interactives/numerical-explorer.html', 'interactives/unit-cell-explorer.html', 'interactives/synthesis-explorer.html', 'interactives/foundations-explorer.html')) else original.read(item)
                    if item.filename == 'START-HERE.md':
                        contents = ('# بستهٔ فارسی کتاب فراسطوح\n\nکل بسته را استخراج و ساختار پوشه‌ها را حفظ کنید. متن دفترچه فارسی و کد و داده با مرجع انگلیسی مشترک است. راهنمای اجرای اصلی در ادامه آمده است.\n\n').encode('utf-8') + contents
                    translated_zip.writestr(item, contents)


def decorate(output, language):
    manifest = json.loads((ROOT / 'translations/languages.json').read_text(encoding='utf-8'))
    target_base = BASE + ('/fa' if language == 'fa' else '')
    anchors = {}
    for row in manifest['pages']:
        if not row['source'].endswith('.md'):
            continue
        en = (ROOT / row['source']).read_text(encoding='utf-8')
        fa = (ROOT / row['translation']).read_text(encoding='utf-8')
        shared = set(re.findall(r'^\(([a-z0-9-]+)\)=$', fa, re.M))
        labels = [label for label in re.findall(r'^\(([a-z0-9-]+)\)=$', en, re.M) if label in shared]
        if labels:
            anchors[row['route']] = labels
    section_map = json.loads((ROOT / 'translations/chapter-sections.json').read_text(encoding='utf-8'))
    legacy_sections = {chapter['parent_route']: {anchor: section['route']
                       for section in chapter['sections'] for anchor in section['anchors']}
                       for chapter in section_map}
    config = {'base': BASE, 'language': language, 'routes': [p['route'] for p in manifest['pages']], 'anchors': anchors,
              'legacySections': legacy_sections}
    sidebar_startup = (ROOT / 'styles/sidebar-startup.js').read_text(encoding='utf-8')
    favicon = f'<link rel="icon" type="image/svg+xml" href="{target_base}/assets/brand/metasurface-mark.svg" />'
    for path in output.rglob('*.html'):
        if 'interactives' in path.parts or 'build' in path.relative_to(output).parts:
            continue
        text = path.read_text(encoding='utf-8')
        if '<html' not in text:
            continue
        # The theme hydrates its document root as English. Apply Persian direction
        # after hydration, avoiding a React document mismatch and lost styles.
        tags = (f'<script id="book-language-config" type="application/json">{json.dumps(config, ensure_ascii=False)}</script>'
                f'<script defer src="{target_base}/bilingual.js"></script>')
        # Useful metadata is present in the static HTML, before JavaScript/hydration.
        relative = path.relative_to(output).as_posix()
        route = '' if relative == 'index.html' else relative.removesuffix('/index.html').removesuffix('.html')
        if language == 'en' and manifest['default'] == 'fa' and relative == 'index.html':
            home = json.dumps(BASE + '/fa/')
            default_language = (
                "<script>(()=>{"
                "if(new URLSearchParams(location.search).get('lang')==='en')return;"
                "try{if(sessionStorage.getItem('book-language')==='en')return;}catch{}"
                f"location.replace({home}+location.search+location.hash);"
                "})();</script>"
            )
            text = text.replace('<head>', '<head>' + default_language, 1)
        if route == WORKSHOP_ROUTE:
            tags += f'<script defer src="{target_base}/interactives/book-workshop-navigation.js" data-language="{language}"></script>'
        text = text.replace('</body>', tags + '</body>', 1)
        if route in config['routes']:
            links = ''.join(f'<link rel="alternate" hreflang="{lang}" href="{BASE}{"/fa" if lang == "fa" else ""}/{route + "/" if route else ""}"/>' for lang in ('en', 'fa'))
            text = text.replace('</head>', links + f'<script>{sidebar_startup}</script></head>', 1)
        path.write_text(text, encoding='utf-8', newline='\n')
    for name in ('bilingual.js', 'bilingual.css'):
        shutil.copy2(ROOT / 'styles' / name, output / name)
    font_css = (ROOT / 'styles/book-fonts.css').read_text(encoding='utf-8')
    if language == 'fa':
        font_css = font_css.replace('html[lang=fa]', ':root')
    (output / 'book-fonts.css').write_text(font_css, encoding='utf-8', newline='\n')
    copy_tree(ROOT / 'assets/fonts', output / 'assets/fonts')
    copy_tree(ROOT / 'assets/brand', output / 'assets/brand')
    for interactive in (output / 'interactives').glob('*.html'):
        value = interactive.read_text(encoding='utf-8')
        if interactive.name == WORKSHOP_ASSET:
            workshop_fonts = '<link rel="stylesheet" href="../book-fonts.css">' if language == 'fa' else ''
            value = localize_workshop(value, language).replace('</head>', workshop_fonts + favicon + '</head>', 1)
        else:
            value = value.replace('</head>', f'<link rel="stylesheet" href="../book-fonts.css">{favicon}</head>', 1)
        interactive.write_text(value, encoding='utf-8', newline='\n')
    # Persian layout must be correct before JavaScript or React starts. Keep the
    # document attributes untouched for hydration, but apply direction in CSS.
    bilingual_css = (output / 'bilingual.css').read_text(encoding='utf-8')
    if language == 'fa':
        bilingual_css = 'html{direction:rtl}\n' + bilingual_css.replace('html[lang=fa]', 'html')
        (output / 'bilingual.css').write_text(bilingual_css, encoding='utf-8', newline='\n')
    theme_css = output / 'myst-theme.css'
    theme_text = theme_css.read_text(encoding='utf-8')
    # Avoid an extra stylesheet request on every document navigation.
    theme_text = theme_text.replace('@import url("./bilingual.css");', bilingual_css)
    theme_text = theme_text.replace('@import url("./book-fonts.css");', font_css)
    theme_css.write_text(theme_text, encoding='utf-8', newline='\n')
    # Resolve imports at the deployed theme URL, not at styles/book.css.
    # Reject paths outside this edition even if a permissive local server serves them.
    for href in re.findall(r'@import\s+url\([\"\x27]?([^\"\x27)]+)', theme_css.read_text(encoding='utf-8')):
        resolved = urlparse(urljoin(f'https://book.invalid{target_base}/myst-theme.css', href))
        if resolved.netloc != 'book.invalid':
            continue
        prefix = target_base + '/'
        if not resolved.path.startswith(prefix):
            raise RuntimeError(f'Stylesheet import escapes edition prefix: {href}')
        if not (output / resolved.path[len(prefix):]).is_file():
            raise RuntimeError(f'Missing stylesheet import: {href}')


def main():
    subprocess.run([sys.executable, str(ROOT / 'scripts/validate_translations.py')], check=True)
    subprocess.run([sys.executable, str(ROOT / 'scripts/check_notebook_provenance.py')], check=True)
    subprocess.run([sys.executable, str(ROOT / 'scripts/export_figure_provenance.py'), '--check'], check=True)
    run_book(ROOT, BASE)
    decorate(ROOT / '_build/html', 'en')
    prepare_persian()
    run_book(STAGE, BASE + '/fa')
    decorate(STAGE / '_build/html', 'fa')
    output = ROOT / '_build/html/fa'
    if output.exists():
        # This is our generated language output, never an authored directory.
        assert output.resolve().parent == (ROOT / '_build/html').resolve()
        shutil.rmtree(output)
    copy_tree(STAGE / '_build/html', output)
    revision = subprocess.run(['git', 'rev-parse', 'HEAD'], cwd=ROOT, capture_output=True, text=True, check=True).stdout.strip()
    dirty = bool(subprocess.run(['git', 'status', '--porcelain', '--untracked-files=normal'], cwd=ROOT, capture_output=True, text=True, check=True).stdout.strip())
    identity = dict(version=(ROOT / 'VERSION').read_text(encoding='utf-8').strip(),
                    source_commit=revision, source_modified=dirty, built_utc=datetime.now(timezone.utc).isoformat(),
                    scope='Static book built from saved scientific outputs; see the source review and audit records.')
    for edition in (ROOT / '_build/html', output):
        (edition / 'build-info.json').write_text(json.dumps(identity, indent=2) + '\n', encoding='utf-8')
    print('Built English and Persian editions in _build/html')


if __name__ == '__main__':
    main()
