(() => {
  const root = document.querySelector("[data-optical-array]");
  if (!root) return;

  const fa = root.lang === "fa";
  const t = (en, persian) => fa ? persian : en;
  const formatters = [0, 1, 2].map(digits => new Intl.NumberFormat(fa ? "fa-IR" : "en", {
    maximumFractionDigits: digits, minimumFractionDigits: digits, useGrouping: false,
  }));
  function format(value, digits = 0) {
    return formatters[digits].format(Math.abs(value) < .5 * 10 ** -digits ? 0 : value);
  }

  const tau = 2 * Math.PI;
  const wavelength = 1.55;
  const k = tau / wavelength;
  const tolerance = 1e-10;
  const rad = angle => angle * Math.PI / 180;
  const deg = angle => angle * 180 / Math.PI;
  const font = fa ? "Vazirmatn, Tahoma, sans-serif" : "system-ui, sans-serif";
  const get = selector => root.querySelector(selector);
  const fields = Object.fromEntries([...root.querySelectorAll("input")].map(input => [input.name, input]));
  const outputs = Object.fromEntries([...root.querySelectorAll("output")].map(output => [output.dataset.arrayOutput, output]));
  const results = Object.fromEntries([...root.querySelectorAll("[data-array-result]")].map(result => [result.dataset.arrayResult, result]));
  const wave = get("[data-array-field]").getContext("2d");
  const pattern = get("[data-array-pattern]").getContext("2d");
  const pause = get("[data-array-pause]");
  const note = get("[data-array-field-note]");

  const buffer = document.createElement("canvas");
  buffer.width = 290;
  buffer.height = 134;
  const pixels = buffer.getContext("2d");
  const image = pixels.createImageData(buffer.width, buffer.height);
  const real = new Float32Array(buffer.width * buffer.height);
  const imaginary = new Float32Array(real.length);

  let theme, fieldColors, model, geometry;
  let mode = "emit";
  let playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let visible = false;
  let timePhase = 0;
  let pending = 0;
  let lastFrame = 0;

  function readTheme() {
    const style = getComputedStyle(root);
    theme = Object.fromEntries(["curve", "main", "extra", "incident", "ink", "muted", "line", "surface", "neutral", "positive", "negative"]
      .map(key => [key, style.getPropertyValue("--array-" + key).trim()]));
    fieldColors = ["neutral", "positive", "negative"].map(key => [1, 3, 5].map(i => parseInt(theme[key].slice(i, i + 2), 16)));
  }

  function solve() {
    const { count, pitch, lag, incidence } = Object.fromEntries(Object.entries(fields)
      .map(([name, control]) => [name, control.valueAsNumber]));
    const reflective = mode === "reflect";
    const phaseLag = rad(lag);
    const incidentAngle = reflective ? rad(incidence) : 0;
    const kd = k * pitch;
    const center = Math.sin(incidentAngle) + phaseLag / kd;
    const spacing = wavelength / pitch;
    const first = Math.ceil((-1 - center - tolerance) / spacing);
    const last = Math.floor((1 - center + tolerance) / spacing);
    const orders = [];
    for (let m = first; m <= last; m++) {
      const u = center + m * spacing;
      const grazing = Math.abs(u) >= 1 - tolerance;
      orders.push({ m, angle: grazing ? Math.sign(u) * Math.PI / 2 : Math.asin(u), grazing });
    }
    const main = orders.find(order => order.m === 0);
    return {
      count, pitch, lag, incidence, phaseLag, reflective, incidentAngle, kd, center, spacing, orders, main,
      beamwidth: main && !main.grazing ? deg(.886 * wavelength / (count * pitch * Math.cos(main.angle))) : null,
      gratingLobes: orders.filter(order => order.m !== 0 && !order.grazing).length,
      aperture: count * pitch,
    };
  }

  function arrayPower(theta) {
    const q = model.kd * (Math.sin(theta) - model.center);
    const phase = q - tau * Math.round(q / tau);
    if (Math.abs(phase) < tolerance) return 1;
    return (Math.sin(model.count * phase / 2) / (model.count * Math.sin(phase / 2))) ** 2;
  }

  function line(context, x1, y1, x2, y2, stroke, width = 1) {
    context.strokeStyle = stroke;
    context.lineWidth = width;
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.stroke();
  }

  function text(context, value, x, y, { align = "center", size = 14, color = theme.muted } = {}) {
    context.font = size + "px " + font;
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function dot(context, x, y, radius, color, filled = true) {
    context.beginPath();
    context.arc(x, y, radius, 0, tau);
    context.fillStyle = filled ? color : theme.surface;
    context.strokeStyle = color;
    context.lineWidth = 2;
    context.fill();
    context.stroke();
  }

  function drawPattern() {
    const { width, height } = pattern.canvas;
    const toX = degrees => 48 + (degrees + 90) * (width - 72) / 180;
    const toY = db => 23 - db * (height - 58) / 30;
    pattern.clearRect(0, 0, width, height);
    for (const db of [0, -13, -30]) {
      line(pattern, toX(-90), toY(db), toX(90), toY(db), theme.line);
      text(pattern, db === 0 ? format(db) + " dB" : format(db), toX(-90) - 6, toY(db) + 4, { align: "right" });
    }
    for (const degrees of [-90, -45, 0, 45, 90]) {
      line(pattern, toX(degrees), toY(0), toX(degrees), toY(-30), theme.line);
      text(pattern, format(degrees) + "°", toX(degrees), height - 12);
    }
    pattern.beginPath();
    for (let sample = 0; sample <= 1440; sample++) {
      const angle = -90 + sample / 8;
      const db = Math.max(-30, 10 * Math.log10(arrayPower(rad(angle))));
      if (sample === 0) pattern.moveTo(toX(angle), toY(db));
      else pattern.lineTo(toX(angle), toY(db));
    }
    pattern.strokeStyle = theme.curve;
    pattern.lineWidth = 2;
    pattern.stroke();
    for (const order of model.orders) {
      dot(pattern, toX(deg(order.angle)), toY(0), 4, order.m === 0 ? theme.main : theme.extra, !order.grazing);
    }
  }

  // Cache the complex cylindrical-wave field. Animation needs one complex
  // rotation per pixel and does not recompute the emitter contributions.
  function sampleField() {
    const { width, height } = wave.canvas;
    const drawnWidth = wave.canvas.clientWidth || width;
    const scale = Math.max((width - 54) / Math.max(model.aperture, 12), width / drawnWidth * 6 / wavelength);
    const baseline = height - 38;
    const paintHeight = baseline - 5;
    const center = width / 2;
    const incidentSin = Math.sin(model.incidentAngle);
    const incidentCos = Math.cos(model.incidentAngle);
    const emitter = Array.from({ length: model.count }, (_, n) => {
      const x = (n - (model.count - 1) / 2) * model.pitch;
      const phase = -n * model.phaseLag - k * x * incidentSin;
      return { x, re: Math.cos(phase), im: Math.sin(phase) };
    });
    const farthest = Math.hypot((width / 2) / scale + model.aperture / 2, baseline / scale);
    const samplesPerMicron = 96;
    const tableLength = Math.ceil(farthest * samplesPerMicron) + 2;
    const lookupReal = new Float32Array(tableLength);
    const lookupImaginary = new Float32Array(tableLength);
    for (let i = 0; i < tableLength; i++) {
      const r = i / samplesPerMicron;
      const a = 1 / Math.sqrt(Math.max(wavelength / 2, r) / wavelength);
      lookupReal[i] = a * Math.cos(k * r);
      lookupImaginary[i] = -a * Math.sin(k * r);
    }
    const gain = 1.7 / Math.sqrt(model.count);
    for (let row = 0, i = 0; row < buffer.height; row++) {
      const z = (baseline - (row + .5) / buffer.height * paintHeight) / scale;
      for (let col = 0; col < buffer.width; col++, i++) {
        const x = ((col + .5) / buffer.width * width - center) / scale;
        let re = 0;
        let im = 0;
        for (const source of emitter) {
          const index = Math.round(Math.hypot(x - source.x, z) * samplesPerMicron);
          const tr = lookupReal[index];
          const ti = lookupImaginary[index];
          re += tr * source.re - ti * source.im;
          im += tr * source.im + ti * source.re;
        }
        const incidentPhase = k * (incidentCos * z - incidentSin * x);
        real[i] = gain * re + (model.reflective ? .43 * Math.cos(incidentPhase) : 0);
        imaginary[i] = gain * im + (model.reflective ? .43 * Math.sin(incidentPhase) : 0);
      }
    }
    geometry = { scale, baseline, paintHeight, emitter, shown: width / scale, cropped: model.aperture > width / scale };
  }

  function arrow(context, x1, y1, x2, y2, color) {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    line(context, x1, y1, x2, y2, color, 3);
    for (const offset of [-.54, .54]) {
      line(context, x2, y2, x2 - 13 * Math.cos(angle + offset), y2 - 13 * Math.sin(angle + offset), color, 3);
    }
  }

  function paintField() {
    const { width, height } = wave.canvas;
    const { scale, baseline, paintHeight, emitter } = geometry;
    const [neutral, positive, negative] = fieldColors;
    const c = Math.cos(timePhase);
    const s = Math.sin(timePhase);
    for (let i = 0, offset = 0; i < real.length; i++, offset += 4) {
      const value = real[i] * c - imaginary[i] * s;
      const target = value >= 0 ? positive : negative;
      const strength = Math.min(1, Math.abs(value));
      for (let channel = 0; channel < 3; channel++) {
        image.data[offset + channel] = neutral[channel] + (target[channel] - neutral[channel]) * strength;
      }
      image.data[offset + 3] = 255;
    }
    pixels.putImageData(image, 0, 0);
    wave.clearRect(0, 0, width, height);
    wave.drawImage(buffer, 0, 0, width, paintHeight);
    const cx = width / 2;
    const y = baseline - 7;
    line(wave, 0, baseline, width, baseline, theme.muted, 2);
    wave.setLineDash([2, 4]);
    line(wave, cx, y, cx, 20, theme.ink);
    wave.setLineDash([6, 4]);
    for (const order of model.orders) {
      const sx = Math.sin(order.angle);
      const cz = Math.cos(order.angle);
      const distance = Math.min((cx - 22) / Math.max(.001, Math.abs(sx)), (y - 26) / Math.max(.001, cz));
      const color = order.m === 0 ? theme.main : theme.extra;
      const endX = cx + sx * distance;
      const endY = y - cz * distance;
      line(wave, cx, y, endX, endY, color, 2);
      text(wave, "m=" + format(order.m), endX, Math.max(20, endY - 5), { color });
    }
    wave.setLineDash([]);
    if (model.reflective) {
      const entryX = cx - 132 * Math.sin(model.incidentAngle);
      const entryY = y - 132 * Math.cos(model.incidentAngle);
      arrow(wave, entryX, entryY, cx, y, theme.incident);
      text(wave, t("Incident", "فرودی"), entryX, entryY - 10, { color: theme.incident });
    }
    for (const [n, source] of emitter.entries()) {
      const hue = (-n * (model.lag + deg(model.kd * Math.sin(model.incidentAngle))) % 360 + 360) % 360;
      wave.fillStyle = "hsl(" + hue + " 75% 53%)";
      const size = Math.min(11, model.pitch * scale * .53);
      wave.fillRect(cx + source.x * scale - size / 2, baseline - 4, size, 8);
    }
    text(wave, t("Coloured squares: emitter phase", "رنگ مربع‌ها: فاز گسیلنده"), 9, height - 13, { align: "left" });
    const barLength = geometry.shown < 27 ? 2 : 5;
    const end = width - 12;
    const start = end - barLength * scale;
    const barY = height - 11;
    line(wave, start, barY, end, barY, theme.ink, 2);
    line(wave, start, barY - 4, start, barY + 4, theme.ink);
    line(wave, end, barY - 4, end, barY + 4, theme.ink);
    text(wave, t(format(barLength) + " µm", format(barLength) + " میکرومتر"), (start + end) / 2, barY - 6);
  }

  function readouts() {
    for (const [name, output] of Object.entries(outputs)) {
      output.value = format(model[name], name === "pitch" ? 2 : 0) + (name === "lag" || name === "incidence" ? "°" : "");
    }
    results.angle.textContent = model.main ? format(deg(model.main.angle), 1) + "°" : "—";
    results.width.textContent = model.beamwidth === null ? "—" : format(model.beamwidth, 2) + "°";
    results.lobes.textContent = format(model.gratingLobes);
    if (model.spacing >= 2) {
      results.scan.textContent = t("All angles", "همۀ زاویه‌ها");
    } else if (model.spacing <= 1) {
      results.scan.textContent = t("None (d ≥ λ)", "ندارد (‎d ≥ λ‎)");
    } else {
      results.scan.textContent = "±" + format(deg(Math.asin(model.spacing - 1)), 1) + "°";
    }
    const status = !model.main ? t("No main beam in the propagating interval", "پرتو اصلی بیرون از بازۀ انتشار است")
      : model.orders.some(order => order.grazing) ? t("An order is at grazing cutoff", "یک مرتبه در آستانۀ مماسی است")
      : model.gratingLobes ? t("Grating lobes present", "گلبرگ توری دیده می‌شود") : t("Single beam", "تنها یک پرتو");
    get("[data-array-status]").textContent = status;
    get("[data-array-caption]").textContent = model.reflective ? t(
      "The field view adds the incoming plane wave to the cylindrical waves scattered by the cells. Dashed rays locate reflected orders. The power plot shows the relative array factor of the scattered field.",
      "نمای میدان، موج تختِ فرودی را با موج‌های استوانه‌ایِ پراکنده از سلول‌ها جمع می‌کند. خط‌های نقطه‌چین جهت مرتبه‌های بازتابی را نشان می‌دهند. نمودار توان، ضریب نسبی آرایۀ میدان پراکنده را نشان می‌دهد.",
    ) : model.pitch > wavelength / 2 ? t(
      "This pitch allows grating lobes at some steering angles. Their extra directions can cause ambiguous returns in LiDAR. In a silicon array, closely spaced waveguides can couple to each other.",
      "در این فاصله ممکن است در بعضی زاویه‌های هدایت گلبرگ توری ظاهر شود. جهت‌های اضافی در لیدار می‌توانند تشخیص جهت بازگشت را مبهم کنند. در آرایۀ سیلیکونی نیز موجبرهای نزدیک به هم ممکن است کوپل شوند.",
    ) : t(
      "Below half a wavelength, only the main order can propagate across the full steering range. Changing the phase lag still moves that beam.",
      "در فاصلۀ کمتر از نصف طول موج، در سراسر بازۀ هدایت تنها مرتبۀ اصلی می‌تواند منتشر شود. تغییر عقب‌افتادگی فاز همچنان جهت این پرتو را عوض می‌کند.",
    );

    const count = format(model.count);
    const aperture = format(model.aperture, 1);
    const extent = geometry.cropped ? t(
      " · central " + format(geometry.shown, 1) + " µm shown",
      " · " + format(geometry.shown, 1) + " میکرومتر از میانۀ دهانه در شکل دیده می‌شود",
    ) : "";
    const field = model.reflective ? t("Incident wave + scattered field", "موج فرودی و میدان پراکنده")
      : t(count + " cylindrical sources", count + " چشمه با موج استوانه‌ای");
    note.textContent = field + t(" · aperture " + aperture + " µm", " · دهانه " + aperture + " میکرومتر") + extent;
    const orders = model.orders.map(order => "\u2066m=" + format(order.m) + "\u2069 · " +
      "\u2066" + format(deg(order.angle), 1) + "°\u2069" + (order.grazing ? t(" (grazing)", " (مماسی)") : ""));
    get("[data-array-order-list]").textContent = orders.length
      ? t("Phase-matched directions: ", "جهت‌های هم‌فاز: ") + orders.join("  |  ")
      : t("No phase-matched direction is open.", "هیچ مرتبۀ هم‌فازی در بازۀ انتشار نیست.");
  }

  function update() {
    cancelAnimationFrame(pending);
    pending = 0;
    model = solve();
    sampleField();
    drawPattern();
    paintField();
    readouts();
  }

  function queueUpdate() {
    if (!pending) pending = requestAnimationFrame(update);
  }

  function updatePause() {
    pause.textContent = playing ? t("Pause animation", "مکث پویانمایی") : t("Play animation", "پخش پویانمایی");
  }

  for (const input of Object.values(fields)) input.addEventListener("input", queueUpdate);
  for (const view of root.querySelectorAll("[data-array-view]")) {
    view.addEventListener("click", () => {
      mode = view.dataset.arrayView;
      const reflective = mode === "reflect";
      for (const button of root.querySelectorAll("[data-array-view]")) button.setAttribute("aria-pressed", String(button === view));
      for (const part of root.querySelectorAll("[data-array-reflection]")) part.hidden = !reflective;
      get("[data-field-heading]").textContent = reflective
        ? t("Incident and reflected wavefronts", "جبهه‌موج‌های فرودی و بازتابی")
        : t("Emitters and their near field", "گسیلنده‌ها و میدان نزدیک");
      update();
    });
  }
  const explanations = {
    pitch: t(
      "Correct. Staying below half a wavelength avoids grating lobes over the full scan, but nearby silicon waveguides can exchange power. Alternating widths, nonuniform spacing, or limiting the scan can help.",
      "درست است. فاصلۀ کمتر از نصف طول موج، گلبرگ توری را در تمام بازۀ هدایت حذف می‌کند، اما موجبرهای نزدیک سیلیکونی می‌توانند به هم توان منتقل کنند. عرض‌های یکی‌درمیان، فاصلۀ غیر‌یکنواخت یا محدود کردن بازۀ هدایت به حل این مسئله کمک می‌کند.",
    ),
    count: t(
      "Adding emitters narrows each beam. The directions of the grating lobes stay fixed if the pitch and phase step stay fixed.",
      "زیاد کردن تعداد گسیلنده‌ها هر پرتو را باریک‌تر می‌کند. تا وقتی فاصله و اختلاف فاز ثابت باشند، جهت گلبرگ‌های توری تغییر نمی‌کند.",
    ),
    phase: t(
      "Even ideal phase shifters produce grating lobes at angles where the phase step is cancelled modulo a full turn.",
      "حتی شیفت‌دهنده‌های فاز ایدئال هم در جهت‌هایی گلبرگ توری می‌سازند که اختلاف فاز تا مضربی از یک دور کامل جبران شود.",
    ),
  };
  const choices = root.querySelectorAll("[data-answer]");
  for (const choice of choices) {
    choice.addEventListener("click", () => {
      for (const item of choices) item.setAttribute("aria-pressed", String(item === choice));
      const feedback = get("[data-array-feedback]");
      feedback.hidden = false;
      feedback.dataset.correct = String(choice.dataset.answer === "pitch");
      feedback.textContent = explanations[choice.dataset.answer];
    });
  }
  pause.addEventListener("click", () => {
    playing = !playing;
    lastFrame = 0;
    updatePause();
  });

  function animate(now) {
    if (playing && visible && !document.hidden && now - lastFrame >= 33) {
      const dt = lastFrame ? Math.min((now - lastFrame) / 1000, .05) : 0;
      timePhase = (timePhase + tau * dt) % tau;
      paintField();
      lastFrame = now;
    }
    requestAnimationFrame(animate);
  }
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(wave.canvas);
  new ResizeObserver(queueUpdate).observe(wave.canvas);
  new MutationObserver(() => {
    readTheme();
    drawPattern();
    paintField();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  readTheme();
  updatePause();
  update();
  requestAnimationFrame(animate);
})();
