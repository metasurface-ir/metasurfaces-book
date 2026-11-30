(() => {
  'use strict';
  const { base, route, language } = document.currentScript.dataset;
  const root = document.documentElement;
  const fa = language === 'fa';
  const wide = matchMedia('(min-width: 66rem)');
  const controls = [...document.querySelectorAll('[data-toggle]')];
  const search = document.getElementById('search-input');

  function active(key) {
    if (key === 'theme') return root.dataset.theme === 'dark';
    if (key === 'outline' && !root.dataset.outline) return wide.matches;
    return root.dataset[key] !== 'off';
  }

  function refreshControls() {
    for (const button of controls) button.setAttribute('aria-pressed', String(active(button.dataset.toggle)));
  }

  for (const button of controls) {
    button.addEventListener('click', () => {
      const key = button.dataset.toggle;
      const value = key === 'theme' ? (active(key) ? 'light' : 'dark') : (active(key) ? 'off' : 'on');
      root.dataset[key] = value;
      try { localStorage.setItem('book-shell-' + key, value); } catch {}
      refreshControls();
    });
  }
  wide.addEventListener('change', refreshControls);
  refreshControls();
  const menu = document.getElementById('menu-button');
  if (fa) {
    menu?.setAttribute('aria-label', 'فهرست کتاب');
    search?.setAttribute('placeholder', 'جست‌وجو در کتاب');
    search?.setAttribute('aria-label', 'جست‌وجو در کتاب');
  } else {
    search?.setAttribute('placeholder', 'Search the book');
  }
  // Just the Docs listens for keyup. Treat paste and input-method edits like typing.
  search?.addEventListener('input', () => search.dispatchEvent(new KeyboardEvent('keyup', {bubbles: true})));
  const article = document.querySelector('.chapter-body');
  if (article) {
    const blocks = [...article.querySelectorAll('.katex-display')];
    for (const block of blocks) {
      // A boxed result can contain multiple independent expressions in a
      // single KaTeX fragment. A wide authored space gives a safe break point.
      for (const fragment of block.querySelectorAll('.katex-html > .base')) {
        const atoms = [...fragment.children];
        const strut = fragment.querySelector(':scope > .strut');
        let current = fragment;
        for (const [index, atom] of atoms.entries()) {
          const isGap = atom.classList.contains('mspace') &&
            Number.parseFloat(atom.style.marginRight) >= 1 &&
            index > 1 && index < atoms.length - 1;
          if (isGap) {
            const next = fragment.cloneNode(false);
            if (strut) next.append(strut.cloneNode(true));
            atom.classList.add('equation-gap');
            current.after(atom, next);
            current = next;
          } else if (current !== fragment) {
            current.append(atom);
          }
        }
      }
      const fragments = [...block.querySelectorAll('.katex-html > .base')];
      // The renderer's fragments give us break points between terms.
      for (const fragment of fragments.slice(1)) fragment.before(document.createElement('wbr'));
    }
    let lastWidth;
    function fitEquations(force = false) {
      if (!force && article.clientWidth === lastWidth) return;
      lastWidth = article.clientWidth;
      for (const block of blocks) {
        const formula = block.querySelector('.katex');
        const visual = formula?.querySelector('.katex-html');
        if (!visual || !block.clientWidth) continue;
        formula.style.zoom = '';
        block.classList.remove('wrap-equation');
        // KaTeX centers the visual spans, so measure both edges. The
        // accessible MathML and the TeX annotation remain untouched.
        const rects = [...visual.children]
          .filter(span => !span.classList.contains('tag'))
          .map(span => span.getBoundingClientRect())
          .filter(rect => rect.width);
        if (!rects.length) continue;
        let width = Math.max(...rects.map(rect => rect.right)) -
          Math.min(...rects.map(rect => rect.left));
        const available = block.clientWidth - 4;
        if (width <= available || available < 1) continue;
        if (visual.querySelector('wbr')) {
          block.classList.add('wrap-equation');
          width = Math.max(...rects.map(rect => rect.width));
        }
        if (width > available) formula.style.zoom = String(available / width);
      }
    }
    new ResizeObserver(() => fitEquations()).observe(article);
    document.fonts.ready.then(() => fitEquations(true));
    article.addEventListener('toggle', () => fitEquations(true), true);
    fitEquations();
  }

  const config = document.getElementById('book-routing');
  if (config) {
    const { legacy, anchors } = JSON.parse(config.textContent);
    let id = location.hash.slice(1);
    try { id = decodeURIComponent(id); } catch {}
    if (legacy?.[id]) {
      location.replace(base + '/' + legacy[id] + '/' + location.search + location.hash);
      return;
    }
    try { sessionStorage.setItem('book-language', language); } catch {}
    for (const link of document.querySelectorAll('.languages a')) {
      link.addEventListener('click', () => {
        let section = location.hash.slice(1);
        try { section = decodeURIComponent(section); } catch {}
        if (!section && anchors.length) {
          section = anchors.filter(anchor => {
            const target = document.getElementById(anchor);
            return target && target.getBoundingClientRect().top <= 330;
          }).sort((first, second) => document.getElementById(second).getBoundingClientRect().top -
            document.getElementById(first).getBoundingClientRect().top)[0];
        }
        if (section && (anchors.includes(section) || route === 'unit-cell-workshop')) link.hash = section;
      });
    }
  }

  // These buttons came from the content renderer. Its React handlers are
  // replaced here while the generated source and output remain in the page.
  for (const button of document.querySelectorAll('article button[title="Copy to Clipboard"]')) button.remove();

  for (const pre of document.querySelectorAll('.chapter-body pre')) {
    // The original viewer's code-copy UI depended on React.
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'btn chapter-copy';
    copy.textContent = fa ? 'کپی کد' : 'Copy code';
    copy.addEventListener('click', async () => {
      await navigator.clipboard.writeText(pre.innerText);
      copy.textContent = fa ? 'کپی شد' : 'Copied';
    });
    pre.before(copy);
  }

  const wavesWorkshops = [...document.querySelectorAll('.chapter02-workshop-frame iframe')];
  if (wavesWorkshops.length) {
    const syncWorkshopTheme = () => {
      for (const frame of wavesWorkshops) {
        const frameRoot = frame.contentDocument?.documentElement;
        if (frameRoot) frameRoot.dataset.theme = active('theme') ? 'dark' : 'light';
      }
    };
    for (const frame of wavesWorkshops) frame.addEventListener('load', syncWorkshopTheme);
    new MutationObserver(syncWorkshopTheme).observe(root, {attributes: true, attributeFilter: ['data-theme']});
    syncWorkshopTheme();
  }

  for (const lab of document.querySelectorAll('.chapter-body iframe:not(.workshop-frame)')) {

    function fitLab() {
      const body = lab.contentDocument?.body;
      if (!body?.firstElementChild) return;
      const fit = () => {
        const height = Math.ceil(body.getBoundingClientRect().height) + 2;
        if (height > 20) lab.style.height = height + 'px';
      };
      new ResizeObserver(fit).observe(body);
      fit();
    }
    lab.addEventListener('load', fitLab);
    if (lab.contentDocument?.readyState === 'complete') fitLab();
  }

  if (route !== 'unit-cell-workshop') return;
  const frame = document.querySelector('.workshop-frame');
  const workshopLink = [...document.querySelectorAll('.site-nav a')].find(link =>
    new URL(link.href).pathname.replace(/\/$/, '').endsWith('/unit-cell-workshop'));
  if (!frame || !workshopLink) return;
  let items = [];
  let resizeObserver;
  let pendingScroll = false;

  function syncTheme() {
    if (frame.contentDocument?.documentElement) {
      frame.contentDocument.documentElement.dataset.theme = active('theme') ? 'dark' : 'light';
    }
  }

  function activate(hash) {
    for (const link of items) {
      if (link.hash === hash) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  function scrollToSection(hash) {
    const section = frame.contentDocument?.getElementById(hash.slice(1));
    if (!section) return;
    const header = document.querySelector('.main-header').getBoundingClientRect();
    const offset = Math.max(0, Math.min(header.height, header.bottom)) + 12;
    window.scrollTo({ top: scrollY + frame.getBoundingClientRect().top + section.getBoundingClientRect().top - offset });
    activate(hash);
  }

  function syncScroll() {
    pendingScroll = false;
    const edge = 100 - frame.getBoundingClientRect().top;
    let visible = '';
    for (const link of items) {
      const section = frame.contentDocument?.getElementById(link.hash.slice(1));
      if (section && section.getBoundingClientRect().top <= edge) visible = link.hash;
    }
    activate(visible);
  }

  async function ready() {
    const doc = frame.contentDocument;
    const rail = doc?.getElementById('rail');
    if (!rail || rail.dataset.mergedIntoBook) return;
    rail.dataset.mergedIntoBook = 'true';
    syncTheme();
    function fit() {
      frame.style.height = Math.ceil(doc.body.getBoundingClientRect().height) + 'px';
    }
    resizeObserver?.disconnect();
    resizeObserver = new ResizeObserver(fit);
    resizeObserver.observe(doc.body);
    fit();

    const response = await fetch(base + '/assets/workshop-outline.json');
    const outline = await response.json();
    const list = document.createElement('ul');
    list.id = 'workshop-sections';
    list.className = 'nav-list workshop-nav';
    items = outline.map(([hash, title]) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      li.className = 'nav-list-item';
      a.className = 'nav-list-link';
      a.href = hash;
      a.textContent = title;
      a.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        history.pushState(null, '', hash);
        scrollToSection(hash);
      });
      li.append(a);
      list.append(li);
      return a;
    });
    const expander = document.createElement('button');
    expander.type = 'button';
    expander.className = 'nav-list-expander btn-reset';
    expander.setAttribute('aria-controls', list.id);
    expander.setAttribute('aria-label', fa ? 'بخش‌های کارگاه' : 'Workshop sections');
    expander.setAttribute('aria-expanded', 'true');
    expander.innerHTML = '<svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><use href="#svg-arrow-right"></use></svg>';
    expander.addEventListener('click', () => {
      list.hidden = !list.hidden;
      list.style.display = list.hidden ? 'none' : 'block';
      expander.setAttribute('aria-expanded', String(!list.hidden));
    });
    list.style.display = 'block';
    workshopLink.parentElement.prepend(expander);
    workshopLink.after(list);
    if (location.hash) requestAnimationFrame(() => scrollToSection(location.hash));
    else syncScroll();
  }

  frame.addEventListener('load', ready);
  if (frame.contentDocument?.readyState === 'complete') ready();
  new MutationObserver(syncTheme).observe(root, {attributes: true, attributeFilter: ['data-theme']});
  addEventListener('hashchange', () => scrollToSection(location.hash));
  addEventListener('scroll', () => {
    if (pendingScroll) return;
    pendingScroll = true;
    requestAnimationFrame(syncScroll);
  }, {passive: true});
})();
