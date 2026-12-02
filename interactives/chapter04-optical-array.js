(() => {
  const root = document.querySelector("[data-optical-array]");
  if (!root) return;

  const fa = root.lang === "fa";
  const t = (en, persian) => fa ? persian : en;
  const formatters = [0, 1, 2, 3].map(digits => new Intl.NumberFormat(fa ? "fa-IR" : "en", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    useGrouping: false,
  }));
  function format(value, digits = 0) {
    return formatters[digits].format(Math.abs(value) < .5 * 10 ** -digits ? 0 : value);
  }

  const tau = 2 * Math.PI;
  const wavelength = 1.55;
  const tolerance = 1e-10;
  const radians = angle => angle * Math.PI / 180;
  const degrees = angle => angle * 180 / Math.PI;
  const direction = angle => Math.sin(radians(angle));
  const angleOf = u => degrees(Math.asin(Math.max(-1, Math.min(1, u))));
  const wrap = phase => phase - tau * Math.round(phase / tau);

  const get = selector => root.querySelector(selector);
  const fields = Object.fromEntries([...root.querySelectorAll("input")].map(input => [input.name, input]));
  const outputs = Object.fromEntries([...root.querySelectorAll("output")].map(output => [output.dataset.arrayOutput, output]));
  const readings = Object.fromEntries([...root.querySelectorAll("[data-array-result]")].map(item => [item.dataset.arrayResult, item]));
  const pattern = get("[data-array-pattern]").getContext("2d");
  const ruler = get("[data-array-orders]").getContext("2d");
  const phasors = get("[data-array-phasors]").getContext("2d");
  const orderButtons = get("[data-array-order-buttons]");
  const traceButton = get("[data-array-trace]");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const font = fa ? "Vazirmatn, Tahoma, sans-serif" : "system-ui, sans-serif";
  let theme, model, orderKey;
  let animationId = 0;

  // Directly sum the same normalized vectors that are drawn in the lower panel.
  function addPhasors(phaseStep, count, steps = count, visit) {
    const step = wrap(phaseStep);
    let x = 0;
    let y = 0;
    for (let n = 0; n < steps; n++) {
      const nextX = x + Math.cos(n * step) / count;
      const nextY = y + Math.sin(n * step) / count;
      if (visit) visit(x, y, nextX, nextY, n);
      x = nextX;
      y = nextY;
    }
    return { x, y };
  }

  function power(phaseStep, count) {
    const { x, y } = addPhasors(phaseStep, count);
    return Math.min(1, x * x + y * y);
  }

  function halfPowerOffset(count) {
    let a = 0;
    let b = tau / count;
    for (let i = 0; i < 30; i++) {
      const next = (a + b) / 2;
      if (power(next, count) > .5) a = next;
      else b = next;
    }
    return (a + b) / 2;
  }

  function solve() {
    const { count, pitch, target, probe } = Object.fromEntries(
      Object.entries(fields).map(([name, input]) => [name, input.valueAsNumber]),
    );
    const u0 = direction(target);
    const u = direction(probe);
    const period = wavelength / pitch;
    const alpha = tau / period;
    const nMax = Math.max(1, Math.floor((1 + Math.abs(u0) + tolerance) / period));
    const orders = Array.from({ length: 2 * nMax + 1 }, (_, index) => {
      const m = index - nMax;
      const uOrder = u0 + m * period;
      const grazing = Math.abs(Math.abs(uOrder) - 1) <= tolerance;
      return { m, u: uOrder, open: Math.abs(uOrder) < 1 - tolerance, grazing };
    });
    const halfWidth = halfPowerOffset(count) / alpha;
    const width = Math.abs(u0) + halfWidth <= 1
      ? angleOf(u0 + halfWidth) - angleOf(u0 - halfWidth) : null;
    return {
      count, pitch, target, probe, u0, u, alpha, orders, width,
      phase: alpha * (u - u0),
      cutoffPitch: wavelength / (1 + Math.abs(u0)),
      nullOffset: period / count,
    };
  }

  function readTheme() {
    const style = getComputedStyle(root);
    theme = Object.fromEntries(["curve", "match", "probe", "open", "ink", "muted", "line", "surface"].map(
      key => [key, style.getPropertyValue("--array-" + key).trim()],
    ));
  }

  function line(context, x1, y1, x2, y2, color, width = 1) {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.stroke();
  }

  function label(context, value, x, y, { align = "center", size = 14, color = theme.muted } = {}) {
    context.font = size + "px " + font;
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function marker(context, x, y, size, color, filled) {
    context.beginPath();
    context.moveTo(x, y - size);
    context.lineTo(x + size, y);
    context.lineTo(x, y + size);
    context.lineTo(x - size, y);
    context.closePath();
    context.strokeStyle = color;
    context.lineWidth = 2;
    context.fillStyle = filled ? color : theme.surface;
    context.fill();
    context.stroke();
  }

  function drawPattern() {
    const canvas = pattern.canvas;
    const width = Math.max(290, canvas.clientWidth);
    const height = Math.min(255, Math.round(width * .53));
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const typeSize = width < 450 ? 14 : 18;
    const x = u => 50 + (u + 1) * (width - 72) / 2;
    const y = p => height - 49 - p * (height - 72);
    pattern.clearRect(0, 0, width, height);
    for (const p of [0, .5, 1]) {
      line(pattern, x(-1), y(p), x(1), y(p), theme.line);
      label(pattern, format(p, p === .5 ? 1 : 0), x(-1) - 8, y(p) + 5, { align: "right", size: typeSize });
    }
    for (const u of [-1, -.5, 0, .5, 1]) {
      line(pattern, x(u), y(0), x(u), y(1), theme.line);
      label(pattern, format(u, Number.isInteger(u) ? 0 : 1), x(u), y(0) + 22, { size: typeSize });
    }
    label(pattern, "u = kₓ/k₀ = sin θ", (x(-1) + x(1)) / 2, height - 3, { size: typeSize });
    pattern.beginPath();
    for (let sample = 0; sample <= 1000; sample++) {
      const u = -1 + sample / 500;
      const py = y(power(model.alpha * (u - model.u0), model.count));
      if (sample === 0) pattern.moveTo(x(u), py);
      else pattern.lineTo(x(u), py);
    }
    pattern.strokeStyle = theme.curve;
    pattern.lineWidth = 3;
    pattern.stroke();

    for (const order of model.orders.filter(order => order.open || order.grazing)) {
      marker(pattern, x(order.u), y(1), 5, theme.match, order.open);
    }
    const p = power(model.phase, model.count);
    pattern.setLineDash([6, 4]);
    line(pattern, x(model.u), y(0), x(model.u), y(1), theme.probe, 2);
    pattern.setLineDash([]);
    marker(pattern, x(model.u), y(p), 6, theme.probe, true);
  }

  function drawRuler() {
    const width = ruler.canvas.width;
    const height = ruler.canvas.height;
    ruler.clearRect(0, 0, width, height);
    const edge = Math.max(1.25, ...model.orders.map(order => Math.abs(order.u) + .18));
    const x = u => width / 2 + u * (width / 2 - 22) / edge;
    ruler.fillStyle = theme.open;
    ruler.fillRect(x(-1), 27, x(1) - x(-1), 69);
    line(ruler, x(-edge), 64, x(edge), 64, theme.muted);
    for (const u of [-1, 0, 1]) {
      line(ruler, x(u), 58, x(u), 70, theme.muted);
      label(ruler, format(u), x(u), 92);
    }
    for (const order of model.orders) {
      const color = order.open || order.grazing ? theme.match : theme.muted;
      marker(ruler, x(order.u), 64, 5, color, order.open);
      label(ruler, "m=" + format(order.m), x(order.u), 20, { color, size: 14 });
    }
    label(ruler, t("propagating interval", "بازۀ انتشار"), width / 2, height - 9);
  }

  function drawPhasors(visibleCount = model.count) {
    const width = phasors.canvas.width;
    const height = phasors.canvas.height;
    const originX = width * .31;
    const originY = height / 2;
    const scale = height * .38;
    const px = re => originX + scale * re;
    const py = im => originY - scale * im;
    phasors.clearRect(0, 0, width, height);
    phasors.strokeStyle = theme.line;
    phasors.lineWidth = 1;
    phasors.beginPath();
    phasors.arc(originX, originY, scale, 0, tau);
    phasors.stroke();
    line(phasors, px(-1.12), originY, px(1.12), originY, theme.line);
    line(phasors, originX, py(-1.12), originX, py(1.12), theme.line);
    label(phasors, "Re", px(1.36), originY + 5);
    label(phasors, "Im", originX - 18, py(1.06));
    const sum = addPhasors(model.phase, model.count, visibleCount, (x, y, nextX, nextY, n) => {
      line(phasors, px(x), py(y), px(nextX), py(nextY), theme.curve, 2);
      if (n + 1 < visibleCount) marker(phasors, px(nextX), py(nextY), 1.25, theme.curve, true);
    });
    phasors.setLineDash([4, 3]);
    line(phasors, originX, originY, px(sum.x), py(sum.y), theme.probe, 2);
    phasors.setLineDash([]);
    marker(phasors, px(sum.x), py(sum.y), 4, theme.probe, true);
    const detailX = width * .75;
    label(phasors, format(visibleCount) + " / " + format(model.count), detailX, 61, { size: 19 });
    label(phasors, "|S| = " + format(Math.hypot(sum.x, sum.y), 3), detailX, 89, { size: 19, color: theme.probe });
  }

  function moveProbe(angle) {
    fields.probe.value = angle;
    render();
  }

  function updateOrderButtons() {
    const key = model.pitch + "/" + model.target;
    if (key === orderKey) return;
    orderKey = key;
    orderButtons.replaceChildren();
    for (const order of model.orders.filter(order => order.open || order.grazing)) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.order = order.m;
      const angle = angleOf(order.u);
      const note = order.grazing ? t(" · grazing", " · مماسی") : "";
      button.textContent = t("Probe ", "مشاهدۀ ") + "\u2066m=" + format(order.m) + "\u2069" + note;
      button.addEventListener("click", () => moveProbe(angle));
      orderButtons.append(button);
    }
  }

  function render() {
    cancelAnimationFrame(animationId);
    traceButton.textContent = t("Trace the sum", "نمایش گام‌به‌گام جمع");
    animationId = 0;
    model = solve();
    outputs.count.value = format(model.count);
    outputs.pitch.value = format(model.pitch, 2);
    outputs.target.value = format(model.target) + "°";
    outputs.probe.value = format(model.probe, 1) + "°";
    readings.lag.textContent = format(degrees(model.alpha * model.u0), 1) + "°";
    readings.phase.textContent = format(degrees(wrap(model.phase)), 1) + "°";
    readings.power.textContent = format(power(model.phase, model.count), 3);
    readings.width.textContent = model.width === null ? "—" : format(model.width, 2) + "°";
    const secondaryCount = model.orders.filter(order => order.m !== 0 && order.open).length;
    const cutoff = format(model.cutoffPitch, 3);
    get("[data-array-cutoff]").textContent = t(
      "Open secondary orders: " + format(secondaryCount) + ". First grazing pitch: " + cutoff + " µm.",
      "تعداد مرتبه‌های فرعی باز: " + format(secondaryCount) + " · دورۀ نخستین مرتبۀ مماسی: " + cutoff + " میکرومتر",
    );
    updateOrderButtons();
    drawPattern();
    drawRuler();
    drawPhasors();
  }

  for (const input of Object.values(fields)) input.addEventListener("input", render);
  get("[data-array-null]").addEventListener("click", () => {
    const upper = model.u0 + model.nullOffset;
    moveProbe(angleOf(upper <= 1 ? upper : model.u0 - model.nullOffset));
  });

  traceButton.addEventListener("click", () => {
    if (animationId || reducedMotion.matches) {
      render();
      return;
    }
    traceButton.textContent = t("Show the full sum", "نمایش جمع کامل");
    let start;
    function trace(time) {
      start ??= time;
      const count = Math.min(model.count, Math.floor((time - start) / 120) + 1);
      drawPhasors(count);
      if (count < model.count) {
        animationId = requestAnimationFrame(trace);
      } else {
        animationId = 0;
        traceButton.textContent = t("Trace the sum", "نمایش گام‌به‌گام جمع");
      }
    }
    animationId = requestAnimationFrame(trace);
  });

  new MutationObserver(() => {
    readTheme();
    render();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  readTheme();
  render();
  new ResizeObserver(drawPattern).observe(pattern.canvas);
})();
