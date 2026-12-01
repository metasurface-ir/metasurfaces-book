(() => {
  'use strict';

  const radians = Math.PI / 180;
  const rectangle = (width, length, offset = 0) => [
    [-width / 2 + offset, -length / 2], [width / 2 + offset, -length / 2],
    [width / 2 + offset, length / 2], [-width / 2 + offset, length / 2],
  ];
  const arc = (radius, start, end, steps) => Array.from({ length: steps + 1 }, (_, step) => {
    const angle = start + (end - start) * step / steps;
    return [radius * Math.cos(angle), radius * Math.sin(angle)];
  });
  const ring = [
    ...arc(1.43, 0.39, 2 * Math.PI - 0.39, 48),
    ...arc(0.99, 2 * Math.PI - 0.39, 0.39, 48),
  ];
  const cross = [
    [-1.46, -.24], [-.24, -.24], [-.24, -1.16], [.24, -1.16],
    [.24, -.24], [1.46, -.24], [1.46, .24], [.24, .24],
    [.24, 1.16], [-.24, 1.16], [-.24, .24], [-1.46, .24],
  ];
  const slab = { paths: [rectangle(4.2, 3.8)], height: .42, colors: ['#c5e0f1', '#729ebc', '#9fc4dc'] };
  const metal = ['#f8d997', '#af7d36', '#d2a354'];
  const dielectric = ['#9be1df', '#317c89', '#54b0b3'];
  const patternHeight = .10;
  const rotated = angle => rectangle(2.85, .72).map(([x, y]) => [
    Math.cos(angle * radians) * x - Math.sin(angle * radians) * y,
    Math.sin(angle * radians) * x + Math.cos(angle * radians) * y,
  ]);
  const cells = {
    strip: [[rectangle(2.85, .72)], patternHeight,
      'The thin metal strip lies flat on the substrate. From above, compare its length with its width.',
      'نوار فلزی نازک روی زیرلایه نشسته است. از بالا به شکل نگاه کنید و طول و پهنای نوار را با هم بسنجید.'],
    ring: [[ring], patternHeight,
      'The metal ring has a gap. Rotate the model to see the two ends of the ring facing each other across that gap.',
      'حلقهٔ فلزی شکافی دارد. شکل را بچرخانید تا دو سر حلقه را روبه‌روی هم در دو طرف شکاف ببینید.'],
    cross: [[cross], patternHeight,
      'The cross has a longer arm along one axis. A top view makes the difference between the two lengths easier to see.',
      'بازوی صلیب در یک راستا بلندتر است. از بالا که نگاه کنید، تفاوت طول دو بازو را بهتر می‌بینید.'],
    post: [[rectangle(1.44, 1.24)], 1.1,
      'The dielectric post rises above the substrate. Its base and the top of the substrate share the same plane.',
      'ستون دی‌الکتریک از زیرلایه بالا آمده است و کف آن روی سطح بالایی زیرلایه می‌نشیند.'],
    patch: [[rectangle(2.30, 2.30)], patternHeight,
      'All four sides of the metal patch have the same length. The thin patch and thicker substrate are separate layers.',
      'چهار ضلع پچ فلزی هم‌اندازه‌اند. پچ نازک و زیرلایهٔ ضخیم‌تر دو لایهٔ جدا هستند.'],
    disk: [[arc(1.28, 0, 2 * Math.PI, 56).slice(0, -1)], patternHeight,
      'The circular footprint looks elliptical from an oblique angle. Rotate toward the top to see its symmetry.',
      'دیسک از نمای مایل بیضی به‌نظر می‌رسد. نما را به‌سمت بالا بچرخانید تا تقارن آن را ببینید.'],
    dipole: [[rectangle(1.2, .38, -.77), rectangle(1.2, .38, .77)], patternHeight,
      'The dipole consists of two metal arms with a gap between them. The arms lie on the same substrate plane.',
      'دوقطبی دو بازوی فلزی دارد که شکافی آن‌ها را از هم جدا می‌کند. هر دو بازو روی یک سطح از زیرلایه قرار دارند.'],
  };
  for (const angle of [0, 45, 90]) {
    cells['angle-' + angle] = [[rotated(angle)], patternHeight,
      'Only the in-plane angle changes. The rectangle keeps the same length and width at all three angles.',
      'فقط زاویهٔ چرخش در صفحه تغییر می‌کند. مستطیل در هر سه زاویه همان طول و پهنا را دارد.'];
  }

  // Orthographic projection keeps the footprint proportions independent of zoom.
  function projector(yaw, elevation) {
    const cx = Math.cos(yaw), sx = Math.sin(yaw);
    const cz = Math.cos(elevation), sz = Math.sin(elevation);
    return ([x, y, z]) => {
      const depth = sx * x + cx * y;
      return [cx * x - sx * y, sz * depth - cz * z, cz * depth + sz * z];
    };
  }

  function faces(paths, bottom, top, colors, project) {
    const output = [];
    for (const path of paths) {
      const lower = path.map(([x, y]) => project([x, y, bottom]));
      const upper = path.map(([x, y]) => project([x, y, top]));
      for (let i = 0; i < path.length; i++) {
        const next = (i + 1) % path.length;
        const edge = [upper[i], upper[next], lower[next], lower[i]];
        const [a, b, c] = edge;
        const facing = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
        if (facing >= 0) continue;
        const depth = edge.reduce((total, point) => total + point[2], 0) / 4;
        output.push({ points: edge, color: path[next][1] > path[i][1] ? colors[1] : colors[2],
          depth, outline: path.length <= 12 });
      }
      output.push({ points: upper, color: colors[0], depth: Infinity, outline: true });
    }
    return output.sort((a, b) => a.depth - b.depth);
  }

  const defaults = { yaw: -.50, elevation: .55, zoom: 1 };
  const galleries = { foundations: 'strip', resonators: 'patch', rotation: 'angle-0' };
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const params = new URLSearchParams(location.search);
  for (const viewer of document.querySelectorAll('.atom-viewer')) {
    const standalone = viewer.tagName === 'MAIN';
    const persian = viewer.lang === 'fa' || (standalone &&
      (params.get('lang') === 'fa' || location.pathname.includes('/fa/')));
    const variant = params.get('gallery');
    if (standalone && Object.hasOwn(galleries, variant)) viewer.dataset.gallery = variant;
    if (persian && standalone) {
      document.documentElement.lang = 'fa';
      document.documentElement.dir = 'rtl';
      document.title = 'نمای سه‌بعدی المان‌های فراسطح';
      viewer.setAttribute('aria-label', viewer.dataset.faLabel);
      for (const node of viewer.querySelectorAll('[data-fa]')) node.textContent = node.dataset.fa;
      for (const node of viewer.querySelectorAll('[data-fa-label]')) node.setAttribute('aria-label', node.dataset.faLabel);
    }
    const canvas = viewer.querySelector('canvas');
    const context = canvas.getContext('2d');
    const description = viewer.querySelector('[data-atom-description]');
    const material = viewer.querySelector('[data-atom-material]');
    const state = { ...defaults, cell: galleries[viewer.dataset.gallery], assembly: 'assembled', height: '1' };
    const visible = { slab: true, element: true };
    let pointer;

    function render() {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (!width || !height || !context) return;
      const resolution = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * resolution);
      canvas.height = Math.round(height * resolution);
      context.scale(resolution, resolution);
      context.clearRect(0, 0, width, height);
      const project = projector(state.yaw, state.elevation);
      const scaleZ = Number(state.height);
      const base = slab.height * scaleZ;
      const bottom = base + (state.assembly === 'exploded' ? .92 : 0);
      const [paths, thickness] = cells[state.cell];
      const floor = faces(slab.paths, 0, base, slab.colors, project);
      const component = faces(paths, bottom, bottom + thickness * scaleZ,
        state.cell === 'post' ? dielectric : metal, project);
      const points = [...floor, ...component].flatMap(face => face.points);
      const x = points.map(point => point[0]), y = points.map(point => point[1]);
      const left = Math.min(...x), right = Math.max(...x), top = Math.min(...y), lower = Math.max(...y);
      const scale = state.zoom * Math.min(width * .78 / (right - left), height * .74 / (lower - top), height / 3.8);
      const shiftX = width / 2 - scale * (left + right) / 2;
      const shiftY = height / 2 - scale * (top + lower) / 2;

      for (const face of [...(visible.slab ? floor : []), ...(visible.element ? component : [])]) {
        context.beginPath();
        for (const [px, py] of face.points) context.lineTo(shiftX + scale * px, shiftY + scale * py);
        context.closePath();
        context.fillStyle = face.color;
        context.fill();
        context.strokeStyle = face.outline ? '#132a4580' : face.color;
        context.lineWidth = .55;
        context.stroke();
      }
    }

    function refresh() {
      viewer.dataset.cell = state.cell;
      for (const key of ['cell', 'assembly', 'height']) {
        for (const button of viewer.querySelectorAll('[data-' + key + ']')) {
          button.setAttribute('aria-pressed', String(button.dataset[key] === state[key]));
        }
      }
      for (const button of viewer.querySelectorAll('[data-layer]')) {
        button.setAttribute('aria-pressed', String(visible[button.dataset.layer]));
      }
      const [,, english, farsi] = cells[state.cell];
      description.textContent = persian ? farsi : english;
      material.textContent = state.cell === 'post' ? (persian ? 'دی‌الکتریک' : 'Dielectric') : (persian ? 'فلز' : 'Metal');
      render();
    }

    function zoom(factor) {
      state.zoom = clamp(state.zoom * factor, .65, 2.4);
      render();
    }

    viewer.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      const data = button.dataset;
      if (data.zoom) {
        zoom(data.zoom === 'in' ? 1.16 : 1 / 1.16);
        return;
      }
      for (const key of ['cell', 'assembly', 'height']) {
        if (data[key]) state[key] = data[key];
      }
      if (data.layer) {
        if (event.shiftKey) {
          for (const layer of Object.keys(visible)) visible[layer] = layer === data.layer;
        } else {
          visible[data.layer] = !visible[data.layer];
        }
      }
      if ('reset' in data) {
        Object.assign(state, defaults, { assembly: 'assembled', height: '1' });
        visible.slab = visible.element = true;
      }
      refresh();
    });

    canvas.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      canvas.focus({ preventScroll: true });
      canvas.setPointerCapture(event.pointerId);
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    });
    canvas.addEventListener('pointermove', event => {
      if (pointer?.id !== event.pointerId) return;
      state.yaw += (event.clientX - pointer.x) * .012;
      state.elevation = clamp(state.elevation + (event.clientY - pointer.y) * .010, .14, 1.55);
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      render();
    });
    canvas.addEventListener('lostpointercapture', () => { pointer = undefined; });
    canvas.addEventListener('wheel', event => {
      if (document.activeElement !== canvas) return;
      event.preventDefault();
      zoom(event.deltaY < 0 ? 1.10 : 1 / 1.10);
    }, { passive: false });
    canvas.addEventListener('keydown', event => {
      const keys = { ArrowLeft: [-.13, 0], ArrowRight: [.13, 0], ArrowUp: [0, .13], ArrowDown: [0, -.13] };
      if (event.key === '+' || event.key === '=' || event.key === '-') {
        event.preventDefault();
        zoom(event.key === '-' ? 1 / 1.16 : 1.16);
      } else if (Object.hasOwn(keys, event.key)) {
        event.preventDefault();
        state.yaw += keys[event.key][0];
        state.elevation = clamp(state.elevation + keys[event.key][1], .14, 1.55);
        render();
      }
    });
    new ResizeObserver(render).observe(canvas);
    refresh();
  }
})();
